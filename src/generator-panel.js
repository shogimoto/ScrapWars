import { biomes, sizes, crossingsOptions, generate, parseCode, mapCode, sequence } from './generator.js'
import { spline } from './terrain.js'

const photos = { w: 'rust', d: 'delta', s: 'frostwerk' }
const orange = '#ff882a',
  cyan = '#39e1da'
const diceIcon =
  '<svg viewBox="0 0 24 24"><g transform="rotate(-12 12 12)"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 8h.1m7.9 0h.1M12 12h.1M8 16h.1m7.9 0h.1" stroke-width="3"/></g></svg>'
const copyIcon =
  '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V3H4v13h1"/></svg>'
const arrow = '<svg viewBox="0 0 24 24"><path d="m5 5 7 7-7 7m9-14 7 7-7 7" stroke-width="3"/></svg>'
const palette = {
  w: ['#e8b36b', '#ca8749', '#b15b31', '#90432b', '#f4bd6f', '#a64623', '#ffdc91', '#936026'],
  d: ['#a4b854', '#607e42', '#265d40', '#455035', '#a3ac65', '#926237', '#edbe73', '#1a5d40'],
  s: ['#e6f4f3', '#adc7db', '#87afcb', '#486780', '#ffffff', '#728698', '#e5eff3', '#40636b'],
}
// Same land coordinates and Catmull-Rom samples as the playable map.
export function drawPlan(canvas, m) {
  const ctx = canvas.getContext('2d')
  const [sand, dark, dune, cliff, ridge, edge, track, leaf] = palette[m.biome]
  const rng = sequence(+m.seed + 99)
  const width = canvas.width,
    height = canvas.height,
    scale = width / (2 * m.w)
  ctx.setTransform(scale, 0, 0, height / (2 * m.h), width / 2, height / 2)
  const bg = ctx.createLinearGradient(-m.w, -m.h, m.w, m.h)
  bg.addColorStop(0, dark)
  bg.addColorStop(0.52, sand)
  bg.addColorStop(1, dark)
  ctx.fillStyle = bg
  ctx.fillRect(-m.w, -m.h, m.w * 2, m.h * 2)
  function oval(x, z, w, h, color, angle = 0) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.ellipse(x, z, w, h, angle, 0, Math.PI * 2)
    ctx.fill()
  }
  function path(points, color, width = 0) {
    ctx.beginPath()
    for (const [x, z] of points) ctx.lineTo(x, z)
    if (width) {
      ctx.lineWidth = width
      ctx.strokeStyle = color
      ctx.stroke()
    } else {
      ctx.closePath()
      ctx.fillStyle = color
      ctx.fill()
    }
  }
  function mirrored(fn) {
    for (const s of [1, -1]) {
      ctx.save()
      ctx.scale(s, s)
      fn(s)
      ctx.restore()
    }
  }
  for (let i = 0; i < 2700; i++) {
    const x = m.w * (rng() * 2 - 1),
      z = m.h * (rng() * 2 - 1),
      r = 0.21 + 3.1 * rng() ** 4
    oval(x, z, r, r * (0.3 + rng() * 0.4), i % 2 ? '#ffffff1d' : '#3e2c1210', rng() * 1.5)
  }
  for (let x = 0; x < m.w; x += 16)
    for (const d of [1, -1])
      path(
        [
          [x * d, -m.h],
          [x * d, m.h],
        ],
        '#232f351c',
        0.26,
      )
  for (let z = 0; z < m.h; z += 16)
    for (const d of [1, -1])
      path(
        [
          [-m.w, z * d],
          [m.w, z * d],
        ],
        '#232f351c',
        0.26,
      )
  mirrored(() => {
    for (const [x, z, w, h, a] of m.patches) {
      oval(x, z, w, h, dune + (m.biome === 'd' ? 'a8' : '3a'), a)
      oval(x, z, w * 0.76, h * 0.72, m.biome === 'd' ? '#14665bb0' : '#ffffff21', a)
    }
    for (const [x, z, k] of m.plants) {
      oval(x, z + 0.52, k * 1.35, k, '#17271e49')
      oval(x, z - 0.18, k, k, leaf + 'd1')
      oval(x - 0.18, z - 0.47, k * 0.64, k * 0.44, '#e1f19b5c')
    }
    for (const [x, z, r] of m.hills) {
      const shape = Array.from({ length: 9 }, (_, i) => {
        const a = (i * 2 * Math.PI) / 9,
          l = 0.83 + rng() * 0.3
        return [l * Math.cos(a), l * Math.sin(a)]
      })
      for (const [radius, offset, tint] of [
        [1.32, 0.19, '#25160e40'],
        [1, 0, cliff],
        [0.75, -0.19, ridge],
        [0.59, -0.13, dark],
      ])
        path(
          shape.map(([a, b]) => [x + a * r * radius, z + r * (offset + b * radius * 0.82)]),
          tint,
        )
    }
    for (const [x, z, a] of m.walls) {
      const u = 5.8 * Math.cos(a),
        v = 5.8 * Math.sin(a)
      path(
        [
          [x - u, z + v],
          [x + u, z - v],
        ],
        '#364048',
        1.8,
      )
    }
  })
  ctx.lineCap = ctx.lineJoin = 'round'
  const roads = m.tracks.flatMap((points, i) => [1, -1].map((s) => [spline(points, s), m.widths[i]]))
  for (const [c, f] of [
    [edge + 'b5', 1.75],
    [track, 1.14],
  ])
    for (const [pts, w] of roads) path(pts, c, w * f)
  if (m.water) {
    const line = Array.from({ length: 2 * m.h + 1 }, (_, i) => [m.river(i - m.h), i - m.h])
    for (const [c, d] of [
      [cliff, 9.3],
      ['#99e7de', 7.9],
      ['#27889d', 6.3],
      ['#50b7c1', 3.3],
    ])
      path(line, c, d)
    for (const [, z] of m.bridges) {
      const x = m.river(z)
      ctx.fillStyle = '#242e38'
      ctx.fillRect(x - 6, z - 2.7, 12, 5.4)
      ctx.fillStyle = '#eed1a1'
      for (let i = -5; i <= 5; i += 2) ctx.fillRect(x + i - 0.7, z - 1.6, 1.44, 3.2)
    }
  }
  // Plot the actual flags, with the HQ stars above all other markers.
  const k = m.w / 120
  for (const sign of [1, -1]) {
    const team = sign === 1 ? orange : cyan
    for (const [x, z, kind, fx, fz, owned] of m.sectors) {
      const a = x * sign,
        b = z * sign
      if (kind === 'hq') continue
      ctx.fillStyle = '#242d35'
      ctx.fillRect(fx * sign - 2.7 * k, fz * sign - 2.2 * k, 5.4 * k, 4.4 * k)
      ctx.fillStyle = kind ? '#dca662' : '#98cac1'
      ctx.fillRect(fx * sign - 1.65 * k, fz * sign - 1.3 * k, 3.3 * k, 2.4 * k)
      for (const [r, c] of [
        [4.7 * k, '#17232d'],
        [3.2 * k, owned ? team : '#fff9e0'],
      ])
        path(
          [
            [a - r, b],
            [a, b - r],
            [a + r, b],
            [a, b + r],
          ],
          c,
        )
    }
    const [x, z] = m.sectors[0]
    ctx.save()
    ctx.translate(x * sign, z * sign)
    ctx.scale(k, k)
    oval(0, 1.1, 8.35, 8.35, '#130e185a')
    oval(0, 0, 8.1, 8.1, '#151e25')
    oval(0, 0, 7, 7, team)
    path(
      Array.from({ length: 10 }, (_, i) => {
        const a = (i * Math.PI) / 5,
          r = i % 2 ? 2.45 : 5.27
        return [Math.sin(a) * r, -Math.cos(a) * r]
      }),
      '#14202a',
    )
    ctx.restore()
  }
}

function rollSeed(previous) {
  let next
  do next = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0')
  while (next === previous)
  return next
}
function buttons(field, values, heading) {
  return `<fieldset class="gen-${field}"><legend>${heading}</legend><div>${Object.entries(values)
    .map(
      ([v, label]) =>
        `<button data-cmd="gen-set-${field}-${v}">${field === 'biome' ? '<span class="photo ' + photos[v] + '"></span>' : ''}${label}</button>`,
    )
    .join('')}</div></fieldset>`
}
export function createGenerator(modal, launch) {
  let opts, root, code, info, level, plan
  function open(current, difficulty, leaving) {
    opts = parseCode(current) ?? { biome: 'w', size: 'm', water: 3, seed: rollSeed() }
    level = difficulty
    modal.innerHTML = `<section class="panel gen" role="dialog" aria-modal="true" aria-labelledby="gen-title">
     <header><div><div class="kicker">SCRAP WARS &nbsp; / &nbsp; KARTENGENERATOR</div><h2 id="gen-title">Zufallsschlacht</h2></div>
     <button data-cmd="gen-dice" title="Mit diesen Einstellungen neu würfeln (Leertaste)">${diceIcon}Neu würfeln</button></header>
     <div class="gen-grid"><div class="gen-left">
       <div class="gen-map"><canvas width="1296" height="900" aria-label="Vorschau der generierten Karte"></canvas></div>
       <div class="gen-strip">
       <div class="gen-key"><span>★ Du</span><span>★ Gegner</span><span>◆ Fahne</span></div>
       <div class="gen-stats" aria-live="polite"></div></div></div>
       <div class="gen-right">
       ${buttons('biome', biomes, 'Landschaft')}
       ${buttons('size', Object.fromEntries(Object.entries(sizes).map(([k, v]) => [k, v.label])), 'Kartengröße')}
       ${buttons('water', crossingsOptions, 'Flussübergänge')}
       ${buttons('level', ['Locker', 'Normal', 'Hart'], 'Gegnerische KI')}
       <div class="gen-code"><label for="gen-code">Kartencode</label><div>
       <input spellcheck="false" id="gen-code" maxlength="24" autocomplete="off" aria-describedby="gen-status" placeholder="Z1-WM3-483271">
       <button data-cmd="gen-copy" title="Kartencode kopieren" aria-label="Kartencode kopieren">${copyIcon}</button></div>
       <span id="gen-status" role="status"></span></div>
       </div></div>
     <footer><button data-cmd="gen-back">Zurück</button><p>${leaving ? 'Der Start beendet das laufende Gefecht.' : 'Zerstöre das türkise Hauptquartier.'}</p>
     <button data-cmd="gen-start" class="cta">Schlacht starten ${arrow}</button></footer>
   </section>`
    root = modal.querySelector('.gen')
    code = root.querySelector('input')
    info = root.querySelector('#gen-status')
    code.onfocus = () => code.select()
    code.oninput = () => {
      const value = code.value.trim().toLowerCase()
      const parsed = parseCode(value)
      if (parsed) opts = parsed
      else if (/^\d{1,6}$/.test(value)) opts.seed = value.padStart(6, '0')
      else return status('Vollständigen Code oder 1 bis 6 Ziffern eingeben.', true)
      refresh(false)
    }
    code.onblur = () => {
      if (!root.querySelector('[data-cmd=gen-start]').disabled) code.value = mapCode(opts).toUpperCase()
    }
    refresh()
  }
  function status(msg, bad = false) {
    info.textContent = msg
    info.classList.toggle('bad', bad)
    root.querySelector('[data-cmd=gen-start]').disabled = bad
    root.querySelector('[data-cmd=gen-copy]').disabled = bad
    code.setAttribute('aria-invalid', String(bad))
  }
  function refresh(replace = true) {
    const id = mapCode(opts)
    if (replace) code.value = id.toUpperCase()
    for (const b of root.querySelectorAll('fieldset button')) {
      const [, , key, value] = b.dataset.cmd.split('-')
      b.setAttribute('aria-pressed', String(String(key === 'level' ? level : opts[key]) === value))
    }
    status('Code oder bis zu 6 Ziffern eingeben.')
    if (plan?.id === id && root.dataset.code === id) return
    try {
      plan = generate(id)
    } catch {
      return status('Diese Karte konnte nicht erstellt werden. Bitte neu würfeln.', true)
    }
    root.dataset.code = id
    drawPlan(root.querySelector('canvas'), plan)
    const factories = plan.sectors.filter((s) => s[2] === 'bot' || s[2] === 'car').length * 2
    root.querySelector('.gen-stats').innerHTML =
      `<span>${2 * plan.w} × ${2 * plan.h} m</span><span>${2 * plan.sectors.length} Sektoren</span><span>${factories} Fabriken</span>`
  }
  async function copy() {
    const value = mapCode(opts).toUpperCase()
    try {
      await navigator.clipboard.writeText(value)
      if (plan.id === value.toLowerCase()) status('Kartencode kopiert.')
    } catch {
      if (plan.id !== value.toLowerCase()) return
      code.value = value
      code.focus()
      code.select()
      status('Code markiert. Mit Strg+C kopieren.')
    }
  }
  function handle(cmd) {
    if (cmd === 'gen-start') {
      if (!root.querySelector('[data-cmd=gen-start]').disabled) launch(plan.id, level)
    } else if (cmd === 'gen-dice') {
      opts.seed = rollSeed(opts.seed)
      refresh()
    } else if (cmd === 'gen-copy') copy()
    else if (cmd.startsWith('gen-set-')) {
      const [, , key, value] = cmd.split('-')
      if (key === 'level') level = Number(value)
      else opts[key] = key === 'water' ? Number(value) : value
      refresh()
    }
  }
  return { open, handle }
}
