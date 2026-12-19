// 花灯卷 · 原画的分枝、前后两层细枝和花梗在同一阵风中摆动。
;(() => {
  'use strict'
  const {sin,cos,PI,hypot,min,max,exp}=Math
  const TAU=PI*2
  // Prepaint small sprays once. A different light side, tilt and open angle for each flower.
  function flowers(rand) {
    const palettes=[
      ['#95598a','#bd77a5','#d98fae','#edabbd','#ffd7d7'],
      ['#b35886','#df7298','#ee98b2','#ffbdc8','#ffdfdd'],
      ['#d67797','#f391a9','#ffb4c3','#ffd8d8','#fff2e5'],
      ['#cb7095','#e890ab','#ffc9d6','#ffe6de','#fff8e8']
    ]
    // A loose petal is the same brushstroke as an attached one.
    function petal(c,colors,lit,side){
      const paint=c.createLinearGradient(0,0,-.32,-1)
      paint.addColorStop(0,colors[0])
      paint.addColorStop(.5,colors[lit])
      paint.addColorStop(1,colors[lit+1])
      c.fillStyle=paint
      c.beginPath()
      c.moveTo(0,.09)
      c.bezierCurveTo(-.33,-.18,-.64,-.95,-.13,-1)
      c.lineTo(-.035,-.87)
      c.quadraticCurveTo(.24,-1.14,.37,-.85)
      c.quadraticCurveTo(.59,-.48,0,.09)
      c.fill()
      if(side>.1){
        c.beginPath()
        c.moveTo(-.43,-.63)
        c.quadraticCurveTo(-.46,-.97,-.13,-1)
        c.strokeStyle='#fff6dbbd'
        c.lineWidth=.044
        c.stroke()
      }
    }
    function bloom(c,x,y,r,light,angle,tilt){
      const colors=palettes[light]
      c.save()
      c.translate(x,y)
      c.rotate(angle)
      c.scale(r,r*tilt)
      for(let n=0;n<5;n++){
        const a=n*TAU/5+rand()*.13
        const side=cos(a+angle-.32)
        const lit=side>.35?3:side>-.65?2:1
        c.save()
        c.rotate(a)
        c.scale(.87+.27*rand(),.85+.29*rand())
        petal(c,colors,lit,side)
        c.restore()
      }
      c.lineWidth=.025
      c.strokeStyle='#c65171b0'
      c.fillStyle='#ffe8a5'
      for(let i=0;i<8;i++){
        const a=rand()*TAU, t=.15+rand()*.19
        const px=sin(a)*t,py=cos(a)*t
        c.beginPath()
        c.moveTo(0,.05)
        c.lineTo(px,py)
        c.stroke()
        c.beginPath()
        c.arc(px,py,.042,0,TAU)
        c.fill()
      }
      c.restore()
    }
    const tiles=Array.from({length:30},(_,index)=>{
      const tile=document.createElement('canvas')
      tile.width=tile.height=168
      const c=tile.getContext('2d')
      c.translate(84,84)
      const small=index>=24, shade=index<9
      if(small){
        bloom(c,0,0,62,index%3+1,rand()*TAU,.56+.44*rand())
        return tile
      }
      // A broken silhouette, dark paint in the hollows, a few full blossoms in sunlight.
      for(let j=0;j<22;j++){
        const a=TAU*rand(),r=50*Math.sqrt(rand())
        const x=r*cos(a),y=.76*r*sin(a)
        c.globalAlpha=.42+.52*rand()
        c.fillStyle=palettes[shade?0:1][y<-8?2:1]
        c.beginPath()
        c.ellipse(x,y,6+rand()*14,6+rand()*11,a,0,TAU)
        c.fill()
      }
      for(let j=0;j<11;j++){
        const a=TAU*(j/11+rand()*.08), d=34+rand()*20
        c.globalAlpha=.77+rand()*.22
        bloom(c,d*cos(a),d*.69*sin(a),10+16*rand(),
          sin(a)>.2?0:shade?1:2,a,.48+.47*rand())
      }
      c.globalAlpha=1
      bloom(c,18,11,21+rand()*9,shade?0:1,rand()*TAU,.64+rand()*.3)
      bloom(c,-26,-4,18+rand()*11,shade?1:2,rand()*TAU,.64+rand()*.3)
      const bud=tile.bud=document.createElement('canvas')
      bud.width=bud.height=96
      const head=bud.getContext('2d')
      head.translate(48,48)
      bloom(head,0,0,27+rand()*11,shade?2:3,rand()*TAU,.65+rand()*.31)
      return tile
    })
    const loose=[0,1,2].map(i=>{
      const tile=document.createElement('canvas')
      tile.width=64
      tile.height=80
      const c=tile.getContext('2d')
      c.translate(32,70)
      c.scale(62,62)
      petal(c,palettes[i],3,1)
      return tile
    })
    return {tiles,loose}
  }

  window.createCanopy=function(host){
    const layers=Array.from(host.querySelectorAll('canvas'),el=>el.getContext('2d'))
    if(layers.length!==2 || layers.some(x=>!x)) return {setRunning(){},gust(){return []},settle(){}}
    let seed=860
    function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
    const {tiles,loose}=flowers(rand)
    const stems=[],clusters=[[],[]],gusts=[]
    let running=false, visible=true, frame=0, last=null, time=0
    // Each flexible shoot grows in 500 × 250 local coordinates.
    function shoot(layer,base,points){
      const root=Array.isArray(base)?{x:base[0],y:base[1],u:base[0],v:base[1],a:0}:base
      const path=[root]
      let parent=root
      for(const [u,v,width,bloom] of points){
        const dx=u-parent.u,dy=v-parent.v,len=hypot(dx,dy)
        const phase=rand()*TAU
        const node={u,v,x:u,y:v,dx,dy,parent,width,a:0,velocity:0,
          nx:-dy/len,ny:dx/len,phase,
          stiffness:11+min(width,6)*1.3+rand()*4.2,
          damping:.60+.11*cos(phase)+min(.15,width*.025),
          delay:.00031*u+.00014*v+rand()*.024+.038*(1-layer),
          flex:min(1.18,len/35)*(.86+.42*rand())/(1+width*.48),
          zone:.011*u+.015*v+.81*layer,wind:0,lift:0}
        path.push(node)
        parent=node
        if(bloom){
          const size=Math.abs(bloom)*(layer===0 ? 1.09 : 1.13)
          const stamp=bloom<0?24+Math.floor(rand()*6):layer===0 && rand()<.6?Math.floor(rand()*9):9+Math.floor(rand()*15)
          const angle=(rand()-.5)*1.14,twist=rand()*TAU
          const flower={node,tile:tiles[stamp],size,angle,phase:twist,turn:angle,
            x:u,y:v,vx:0,vy:0,sway:0,spin:0,tilt:0,rate:0,
            stem:min(12,size*.206),speed:13+sin(twist)*3.8,offset:-size*.13}
          clusters[layer].push(flower)
        }
      }
      stems.push({path,layer})
      return path
    }
    // Behind the trunk: an airy upper crown, a long horizontal fork and a hanging spray.
    const high=shoot(0,[0,133],[[57,95,12,87],[94,83,9,89],[158,44,6,73],
      [210,38,4,59],[257,14,2.1,42],[288,12,1.5,-11]])
    shoot(0,high[2],[[100,40,4.5,92],[132,18,2,52],[157,9,1,-15]])
    shoot(0,high[4],[[259,44,2.3,55],[294,28,1.4,36],[320,30,1,-12]])
    const side=shoot(0,[80,175],[[168,135,9,80],[225,148,6,65],[281,128,5,58],
      [331,149,3,57],[380,144,2,48],[419,164,1.7,30],[447,158,.8,-13]])
    shoot(0,side[3],[[302,159,2.8,44],[357,190,1.8,42],[364,211,1,-11]])
    shoot(0,side[4],[[370,132,1.8,41],[401,135,1,-14]])
    const low=shoot(0,[-10,215],[[63,231,10,82],[106,225,7,93],[149,248,5,70],
      [212,246,4,59],[262,275,2.5,46],[294,275,1.2,30],[309,288,.6,-13]])
    shoot(0,low[1],[[43,272,6,99],[82,298,4,76],[106,339,3,51],[140,346,1.7,33],[143,369,.9,-11]])
    shoot(0,low[2],[[129,267,3.5,57],[170,282,2,62],[189,317,1,29],[216,319,.7,-12]])
    shoot(0,low[4],[[233,216,2.3,48],[285,231,1.3,29],[299,218,.8,-13]])
    // Sunlit tips growing out of the painting, with smaller independent flower stems.
    const tip=shoot(1,[350,99],[[397,84,3.2,37],[427,70,2.2,36],[454,73,2,48],
      [493,51,1.5,34],[517,44,1,-14],[533,31,.65,-9]])
    shoot(1,tip[2],[[437,43,1.6,33],[478,32,1,22],[496,34,.55,-9]])
    shoot(1,tip[3],[[490,84,1.3,39],[511,76,.8,-16]])
    const mid=shoot(1,[197,125],[[226,137,3,-22],[251,149,2.5,40],[275,176,1.9,44],
      [308,177,1.5,36],[335,202,.9,-15]])
    shoot(1,mid[3],[[283,209,1.4,40],[312,233,1,30],[327,232,.6,-11]])
    const drop=shoot(1,[17,215],[[67,204,6,46],[103,212,4.5,54],[132,239,3,52],
      [159,246,2.5,49],[186,265,1.3,38],[211,269,.7,-16]])
    shoot(1,drop[2],[[97,245,2.5,52],[108,267,1.5,41],[99,297,.84,-17]])
    shoot(1,drop[1],[[52,243,3.4,60],[68,278,2.1,48],[64,320,1.3,39],[76,337,.8,-14]])
    shoot(1,[0,238],[[17,275,4,70],[5,323,2,57],[23,354,.9,35],[17,374,.6,-12]])
    shoot(1,[121,99],[[155,68,2.5,40],[184,65,1.8,32],[211,39,1,31],[234,36,.8,-13]])
    shoot(1,[280,83],[[323,70,2.3,47],[355,43,1.6,40],[398,39,.8,29],[410,25,.6,-11]])

    // Delicate side shoots below the hanging tips, leaving gaps between the sprays.
    const arc=shoot(0,low[2],[[134,201,4,69],[170,208,3.6,73],[187,223,2,56],[221,220,1,-18]])
    shoot(0,arc[2],[[207,192,2.3,55],[240,199,1.5,51],[270,189,.8,-14]])
    shoot(0,side[4],[[369,165,2,47],[400,174,1.2,36],[425,193,.8,-14]])
    shoot(0,high[4],[[231,25,2,49],[275,20,1,39],[306,10,.8,-12]])
    const train=shoot(0,low[3],[[172,283,3.2,64],[195,288,2.6,58],[252,319,1.7,41],[269,342,.8,-16]])
    shoot(1,train[1],[[202,313,2.1,39],[218,346,1.3,41],[246,350,.8,-11]])
    shoot(1,drop[1],[[45,272,3.6,64],[24,305,2.7,72],[51,348,2.3,48],[36,381,.8,34]])
    shoot(1,drop[3],[[155,236,1.5,-31],[173,253,.8,-18]])
    shoot(1,mid[2],[[266,139,1.2,-28],[302,143,.8,-17]])
    shoot(1,tip[1],[[410,72,1,-25],[430,58,.8,-14]])
    // The original picture is also part of the rig. Bind the painted forks
    // individually at their actual crotches. Coordinates here are in the
    // 1774 × 887 texture, while wind and shoot motion use 500 × 250 units.
    const scale=500/1774
    const forks=[]
    function fork(parent,x,y,endX,endY,spring,depth){
      const len=hypot(endX-x,endY-y)
      const id=forks.length
      const u=x*scale,v=y*scale
      const part={parent,u,v,x:u,y:v,depth,
        nx:(y-endY)/len,ny:(endX-x)/len,
        a:0,velocity:0,pitch:0,roll:0,cs:1,sn:0,reach:1,
        phase:id*2.37,zone:.0025*endX+.0046*endY+depth,
        stiffness:17-6*spring+2*sin(2.37*id),damping:.69+.1*sin(1.95*id),
        delay:.000085*x+.000028*y+.025*(1+depth),flex:spring,
        wind:0,lift:0}
      forks.push(part)
      return part
    }
    const base=fork(null,24,681,311,516,.10,.15)
    const left=fork(base,95,577,227,345,.28,-.32)
    const crown=fork(left,214,361,318,108,.23,.4)
    const fan=fork(crown,204,221,104,58,.29,-.45)
    const arch=fork(crown,298,227,509,136,.235,.06)
    const sky=fork(arch,502,142,731,21,.68,-.39)
    const wand=fork(arch,526,152,689,149,.77,.51)
    const near=fork(left,261,391,437,372,.72,.56)
    const lower=fork(base,109,717,294,839,.40,-.28)
    const skirt=fork(base,224,639,370,671,.47,.51)
    const fringe=fork(skirt,328,675,416,717,.69,.19)
    const arm=fork(base,311,510,568,474,.089,-.1)
    const elbow=fork(arm,564,474,783,384,.14,.36)
    const bridge=fork(elbow,785,377,1034,288,.175,-.08)
    const spray=fork(bridge,850,312,976,182,.31,-.4)
    const droop=fork(elbow,648,414,788,546,.25,.62)
    const bell=fork(droop,803,545,819,701,.39,.38)
    const endBell=fork(bell,820,682,938,825,.58,.12)
    const stemlet=fork(droop,804,508,1035,575,.59,-.65)
    const long=fork(bridge,1033,291,1238,352,.23,.15)
    const upright=fork(long,1063,294,1216,144,.48,.74)
    const trailing=fork(long,1184,341,1364,407,.52,-.07)
    const twigs=fork(long,1239,349,1385,248,.34,.07)
    const reach=fork(twigs,1368,282,1542,284,.47,-.19)
    const bud=fork(reach,1516,284,1676,219,.79,.44)
    const thorn=fork(reach,1511,295,1582,322,.84,-.17)

    // Front-to-back sprite boundaries. The small overlap at each cut is
    // hidden inside the bark or a blossom. Art is sampled only on load.
    const pieces=[
      [thorn,1500,287,120,68,'M1514 293 L1584 295 1620 338 1515 350Z'],
      [bud,1482,130,246,195,'M1518 279 L1517 189 1720 152 1720 310 1589 295 1526 295Z'],
      [reach,1341,213,292,153,'M1358 286 Q1387 244 1456 220 L1527 253 1605 339 1441 345 1382 307Z'],
      [twigs,1223,86,333,292,'M1235 339 L1273 233 1320 105 1516 109 1545 306 1379 320 1286 315 1259 347Z'],
      [trailing,1154,308,282,165,'M1197 348 L1264 334 1388 326 1415 463 1180 445 1177 378Z'],
      [upright,1045,52,283,268,'M1059 279 L1074 86 1227 60 1293 112 1287 204 1178 247 1103 278 1076 297Z'],
      [long,1018,208,395,237,'M1043 270 L1200 232 1256 275 1236 327 1261 359 1209 366 1151 313 1097 315 1045 305Z'],
      [endBell,717,647,307,240,'M730 665 L839 669 977 731 1015 887 728 887Z'],
      [bell,697,488,296,236,'M716 537 Q784 521 807 530 Q851 509 875 550 L975 628 954 690 718 704Z'],
      [stemlet,796,391,300,274,'M846 454 L869 407 1073 486 1070 633 965 613 892 569 849 524 835 503Z'],
      [droop,571,388,499,348,'M655 406 Q690 444 734 411 L919 408 1055 623 960 713 600 675 616 472 677 465Z'],
      [wand,512,88,221,168,'M528 147 L571 133 700 113 720 197 648 203 564 178Z'],
      [sky,486,0,292,169,'M505 117 L563 0 772 0 760 111 608 125 523 155Z'],
      [spray,628,45,470,293,'M634 245 L679 191 747 181 767 72 1065 55 1091 266 927 254 851 319 792 282Z'],
      [bridge,737,40,506,477,'M772 336 L774 216 805 54 1139 52 1230 493 998 473 777 411Z'],
      [elbow,533,171,347,381,'M549 419 L538 280 631 187 824 190 865 397 739 526 561 508Z'],
      [arch,260,0,547,328,'M277 238 Q268 188 310 129 Q404 161 418 96 Q436 66 382 0 L785 0 786 275 500 308 325 273Z'],
      [fan,0,0,293,332,'M0 0 H267 Q220 88 260 164 Q254 222 177 262 L94 305 0 308Z'],
      [crown,0,0,568,392,'M0 0 H552 L553 282 474 325 299 348 Q265 374 226 350 Q179 386 131 327 L0 302Z'],
      [near,241,292,236,132,'M266 379 L328 306 451 319 462 395 367 403 273 413Z'],
      [left,0,0,424,629,'M0 0 H392 L398 375 314 445 191 534 133 552 98 578 0 604Z'],
      [fringe,295,650,203,135,'M315 665 L382 681 448 774 332 774Z'],
      [skirt,202,493,384,328,'M229 644 L339 569 482 553 555 688 384 729 314 723Z'],
      [lower,0,623,376,264,'M44 806 L141 706 215 690 342 762 V887 H42Z'],
      [arm,259,210,770,518,'M278 480 L365 229 836 227 1010 511 554 711 372 601Z'],
      [base,0,0,1774,887,null]
    ]
    let painted=false
    const picture=host.querySelector?.('img')
    function loadPaint(){
      if(painted || !picture?.naturalWidth || typeof Path2D==='undefined') return
      const texture=document.createElement('canvas')
      texture.width=1774
      texture.height=887
      const atlas=texture.getContext('2d')
      const edge=document.querySelector('#sakura-edge path')
      atlas.save()
      if(edge) atlas.clip(new Path2D(edge.getAttribute('d')))
      atlas.drawImage(picture,0,0,1774,887)
      atlas.restore()
      atlas.globalCompositeOperation='destination-out'
      for(const [part,x,y,w,h,d] of pieces){
        const tile=document.createElement('canvas')
        tile.width=w
        tile.height=h
        const c=tile.getContext('2d')
        if(d){
          // Overlap by a few texture pixels to keep bark joined while it bends.
          const boundary=new Path2D(d)
          c.translate(-x,-y)
          c.lineWidth=26
          c.lineJoin='round'
          c.fill(boundary)
          c.stroke(boundary)
          c.setTransform(1,0,0,1,0,0)
          c.globalCompositeOperation='source-in'
          c.drawImage(texture,x,y,w,h,0,0,w,h)
          atlas.fill(boundary)
        }else c.drawImage(texture,0,0)
        part.tile=tile
        part.tx=x-part.u/scale
        part.ty=y-part.v/scale
      }
      painted=true
      paint()
      // Preserve the original dimensions for responsive layout and as a
      // static fallback before decoding. Never show a second, still copy.
      picture.style.visibility='hidden'
    }
    function drawWood(c,k){
      for(const f of forks){
        const sx=k*scale*f.reach,sy=k*scale
        c.setTransform(f.cs*sx,f.sn*sx,-f.sn*sy,f.cs*sy,k*f.x,k*(f.y+22.5))
        c.drawImage(f.tile,f.tx,f.ty)
      }
    }
    // Project a joint from its parent's local coordinates. A little turning
    // in depth foreshortens the branch, especially in the hanging sprays.
    function attach(child,p){
      const dx=(child.u-p.u)*p.reach,dy=child.v-p.v
      child.x=p.x+dx*p.cs-dy*p.sn
      child.y=p.y+dx*p.sn+dy*p.cs
    }
    const anchors=[]
    for(const {path} of stems){
      const root=path[0]
      if(root.parent) continue
      const mount=root.u===350?twigs:root.u===280?bridge:root.u===197?droop:
        root.u===121?near:root.u===80?base:root.v===133?left:null
      if(mount) anchors.push({root,mount})
    }
    function flexWood(dt){
      for(const f of forks){
        const p=f.parent,w=f.stiffness
        if(p) attach(f,p)
        breezeAt(f)
        const direct=f.wind*f.nx+f.lift*f.ny
        const lever=f===base ? .92 : f===left ? -.36 : .028*sin(f.zone)
        const pressure=f.flex*(direct-lever*f.wind)
        const target=(p ? p.a : 0)+pressure
        f.velocity+=dt*w*(w*(target-f.a)-2*f.damping*f.velocity)
        f.a+=dt*f.velocity
        const twist=f.flex*f.depth*(f.wind+.3*f.lift)
        f.roll+=dt*w*(w*(twist-f.pitch)-1.2*f.roll)
        f.pitch+=dt*f.roll
        f.reach=cos(.32*f.depth+f.pitch)/cos(.32*f.depth)
        f.cs=cos(f.a)
        f.sn=sin(f.a)
      }
      for(const {root,mount} of anchors){
        attach(root,mount)
        root.a=mount.a
      }
    }

    // The gust rolls across the crown. Hanging sprays stream sideways, upright
    // shoots yield in the other direction, and the eddies trail the main front.
    const blooms=clusters.flat()
    // Release from both the original blossoms and the additional sprays.
    function flowerOn(mount,x,y){
      const u=x*scale,v=y*scale
      return {mount,u,v,x:u,y:v,vx:0,vy:0,size:25,node:mount}
    }
    const paintedFlowers=[
      flowerOn(arch,435,163),flowerOn(elbow,613,356),flowerOn(elbow,741,349),
      flowerOn(bridge,971,299),flowerOn(bell,812,560),flowerOn(endBell,847,726),
      flowerOn(stemlet,920,466),flowerOn(upright,1186,154),flowerOn(twigs,1356,235),
      flowerOn(spray,989,199),flowerOn(trailing,1311,374),flowerOn(bud,1576,234)
    ]
    const exposed=blooms.filter(f=>f.node.u>115 && f.node.v>16 && f.node.v<262 && f.node.width<3.8)
    function pulse(t,rise,fall){
      if(t<=0 || t>=rise+fall) return 0
      const x=t<rise?t/rise:1-(t-rise)/fall
      return x*x*(3-2*x)
    }
    // A slow change of pressure travels out along the branch. Neighbouring
    // sprays share that motion, with a smaller, faster response at their tips.
    let widthScale=1,airflow=0,windScale=1
    function breezeAt(n){
      const air=time-n.delay*3.6
      const local=1.87*air-.45*n.zone
      let wind=airflow*(.018*sin(.96*air+.5)+.006*cos(local)+.002*sin(2.76*time+n.phase))
      let lift=airflow*(.009*sin(1.11*air-.76)+.004*sin(local+.6)+.0016*cos(2.47*time+n.phase))
      for(const g of gusts){
        const s=time-g.start-n.delay
        if(s<=0) continue
        const phase=n.zone+g.phase
        const length=.97+.21*sin(phase)+.08*cos(n.phase)
        const t=s/length
        const front=pulse(t,.235,.54)
        const wake=pulse(t-.35,.33,.69)
        const swirl=sin(phase-6*t)
        const pressure=g.power*(.9+.20*cos(phase+3*t))
        wind+=pressure*(front*(.144+.038*swirl)+wake*(.023+.031*swirl))
        lift+=pressure*(front*(-.043+.059*swirl)+wake*(.014+.03*cos(phase-8*t)))
      }
      n.wind=wind
      n.lift=lift
    }
    // Integrate absolute changes in tangent, not the sum of every hinge angle.
    // A fork shares its parent's moving endpoint but only part of its rotation.
    function bend(n,dt){
      const p=n.parent,omega=n.stiffness
      breezeAt(n)
      const drag=n.flex*(n.wind*n.nx+n.lift*n.ny)
      const target=.76*p.a+drag
      n.velocity+=dt*omega*(omega*(target-n.a)-2*n.damping*n.velocity)
      n.a+=dt*n.velocity
      const cs=cos(n.a),sn=sin(n.a)
      n.x=p.x+n.dx*cs-n.dy*sn
      n.y=p.y+n.dx*sn+n.dy*cs
    }
    // A short stem follows the wood with inertia. The forward-facing blossom
    // on each spray flexes again on its own stalk. Both oscillators keep their
    // velocity across language switches.
    function sway(f,dt){
      const {node:n,speed,stem,phase}=f
      const target=n.a+n.wind*(1.27+.37*sin(phase))-.062*n.velocity
      f.spin+=dt*speed*(speed*(target-f.sway)-1.1*f.spin)
      f.sway+=dt*f.spin
      const freq=18+4*cos(phase)
      const tilt=n.wind*(.9+.56*cos(phase))-.076*f.spin+.018*sin(phase+3.7*time)
      f.rate+=dt*freq*(freq*(tilt-f.tilt)-.91*f.rate)
      f.tilt+=dt*f.rate
      f.turn=f.angle+f.sway+.06*sin(phase)*f.tilt
      const x=n.x+stem*sin(f.sway-n.a),y=n.y+stem*(cos(f.sway-n.a)-1+n.lift)
      f.vx=(x-f.x)/dt
      f.vy=(y-f.y)/dt
      f.x=x
      f.y=y
    }
    // The bright blossom has its own painted layer. Use that exact point for
    // takeoff, even on a bent twig. Once detached a petal never tracks it again.
    function calyx(f){
      if(f.mount) return f
      const u=f.tile.bud ? 6/168 : 0,v=f.tile.bud ? -17/168 : 0
      const x=f.size*u+f.stem*sin(f.tilt)
      const y=f.offset+f.size*v+f.stem*(1-cos(f.tilt))
      return {x:f.x+x*cos(f.turn)-y*sin(f.turn),y:f.y+x*sin(f.turn)+y*cos(f.turn)}
    }

    // Quiet air stays inside the existing foreground canvas. Pick only flowers
    // at the outside edge of a spray, where a petal can clear the foliage.
    const petals=[]
    const edges=[
      blooms.filter(f=>f.node.u>=325 && f.node.u<455 && f.node.v>125),
      blooms.filter(f=>f.node.u>=124 && f.node.v>278),
      blooms.filter(f=>f.node.u>=238 && f.node.u<325 && f.node.v>=194 && f.node.v<278),
      blooms.filter(f=>f.node.u>=350 && f.node.u<455 && f.node.v<=125)
    ]
    // Keep this stream independent of the burst on a language change.
    let driftSeed=97,nextPetal=0,edgeIndex=0
    function driftRand(){
      driftSeed=Math.imul(48271,driftSeed)>>>0
      return driftSeed/4294967296
    }
    function releasePetal(start){
      const edge=edges[edgeIndex]
      edgeIndex=(edgeIndex+1+(driftRand()<.33?1:0))%edges.length
      const flower=edge[Math.floor(driftRand()*edge.length)]
      const {x,y}=calyx(flower)
      const depth=driftRand()
      petals.push({start,x,y,vx:flower.vx,vy:flower.vy,depth,
        life:5.2+1.4*driftRand()-.55*depth,
        travel:min(552-x,151+85*driftRand()),dip:14+19*driftRand(),rise:min(y*.36,18+17*driftRand()),
        phase:TAU*driftRand(),turn:(driftRand()<.5?-1:1)*(2.8+2.1*driftRand()),
        tile:loose[Math.floor(driftRand()*loose.length)]})
    }
    function drift(){
      if(!nextPetal){
        // The first frame already has a pair at different stages of flight.
        releasePetal(-3.6)
        releasePetal(-1.5)
        nextPetal=.65
      }
      for(let i=petals.length-1;i>=0;i--){
        const p=petals[i]
        if(time-p.start>=p.life) petals.splice(i,1)
      }
      if(time>=nextPetal && !gusts.length){
        releasePetal(time)
        nextPetal=time+1.54+driftRand()*.91
      }
    }
    const ease=t=>(t=max(0,min(1,t)),t*t*(3-2*t))
    function drawPetals(c,k){
      c.save()
      c.setTransform(k,0,0,k,0,k*22.5)
      // Protect the folded edge from disappearing into a single pixel on phones.
      const edgeOn=.09+.16*ease((.56-widthScale)/.30)
      for(const p of petals){
        const age=time-p.start,t=age/p.life
        // Match the flower velocity on release, then catch the wind. The
        // slight dip and the last upward curl both die away before the edge.
        const carry=.22*(1-exp(-age/.22))
        const u=(t-.075*(1-exp(-t/.075)))/.925
        const sway=sin(PI*u),phase=p.phase+u*TAU*(1.06+.57*p.depth)
        const x=p.x+p.vx*carry+p.travel*(u+.077*sway)+sway*9*sin(phase)
        const y=p.y+p.vy*carry+sway*(p.dip+10*cos(phase))-p.rise*u*u
        const span=max((7.3+1.5*p.depth)/widthScale,10.2+7.4*p.depth)
        const fold=Math.sqrt(edgeOn+(1-edgeOn)*cos(phase+.7)**2)
        c.save()
        c.translate(x,y)
        c.rotate(p.phase+p.turn*u+.59*sin(phase))
        c.globalAlpha=(.7+.21*p.depth)*ease(time/.56)*ease(t/.13)*ease((1-t)/.29)
        c.drawImage(p.tile,-.4*span*fold,-.5*span,.8*span*fold,span)
        c.restore()
      }
      c.restore()
    }
    function step(dt){
      time+=dt
      const strength=.80+.17*sin(.51*time+.4)+.10*cos(.33*time)
      airflow=ease(time/1.15)*strength*windScale
      flexWood(dt)
      for(const {path} of stems) for(let i=1;i<path.length;i++) bend(path[i],dt)
      for(const f of blooms) sway(f,dt)
      for(const f of paintedFlowers){
        const {x,y}=f
        attach(f,f.mount)
        f.vx=(f.x-x)/dt
        f.vy=(f.y-y)/dt
      }
      drift()
      for(const g of gusts){
        while(g.next<g.queue.length){
          const p=g.queue[g.next]
          if(time-g.start<p.delay) break
          const f=p.flower,at=calyx(f)
          p.origin={x:at.x+p.dx,y:at.y+p.dy,vx:f.vx,vy:f.vy}
          g.next++
        }
      }
      while(gusts.length && time-gusts[0].start>2) gusts.shift()
    }

    function gust(now){
      if(!running || !visible) return []
      advance(now)
      const g={start:time,phase:rand()*TAU,power:gusts.some(old=>time-old.start<.84) ? .71 : .97+rand()*.12,next:0}
      // Short, uneven groups leave a few neighbouring flowers at a time.
      // Hold until the wind reaches the flower and its stem has begun to flex.
      const release=[]
      const start=Math.floor(rand()*exposed.length)
      for(let i=0;i<26;i++){
        const lead=painted && i===0
        const flower=lead ? paintedFlowers[1] : painted && i%3===1
          ? paintedFlowers[(start+Math.floor(i/3)*5)%paintedFlowers.length]
          : exposed[(start+Math.floor(i*exposed.length/26))%exposed.length]
        const delay=flower.node.delay+.116+(lead ? .018 : .207)*rand()**1.6
        for(let j=0;j<3;j++){
          const a=rand()*TAU,r=rand()*min(flower.size*.13,5)
          release.push({flower,delay:delay+j*.041*rand(),dx:r*cos(a),dy:r*sin(a),origin:null})
        }
      }
      g.queue=release.slice().sort((a,b)=>a.delay-b.delay)
      gusts.push(g)
      return release
    }

    function paint(){
      for(const [index,c] of layers.entries()){
        const k=c.canvas.width/580
        c.setTransform(k,0,0,k,0,k*22.5)
        c.clearRect(0,-23,581,470)
        c.lineCap='round'
        c.globalAlpha=index===0?.86:1
        for(const {path,layer} of stems){
          if(layer!==index) continue
          for(let i=1;i<path.length;i++){
            const n=path[i],p=n.parent
            const prev=path[i-2]||p,next=path[i+1]||n
            // Shared tangents let the silhouette curve through each joint.
            const ax=p.x+(n.x-prev.x)/6,ay=p.y+(n.y-prev.y)/6
            const bx=n.x-(next.x-p.x)/6,by=n.y-(next.y-p.y)/6
            c.beginPath()
            c.moveTo(p.x,p.y)
            c.bezierCurveTo(ax,ay,bx,by,n.x,n.y)
            c.lineWidth=n.width*1.13
            c.strokeStyle=index?'#774257':'#80546b'
            c.stroke()
            const rim=n.width*.34
            c.beginPath()
            c.moveTo(p.x,p.y-rim)
            c.bezierCurveTo(ax,ay-rim,bx,by-rim,n.x,n.y-rim)
            c.strokeStyle='#f0b695ab'
            c.lineWidth=n.width*.27
            c.stroke()
          }
        }
        for(const f of clusters[index]){
          const {turn,x,y,tile,size,offset,tilt}=f
          if(tile.bud){
            const dx=cos(turn)*k,dy=sin(turn)*k
            c.setTransform(dx,dy,-dy,dx,k*x,k*(y+22.5))
            c.drawImage(tile,-size/2,-size/2+offset,size,size)
          }
          const point=calyx(f)
          const dx=cos(turn+tilt)*k,dy=sin(turn+tilt)*k
          c.setTransform(dx,dy,-dy,dx,k*point.x,k*(point.y+22.5))
          const r=tile.bud ? size*48/168 : size/2
          c.drawImage(tile.bud||tile,-r,-r,r*2,r*2)
        }
        if(index===0 && painted){
          c.globalAlpha=1
          drawWood(c,k)
        }
        if(index===1) drawPetals(c,k)
      }
    }
    function resize(){
      const width=layers[0].canvas.getBoundingClientRect().width
      if(width<1) return
      widthScale=width/580
      // Keep the movement readable on phones without amplifying the language gust.
      windScale=min(1.36,max(.77,Math.sqrt(.84/widthScale)))
      const ratio=min(2,window.devicePixelRatio||1)
      for(const c of layers){
        c.canvas.width=Math.ceil(width*ratio)
        c.canvas.height=Math.ceil(c.canvas.width*465/580)
      }
      paint()
    }
    function advance(now){
      if(last===null) last=now
      if(now<=last) return
      const dt=min(.25,(now-last)/1000)
      last=now
      const steps=Math.ceil(dt*120)
      for(let i=0;i<steps;i++) step(dt/steps)
    }
    function animate(now){
      if(!running || !visible) return
      // Keep every display refresh during takeoff, including 120 Hz panels.
      if(last===null || gusts.length || now-last>=32){
        advance(now)
        paint()
      }
      frame=requestAnimationFrame(animate)
    }
    function schedule(){
      cancelAnimationFrame(frame)
      last=null
      if(running && visible) frame=requestAnimationFrame(animate)
    }
    if(window.ResizeObserver) new ResizeObserver(resize).observe(host)
    else window.addEventListener('resize',resize)
    if(window.IntersectionObserver) {
      new IntersectionObserver(([entry])=>{
        visible=entry.isIntersecting
        schedule()
      },{rootMargin:'64px'}).observe(host)
    }
    resize()
    if(picture?.complete) loadPaint()
    else picture?.addEventListener('load',loadPaint,{once:true})
    return {
      setRunning(value){
        if(running===value) return
        running=value
        schedule()
      },
      gust,
      settle(){
        gusts.length=0
      }
    }
  }
})()

