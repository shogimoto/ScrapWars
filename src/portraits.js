// A small independent radio camera. Static parts are merged at each joint.
// One canvas follows the current speaker, even in a vehicle or in the factory UI.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { radioPose } from './radio-motion.js'

const pi = Math.PI,
  ink = 0x101929,
  black = 0x080e17,
  gun = 0x364459,
  steel = 0x8192a3,
  chrome = 0xc4d2d7,
  cream = 0xffedc4,
  paint = 0xff6419,
  rust = 0xa43512,
  gold = 0xffb121,
  cyan = 0x36ebfb
const metal = new T.MeshPhongMaterial({ vertexColors: true, shininess: 27, specular: 0x363840 })
function attach(parent, obj, x = 0, y = 0, z = 0) {
  parent.add(obj)
  obj.position.set(x, y, z)
  return obj
}
const joint = (p, ...args) => attach(p, new T.Group(), ...args)
function mould(parent, draw) {
  const parts = []
  function part(geometry, colour, x, y, z, rx = 0, ry = 0, rz = 0) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry
    g.deleteAttribute('uv')
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z)
    const rgb = new T.Color(colour),
      a = new Float32Array(3 * g.attributes.position.count)
    for (let i = 0; i < a.length; i += 3) rgb.toArray(a, i)
    g.setAttribute('color', new T.BufferAttribute(a, 3))
    parts.push(g)
  }
  function box(c, x, y, z, w, h, d, r = 0, ...angles) {
    part(r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), c, x, y, z, ...angles)
  }
  function disc(c, x, y, z, r, h, axis = 'z', n = 20) {
    part(
      new T.CylinderGeometry(r, r, h, n),
      c,
      x,
      y,
      z,
      axis === 'z' ? pi / 2 : 0,
      0,
      axis === 'x' ? pi / 2 : 0,
    )
  }
  function screw(x, y, z, r = 0.053) {
    disc(black, x, y, z, r, 0.034, 'z', 10)
    disc(steel, x, y, z + 0.016, r * 0.78, 0.03, 'z', 8)
    box(ink, x, y, z + 0.033, r * 1.25, r * 0.27, 0.01, 0, 0, 0, 0.7)
  }
  draw(box, disc, screw)
  attach(parent, new T.Mesh(mergeGeometries(parts), metal))
}
function lightPanel() {
  const c = document.createElement('canvas')
  c.width = 384
  c.height = 192
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.generateMipmaps = false
  tex.minFilter = T.LinearFilter
  return { ctx: c.getContext('2d'), tex }
}
function display(panel, t, clock, p, offset, closed) {
  const { ctx: g, tex } = panel
  const zip = t === 1,
    brute = t === 2
  const accent = zip ? '#32faff' : '#ffb11b',
    hot = zip ? '#ceffff' : '#ffffbf'
  g.clearRect(0, 0, 384, 192)
  g.save()
  g.beginPath()
  g.roundRect(0, 0, 384, 192, 38)
  g.clip()
  const bg = g.createLinearGradient(0, 0, 30, 192)
  bg.addColorStop(0, '#1c2937')
  bg.addColorStop(0.52, '#070d18')
  bg.addColorStop(1, '#111821')
  g.fillStyle = bg
  g.fillRect(0, 0, 384, 192)
  g.fillStyle = '#92c4e616'
  for (let i = 0; i < 190; i += 5) g.fillRect(0, i, 384, 1)
  g.fillStyle = '#b8e3ff24'
  for (const [x, w] of [
    [48, 39],
    [102, 9],
    [341, 26],
  ]) {
    g.beginPath()
    g.moveTo(x, 0)
    g.lineTo(x + w, 0)
    g.lineTo(x + w - 116, 142)
    g.lineTo(x - 116, 142)
    g.fill()
  }
  for (const side of [-1, 1]) {
    g.save()
    g.translate(192 + side * (zip ? 84 : 78) + offset * 34, 86 + (p.eyes === 'ask' ? side * 10 : 0))
    let open = Math.max(0.086, 1 - closed - (side === 1 ? p.wink : 0))
    let width = zip ? 110 : brute ? 52 : 42,
      height = zip ? 46 : brute ? 94 : 104
    const grin = p.eyes === 'grin'
    if (p.eyes === 'shock') {
      height = 119
      width += 16
    }
    if (p.eyes === 'resolve') height *= 0.75
    if (p.eyes === 'ask' && side === 1) open *= 0.58
    const angle = p.eyes === 'resolve' ? -0.47 : brute ? -0.35 : p.eyes === 'shock' ? 0.17 : zip ? -0.08 : 0
    g.rotate(angle * side)
    g.scale(1, open * (1 + 0.07 * p.level))
    g.lineWidth = 28
    g.lineCap = 'round'
    g.shadowColor = accent
    g.beginPath()
    if (grin) {
      g.moveTo(-37, 12)
      g.quadraticCurveTo(0, -53, 37, 12)
    } else g.roundRect(-width / 2, -height / 2, width, height, Math.min(width, height) * 0.46)
    for (const blur of [31, 10]) {
      g.shadowBlur = blur
      g.fillStyle = g.strokeStyle = blur > 15 ? accent : hot
      if (grin) g.stroke()
      else g.fill()
    }
    g.restore()
  }
  // An LED voice grille echoes the syllables without giving the robots human mouths.
  g.shadowColor = accent
  g.shadowBlur = 6
  for (let i = -4; i <= 4; i++) {
    const h = 4 + (27 - Math.abs(i) * 4) * p.level * (0.7 + 0.3 * Math.cos(clock * 23 + i * 2))
    g.fillStyle = p.level > 0.08 ? hot : '#526169'
    g.fillRect(188 + i * 12, 155 - h / 2, 8, h)
  }
  g.restore()
  tex.needsUpdate = true
}
function robot(t, panel) {
  const zip = t === 1,
    big = t === 2
  const root = new T.Group(),
    chest = joint(root, 0, -1.34, 0),
    neck = joint(chest, 0, 0.65, 0),
    head = joint(neck, 0, 0.76, 0)
  const w = big ? 2.54 : zip ? 2.18 : 2.33,
    h = big ? 1.56 : zip ? 1.35 : 1.63
  const ear = w * 0.5,
    signal = zip ? cyan : gold
  mould(chest, (box, disc, screw) => {
    box(ink, 0, -0.29, 0, 2.1, 1.26, 1.12, 0.21)
    box(paint, 0, -0.37, 0.13, 1.94, 1.14, 1.18, 0.18)
    box(rust, 0, -0.158, 0.694, 1.08, 0.54, 0.15, 0.06)
    box(ink, 0, -0.13, 0.77, 1.05, 0.47, 0.123, 0.07)
    for (let i = 0; i <= t; i++)
      box(signal, (i - t * 0.5) * 0.24, -0.125, 0.84, 0.16, 0.245, 0.04, 0.027, 0, 0, -0.27)
    for (const s of [-1, 1]) {
      screw(s * 0.73, -0.13, 0.71, 0.084)
      box(black, s * 1.18, -0.21, 0, 0.61, 0.8, 0.86, 0.12)
    }
    box(gun, 0, -1.08, -0.06, 1.58, 0.85, 0.98, 0.17)
    for (let i = 0; i < 3; i++) box(ink, 0, -1.13 - i * 0.17, 0.08, 1.69, 0.105, 1, 0.04)
    disc(black, 0, 0.32, 0, 0.58, 0.25, 'y')
    disc(steel, 0, 0.437, 0, 0.49, 0.135, 'y')
    disc(ink, 0, 0.585, 0, 0.41, 0.27, 'y')
    disc(black, 0, 0.72, 0, 0.63, 0.1, 'y')
    for (let i = -1; i <= 1; i++) disc(gun, i * 0.25, 0.54, 0.28, 0.086, 0.34, 'y', 10)
  })
  const shoulders = [-1, 1].map((s) => {
    const a = joint(chest, s * 1.32, -0.24, 0.04)
    mould(a, (box, disc, screw) => {
      box(black, 0, -0.18, 0, 0.73, 1.12, 0.83, 0.15)
      box(big ? gun : paint, 0, 0.01, 0, big ? 1.01 : 0.88, 0.85, 1.09, 0.18)
      box(big ? paint : rust, 0, -0.23, 0.54, big ? 0.84 : 0.74, 0.172, 0.07, 0.036)
      box(big ? gold : cream, -s * 0.2, 0.21, 0.53, 0.115, 0.22, 0.036, 0.01, 0, 0, -0.36)
      screw(0.18 * s, 0.115, 0.535, 0.072)
    })
    return a
  })
  mould(head, (box, disc, screw) => {
    box(rust, 0, -h / 2 + 0.055, 0, w - 0.2, 0.33, 1.42, 0.155)
    box(paint, 0, 0, 0, w, h, 1.58, 0.26)
    // Jaw, rubber gasket, glass and brushed edge around the visor.
    box(rust, 0, -0.055, 0.74, w - 0.093, h - 0.26, 0.24, 0.122)
    box(gun, 0, -0.025, 0.78, w - 0.105, h - 0.25, 0.246, 0.123)
    box(black, 0, -0.028, 0.815, w - 0.151, h - 0.3, 0.25, 0.124)
    for (const s of [-1, 1]) {
      const r = big ? 0.574 : 0.49
      disc(black, s * ear, -0.012, -0.06, r, 0.21, 'x')
      disc(gun, s * (ear + 0.097), -0.012, -0.06, r * 0.86, 0.168, 'x')
      disc(ink, s * (ear + 0.203), -0.012, -0.06, r * 0.72, 0.085, 'x')
      disc(big ? gold : paint, s * (ear + 0.248), -0.012, -0.06, r * 0.5, 0.06, 'x')
      disc(black, s * (ear + 0.282), -0.012, -0.06, 0.144, 0.056, 'x', 8)
      disc(steel, s * (ear + 0.31), -0.012, -0.06, 0.064, 0.035, 'x', 8)
      screw(s * (ear - 0.18), -h / 2 + 0.078, 0.747, 0.057)
      screw(s * (ear - 0.2), h / 2 - 0.078, 0.74, 0.068)
      for (let d = -1; d <= 1; d++)
        box(ink, s * (0.63 + d * 0.12), -h / 2 + 0.023, 0.69, 0.067, 0.15, 0.04, 0, 0, 0, -0.32)
    }
    if (zip) {
      box(ink, 0, h * 0.5 - 0.021, -0.45, 2.77, 0.17, 0.48, 0.06)
      box(cream, 0, h * 0.5 + 0.013, 0.105, 0.36, 0.038, 1.16, 0.013)
      box(cream, 0, h * 0.5 - 0.083, 0.728, 0.36, 0.236, 0.065, 0.016, -0.42)
      for (const s of [-1, 1]) {
        box(ink, s * 1.29, h * 0.5 + 0.065, -0.46, 0.17, 0.364, 0.62, 0.045, 0.18)
        box(cyan, s * 1.29, h * 0.5 + 0.245, -0.436, 0.175, 0.038, 0.58, 0.018, 0.18)
      }
    } else if (big) {
      box(black, 0, 0.79, 0, w + 0.01, 0.29, 1.69, 0.13)
      box(gun, 0, 0.89, 0, w + 0.08, 0.31, 1.71, 0.12)
      for (const s of [-1, 1]) {
        box(gold, s * 0.745, 1.055, 0, 0.328, 0.04, 1.53, 0.014)
        box(gold, s * 0.745, 0.922, 0.856, 0.328, 0.243, 0.033, 0.016)
        box(ink, s * 0.45, 0.68, 0.921, 1.05, 0.16, 0.18, 0.03, 0, 0, s * 0.128)
      }
      for (let i = -1; i <= 1; i++) box(black, i * 0.158, 1.053, -0.08, 0.072, 0.036, 0.91)
      box(ink, 0, -0.754, 0.774, 1.17, 0.23, 0.19, 0.076)
      for (let i = -2; i <= 2; i++) box(steel, i * 0.17, -0.76, 0.876, 0.073, 0.135, 0.039)
    } else {
      for (const [x, size] of [
        [0.28, 0.27],
        [0.55, 0.103],
      ]) {
        box(cream, x, h * 0.5 + 0.007, -0.045, size, 0.031, 1.3, 0.014)
        box(cream, x, h * 0.5 - 0.067, 0.715, size, 0.241, 0.077, 0.022, -0.64)
        box(cream, x, h * 0.5 - 0.133, 0.778, size, 0.102, 0.056, 0.009)
      }
    }
  })
  attach(
    head,
    new T.Mesh(
      new T.PlaneGeometry(w - 0.23, h - 0.39),
      new T.MeshBasicMaterial({ map: panel.tex, alphaTest: 0.25 }),
    ),
    0,
    -0.025,
    0.947,
  )
  const stem = joint(head, -ear + 0.24, h / 2 - 0.02, -0.31)
  const len = zip ? 0.94 : big ? 0.51 : 0.741
  mould(stem, (box, disc) => {
    disc(ink, 0, 0.075, 0, 0.134, 0.218, 'y')
    disc(steel, 0, 0.182, 0, 0.102, 0.081, 'y')
    disc(black, 0, len * 0.5, 0, 0.046, len, 'y')
    disc(ink, 0, len - 0.064, 0, 0.086, 0.17, 'y')
  })
  const bulb = attach(
    stem,
    new T.Mesh(new T.SphereGeometry(0.111, 14, 9), new T.MeshBasicMaterial()),
    0,
    len,
    0,
  )
  // Microphone follows the earcup as the head swivels.
  const path = new T.CatmullRomCurve3([
    new T.Vector3(-ear - 0.236, -0.14, 0.026),
    new T.Vector3(-ear - 0.168, -0.54, 0.59),
    new T.Vector3(-ear + 0.19, -0.66, 1),
    new T.Vector3(-0.69, -0.61, 1.087),
  ])
  attach(
    head,
    new T.Mesh(new T.TubeGeometry(path, 12, 0.037, 8, false), new T.MeshPhongMaterial({ color: ink })),
  )
  mould(head, (box) => {
    box(ink, -0.681, -0.614, 1.09, 0.38, 0.215, 0.218, 0.069)
    box(signal, -0.59, -0.615, 1.2, 0.057, 0.12, 0.02)
  })
  const hand = joint(chest, -1.32, -0.6, 1)
  mould(hand, (box, disc, screw) => {
    disc(ink, 0, -0.46, 0, 0.176, 0.78, 'y', 12)
    box(paint, 0, -0.47, 0, 0.485, 0.54, 0.47, 0.094)
    disc(steel, 0, -0.155, 0, 0.23, 0.124, 'y')
    box(ink, 0, 0.09, 0, 0.6, 0.43, 0.424, 0.095)
    box(gun, 0.295, 0.084, 0.093, 0.198, 0.355, 0.27, 0.055, 0, 0, -0.39)
    screw(0, 0.082, 0.222, 0.077)
  })
  const fingers = [-1, 0, 1].map((i) => {
    const finger = joint(hand, 0.192 * i, 0.263, 0.014)
    mould(finger, (box) => {
      box(steel, 0, 0.117, 0, 0.176, 0.293, 0.255, 0.062)
      box(ink, 0, 0.269, 0, 0.142, 0.115, 0.166, 0.024)
      box(chrome, 0, 0.378, 0.035, 0.16, 0.178, 0.226, 0.06, 0.36)
    })
    return finger
  })
  return { root, chest, head, neck, stem, bulb, shoulders, hand, fingers }
}

export function makeCamera(canvas, resolution = 256, framing = 1) {
  const panel = lightPanel(),
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(28, 1, 0.1, 60)
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' })
  renderer.setClearColor(0, 0)
  const rigs = []
  scene.add(new T.HemisphereLight(0xfff4df, 0xe58f71, 1.52))
  function key(color, intensity, x, y, z) {
    attach(scene, new T.DirectionalLight(color, intensity), x, y, z)
  }
  key(0xfff4db, 2.52, 4, 7, 5)
  key(0xffc460, 3.8, -5, 2, -3)
  key(0xd0eeff, 3.6, 2, 4, -4)
  key(0x9fe0ff, 0.85, -2, 1, 3)
  let last,
    ratio = 0
  return function film(t, clock, p = null, aspect = 1, id = 0) {
    if (last) last.root.visible = false
    if (!rigs[t]) {
      rigs[t] = robot(t, panel)
      scene.add(rigs[t].root)
    }
    const r = (last = rigs[t])
    r.root.visible = true
    const zip = t === 1,
      big = t === 2
    const phase = clock + id * 0.35
    const active = p?.active || 0
    p ??= radioPose(t, '', 0, 1, 0)
    if (aspect !== ratio) {
      ratio = aspect
      renderer.setSize(resolution, Math.round(resolution / aspect), false)
      camera.aspect = aspect
      camera.updateProjectionMatrix()
    }
    const full = aspect < 0.8
    camera.position.set(0, full ? 0.05 : 0.07, (big ? 7.46 : zip ? 6.81 : 6.95) * aspect + (full ? 1.33 : 0))
    camera.fov =
      (2 * Math.atan((framing * (big ? 1.87 : zip ? 1.66 : 1.695)) / (camera.position.z * aspect)) * 180) / pi
    camera.updateProjectionMatrix()
    const blink = (phase + 1.93) % (zip ? 2.45 : 3.47)
    const closed = Math.max(0, 1 - Math.abs(blink - 0.088) / 0.088)
    const sway = Math.sin(phase * 1.85)
    const glance = Math.tanh(3 * Math.sin(phase * (zip ? 2.5 : 1.14)))
    display(panel, t, clock, p, 0.42 * glance * (1 - active) + p.yaw, closed)
    r.root.position.set(-0.025 + 0.155 * p.reach, (full ? 0.164 : 0.103) + p.rise + 0.034 * sway, 0)
    r.chest.rotation.set(0.035 * sway, 0.16 + 0.038 * sway + 0.08 * p.swing, -0.029 * sway + 0.07 * p.roll)
    r.neck.rotation.set(
      -0.038 + 0.043 * Math.sin(phase * 2.7) + p.pitch,
      0.2 - 0.16 * active + 0.126 * glance * (1 - active) + p.yaw,
      0.06 * Math.sin(phase * 1.61) - 0.05 + p.roll,
      'YXZ',
    )
    r.stem.rotation.z = 0.203 + 0.084 * Math.sin(phase * 3.1) + 0.14 * p.level + 0.16 * p.swing
    r.bulb.material.color.setHex(p.level > 0.33 ? 0xfffee0 : zip ? 0x47fbfd : 0xff3519)
    r.shoulders[0].rotation.z = -0.118 - 0.63 * p.reach
    r.shoulders[1].rotation.z = 0.15 + 0.073 * sway
    r.shoulders[0].position.y = -0.24 + 0.193 * p.reach
    r.hand.visible = p.reach > 0.06
    if (r.hand.visible) {
      const inwards = big && !p.cheer ? 1.18 * p.swing : 0.03
      r.hand.position.set(
        -1.42 + inwards + 0.12 * p.reach,
        -0.88 + 1.85 * p.reach + 0.14 * p.swing,
        0.78 + 0.08 * p.swing,
      )
      r.hand.rotation.set(-0.16, -0.24, -0.11 + (big ? 0.53 * p.swing : p.swing) - (p.tap ? 0.08 : 0))
      r.fingers.forEach((f, i) => {
        const raised = p.open || (p.tap && i === 2)
        f.rotation.x = raised ? -0.24 : 1.46
        f.rotation.z = raised ? (1 - i) * 0.23 : 0
      })
    }
    renderer.render(scene, camera)
  }
}
