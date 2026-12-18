/* 花灯卷 · 画中风物。透明画布只画前景，运行状态由主页统一控制。 */
;(() => {
  'use strict'
  const { PI, cos, sin, exp, abs, min, max, sqrt } = Math
  const TAU = 2 * PI
  const frac = x => x - Math.floor(x)
  const smooth = x => (x = max(0, min(1, x)), x * x * (3 - 2 * x))
  const fade = u => smooth(u * 9) * smooth((1 - u) * 6)

  // 只生成一次的笔触。局部坐标是 -1 到 1，保留纸灯和花瓣的半透明边缘。
  function stamp(draw) {
    const tile = document.createElement('canvas')
    tile.width = tile.height = 96
    const c = tile.getContext('2d')
    c.translate(48, 48)
    c.scale(48, 48)
    c.lineJoin = c.lineCap = 'round'
    draw(c)
    return tile
  }

  function glow(c, color, inner = '#fff6ab') {
    const gradient = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    gradient.addColorStop(0, inner)
    gradient.addColorStop(.26, color + 'a0')
    gradient.addColorStop(.63, color + '33')
    gradient.addColorStop(1, color + '00')
    c.fillStyle = gradient
    c.fillRect(-1, -1, 2, 2)
  }

  function petal(shadow, color, rim) {
    return stamp(c => {
      const g = c.createLinearGradient(-.6, .5, .35, -.44)
      g.addColorStop(0, shadow)
      g.addColorStop(.66, color)
      g.addColorStop(1, rim)
      c.fillStyle = g
      c.beginPath()
      c.moveTo(-.91, .22)
      c.bezierCurveTo(-.37, -.6, .57, -.85, .78, -.3)
      c.lineTo(.57, -.16)
      c.bezierCurveTo(1.45, .18, .04, .88, -.91, .22)
      c.fill()
      c.strokeStyle = rim
      c.lineWidth = .034
      c.beginPath()
      c.moveTo(-.79, .19)
      c.quadraticCurveTo(-.18, .03, .33, -.11)
      c.stroke()
    })
  }

  function glint(light, core) {
    return stamp(c => {
      glow(c, light, core)
      c.fillStyle = core
      c.beginPath()
      c.moveTo(0, -.68)
      c.quadraticCurveTo(.045, -.06, .44, 0)
      c.quadraticCurveTo(.045, .06, 0, .68)
      c.quadraticCurveTo(-.045, .06, -.44, 0)
      c.quadraticCurveTo(-.045, -.06, 0, -.68)
      c.fill()
    })
  }

  function brushes() {
    return {
      red: petal('#9e243d', '#f4402e', '#ffbc68'),
      pink: petal('#d25255', '#ff9a8f', '#ffefd7'),
      blossom: petal('#dc6288', '#ffadc7', '#fff3f7'),
      rose: petal('#ba447b', '#fa90ad', '#ffe5eb'),
      pale: petal('#ed87aa', '#ffd2e3', '#fffdf9'),
      dust: stamp(c => glow(c, '#ffce63', '#fffddd')),
      silver: glint('#79bdff', '#f4fdff'),
      meteor: stamp(c => {
        const g = c.createLinearGradient(-1, 0, 1, 0)
        g.addColorStop(0, '#80a8ff00')
        g.addColorStop(.68, '#88ddffa6')
        g.addColorStop(1, '#f7ffff')
        c.fillStyle = g
        c.beginPath()
        c.moveTo(-1, 0)
        c.lineTo(1, -1)
        c.lineTo(1, 1)
        c.fill()
      }),
      paper: ['#ffc92d', '#ed3931', '#13897c'].map(color => stamp(c => {
        c.fillStyle = color
        c.beginPath()
        c.moveTo(-.89, -.27)
        c.lineTo(.69, -.39)
        c.lineTo(.87, .21)
        c.lineTo(-.72, .39)
        c.fill()
        c.fillStyle = '#fff9c49e'
        c.beginPath()
        c.moveTo(-.25, -.32)
        c.lineTo(.69, -.39)
        c.lineTo(.35, .27)
        c.fill()
      })),
      halo: stamp(c => glow(c, '#ff7e23', '#ffe296b0')),
      glint: glint('#ffa133', '#fffbce'),
      flake: stamp(c => {
        glow(c, '#fffffe', '#ffffff')
        c.strokeStyle = '#f4fdff'
        c.lineWidth = .081
        c.beginPath()
        for (let i = 0; i < 6; ++i) {
          c.rotate(PI / 3)
          c.moveTo(0, 0)
          c.lineTo(.74, 0)
          c.moveTo(.61, -.17)
          c.lineTo(.44, 0)
          c.lineTo(.61, .17)
        }
        c.stroke()
      }),
      lantern: stamp(c => {
        glow(c, '#ff7521')
        const paper = c.createLinearGradient(0, -.53, 0, .45)
        paper.addColorStop(0, '#ec4c1e')
        paper.addColorStop(.48, '#ff8925')
        paper.addColorStop(.89, '#ffe383')
        paper.addColorStop(1, '#fffed1')
        c.fillStyle = paper
        c.strokeStyle = '#a73522'
        c.lineWidth = .023
        c.beginPath()
        c.moveTo(-.22, .41)
        c.quadraticCurveTo(-.42, -.33, -.31, -.5)
        c.quadraticCurveTo(0, -.63, .31, -.5)
        c.quadraticCurveTo(.42, -.33, .22, .41)
        c.quadraticCurveTo(0, .51, -.22, .41)
        c.fill()
        c.stroke()
        c.strokeStyle = '#ffefaf9c'
        c.beginPath()
        for (const sign of [-1, 1]) {
          c.moveTo(.1 * sign, .41)
          c.quadraticCurveTo(.23 * sign, -.38, .15 * sign, -.54)
        }
        c.stroke()
        c.fillStyle = '#fff6bb'
        c.beginPath()
        c.ellipse(0, .4, .195, .044, 0, 0, TAU)
        c.fill()
      }),
      ember: stamp(c => {
        glow(c, '#ff7523')
        c.fillStyle = '#ff9427'
        c.beginPath()
        c.moveTo(.46, -.82)
        c.bezierCurveTo(.15, -.42, .59, .22, .07, .37)
        c.bezierCurveTo(-.48, .54, -.62, -.25, .46, -.82)
        c.fill()
        c.fillStyle = '#fff4ac'
        c.beginPath()
        c.moveTo(.16, -.29)
        c.bezierCurveTo(.47, .62, -.57, .34, .16, -.29)
        c.fill()
      })
    }
  }

  window.createAtmosphere = function createAtmosphere(canvas) {
    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return { setScene() {}, setRunning() {}, destroy() {} }
    const b = brushes()
    let width, height, unit, density, ratio
    let time = 0, frame = 0, last = null, running = false, disposed = false
    let scene = '', outgoing = '', start = 0, opacity = 1

    // 低差异序列保证窄屏也有疏密错落的远、中、近景。每帧只计算轨迹。
    const particles = Array.from({length: 80}, (_, n) => ({
      x: frac(.37 + n * .618033989),
      z: frac(.15 + n * .41421356),
      t: frac(.54 + n * .75487767),
      a: TAU * frac(.3 + n * .32471795),
      v: frac(.8 + n * .27182818)
    }))

    function dab(brush, x, y, size, alpha, angle = 0, tilt = 1) {
      if (alpha < .01 || x < -size || x > width + size || y < -size || y > height + size) return
      const r = size * ratio * .5, ax = r * cos(angle), ay = r * sin(angle)
      ctx.setTransform(ax, ay, -ay * tilt, ax * tilt, ratio * x, ratio * y)
      ctx.globalAlpha = min(1, alpha * opacity)
      ctx.drawImage(brush, -1, -1, 2, 2)
    }

    // 人物区域减淡前景，画卷两端保留较亮的笔触。
    function margin(x, y) {
      const edge = smooth((abs(x / width - .5) - .14) / .24)
      return .19 + .81 * max(edge, smooth((y / height - .63) / .25))
    }

    function wind(tone) {
      const snow = tone === 'snow', sakura = tone === 'spring'
      const count = Math.round(density * (snow ? 62 : tone === 'coral' ? 8 : 24))
      const breeze = sin(time * .6) * unit * 13
      for (let i = 0; i < count; ++i) {
        const p = particles[i], z = .32 + .68 * p.z
        const cycle = p.t + time / ((snow ? 13 : sakura ? 11 : 9) - 4 * z + 2 * p.v)
        const u = frac(cycle), phase = p.a + time * (1.5 + .9 * z)
        const left = frac(p.x + Math.floor(cycle) * .382)
        const travel = height * (sakura ? .9 : snow ? .24 : .64)
        const x = frac(left + ((u - .5) * travel + z * (breeze + unit * 20 * sin(phase))) / (width + 52)) * (width + 52) - 26
        const drift = sakura ? (frac(p.x*7.31+p.v)*.8+.28-u*.36) : u
        const y = drift * (height + 52) - 26 + z * unit * (snow ? 3 : sakura ? 7 : 13) * cos(phase)
        const a = (.42 + .56 * z) * margin(x, y) * fade(u)
        if (snow) {
          dab(b.flake, x, y, (2 + 11 * z * z) * unit, a, .31 * phase)
          continue
        }
        if (tone === 'coral') {
          const gold = i % 2 === 0
          dab(b.paper[gold ? 0 : (i % 5 ? 1 : 2)], x, y, (4 + 10 * z * z) * unit, .72 * a,
            1.09 * phase + .41 * sin(phase), .13 + .87 * abs(cos(1.53 * phase)))
          if (gold) dab(b.glint, x, y, 16 * unit, .72 * a * Math.pow(abs(cos(1.53 * phase)), 10))
          continue
        }
        const brush = sakura ? (i % 3 ? b.blossom : b.pale) : (i % 3 ? b.red : b.pink)
        const turn = .35 * sin(phase) + .54 * phase
        dab(brush, x, y, (4 + (sakura ? 16 : 19) * z * z) * unit, a, turn,
          .21 + .79 * abs(sin(.8 * phase + p.a)))
      }
    }

    function sunbeams() {
      // 细尘随室内气流缓缓起伏，只在经过透光区时短暂泛金。
      for (let i = 0; i < 39 * density; ++i) {
        const p = particles[i], phase = time * (.47 + p.z * .6) + p.a
        const u = frac(p.t + time / (18 + p.v * 13))
        const x = p.x * width + unit * (sin(phase) * 12 + 57 * (u - .5))
        const y = (1 - u) * height + unit * 11 * cos(.73 * phase)
        const ray = .5 + .5 * cos(17 * (x - .43 * y) / width - .48 * time)
        const a = fade(u) * margin(x, y) * (.18 + .56 * ray * ray)
        const size = unit * (4 + 8 * p.z * p.z)
        dab(b.dust, x, y, size, a)
        if (i % 3 !== 0) dab(b.dust, x, y, .41 * size, a * .89)
      }
    }

    function nightSky() {
      // 银蓝星芒和流星都留在左上方的夜空里。
      for (let i = 0; i < 30 * density; ++i) {
        const p = particles[i]
        const x = width * (.012 + .34 * p.x)
        const y = height * (.035 + (.61 - .32 * p.x) * p.t)
        const pulse = .5 + .5 * sin(time * (1.2 + p.v * 1.8) + p.a)
        const size = unit * (4 + p.z * (i % 4 ? 8 : 16)) * (.79 + .3 * pulse)
        dab(b.silver, x, y, size, .12 + .73 * pulse * pulse, .09 * sin(time + p.a))
      }
      // 两条短轨迹错开出现，尾迹随星体熄灭而收缩。
      for (let j = 0; j < 2; ++j) {
        const age = (time + (j ? 4.9 : .28)) % 10.2
        const u = age / (j ? 1.28 : 1.06)
        if (u >= 1) continue
        const x0 = width * (j ? .24 : .334)
        const y0 = height * (j ? .14 : .05)
        const dx = -x0 * .82, dy = min(-dx * .54, height * .32)
        const x = x0 + u * dx, y = y0 + u * dy
        const a = smooth(u * 5) * smooth((1 - u) * 2.2)
        const fraction = .29 * min(u * 3.4, 1) * (.69 + .31 * a)
        const length = Math.hypot(dx, dy) * fraction
        if (length < 1) continue
        const angle = Math.atan2(dy, dx)
        dab(b.meteor, x - dx * fraction * .5, y - dy * fraction * .5,
          length, .86 * a, angle, unit * 1.65 / length)
        dab(b.silver, x, y, 18 * unit, a, -.12)
      }
    }

    function lanterns(tone) {
      const paper = tone === 'indigo', market = tone === 'coral', fish = tone === 'jade'
      const count = Math.round((paper ? 9 : market ? 18 : 32) * density)
      for (let i = 0; i < count; ++i) {
        const p = particles[i], z = .25 + .75 * p.z
        const cycle = p.t + time / ((paper ? 17 : fish ? 12 : market ? 19 : 10) * (1.35 - .52 * z))
        const u = frac(cycle), offset = frac(p.x + Math.floor(cycle) * .382)
        const phase = time * (1 + p.v) + p.a
        const pulse = .87 + .13 * sin(phase * 3)
        if (fish) {
          // 小灯顺着鱼灯游动的方向走，金线在水波形轨道上逐渐收尖。
          const x = width * (1 - u)
          const y = height * (.09 + .76 * offset) + 29 * unit * sin(5 * u + p.a)
          const a = fade(u) * margin(x, y) * pulse * (.3 + .7 * z)
          const theta = Math.atan2(-145 * unit * cos(5 * u + p.a), width)
          if (i % 3 === 1) {
            const length = unit * (20 + z * 32)
            for (let j = 1; j < 5; ++j) {
              const d = .17 * length * j
              dab(b.halo, x + d * cos(theta), y + d * sin(theta), length * .46,
                a * (.83 - .16 * j), theta, .15)
            }
          }
          dab(b.glint, x, y, unit * (6 + 18 * z * z), a, -.24 + .24 * sin(phase))
          continue
        }
        const drift = (paper ? 25 : market ? 42 : 116) * (u - .5)
        const x = (width + 68) * offset - 34 + unit * (drift + (paper ? 7 : 18) * sin(phase) * z)
        const y = height * (1 - u) + unit * (paper ? 2 : 6) * sin(phase * .7)
        const a = fade(u) * margin(x, y) * (.36 + .59 * z)
        const size = unit * (8 + 34 * z * z)
        if (market) {
          dab(b.halo, x, y, size, .63 * a * pulse)
          dab(b.dust, x, y, size * .46, a * pulse)
        } else if (paper && i % 3 !== 0) {
          dab(b.lantern, x, y, size * 1.36, a, .13 * sin(.65 * phase))
          dab(b.halo, x, y + .2 * size, size * 1.48, a * (.34 + .17 * sin(phase * 4)))
        } else if (!paper && i % 3 === 1) {
          dab(b.ember, x, y, size * .94, a * pulse, .22 + .48 * cos(phase))
        } else {
          dab(b.glint, x, y, size * .51, a * pulse, p.a, .62 + .38 * pulse)
        }
      }
    }

    // 炽热的火星有空气阻力，先散开再受重力下坠。用相邻时刻的位移画出光迹。
    function trail(x, y, dx, dy, thickness, alpha, rose) {
      if (alpha < .015 || x < -32 || x > width + 32 || y < -32 || y > height + 32) return
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(x - dx, y - dy)
      ctx.lineTo(x, y)
      ctx.lineWidth = thickness * 2.2
      ctx.strokeStyle = rose ? '#ff775f' : '#ff9b31'
      ctx.globalAlpha = .36 * alpha * opacity
      ctx.stroke()
      ctx.lineWidth = thickness
      ctx.strokeStyle = rose ? '#ffb986' : '#fff2af'
      ctx.globalAlpha = alpha * opacity
      ctx.stroke()
      dab(b.halo, x, y, thickness * 8, alpha)
    }

    function fireworks() {
      // 给两侧的烟火错开节拍，空档只留星芒。
      for (let i = 0; i < 18 * density; ++i) {
        const p = particles[i]
        const x = width * p.x, y = height * p.t
        dab(b.glint, x, y, (p.z * 12 + 6) * unit, margin(x, y) * (.48 + .45 * sin(time * (2 + p.v) + p.a)), .15)
      }
      for (let k = 0; k < 3; ++k) {
        const t = time + [.48, 3.55, 1.91][k]
        const period = 5.25 + .17 * k
        const age = t % period
        if (age > 1.58) continue
        const next = Math.floor(t / period)
        const ox = width * ([.132, .901, .055][k] + .027 * sin(next * 3.8 + k))
        const oy = height * ([.24, .38, .58][k] + .051 * sin(next * 4))
        const radius = min(width * .14, height * .31) * (k === 0 ? 1 : .74)
        dab(b.halo, ox, oy, radius * 1.38, .64 * (1 - smooth(age * 2.4)))
        for (let j = 0; j < 36; ++j) {
          const p = particles[j], a = j * 2.4 + next
          const span = radius * (.32 + .72 * p.v)
          const drag = exp(-2.65 * age)
          const x = ox + span * (1 - drag) * cos(a)
          const y = oy + span * (1 - drag) * sin(a) + radius * .28 * age * age
          const dx = span * drag * cos(a) * .32
          const dy = span * drag * sin(a) * .32 + radius * .068 * age
          const alpha = (1 - smooth((age - .48 - .44 * p.t) * 1.65)) * (.83 + .17 * cos(age * 16 + p.a))
          trail(x, y, dx, dy, (.73 + .94 * p.z) * unit, alpha, j % 4 === 0)
        }
      }
    }

    function sparks() {
      // 取景与 scene-5 的 object-fit: cover、focus、narrow 同步。
      const iw = max(width, height * (1517 / 853)), ih = max(height, width * (853 / 1517))
      const mobile = width <= 580
      const ox = iw * .61 - (iw - width) * (mobile ? .48 : .5)
      const oy = ih * .325 - (ih - height) * (mobile ? .33 : .19)
      const radius = min(iw * .26, height * .79)
      const pulse = .5 + .5 * cos(3.8 * time)
      dab(b.halo, ox, oy, unit * (92 + 38 * pulse), .55)
      dab(b.glint, ox, oy, unit * (34 + 38 * pulse), .94, .3)
      for (let j = 0; j < 65 * max(.76, density); ++j) {
        const p = particles[j]
        const cycle = time / (1.13 + p.t * .69) + p.v
        const age = frac(cycle)
        const angle = -.12 + 2.54 * p.x + .08 * cos(Math.floor(cycle) * 3 + p.a)
        const distance = (.39 + .89 * p.z) * radius
        const drag = exp(-2.12 * age)
        const x = ox + distance * (1 - drag) * cos(angle)
        const y = oy - distance * (1 - drag) * sin(angle) + age * age * radius * .84
        const dx = distance * drag * cos(angle) * .078
        const dy = -distance * drag * sin(angle) * .078 + radius * age * .062
        const alpha = (1 - smooth((age - .38) * 1.62)) * (.84 + .15 * sin(13 * age + p.a))
        trail(x, y, dx, dy, (.86 + 1.01 * p.t) * unit, alpha, j % 4 === 0)
      }
    }

    function layer(tone, alpha) {
      if (!tone || alpha < .001) return
      opacity = alpha
      switch (tone) {
        case 'apricot': case 'spring': case 'snow': wind(tone); break
        case 'coral': wind(tone); lanterns(tone); break
        case 'classroom': sunbeams(); break
        case 'stars': nightSky(); break
        case 'indigo': fireworks(); lanterns(tone); break
        case 'spark': sparks(); break
        default: lanterns(tone)
      }
    }

    function render() {
      if (disposed || !width || !height) return
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      const mix = outgoing ? smooth((time - start) / 1.05) : 1
      if (mix === 1) outgoing = ''
      layer(outgoing, 1 - mix)
      layer(scene, mix)
    }

    function resize() {
      if (disposed) return
      const rect = canvas.getBoundingClientRect()
      width = rect.width
      height = rect.height
      if (!width || !height) return
      ratio = min(window.devicePixelRatio || 1, 2, sqrt(1650000 / (width * height)))
      const w = Math.round(width * ratio), h = Math.round(height * ratio)
      if (canvas.width !== w) canvas.width = w
      if (canvas.height !== h) canvas.height = h
      unit = min(1.42, max(.76, height / 345))
      density = min(1.2, max(.54, sqrt((width * height) / 395000)))
      render()
    }

    // A detached blossom keeps its own release point and the velocity of its stem.
    function blow(c, w, h, src, age, dark, release, strength = 1) {
      const count = min(release.length, Math.round(29 + w / 35))
      const unit = min(1.15,max(.70,w / 1140)), d = src.size
      c.save()
      for(let i = 0; i < count; ++i) {
        const p = particles[i], depth = p.z
        const {origin,delay} = release[i]
        if(!origin) continue
        const elapsed = age/1000-delay
        const t = elapsed/(2.32-.56*depth-.32*p.v)
        if(t <= 0 || t >= 1) continue
        // Ease into the moving air. The first derivative at release is the
        // flower velocity, with no instantaneous jump to cruising speed.
        const carry = .105*(1-exp(-elapsed/.105))
        const x0 = src.left + src.width*(origin.x + origin.vx*carry)/500
        const y0 = src.top + src.height*(origin.y + origin.vy*carry)/250
        const u = (t-.092*(1-exp(-t/.092)))/.908
        const wind = u + .13*sin(PI*u)
        const spread = sin(PI*u)
        const phase = p.a + TAU*(1.1 + p.v*.7)*t
        const x = x0 + wind*(w - x0)*(.53 + .53*p.x + .17*depth) + min(16,w*.021)*spread*sin(phase)
        const reach = min(126, max(52, w*.088))
        const curl = (i%3 ? .24+.39*p.v : -.44-.50*p.v)*spread
        const rise = (.30+.21*p.t)*u + (.45+.49*p.v)*u*u
        const flutter = (.16*cos(phase) + .044*sin(2*phase))*spread*(1-.75*u)
        const y = y0 - reach*(rise + curl + flutter)
        if(x > w+35 || y > h+30 || y < -30) continue
        // Keep the face and the text legible as the petals pass.
        const center = abs(x-w*.5), dy = y-src.center
        const face = smooth((Math.hypot(center,dy)/d - .39)*4.9)
        const type = smooth((dy/d-.45)*4)*smooth((min(295,w*.50)-center)/70)
        const picture = smooth((-dy/d-.7)*1.25)*smooth((.37-center/w)*7)
        const alpha = strength*smooth(12*elapsed)*smooth(3.5*(1-t))*(.04+.96*face)*(1-.85*type)*(1-.65*picture)
        if(alpha < .015) continue
        const spark = i%8===0
        const tile = spark ? (dark ? b.silver : b.glint) : i%3===1 ? (dark ? b.pale : b.rose) : b.blossom
        const turn = p.a + t*(5 + 5*p.x)*(i%2 ? 1 : -1) + .74*sin(phase)
        const fold = spark ? 1 : sqrt(.052 + .948*cos(phase*1.21)**2)
        const unfold = smooth(elapsed/(.28+.14*depth))
        const r = unit * (spark ? 3+6*depth : (3.1 + 15.8*depth*depth)*(.24+.76*unfold))
        c.save()
        c.translate(x, y)
        c.rotate(turn)
        c.scale(1,fold)
        c.globalAlpha = alpha*(spark ? .52+.39*sin(phase) : .64+.31*depth)
        c.drawImage(tile,-r,-r,r*2,r*2)
        c.restore()
      }
      c.restore()
    }

    function tick(now) {
      if (!running || disposed) return
      if (last === null) last = now
      if (now - last >= 15) {
        time += min(.05, (now - last) / 1000)
        last = now
        render()
      }
      frame = requestAnimationFrame(tick)
    }

    function setScene(tone, immediate = false) {
      if (disposed || (!immediate && scene === tone)) return
      // 正在淡入时反向切换，沿原来的透明度退回去。
      if (!immediate && running && outgoing && tone === outgoing) {
        outgoing = scene
        scene = tone
        start = time - (1.05 - (time - start))
        render()
        return
      }
      if (immediate || !running || !scene) outgoing = ''
      else if (!outgoing || time - start >= .525) outgoing = scene
      scene = tone
      if (outgoing === scene) outgoing = ''
      start = time
      render()
    }

    function setRunning(enabled) {
      if (disposed || running === !!enabled) return
      running = !!enabled
      last = null
      if (running) frame = requestAnimationFrame(tick)
      else cancelAnimationFrame(frame)
    }

    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null
    if (observer) observer.observe(canvas)
    window.addEventListener('resize', resize)
    resize()
    return {
      blow,
      setScene,
      setRunning,
      destroy() {
        setRunning(false)
        disposed = true
        if (observer) observer.disconnect()
        window.removeEventListener('resize', resize)
        ctx.setTransform(1, 0, 0, 1, 0, 0)
        ctx.clearRect(0, 0, canvas.width, canvas.height)
      }
    }
  }
})();
