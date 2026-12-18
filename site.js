(() => {
  'use strict'
  const p = window.profile
  if (!p) return
  const $ = id => document.getElementById(id)
  const elem = (tag, classes = '', text = '') => {
    const el = document.createElement(tag)
    if (classes) el.className = classes
    if (text) el.textContent = text
    return el
  }
  const icon = name => {
    const ns = 'http://www.w3.org/2000/svg'
    const svg = document.createElementNS(ns, 'svg')
    const use = document.createElementNS(ns, 'use')
    use.setAttribute('href', '#i-' + (document.getElementById('i-' + name) ? name : 'out'))
    svg.setAttribute('class', 'icon')
    svg.setAttribute('aria-hidden', 'true')
    svg.append(use)
    return svg
  }

  const query = new URLSearchParams(location.search)
  const root = document.documentElement
  // Only an explicit Chinese URL overrides English on entry.
  let lang = query.get('lang') === 'zh' ? 'zh' : 'en'
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const all = (selector,base=document) => Array.from(base.querySelectorAll(selector))
  const say = (zh, en) => lang === 'zh' ? zh : en
  function t(value) {
    if (value == null) return ''
    return typeof value === 'object' ? (value[lang] || value.en || value.zh || '') : String(value)
  }
  function link(url, label, classes = '') {
    const href = t(url)
    if (!href || /^(?:javascript|data|vbscript):/i.test(href.trim())) return elem('span', classes, label)
    const a = elem('a', classes, label)
    a.href = href
    if (/^https?:/i.test(href)) {
      a.target = '_blank'
      a.rel = 'noopener noreferrer'
    }
    return a
  }
  let noticeTimer
  function notice(text) {
    clearTimeout(noticeTimer)
    $('notice').textContent = text
    noticeTimer = setTimeout(() => { $('notice').textContent = '' }, 2200)
  }
  async function copy(value, success) {
    try {
      await navigator.clipboard.writeText(value)
    } catch {
      const area = elem('textarea')
      const prev = document.activeElement
      area.value = value
      area.setAttribute('readonly', '')
      area.style.cssText = 'position:fixed;inset:0;opacity:0;pointer-events:none'
      document.body.append(area)
      area.select()
      let copied = false
      try { copied = document.execCommand('copy') } catch {}
      area.remove()
      prev?.focus({ preventScroll: true })
      if (!copied) {
        window.prompt(say('请选中并复制下方内容','Select and copy this text'), value)
        return false
      }
    }
    notice(success)
    return true
  }
  let copyTimer
  $('copy-email').addEventListener('click', async () => {
    if (await copy(p.email, say('邮箱已复制', 'Email copied'))) {
      clearTimeout(copyTimer)
      $('copy-email').classList.add('done')
      copyTimer = setTimeout(() => $('copy-email').classList.remove('done'), 1800)
    }
  })

  function record(item) {
    const row = elem('article','record')
    const body = elem('div')
    const heading = elem('h3')
    const title = link(item.url, t(item.title))
    if (title.tagName === 'A') title.append(icon('out'))
    heading.append(title)
    body.append(heading)
    if (item.authors) {
      const authors = elem('p')
      t(item.authors).split(p.name.en).forEach((part, i) => {
        if (i) authors.append(elem('strong','',p.name.en))
        authors.append(part)
      })
      body.append(authors)
    }
    if(item.status || item.venue) {
      const line=elem('div','venue')
      const status=t(item.status), venue=t(item.venue)
      if(status && venue && item.status?.en==='Submitted'){
        line.classList.add('submitted')
        line.append(elem('span','submission',say(status+' · ',status+' to ')),elem('em','',venue))
      } else {
        if(venue) line.append(elem('em','',venue))
        if(status) line.append(elem('span','submission',status))
      }
      body.append(line)
    }
    if (item.description) body.append(elem('p','',t(item.description)))
    const actions = elem('div','resources')
    for (const [key, label] of [['pdf','PDF'], ['code',say('代码','Code')]]) {
      if (t(item[key])) actions.append(link(item[key],label))
    }
    if (item.bibtex) {
      const button = elem('button','',say('复制 BibTeX','Copy BibTeX'))
      button.type = 'button'
      button.onclick = () => copy(t(item.bibtex),say('已复制 BibTeX','BibTeX copied'))
      actions.append(button)
    }
    if (item.journal) {
      row.classList.add('paper')
      heading.lang='en'
      const cover=$('paper-cover').content.cloneNode(true)
      row.append(cover,body)
      if(p.email) actions.append(link('mailto:'+p.email+'?subject='+encodeURIComponent(t(item.title)),say('联系作者','Email author')))
    } else row.append(elem('span','date',t(item.date)),body)
    if(actions.childElementCount) body.append(actions)
    return row
  }

  const labels = {
    news:['动态','News'],publications:['论文','Publications'],projects:['项目','Projects'],
    honors:['荣誉','Honors'],education:['教育经历','Education'],experience:['工作经历','Experience'],posts:['博客','Blog']
  }
  const label = id => say(...labels[id])
  function describe(el,text) {
    el.setAttribute('aria-label',text)
    el.title=text
  }
  const scenes=p.scenes
  const {clock,groups,groupOf,first,now}=window.folio
  const order=[...groups.day,...groups.night]
  const gallery=$('gallery'), dialog=$('photo-dialog')
  const thumbnails=$('thumbs'), canvas=$('painting'), stage=$('stage')
  const canopy=window.createCanopy(document.querySelector('.sakura'))
  const atmosphere=window.createAtmosphere($('atmosphere'))
  const galleryAir=window.createAtmosphere($('gallery-air'))
  const delay=Math.max(5,p.playback.seconds)*1000
  const last={day:groups.day[0],night:groups.night[0]}
  const buttons=all('.playback')
  const rings=all('.progress')
  let currentScene=first, wanted=first, revision=0, opening=true
  let reveal=null, preload=null, galleryRevision=0
  let playing=!reduced.matches, changing=false, timeout, deadline=0, left=delay
  let boundary=now.next, clockTimer, progress=[]
  const adjacent=(i,by)=>{
    const list=groups[groupOf(i)]
    return list[(list.indexOf(i)+by+list.length)%list.length]
  }
  function describePlayer() {
    for(const button of buttons) describe(button,playing ? say('暂停自动播放','Pause slideshow') : say('自动播放','Play slideshow'))
    root.dataset.playing=String(playing)
  }
  function freezeTimer() {
    clearTimeout(timeout)
    if(deadline) left=Math.max(0,deadline-performance.now())
    deadline=0
    for(const ring of progress) ring.pause()
  }
  function resetTimer() {
    freezeTimer()
    left=delay
    for(const ring of progress) ring.cancel()
    progress=[]
  }
  // A single short-lived layer follows the page, including when the reader scrolls.
  let breeze=null
  function stopBreeze(){
    if(!breeze) return
    cancelAnimationFrame(breeze.frame)
    canopy.settle()
    breeze.sheet.remove()
    breeze=null
  }
  function sakuraBreeze(){
    if(root.dataset.running!=='true' || reduced.matches || !atmosphere.blow) return
    const now=performance.now()
    if(breeze){
      // Quick reversals keep the present gust in flight. Dissolve its tail into the next one.
      if(now-breeze.start<430) return
      breeze.previous={start:breeze.start,release:breeze.release}
      breeze.release=canopy.gust(now)
      breeze.start=now
      return
    }
    const branch=document.querySelector('.sakura')
    const twig=branch?.getBoundingClientRect()
    if(!twig?.width) return
    const face=document.querySelector('.medallion').getBoundingClientRect()
    const body=document.body.getBoundingClientRect()
    const width=body.width, size=face.width
    const top=Math.max(0,Math.floor(twig.top-body.top-176))
    const height=Math.ceil(Math.min(body.height,twig.bottom-body.top+size*1.25)-top)
    if(height<=0 || !width) return
    const src={left:twig.left-body.left,top:twig.top-body.top-top,width:twig.width,height:twig.height,
      size,center:face.top-body.top-top+size/2}
    const sheet=elem('canvas','sakura-breeze')
    const ctx=sheet.getContext('2d')
    if(!ctx) return
    const ratio=Math.min(window.devicePixelRatio||1,2,Math.sqrt(1800000/(width*height)))
    sheet.width=Math.ceil(width*ratio)
    sheet.height=Math.ceil(height*ratio)
    sheet.style.top=top+'px'
    sheet.style.height=height+'px'
    sheet.setAttribute('aria-hidden','true')
    ctx.scale(ratio,ratio)
    document.body.append(sheet)
    const run=breeze={sheet,start:now,release:canopy.gust(now),previous:null,frame:0}
    function draw(time){
      if(breeze!==run) return
      const age=Math.max(0,time-run.start)
      if(age>=3000 || reduced.matches || root.dataset.running!=='true') {stopBreeze();return}
      ctx.clearRect(0,0,width,height)
      const dark=root.dataset.theme==='dark'
      if(run.previous!==null && age<480){
        const t=age/480
        atmosphere.blow(ctx,width,height,src,time-run.previous.start,dark,run.previous.release,1-t*t*(3-2*t))
      }else run.previous=null
      atmosphere.blow(ctx,width,height,src,age,dark,run.release)
      run.frame=requestAnimationFrame(draw)
    }
    run.frame=requestAnimationFrame(draw)
  }
  window.addEventListener('pagehide',stopBreeze)
  window.addEventListener('resize',stopBreeze)
  function refreshMotion() {
    const run=playing && !document.hidden && !dialog.open
    const headerRuns=run && !gallery.open
    root.dataset.running=String(headerRuns)
    if(!headerRuns) stopBreeze()
    canopy.setRunning(headerRuns && !reduced.matches)
    atmosphere.setRunning(headerRuns)
    galleryAir.setRunning(run && gallery.open)
    describePlayer()
    if(!run || changing || opening) { freezeTimer(); return }
    if(deadline) return
    deadline=performance.now()+left
    if(!progress.length && rings[0].animate) {
      progress=rings.map(r=>r.animate([{strokeDashoffset:100},{strokeDashoffset:0}],{duration:delay,fill:'both'}))
    }
    for(const ring of progress) {
      ring.currentTime=delay-left
      ring.play()
    }
    timeout=setTimeout(()=>{
      deadline=0
      if(!playing || document.hidden || dialog.open) return
      if(!syncClock()) selectArt(adjacent(currentScene,1),false,true)
    },left)
  }
  function setPlaying(on){
    playing=on
    if(!playing && changing && automatic){
      revision++
      wanted=currentScene
      changing=false
      resetTimer()
    }
    refreshMotion()
    warmNext()
  }
  for(const btn of buttons) btn.onclick=()=>setPlaying(!playing)
  reduced.addEventListener('change',ev=>setPlaying(!ev.matches))
  function syncClock(){
    clearTimeout(clockTimer)
    const current=clock()
    const crossed=boundary!==current.next
    boundary=current.next
    if(!document.hidden) clockTimer=setTimeout(syncClock,Math.max(60,Math.min(60000,current.next-Date.now()+5)))
    if(crossed && groupOf(wanted)!==current.group){
      selectArt(groups[current.group][0])
      return true
    }
    return false
  }
  // A toolbar click during the day/night reveal should still take effect immediately.
  document.addEventListener('pointerdown',event=>{
    if(!reveal || event.button!==0) return
    stopReveal()
    if(event.target.closest('button,a')) return
    const at=all('.toolbar button').find(btn=>{
      const r=btn.getBoundingClientRect()
      return event.clientX>=r.left && event.clientX<=r.right && event.clientY>=r.top && event.clientY<=r.bottom
    })
    if(at) { event.preventDefault(); at.click() }
  },true)
  function resume(){
    if(!document.hidden) syncClock()
    refreshMotion()
  }
  document.addEventListener('visibilitychange',resume)
  window.addEventListener('pageshow',resume)
  window.addEventListener('pagehide',freezeTimer)

  function sizeGalleryAir(){
    const image=$('full-art')
    const air=$('gallery-air')
    air.style.width=image.offsetWidth+'px'
    air.style.height=image.offsetHeight+'px'
  }
  const measure=typeof ResizeObserver==='function'?new ResizeObserver(sizeGalleryAir):null
  if(!measure) window.addEventListener('resize',sizeGalleryAir)
  async function fullImage(scene) {
    const old=$('full-art')
    if (old.getAttribute('src')===scene.src) {
      old.alt=t(scene.alt)
      measure?.observe(old)
      sizeGalleryAir()
      return
    }
    const ticket=++galleryRevision
    const img=new Image()
    img.src=scene.src
    try {await img.decode?.()} catch {return}
    if(!gallery.open || ticket!==galleryRevision || scenes[currentScene]!==scene) return
    img.id='full-art'
    img.alt=t(scene.alt)
    measure?.disconnect()
    old.removeAttribute('id')
    old.setAttribute('aria-hidden','true')
    old.className='fading-art'
    old.after(img)
    measure?.observe(img)
    sizeGalleryAir()
    galleryAir.setScene(scene.tone,true)
    if(!reduced.matches && old.naturalWidth && img.animate){
      const options={duration:720,easing:'cubic-bezier(.4,0,.24,1)',fill:'both'}
      old.animate({opacity:[1,0]},options).finished.then(()=>old.remove(),()=>old.remove())
      img.animate({opacity:[0,1]},{...options,fill:'none'})
    } else old.remove()
  }
  function syncGallery(){
    const scene=scenes[currentScene]
    if (!thumbnails.childElementCount) {
      for(const i of order){
        const btn=elem('button')
        btn.type='button'
        const img=new Image()
        img.alt=''
        img.src=scenes[i].src
        btn.append(img)
        btn.onclick=()=>selectArt(i)
        thumbnails.append(btn)
      }
    }
    fullImage(scene)
    $('gallery-name').textContent=t(scene.title)
    Array.from(thumbnails.children).forEach((btn,n)=>{
      const i=order[n]
      const period=groupOf(i)==='night'?say('夜景','Night'):say('日景','Day')
      describe(btn,period+' · '+t(scenes[i].title))
      btn.setAttribute('aria-pressed',String(i===currentScene))
    })
    const btn=thumbnails.children[order.indexOf(currentScene)]
    if(!thumbnails.contains(document.activeElement)||btn===document.activeElement)
      thumbnails.scrollTo({left:btn.offsetLeft-(thumbnails.clientWidth-btn.offsetWidth)/2,behavior:reduced.matches?'instant':'smooth'})
  }
  function describeArt(){
    const scene=scenes[currentScene]
    const dark=groupOf(currentScene)==='night'
    describe($('theme'),dark ? say('切换到日景','Switch to light mode') : say('切换到夜景','Switch to dark mode'))
    describe(canvas,say('查看完整插画','View full artwork')+' · '+t(scene.title))
    describe($('open-art'),say('打开画卷','Open gallery')+' · '+t(scene.title))
    if ($('ribbon').textContent!==scene.title.zh){
      $('ribbon').textContent=scene.title.zh
      if(!reduced.matches && !opening) $('ribbon').animate?.([
        {opacity:0,transform:'translateY(-5px)'},{opacity:1,transform:'translateY(0)'}
      ],{duration:620,easing:'cubic-bezier(.2,.7,.2,1)'})
    }
    describePlayer()
    if (gallery.open) syncGallery()
  }
  function setPalette(immediate=false){
    const item=scenes[currentScene]
    const group=groupOf(currentScene)
    root.dataset.theme=group==='night'?'dark':'light'
    root.dataset.tone=item.tone
    last[group]=currentScene
    document.querySelector('meta[name="theme-color"]').content=getComputedStyle(root).getPropertyValue('--paper').trim()
    atmosphere.setScene(item.tone,immediate)
    describeArt()
  }
  function stopReveal(){
    if(reveal) {
      reveal.skipTransition()
      reveal=null
      root.classList.remove('changing')
    }
  }
  function position(image,scene) {
    image.className='painting-detail'
    image.style.setProperty('--focus',scene.focus)
    image.style.setProperty('--narrow',scene.narrow||scene.focus)
    image.setAttribute('aria-hidden','true')
    image.alt=''
    image.draggable=false
    const layer=elem('span','layer')
    layer.setAttribute('aria-hidden','true')
    if(scene.frame){
      layer.classList.add('framed')
      layer.style.setProperty('--frame',scene.frame)
      const edge=image.cloneNode(false)
      edge.className='painting-edge'
      layer.append(edge)
    }
    layer.append(image)
    return layer
  }
  function warmNext(){
    if (!playing || navigator.connection?.saveData || document.hidden) return
    const next=scenes[adjacent(currentScene,1)]
    if(preload?.getAttribute('src')===next.src) return
    preload=new Image()
    preload.fetchPriority='low'
    preload.src=next.src
    preload.decode?.().catch(()=>{})
  }
  function beginCover(){
    const image=$('first-art')
    const scene=scenes[currentScene]
    image.src=scene.src
    canvas.replaceChildren(position(image,scene))
    setPalette(true)
    syncClock()
    const ready=()=>{
      opening=false
      refreshMotion()
      warmNext()
    }
    if(image.complete) ready()
    else {
      image.addEventListener('load',ready,{once:true})
      image.addEventListener('error',ready,{once:true})
    }
  }
  function enterCover(layer,backward,themeChange){
    const former=Array.from(canvas.children)
    if (reduced.matches || gallery.open) {
      canvas.replaceChildren(layer)
      return
    }
    layer.classList.add('wash')
    if (backward && !themeChange) layer.classList.add('reverse')
    if (themeChange) layer.classList.add('dusk')
    const finish=()=>{
      for (const node of former) node.remove()
      layer.classList.remove('wash','reverse','dusk')
    }
    canvas.append(layer)
    layer.addEventListener('animationend',ev=>{ if(ev.target===layer)finish() },{once:true})
    setTimeout(finish,1500)
  }
  let automatic=false
  async function selectArt(i,backward=false,auto=false){
    stopReveal()
    resetTimer()
    const ticket=++revision
    automatic=auto
    changing=true
    wanted=i
    const done=()=>{
      changing=false
      refreshMotion()
      warmNext()
    }
    if(i===currentScene && canvas.querySelector('.painting-detail')?.naturalWidth){done();return}
    const scene=scenes[i]
    const image=new Image()
    image.src=scene.src
    try {
      if (image.decode) await image.decode()
      else if(!image.complete) await new Promise((resolve,reject)=>{ image.onload=resolve; image.onerror=reject })
      if(!image.naturalWidth) throw new Error('Artwork unavailable')
    } catch {
      if(ticket!==revision) return
      wanted=currentScene
      if(!auto) notice(say('图片加载失败，请再试一次','Could not load this picture. Please try again.'))
      done()
      return
    }
    if(ticket!==revision) return
    const layer=position(image,scene)
    const changed=groupOf(currentScene)!==groupOf(i)
    if(changed) stopBreeze()
    const commit=(useSnapshot=false)=>{
      if(ticket!==revision) return
      currentScene=i
      if(useSnapshot) canvas.replaceChildren(layer)
      else enterCover(layer,backward,changed)
      setPalette(changed)
      done()
    }
    if(changed && !gallery.open && !document.hidden && !reduced.matches && document.startViewTransition &&
       CSS.supports('mask-image','radial-gradient(black,transparent)')){
      root.classList.add('changing')
      const transition=document.startViewTransition(()=>commit(true))
      reveal=transition
      transition.ready.catch(()=>{})
      transition.finished.finally(()=>{
        if(reveal===transition){
          root.classList.remove('changing')
          reveal=null
        }
      })
    } else commit()
  }
  function step(by){
    selectArt(adjacent(wanted,by),by<0)
  }
  $('theme').onclick=()=>selectArt(groupOf(wanted)==='night'?last.day:last.night)
  for(const button of all('[data-step]')) button.onclick=()=>step(Number(button.dataset.step))
  canvas.onclick=$('open-art').onclick=()=>{
    stopReveal()
    gallery.showModal()
    resetTimer()
    syncGallery()
    refreshMotion()
  }
  $('leave').onclick=()=>gallery.close()
  gallery.addEventListener('close',()=>{
    ++galleryRevision
    measure?.disconnect()
    refreshMotion()
  })
  gallery.addEventListener('click',event=>{
    if (event.target===gallery || event.target===stage) gallery.close()
  })
  function arrow(event) {
    if(event.altKey || event.ctrlKey || event.metaKey) return
    const delta={ArrowLeft:-1,ArrowRight:1}[event.key]
    if(!delta) return
    event.preventDefault()
    if(thumbnails.contains(document.activeElement)){
      const from=Array.from(thumbnails.children).indexOf(document.activeElement)
      const n=(from+delta+order.length)%order.length
      thumbnails.children[n].focus({preventScroll:true})
      selectArt(order[n],delta<0)
    } else step(delta)
  }
  gallery.addEventListener('keydown',arrow)
  $('turn').addEventListener('keydown',arrow)
  canvas.addEventListener('keydown',arrow)
  let start
  stage.addEventListener('touchstart',event=>{
    start=event.touches.length===1?event.touches[0]:null
  },{passive:true})
  stage.addEventListener('touchend',event=>{
    if(!start || event.touches.length) return
    const end=event.changedTouches[0]
    const dx=end.clientX-start.clientX,dy=end.clientY-start.clientY
    if(Math.abs(dx)>48 && Math.abs(dx)>Math.abs(dy)*1.5)step(dx<0?1:-1)
    start=null
  },{passive:true})
  $('portrait').onclick=()=>{
    stopReveal()
    $('big-photo').src=p.photo
    $('big-photo').alt=$('avatar').alt
    $('photo-label').textContent=p.name.en+' · '+p.name.zh
    dialog.showModal()
    refreshMotion()
  }
  $('close').onclick=()=>dialog.close()
  dialog.addEventListener('close',resume)
  dialog.addEventListener('click',event=>{ if(event.target===dialog) dialog.close() })

  function prepareLinks(){
    const links=(p.links||[]).filter(item=>t(item.url))
    $('profiles').hidden=!links.length
    $('links').replaceChildren(...links.map(item=>{
      const a=link(item.url,'','profile-link')
      a.lang='en'
      const name=elem('span','service',t(item.name))
      name.append(icon('out'))
      a.append(icon(item.icon),name,elem('span','account',t(item.label)))
      a.title=t(item.name)+' · '+t(item.label)
      return a
    }))
    $('portrait').hidden=!p.photo
    if(p.photo) {
      if ($('avatar').getAttribute('src')!==p.photo) $('avatar').src=p.photo
    }
    $('email').href='mailto:'+p.email
    $('email').querySelector('span').textContent=p.email
    $('copyright').textContent='© '+new Date().getFullYear()+' '+p.name.en
  }

  // Build both texts once. They share one grid cell, so the larger version reserves space.
  function prepareEditions(){
    const initial=lang
    for (const code of ['en','zh']){
      lang=code
      const language=code==='en'?'en':'zh-CN'
      const cls=code==='en'?'english':'chinese'
      const el=id=>$(id).querySelector('.'+cls)
      el('name').querySelector('.lettering').textContent=t(p.name)
      el('name').querySelector('.seal').textContent=say(p.name.en.split(' ').map(s=>s[0]).join(''),p.name.zh)
      const group=document.querySelector('.affiliation .'+cls)
      for(const key of ['school','university']){
        const anchor=group.querySelector('.'+key)
        anchor.href=t(p[key+'URL'])
        anchor.textContent=t(p[key])
      }
      if(t(p.note)){
        const note=elem('p','translation '+cls,t(p.note))
        note.lang=language
        $('note').append(note)
        $('note').hidden=false
      }
      const list=elem('div','translation '+cls)
      list.lang=language
      for (const id of Object.keys(labels)){
        const items=(p[id]||[]).filter(item=>t(item.title))
        if(!items.length) continue
        const section=elem('section','records '+id)
        section.append(elem('h2','',label(id)),...items.map(record))
        list.append(section)
      }
      if(list.childElementCount) {
        $('records').append(list)
        $('records').hidden=false
        $('back').hidden=false
      }
    }
    lang=initial
  }
  function switchLanguage(code){
    lang=code
    root.lang=say('zh-CN','en')
    document.title=t(p.name)+' · '+say(p.name.en,p.name.zh)+' | '+t(p.university)
    document.querySelector('meta[name="description"]').content=[t(p.name),t(p.school),t(p.university)].join(' · ')
    $('schema').textContent=JSON.stringify({
      '@context':'https://schema.org','@type':'ProfilePage',
      mainEntity:{
        '@type':'Person',name:t(p.name),alternateName:say(p.name.en,p.name.zh),email:p.email,
        affiliation:{'@type':'CollegeOrUniversity',name:t(p.university),url:t(p.universityURL),
          department:{'@type':'Organization',name:t(p.school),url:t(p.schoolURL)}},
        sameAs:(p.links||[]).map(item=>t(item.url)).filter(Boolean)
      }
    })

    for (const node of all('.translation')){
      const active=node.lang===root.lang
      node.inert=!active
      node.setAttribute('aria-hidden',String(!active))
    }
    for(const button of all('[data-lang]')) button.setAttribute('aria-pressed',String(button.dataset.lang===lang))
    describe($('portrait'),say('放大头像','View full-size avatar'))
    describe($('copy-email'),say('复制邮箱','Copy email address'))
    describe($('close'),say('关闭','Close'))
    describe($('leave'),say('关闭画卷','Close gallery'))
    $('avatar').alt=say(p.name.zh+'的头像',p.name.en+'’s avatar')
    $('skip').textContent=say('跳至个人简介','Skip to profile')
    $('back').textContent=say('返回顶部','Back to top')
    $('turn').setAttribute('aria-label',say('切换画面','Change artwork'))
    $('profiles').setAttribute('aria-label',say('个人主页','Academic profiles'))
    document.querySelector('header').setAttribute('aria-label',say('插画封面','Illustrated cover'))
    thumbnails.setAttribute('aria-label',say('选择画面','Choose artwork'))
    for(const button of all('[data-step]')) describe(button,button.dataset.step==='1'?say('下一幅','Next artwork'):say('上一幅','Previous artwork'))
    $('cv').hidden=!t(p.cv)
    if(t(p.cv)){
      $('cv').href=t(p.cv)
      $('cv').textContent=say('简历','CV')
    }
    describeArt()
  }
  // Keep the two corners of the panorama at their natural aspect ratio on phones.
  const river=document.querySelector('.landscape')
  const east=river.cloneNode(false)
  east.classList.add('landscape-east')
  river.after(east)
  prepareLinks()
  prepareEditions()
  beginCover()
  switchLanguage(lang)
  for(const button of all('[data-lang]')) button.onclick=()=>{
    if(button.dataset.lang===lang) return
    stopReveal()
    switchLanguage(button.dataset.lang)
    sakuraBreeze()
    // Leave a plain URL plain. Reloading it always enters in English.
    if(query.has('lang')) {
      try {
        const url=new URL(location.href)
        url.searchParams.set('lang',lang)
        history.replaceState(null,'',url)
      } catch {}
    }
  }
  requestAnimationFrame(()=>requestAnimationFrame(()=>{root.classList.add('ready')}))
})()
