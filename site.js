(() => {
  'use strict'
  const p = window.profile
  if (!p || !window.folio) return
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
  let lang = $('manual-zh').checked ? 'zh' : 'en'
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
    const panel=gallery.open?gallery:document.body
    if ($('notice').parentElement!==panel) panel.append($('notice'))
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

  const flashTimers = new WeakMap()
  function copyAction(value, label, confirmation, glyph='copy', compact=false) {
    const button=elem('button',compact?'permalink':'')
    button.type='button'
    describe(button,label)
    const mark=icon(glyph)
    button.append(mark)
    if(!compact) button.append(elem('span','',label))
    button.onclick=async()=>{
      if (!await copy(value,confirmation)) return
      clearTimeout(flashTimers.get(button))
      button.firstElementChild.replaceWith(icon('check'))
      flashTimers.set(button,setTimeout(()=>button.firstElementChild.replaceWith(mark),1750))
    }
    return button
  }
  function period(item) {
    const when=elem('div','period')
    const range=elem('span','range')
    const month=value=>{
      const date=new Date(value+'-01T00:00:00Z')
      const text=new Intl.DateTimeFormat(say('zh-CN','en-US'),{
        month:'short',year:'numeric',timeZone:'UTC'
      }).format(date)
      const tag=elem('time','',text)
      tag.dateTime=value
      return tag
    }
    range.append(month(item.start),' – ',item.end && !item.expected ? month(item.end):say('至今','Present'))
    when.append(range)
    if (item.expected && item.end) {
      const expected=elem('span','expected')
      expected.append(say('预计 ','Expected '),month(item.end),say('毕业',''))
      when.append(expected)
    }
    return when
  }
  function record(item) {
    const row = elem('article','record')
    const body = elem('div')
    const heading = elem('h3')
    const title = link(item.url, t(item.title))
    if (item.journal && t(item.title).includes('-')) {
      title.replaceChildren(...t(item.title).split(/(\s+)/).map(word=>
        word.includes('-') && word.length<20 ? elem('span','keep',word) : word))
    }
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
        const journal=elem('em','',venue)
        journal.lang='en'
        line.append(elem('span','submission',say(status+' · ',status+' to ')),journal)
      } else {
        if(venue) line.append(elem('em','',venue))
        if(status) line.append(elem('span','submission',status))
      }
      body.append(line)
    }
    if (item.description) body.append(elem('p','',t(item.description)))
    if (item.major) {
      const field=elem('p','major')
      field.append(elem('span','',say('专业','Major in ')),t(item.major))
      body.append(field)
    }
    if (item.role || item.location) {
      body.append(elem('p','role',[t(item.role),t(item.location)].filter(Boolean).join(' · ')))
    }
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
      if(p.email) {
        const email=link('mailto:'+p.email+'?subject='+encodeURIComponent(t(item.title)),say('联系作者','Email author'))
        email.prepend(icon('mail'))
        actions.append(email)
      }
      actions.append(copyAction(t(item.title),say('复制题名','Copy title'),say('论文题名已复制','Paper title copied')))
    } else if (item.start) {
      row.classList.add('study')
      const dates=period(item)
      if(item.role) dates.prepend(icon('cap'))
      row.append(dates,body)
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
    if (el!==canvas && el.id!=='open-art') el.title=text
  }
  const scenes=p.scenes
  const {clock,groups,groupOf,first,now,frame}=window.folio
  const initialGroup=$('manual-night').checked?'night':'day'
  const order=[...groups.day,...groups.night]
  const gallery=$('gallery'), dialog=$('photo-dialog')
  const thumbnails=$('thumbs'), canvas=$('painting'), stage=$('stage')
  // Keep the academic page and gallery usable if decorative scripts or canvas are unavailable.
  function decoration(create, host) {
    if(create) {
      try { return create(host) } catch (error) { console.warn('Decoration unavailable',error) }
    }
    return {setRunning(){},setScene(){},settle(){},gust(){return []}}
  }
  const canopy=decoration(window.createCanopy,document.querySelector('.sakura'))
  const atmosphere=decoration(window.createAtmosphere,$('atmosphere'))
  const galleryAir=decoration(window.createAtmosphere,$('gallery-air'))
  const delay=Math.max(5,p.playback.seconds)*1000
  const last={day:groups.day[0],night:groups.night[0]}
  const buttons=all('.playback')
  const rings=all('.progress')
  let currentScene=first, wanted=first, revision=0, opening=true
  let reveal=null, preload=null, galleryRevision=0
  let playing=!reduced.matches, changing=false, timeout, deadline=0, left=delay
  let boundary=now.next, clockTimer, progress=[]
  const adjacent=(i,by,list=groups[groupOf(i)])=>{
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
  let coverVisible=true
  if (window.IntersectionObserver) {
    new IntersectionObserver(([entry])=>{
      coverVisible=entry.isIntersecting
      refreshMotion()
    },{rootMargin:'96px'}).observe(canvas)
  }
  function refreshMotion() {
    const run=playing && !document.hidden && !dialog.open
    const headerRuns=run && !gallery.open && !reduced.matches
    root.dataset.running=String(headerRuns)
    if(!headerRuns) stopBreeze()
    canopy.setRunning(headerRuns)
    atmosphere.setRunning(headerRuns && coverVisible)
    galleryAir.setRunning(run && gallery.open && !reduced.matches)
    describePlayer()
    if(!run || changing || opening || (!coverVisible && !gallery.open)) { freezeTimer(); return }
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
      if(!syncClock()) selectArt(adjacent(currentScene,1),false,true,groups[groupOf(currentScene)])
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
      selectArt(groups[current.group][0],false,false,groups[current.group])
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
    if(!gallery.open) return
    const image=$('full-art')
    const air=$('gallery-air')
    air.style.width=image.offsetWidth+'px'
    air.style.height=image.offsetHeight+'px'
    gallery.style.setProperty('--inscription',Math.max(0,(stage.clientHeight-image.offsetHeight)/4)+'px')
  }
  function centerThumb(smooth=false){
    if(!gallery.open) return
    const btn=thumbnails.children[order.indexOf(currentScene)]
    if(!btn || !thumbnails.clientWidth) return
    thumbnails.scrollTo({
      left:btn.offsetLeft-(thumbnails.clientWidth-btn.offsetWidth)/2,
      behavior:smooth && !reduced.matches?'smooth':'instant'
    })
  }
  const measure=typeof ResizeObserver==='function'?new ResizeObserver(sizeGalleryAir):null
  if(!measure) window.addEventListener('resize',sizeGalleryAir)
  if(typeof ResizeObserver==='function') {
    new ResizeObserver(()=>centerThumb()).observe(thumbnails)
  } else window.addEventListener('resize',()=>centerThumb())
  if(measure) new ResizeObserver(sizeGalleryAir).observe(stage)
  const wash=$('gallery-wash')
  // Fade only two decoded paintings, even when several keys arrive in quick succession.
  function dissolve(img,old){
    if(reduced.matches || !old?.naturalWidth || !img.animate) {
      old?.remove()
      return
    }
    const options={duration:670,easing:'cubic-bezier(.38,.03,.22,1)'}
    old.getAnimations().forEach(animation=>animation.cancel())
    const blend=CSS.supports('mix-blend-mode','plus-lighter')
    if(blend) img.style.mixBlendMode='plus-lighter'
    const outgoing=old.animate(blend ? {opacity:[1,0]} :
      [{opacity:1},{opacity:1,offset:.48},{opacity:0}],{...options,fill:'both'})
    const incoming=img.animate({opacity:[0,1]},options)
    const finish=()=>{old.remove();img.style.mixBlendMode=''}
    Promise.all([incoming.finished,outgoing.finished]).then(finish,finish)
  }
  async function fullImage(scene){
    const ticket=++galleryRevision
    const old=$('full-art')
    if (old.getAttribute('src')===scene.src && old.naturalWidth) {
      old.alt=t(scene.alt)
      measure?.observe(old)
      sizeGalleryAir()
      return
    }
    const img=new Image()
    img.src=scene.src
    try {await readyImage(img)} catch {return}
    if(!gallery.open || ticket!==galleryRevision || scenes[currentScene]!==scene) return
    for(const retired of all('.fading-art',gallery)) retired.remove()
    measure?.disconnect()
    const glow=img.cloneNode(false)
    glow.alt=''
    const previous=wash.lastElementChild
    if(previous) previous.className='fading-art'
    wash.append(glow)
    dissolve(glow,previous)
    img.id='full-art'
    img.alt=t(scene.alt)
    img.draggable=false
    old.removeAttribute('id')
    old.setAttribute('aria-hidden','true')
    old.className='fading-art'
    old.after(img)
    measure?.observe(img)
    sizeGalleryAir()
    galleryAir.setScene(scene.tone,true)
    dissolve(img,old)
  }
  function syncGallery(entered=false){
    const scene=scenes[currentScene]
    if (!thumbnails.childElementCount) {
      for(const i of order){
        const btn=elem('button')
        btn.type='button'
        const img=new Image()
        img.alt=''
        img.draggable=false
        img.style.objectPosition=scenes[i].narrow||scenes[i].focus
        img.onerror=()=>btn.classList.add('missing')
        img.onload=()=>btn.classList.remove('missing')
        img.src=scenes[i].src
        btn.append(img)
        btn.onclick=()=>selectArt(i)
        thumbnails.append(btn)
      }
    }
    fullImage(scene)
    $('collection').textContent=say('花灯卷','Lantern Scroll')
    const title=$('gallery-name')
    const second=$('other-name')
    title.textContent=t(scene.title)
    second.textContent=say(scene.title.en,scene.title.zh)
    second.lang=say('en','zh-CN')
    Array.from(thumbnails.children).forEach((btn,n)=>{
      const i=order[n]
      const period=groupOf(i)==='night'?say('夜景','Night'):say('日景','Day')
      describe(btn,period+' · '+t(scenes[i].title))
      btn.setAttribute('aria-pressed',String(i===currentScene))
      btn.tabIndex=i===currentScene?0:-1
    })
    centerThumb(!entered)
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
    setPalette(true)
    syncClock()
    const ready=()=>{
      if(!opening) return
      opening=false
      if(!image.naturalWidth && !changing){
        canvas.classList.add('unavailable')
        selectArt(adjacent(currentScene,1),false,true,groups[groupOf(currentScene)])
        return
      }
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
  async function readyImage(image){
    if(image.decode) await image.decode()
    else if(!image.complete) await new Promise((resolve,reject)=>{
      image.onload=resolve
      image.onerror=reject
    })
    if(!image.naturalWidth) throw new Error('Artwork unavailable')
  }
  let automatic=false
  async function selectArt(i,backward=false,auto=false,queue=null){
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
    // A missing frame must not trap a whole playlist on the previous picture.
    let image,scene
    const attempts=queue?.length||1
    for(let n=0;n<attempts;n++){
      if(i===currentScene && canvas.querySelector('.painting-detail')?.naturalWidth) {
        if(gallery.open) syncGallery()
        done()
        return
      }
      scene=scenes[i]
      image=preload?.getAttribute('src')===scene.src ? preload : new Image()
      if(image===preload) preload=null
      else image.src=scene.src
      try {
        await readyImage(image)
        if(ticket!==revision) return
        break
      } catch {
        if(ticket!==revision) return
        image=null
        if(n+1<attempts) {
          i=adjacent(i,backward?-1:1,queue)
          wanted=i
        }
      }
    }
    if(!image) {
      if(!opening && !canvas.querySelector('.painting-detail')?.naturalWidth) canvas.classList.add('unavailable')
      wanted=currentScene
      if(!auto) notice(say('图片加载失败，请再试一次','Could not load this picture. Please try again.'))
      done()
      return
    }
    opening=false
    const recovering=canvas.classList.contains('unavailable')
    canvas.classList.remove('unavailable')
    const layer=frame(image,scene)
    const changed=groupOf(currentScene)!==groupOf(i)
    if(changed) stopBreeze()
    const commit=(useSnapshot=false)=>{
      if(ticket!==revision) return
      currentScene=i
      if(useSnapshot || recovering) canvas.replaceChildren(layer)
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
    const playlist=gallery.open?order:groups[groupOf(wanted)]
    selectArt(adjacent(wanted,by,playlist),by<0,false,playlist)
  }
  $('theme').onclick=()=>{
    const target=groupOf(wanted)==='night'?'day':'night'
    selectArt(last[target],false,false,groups[target])
  }
  for(const button of all('[data-step]')) button.onclick=()=>step(Number(button.dataset.step))
  function showModal(element) {
    // Reserve space only for visible scrollbars. Overlay scrollbars need no gutter.
    document.body.style.setProperty('--scrollbar-gap',Math.max(0,innerWidth-root.clientWidth)+'px')
    element.showModal()
  }
  canvas.onclick=$('open-art').onclick=$('browse').onclick=()=>{
    stopReveal()
    showModal(gallery)
    resetTimer()
    syncGallery(true)
    refreshMotion()
  }
  $('leave').onclick=()=>gallery.close()
  gallery.addEventListener('close',()=>{
    if(gallery.open) return
    ++galleryRevision
    measure?.disconnect()
    for(const retired of all('.fading-art',gallery)) retired.remove()
    $('full-art').removeAttribute('src')
    wash.replaceChildren()
    if($('notice').parentElement===gallery) {
      $('notice').textContent=''
      document.body.append($('notice'))
    }
    refreshMotion()
  })
  gallery.addEventListener('click',event=>{
    if (event.target===gallery || event.target===stage) gallery.close()
  })
  function arrow(event) {
    if(event.altKey || event.ctrlKey || event.metaKey) return
    const delta={ArrowLeft:-1,ArrowRight:1}[event.key]
    if(gallery.open && (event.key==='Home'||event.key==='End')){
      event.preventDefault()
      const n=event.key==='Home'?0:order.length-1
      if(thumbnails.contains(document.activeElement)) thumbnails.children[n].focus({preventScroll:true})
      selectArt(order[n],!n)
      return
    }
    if(!delta) return
    event.preventDefault()
    if(thumbnails.contains(document.activeElement)){
      const n=order.indexOf(adjacent(wanted,delta,order))
      thumbnails.children[n].focus({preventScroll:true})
    }
    step(delta)
  }
  gallery.addEventListener('keydown',arrow)
  $('turn').addEventListener('keydown',arrow)
  canvas.addEventListener('keydown',arrow)
  for(const surface of [canvas,stage]){
    let start,swiped=0
    surface.addEventListener('touchstart',event=>{
      swiped=0
      start=event.touches.length===1?event.touches[0]:null
    },{passive:true})
    surface.addEventListener('touchcancel',()=>{start=null},{passive:true})
    surface.addEventListener('touchend',event=>{
      if(!start || event.touches.length) return
      const end=event.changedTouches[0]
      const dx=end.clientX-start.clientX,dy=end.clientY-start.clientY
      start=null
      if(Math.abs(dx)>42 && Math.abs(dx)>Math.abs(dy)*1.5){
        swiped=performance.now()+450
        step(dx<0?1:-1)
      }
    },{passive:true})
    surface.addEventListener('click',event=>{
      if(event.detail && swiped>performance.now()){
        event.preventDefault()
        event.stopImmediatePropagation()
      }
    },true)
  }
  $('portrait').onclick=()=>{
    stopReveal()
    $('big-photo').src=p.photo
    $('big-photo').alt=$('avatar').alt
    $('photo-label').textContent=p.name.en+' · '+p.name.zh
    showModal(dialog)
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
    }
    const records=$('records')
    records.replaceChildren()
    // Each pair reserves its own height. A longer translation never moves the next heading.
    for (const id of Object.keys(labels)) {
      const items=(p[id]||[]).filter(item=>t(item.title))
      if (!items.length) continue
      const section=elem('section','records edition '+id)
      section.id=id
      for (const code of ['en','zh']) {
        lang=code
        const entry=elem('div','translation '+(code==='en'?'english':'chinese'))
        entry.lang=code==='en'?'en':'zh-CN'
        const heading=elem('div','section-title')
        heading.append(elem('h2','',label(id)))
        if(p.homepage) {
          const target=new URL(p.homepage)
          if(code==='zh') target.searchParams.set('lang','zh')
          target.hash=id
          heading.append(copyAction(target.href,say('复制“'+label(id)+'”链接','Copy link to '+label(id)),
            say('链接已复制','Link copied'),'link',true))
        }
        entry.append(heading,...items.map(record))
        section.append(entry)
      }
      records.append(section)
    }
    records.hidden=!records.childElementCount
    lang=initial
  }
  function switchLanguage(code){
    lang=code
    root.lang=say('zh-CN','en')
    document.title=t(p.name)+' · '+say(p.name.en,p.name.zh)+' | '+t(p.university)
    document.querySelector('meta[name="description"]').content=[t(p.name),t(p.school),t(p.university),
      ...['publications','education'].filter(key=>p[key]?.length).map(label)].join(' · ')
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
    $('back').querySelector('span').textContent=say('返回顶部','Back to top')
    $('browse').querySelector('span').textContent=say('欣赏画卷','Art gallery')
    $('languages').setAttribute('aria-label',say('语言','Language'))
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
  root.classList.add('enhanced')
  if(initialGroup!==groupOf(first)) selectArt(groups[initialGroup][0],false,false,groups[initialGroup])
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
