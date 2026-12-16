import { fieldReaction } from './radio-motion.js'
import { detailShape, detailLibrary } from './details.js'
import { jungleModels } from './jungle-mesh.js'
import { wetlandPlants } from './wetlands.js'
import { createEffects } from './caldera-fx.js'
import { cones, vents } from './caldera.js'
import { volcanic, jungle, frost, channels, cameraStart, mission, generated } from './maps.js'
import { fleetParts } from './fleet-mesh.js'
import { flightEffects, paintFlight } from './flight-fx.js'
import { sandLayer, animateGround, groundEffects } from './ground-fx.js'
import { buildBlenderView } from './blender-view.js'
import { suspension, bounce, jolt } from './suspension.js'
import { sound } from './sound.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {
  W,
  H,
  spacing,
  hopDuration,
  riverEnd,
  startX,
  startZ,
  sectors,
  flags,
  buildings,
  facilities,
  industry,
  bridges,
  zones,
  wet,
  river,
  rocks,
  surfaceAt,
  scenery,
  rng,
  game,
  dist,
  types,
  pos,
  clamp,
} from './sim.js'
export const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-32, 32, 20, -20, 1, 550)
export const view = { ...cameraStart, pitch: 1.01, width: 108 },
  canvas = document.querySelector('#battle')
export const render = new T.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance',
})
const gl = render.getContext(),
  info = gl.getExtension('WEBGL_debug_renderer_info')
const software =
  info && /swiftshader|llvmpipe|software renderer/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
const back = document.createElement('canvas'),
  fixedWorld = new T.Group()
let lastView = '',
  lastStatic = '',
  lastSun = null
if (software) {
  canvas.before(back)
  back.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'
  render.shadowMap.autoUpdate = false
}
render.shadowMap.enabled = true
render.shadowMap.type = T.PCFSoftShadowMap
render.setPixelRatio(Math.min(1.7, devicePixelRatio))
scene.background = new T.Color(volcanic ? 0x826173 : jungle ? 0x769e68 : frost ? 0x9eb7d1 : 0xe4ae77)
scene.fog = new T.FogExp2(volcanic ? 0x826173 : jungle ? 0x769e68 : frost ? 0x9eb7d1 : 0xe4ae77, 0)
const sun = new T.DirectionalLight(jungle ? 0xfff1d8 : frost ? 0xfff6e5 : 0xffefd7, frost ? 2.12 : 2.32)
sun.castShadow = true
sun.shadow.mapSize.setScalar(software ? 1024 : 2048)
Object.assign(sun.shadow.camera, { near: 1, far: 240, left: -84, right: 84, top: 84, bottom: -84 })
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.normalBias = 0.035
sun.shadow.bias = -0.00015
scene.add(
  sun,
  sun.target,
  new T.HemisphereLight(
    frost ? 0xe4f1ff : 0xfff7f5,
    jungle ? 0xb7d2ab : frost ? 0xacc7ef : 0xffdac7,
    frost ? 1.87 : 1.66,
  ),
)
export function orient() {
  const { yaw: a, pitch: b, width: w, x, z } = view,
    h = (w * innerHeight) / innerWidth
  Object.assign(camera, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 })
  camera.position.set(
    x + 200 * Math.sin(a) * Math.cos(b),
    200 * Math.sin(b),
    z + 200 * Math.cos(a) * Math.cos(b),
  )
  camera.lookAt(x, 0, z)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  sun.position.set(x - 53, 91, z + 35)
  sun.target.position.set(x, 0, z)
}
export function resize() {
  render.setSize(innerWidth, innerHeight)
  orient()
}
resize()
const vec = new T.Vector3()
export function screen(p, h = 0) {
  vec.set(p.x, h, p.z).project(camera)
  return { x: ((1 + vec.x) * innerWidth) / 2, y: ((1 - vec.y) * innerHeight) / 2 }
}
export function ground(x, z) {
  const a = view.yaw,
    c = Math.cos(a),
    s = Math.sin(a),
    k = view.width / innerWidth,
    u = (x - innerWidth / 2) * k,
    v = ((z - innerHeight / 2) * k) / Math.sin(view.pitch)
  return pos(view.x + c * u + s * v, view.z - s * u + c * v)
}
export const color = ['#adb5b4', '#ff630d', '#00dace'],
  ink = 0x292c35,
  iron = 0x515663,
  silver = 0x98a0a4,
  bone = 0xffefcf,
  black = 0x151b26,
  rust = 0xa44527,
  gold = 0xffb414
const rnd = rng(43912),
  pick = (a) => a[Math.floor(rnd() * a.length)],
  range = (a, b) => a + (b - a) * rnd(),
  tau = Math.PI * 2
const cube = new T.BoxGeometry(),
  round = new RoundedBoxGeometry(1, 1, 1, 1, 0.12),
  ball = new T.DodecahedronGeometry(0.55),
  tube = new T.CylinderGeometry(0.5, 0.5, 1, 10),
  bar = new T.CylinderGeometry(0.5, 0.55, 1, 6),
  cone = new T.CylinderGeometry(0.01, 0.5, 1, 5),
  mat = new T.MeshStandardMaterial({ roughness: 0.87, vertexColors: true, flatShading: true })
let V = [],
  C = [],
  I = [],
  m = new T.Matrix4(),
  tr = new T.Matrix4(),
  q = new T.Quaternion(),
  e = new T.Euler(),
  tvec = new T.Vector3(),
  col = new T.Color()
function origin(x = 0, z = 0, a = 0, s = 1, y = 0) {
  tr.makeRotationY(a)
  tr.scale(vec.set(s, s, s))
  tr.setPosition(x, y, z)
}
function part(g, x, y, z, w, h, d, c, rot = 0, tilt = 0, roll = 0) {
  m.compose(vec.set(x, y, z), q.setFromEuler(e.set(tilt, rot, roll, 'YXZ')), tvec.set(w, h, d)).premultiply(
    tr,
  )
  let n = V.length / 3,
    attr = g.attributes.position
  col.set(c)
  for (let i = 0; i < attr.count; i++) {
    vec.fromBufferAttribute(attr, i).applyMatrix4(m)
    V.push(vec.x, vec.y, vec.z)
    C.push(col.r, col.g, col.b)
  }
  if (g.index) for (let i of g.index.array) I.push(i + n)
  else for (let i = 0; i < attr.count; i++) I.push(n + i)
}
function box(...a) {
  part(cube, ...a)
}
function rb(...a) {
  part(round, ...a)
}
function cyl(x, y, z, w, h, c, tilt = 0, roll = 0) {
  part(tube, x, y, z, w, h, w, c, 0, tilt, roll)
}
function poly(points, idx, c) {
  const n = V.length / 3
  col.set(c)
  for (let a of points) {
    V.push(...a)
    C.push(col.r, col.g, col.b)
  }
  for (let i of idx) I.push(i + n)
}
function finish(shadow = true, material = mat) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(V, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(C, 3))
  g.setIndex(I)
  g.computeVertexNormals()
  let mesh = new T.Mesh(g, material)
  mesh.castShadow = shadow
  mesh.receiveShadow = true
  V = []
  C = []
  I = []
  origin()
  return mesh
}
function stamp(c, x, z, r, alpha = 0.4) {
  const a = c.createRadialGradient(x, z, 0, x, z, r)
  a.addColorStop(0, (jungle ? 'rgba(26,48,20,' : frost ? 'rgba(26,42,79,' : 'rgba(85,34,26,') + alpha + ')')
  a.addColorStop(
    0.55,
    (jungle ? 'rgba(29,48,27,' : frost ? 'rgba(31,56,95,' : 'rgba(95,40,26,') + alpha * 0.6 + ')',
  )
  a.addColorStop(1, 'rgba(95,50,21,0)')
  c.fillStyle = a
  c.fillRect(x - r, z - r, 2 * r, 2 * r)
}
const pad = 84,
  X = W + pad,
  Z = H + pad
function terrain() {
  const cv = document.createElement('canvas'),
    res = Math.min(12, Math.floor(4096 / (X * 2)))
  cv.width = X * 2 * res
  cv.height = Z * 2 * res
  let c = cv.getContext('2d')
  c.scale(res, res)
  c.translate(X, Z)
  c.fillStyle = volcanic ? '#80656c' : jungle ? '#89a94b' : frost ? '#b8cfe1' : '#dca365'
  c.fillRect(-X, -Z, X * 2, Z * 2)
  function oval(x, z, w, d, fill, a = 0) {
    c.fillStyle = fill
    c.beginPath()
    c.ellipse(x, z, w, d, a, 0, tau)
    c.fill()
  }
  for (let i = 0; i < 14000; i++) {
    let x = range(-X, X),
      z = range(-Z, Z),
      r = range(0.5, 6)
    oval(
      x,
      z,
      r,
      r * range(0.16, 0.85),
      pick(
        volcanic
          ? ['#6841502c', '#bb625128', '#342a4829', '#7e819323']
          : jungle
            ? ['#1f63243d', '#a9ce4f41', '#f2d55628', '#23492029']
            : frost
              ? ['#658eb72d', '#fffcf530', '#92bbdd33', '#e0f6ff42']
              : ['#a3432620', '#ffd57925', '#db63341a', '#fff2c91c'],
      ),
      range(-0.6, 0.6),
    )
  }
  for (let i = 0; i < 48000; i++) {
    let x = range(-W - 18, W + 18),
      z = range(-H - 14, H + 14),
      r = range(0.03, 0.24)
    oval(
      x,
      z,
      r,
      r * 0.49,
      pick(
        volcanic
          ? ['#46334453', '#50354568', '#dd543252', '#682c2d62']
          : jungle
            ? ['#3147235e', '#b9ce4566', '#ffc95a65', '#20562152']
            : frost
              ? ['#6e8aa73b', '#eaffff98', '#89aacc55', '#fffffff0']
              : ['#8a492057', '#ffdd958a', '#a250222f', '#fde4ab6b'],
      ),
      range(-1.3, 1.3),
    )
  }
  if (volcanic) for (const v of vents) stamp(c, v.x, v.z, v.r * 1.61, 0.91)
  if (jungle) for (const t of scenery) if (t.kind === 'tree') stamp(c, t.x, t.z, 3.8 * t.scale, 0.5)
  for (let a of [...rocks, ...buildings, ...flags])
    stamp(c, a.x, a.z, a.r ? a.r * 1.68 : a.kind === 'flag' ? 3.2 : 7, 0.77)
  for (let i = 0; i < 650; i++) {
    const x = range(-W - 24, W + 24),
      z = range(-H - 15, H + 15),
      w = range(0.5, 3)
    for (let k = 0; k < 8; k++)
      oval(
        x + range(-w, w),
        z + range(-0.7, 0.7),
        range(0.2, 1.6),
        0.057,
        volcanic ? '#ff8b4321' : jungle ? '#e6f29c3e' : frost ? '#f8ffff92' : '#ffdc9859',
        -0.15,
      )
  }
  // eroded banks and shallows
  for (let s of channels) {
    for (let j = riverEnd; j < Z; j += 0.5) {
      let z = j * s,
        n = (j + 0.5) * s,
        x = river(z, s),
        y = river(n, s)
      for (let side of [-1, 1]) {
        let start = x + side * 3.63,
          end = y + side * 3.63
        stamp(c, start, z, 1.45, 0.26)
        for (let i = 0; i < 2; i++) {
          let top = i ? -0.43 : 0.01,
            bot = i ? -1.35 : -0.43
          let a = start - side * i * 0.32,
            bb = end - side * i * 0.32
          poly(
            [
              [a, top, z],
              [bb, top, n],
              [bb - side * 0.32, bot, n],
              [a - side * 0.32, bot, z],
            ],
            s * side === 1 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3],
            volcanic
              ? i
                ? 0xbe3923
                : 0x4a2d37
              : jungle
                ? i
                  ? 0x55452d
                  : 0x85803d
                : frost
                  ? i
                    ? 0x5184ab
                    : 0xc2e2f8
                  : i
                    ? 0x974330
                    : 0xc07441,
          )
        }
      }
      if (!frost && j === riverEnd) box(x, -0.62, z, 7.3, 1.25, 0.25, 0xaf5939)
      c.clearRect(Math.min(x, y) - 3.64, Math.min(z, n) - 0.015, 7.28 + Math.abs(x - y), 0.54)
      for (let i = 0; i < 6; i++)
        if (rnd() < 0.48) {
          let r = range(0.18, 0.72),
            rx = x + pick([-1, 1]) * range(2.6, 3.8)
          part(
            ball,
            rx,
            -0.78,
            z,
            r * 1.3,
            r * 1.7,
            r,
            pick(
              jungle
                ? [0x766047, 0x82923d, 0x859e64]
                : frost
                  ? [0x6792b5, 0xa9d0eb, 0xd3f4ff]
                  : [0x965139, 0xc96a41, 0xe89c56],
            ),
            rnd(),
          )
        }
    }
  }
  scene.add(finish())
  let data = c.getImageData(0, 0, cv.width, cv.height),
    a = data.data
  for (let i = 0; i < a.length; i += 4) {
    let d = (rnd() - 0.5) * 17
    a[i] += d
    a[i + 1] += d
    a[i + 2] += d
  }
  c.putImageData(data, 0, 0)
  const map = new T.CanvasTexture(cv)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const floor = new T.Mesh(
    new T.PlaneGeometry(X * 2, Z * 2),
    new T.MeshStandardMaterial({ map, alphaTest: 0.49, roughness: 1 }),
  )
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  scene.add(floor)
  if (volcanic) {
    for (const [vertices, faces, tint] of cones()) poly(vertices, faces.flat(), parseInt(tint, 16))
    scene.add(
      finish(true, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, flatShading: true })),
    )
    return
  }
  const water = new T.Mesh(
    new T.PlaneGeometry(X * 2, Z * 2),
    new T.MeshStandardMaterial({ color: frost ? 0x125684 : 0x249f9c, roughness: 0.63 }),
  )
  water.rotation.x = -Math.PI / 2
  water.position.y = -1
  water.receiveShadow = true
  scene.add(water)
  for (let channel of channels)
    for (let j = riverEnd; j < Z; j += 0.26) {
      let z = j * channel,
        x = river(z, channel)
      for (let s of [-1, 1]) {
        let a = x + s * range(2.12, 3.16)
        box(
          a,
          -0.966,
          z,
          range(0.1, 1),
          0.012,
          range(0.12, 0.9),
          pick(frost ? [0xa1e3ff, 0xd4f4ff, 0x70cced] : [0x68c8ae, 0x68c8ae, 0x38afa1, 0xaeecce]),
          -0.25,
        )
      }
      box(
        x + range(-2.2, 2.2),
        -0.975,
        z,
        range(0.04, 0.18),
        0.01,
        range(0.11, 1.3),
        pick(frost ? [0x3588b9, 0x3394b9, 0x227fa2] : [0x43b5ab, 0x218e98, 0x20999d]),
        0.1,
      )
    }
  scene.add(finish(false))
}
function mesa(x, z, r, h) {
  const n = 7 + Math.floor(rnd() * 4),
    a = rnd(),
    shape = Array.from({ length: n }, (_, i) => [
      Math.cos((tau * i) / n + a) * range(0.84, 1.12),
      Math.sin((tau * i) / n + a) * range(0.81, 1.1),
    ])
  let prev
  for (let [y, w, base] of [
    [-0.14, 1.02, 0],
    [0.18, 0.97, jungle ? 0x48453c : frost ? 0x344557 : 0x9e442f],
    [0.34, 0.87, jungle ? 0x594d43 : frost ? 0x4d647f : 0xb45336],
    [0.38, 0.83, jungle ? 0x756656 : frost ? 0x7e9cbb : 0xd66a3a],
    [0.46, 0.88, jungle ? 0x728641 : frost ? 0xa6c8e5 : 0x963c2b],
    [0.79, 0.79, jungle ? 0x4b5344 : frost ? 0x445d7e : 0xbc5032],
    [0.86, 0.8, jungle ? 0x61664c : frost ? 0x577692 : 0xda7240],
    [0.96, 0.79, jungle ? 0x577538 : frost ? 0xbed5e8 : 0xc25a33],
    [1, 0.68, jungle ? 0x6f9837 : frost ? 0xe9faff : 0xea8b4c],
  ]) {
    let ring = shape.map(([u, v]) => [x + u * r * w + y * r * 0.1, y * h, z + v * r * w])
    if (prev)
      for (let i = 0; i < n; i++) {
        let k = (i + 1) % n
        poly(
          [prev[i], ring[i], ring[k], prev[k]],
          [0, 1, 2, 0, 2, 3],
          col
            .set(volcanic ? (y > 0.9 ? 0x906774 : y < 0.38 ? 0x543d4c : 0x70444b) : base)
            .multiplyScalar(range(0.83, 1.13)),
        )
      }
    prev = ring
  }
  for (let i = 0; i < n; i++)
    poly(
      [[x, h, z], prev[(i + 1) % n], prev[i]],
      [0, 1, 2],
      volcanic ? 0x7d5968 : jungle ? 0x81b03c : frost ? 0xe0f5ff : 0xe88049,
    )
}
function cactus(x, z, s) {
  origin(x, z, rnd() * 3, s)
  part(bar, 0, 1.13, 0, 0.54, 2.35, 0.54, 0x40795c)
  part(ball, 0, 2.29, 0, 0.54, 0.51, 0.54, 0x558459)
  for (let a of [-1, 1]) {
    let y = a === 1 ? 1.18 : 0.64
    part(bar, a * 0.36, y, 0, 0.35, 0.64, 0.35, 0x386953, 0, 0, 1.42)
    part(bar, a * 0.61, y + 0.4, 0, 0.34, 0.96, 0.34, 0x518557)
    part(ball, a * 0.61, y + 0.86, 0, 0.36, 0.33, 0.36, 0x71924d)
  }
  if (rnd() < 0.4) part(ball, 0, 2.56, 0, 0.29, 0.26, 0.29, 0xde3924)
  origin()
}
function junk(x, z, a) {
  origin(x, z, a)
  let n = pick([1, 2, 3])
  for (let i = 0; i < n; i++) {
    let c = pick([rust, rust, iron, 0x187883, gold]),
      x = i * 0.82
    cyl(x, 0.55, 0, 0.8, 1.1, c)
    for (let y of [0.12, 0.78, 1.09]) cyl(x, y, 0, 0.83, 0.08, ink)
    cyl(x, 1.12, 0, 0.58, 0.04, c)
  }
  box(-1, 0.54, 0.22, 1.2, 1, 1, 0x87523b)
  for (let x of [-1.4, -0.6]) box(x, 0.54, 0.22, 0.11, 1.05, 1.08, iron)
  origin()
}
const botany = jungle ? jungleModels() : null
const leafMaterial = jungle
  ? new T.MeshStandardMaterial({ roughness: 0.92, vertexColors: true, flatShading: true, side: T.DoubleSide })
  : null
function plant(key) {
  for (const [vertices, faces, swatch] of botany[key]) {
    const indices = []
    for (const f of faces) for (let i = 2; i < f.length; i++) indices.push(f[0], f[i - 1], f[i])
    poly(vertices, indices, parseInt(swatch, 16))
  }
  return finish(true, leafMaterial)
}
function classicProp(p) {
  if (p.kind === 'tree') return plant(p.mesh)
  const k = p.kind
  if (k === 'rock') {
    const r = p.r
    mesa(0, 0, r, r * range(0.92, 1.33))
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8 + range(-0.16, 0.16),
        v = range(0.18, 0.37) * r
      mesa(Math.cos(a) * r * 0.83, Math.sin(a) * r * 0.83, v, v * range(0.65, 1.4))
    }
    for (let i = 0; i < r * 6; i++) {
      const a = rnd() * tau,
        v = range(0.15, 0.83)
      part(
        ball,
        Math.cos(a) * r * 1.16,
        0.1,
        Math.sin(a) * r * 1.13,
        v,
        v * 0.82,
        v,
        pick(
          jungle
            ? [0x666b52, 0x89876a, 0x9c994f]
            : frost
              ? [0x537899, 0x8597ae, 0xaecee3]
              : [0xb24e2b, 0xc0603d, 0xe58a50],
        ),
        a,
      )
    }
  } else if (k === 'cactus') cactus(0, 0, 1)
  else if (k === 'pine') {
    cyl(0, 0.64, 0, 0.37, 1.28, 0x58424a)
    for (const [y, w, h, c] of [
      [0.5, 2.25, 1.8, 0x174055],
      [1.22, 1.89, 1.63, 0x145467],
      [1.95, 1.41, 1.68, 0x226675],
    ]) {
      part(cone, 0, y + h * 0.5, 0, w, h, w, c, y)
      part(cone, 0, y + h * 0.665, 0, w * 0.85, h * 0.79, w * 0.85, 0xe1f6ff, y)
    }
    part(ball, 0, 0.06, 0, 1.45, 0.43, 1.5, 0xe8faff)
  } else if (k === 'scrap') junk(0, 0, 0)
  else if (k === 'fence') {
    for (let j = -1; j < 2; j++) {
      box(1.95 * j, 0.7, 0, 0.2, 1.4, 0.2, ink)
      box(1.95 * j, 1.42, 0, 0.22, 0.17, 0.22, gold)
    }
    for (let h of [0.48, 0.99]) box(0, h, 0, 4, 0.29, 0.12, 0x805038)
  } else {
    rb(0, 0.29, 0, 3.98, 0.58, 1.83, ink)
    rb(0, 1.23, 0, 3.91, 1.75, 1.39, rust)
    rb(0, 1.22, 0, 3.34, 1.28, 1.49, black)
    rb(0, 2.01, 0, 3.5, 0.26, 1.32, iron)
    for (const s of [-1, 1]) {
      rb(s * 1.745, 1.13, 0, 0.39, 2.26, 1.64, iron)
      box(s * 1.745, 2.28, 0, 0.31, 0.16, 1.56, gold)
      cyl(1.29 * s, 2.29, 0, 0.23, 0.33, 0xff4333)
      for (let j = -3; j <= 3; j++) box(j * 0.47, 1.21, 0.751 * s, 0.227, 1.11, 0.06, gold, 0, 0, -0.394)
    }
    for (let j = -3; j <= 3; j++) box(j * 0.414, 2.145, 0, 0.224, 0.036, 1.09, gold, 0.324)
  }
  return finish()
}
function rubble(stone) {
  if (stone) {
    for (let i = 0; i < 31; i++) {
      const a = rnd() * tau,
        d = range(0.11, 1.21),
        r = range(0.105, 0.4)
      part(
        ball,
        Math.sin(a) * d,
        0.04,
        Math.cos(a) * d,
        r,
        range(0.08, 0.35),
        r * 0.86,
        pick(
          jungle
            ? [0x544d42, 0x71725c, 0x626e43, 0x63542b]
            : frost
              ? [0x425979, 0x7087a1, 0x93bacf, 0xa6c8ef]
              : [rust, 0xc26c33, 0xad4f30, 0xed8d49],
        ),
        a,
      )
    }
  } else {
    for (let i = 0; i < 13; i++)
      box(
        range(-1.86, 1.86),
        0.066,
        range(-0.89, 0.89),
        range(0.23, 0.89),
        0.141,
        0.288,
        pick([iron, ink, gold, rust]),
        rnd() * tau,
        range(-0.2, 0.2),
        range(-0.25, 0.25),
      )
    for (const s of [-1, 1]) box(s * 1.52, 0.118, 0, 0.4, 0.235, 1.57, ink)
  }
  return finish(false)
}
const features = new Map()
function makeScenery() {
  for (const p of scenery) {
    const root = new T.Group()
    root.position.set(p.x, 0, p.z)
    root.rotation.y = p.angle
    root.scale.setScalar(p.scale)
    const solid = prefab(p.mesh || p.kind, () => classicProp(p))
    root.add(solid)
    let remains
    if (p.kind === 'tree') {
      remains = prefab('stump', () => plant('stump'))
      root.add(remains)
    } else if (p.solid) {
      const rock = p.kind === 'rock'
      remains = prefab(rock ? 'rock-pile' : 'metal-pile', () => rubble(rock))
      if (rock) remains.scale.set(p.r, 1.18, p.r)
      root.add(remains)
    }
    features.set(p, { root, solid, remains })
    fixedWorld.add(root)
  }
}
// Falling crowns are dynamic while the stump stays in cached scenery.
// The simulation immediately frees the roots for the next order.
const falling = new Map()
function tipTrees() {
  for (const [p, drop] of falling) {
    const t = game.time - (p.fall?.at ?? 0)
    if (!p.fall || t >= 1.13 || t < 0) {
      drop.removeFromParent()
      falling.delete(p)
      continue
    }
    const a = clamp(t / 0.77, 0, 1)
    const settle = clamp((t - 0.77) / 0.36, 0, 1)
    drop.rotation.x = 1.48 * a * a - 0.17 * Math.sin(settle * Math.PI) * Math.exp(-2 * settle)
    drop.position.y = 0.12 - 2.85 * settle * settle
  }
}
let lastTerrain = -1
function updateScenery() {
  if (lastTerrain === game.terrainRevision) return
  lastTerrain = game.terrainRevision
  for (const [p, { solid, remains }] of features) {
    solid.visible = p.hp > 0
    if (!remains) continue
    if (p.kind === 'tree') {
      remains.visible = !p.hp
      solid.scale.y = 1 - 0.065 * p.stage
      solid.rotation.z = p.stage * 0.063
      if (p.fall && !falling.has(p) && game.time - p.fall.at < 1.13) {
        const drop = new T.Group()
        drop.position.set(p.x, 0, p.z)
        drop.rotation.order = 'YXZ'
        drop.rotation.y = p.fall.angle
        const crown = solid.clone()
        crown.visible = true
        crown.rotation.set(0, p.angle - p.fall.angle, 0)
        crown.scale.setScalar(p.scale)
        drop.add(crown)
        groundEffects.add(drop)
        falling.set(p, drop)
      }
      continue
    }
    remains.visible = p.stage > 0
    solid.scale.y = [1, 0.72, 0.44, 0][p.stage]
    solid.rotation.z = p.stage * (p.kind === 'rock' ? 0.026 : 0.074)
    solid.rotation.x = p.stage * (p.kind === 'rock' ? -0.03 : 0.093)
  }
}

function nature() {
  for (let i = 0; i < 310; i++) {
    let x = range(-W - 46, W + 46),
      z = range(-H - 46, H + 46)
    if ((Math.abs(x) > W + 6 || Math.abs(z) > H + 6) && Math.abs(x) > 24 * spacing)
      mesa(x, z, range(2, 8), range(2, 11))
  }
  scene.add(finish())
  for (let i = 0; i < (mission ? (1900 * (W + 16) * (H + 10)) / (136 * 94) : 1900); i++) {
    let x = range(-W - 16, W + 16),
      z = range(-H - 10, H + 10)
    if (
      (jungle && surfaceAt(x, z) === 'swamp') ||
      channels.some((s) => wet(x, z, s, 0.3)) ||
      [...flags, ...buildings].some((a) => dist(a, { x, z }) < (a.kind === 'flag' ? 2.6 : 5.7)) ||
      (Math.abs(Math.abs(x) - Math.abs(startX)) < 8 && Math.abs(z - startZ * Math.sign(-x)) < 6) ||
      game.units.some((u) => !u.team && dist(u, { x, z }) < 3.7)
    )
      continue
    if (i < (mission ? (670 * (W + 16) * (H + 10)) / (136 * 94) : 670)) {
      let c = pick(
          jungle
            ? [0x448832, 0xaac636, 0x568729, 0x318647]
            : frost
              ? [0x90b5d5, 0x8db7cc, 0xe3f6ff, 0x92aec4]
              : [0x869244, 0xbe712e, 0xd39738, 0x777d36],
        ),
        h = range(0.33, 0.9)
      for (let j = 0; j < 7; j++)
        part(
          cone,
          x + range(-0.27, 0.27),
          0.22,
          z + range(-0.25, 0.25),
          0.2,
          h * range(0.6, 1.5),
          0.23,
          c,
          rnd() * 6,
          range(-1, 1),
        )
    } else {
      let size = range(0.2, 0.7)
      for (let j = 0; j < 4; j++)
        part(
          ball,
          x + rnd() * 1.7,
          0.03,
          z + rnd(),
          size * rnd() + 0.1,
          size * range(0.25, 0.68),
          size,
          pick(
            jungle
              ? [0x625f3d, 0x9d8b50, 0x946c47, 0x647733]
              : frost
                ? [0x8298a7, 0x6498b2, 0xaecae1, 0xb7d2ef]
                : [0xb77146, 0xd3884d, 0x975734, 0xe5894e],
          ),
          rnd() * 4,
        )
    }
  }
  scene.add(finish())
}
function stripes(x, y, z, n, side = 1) {
  box(x, y, z, 0.42 * n, 0.46, 0.085, black)
  for (let i = 0; i < n; i++)
    box(x + (i - (n - 1) / 2) * 0.42, y, z + side * 0.052, 0.22, 0.46, 0.045, gold, 0, 0, -0.45)
}
function aerial(x, y, z, h) {
  cyl(x, y + h / 2, z, 0.085, h, ink)
  cyl(x, y + h * 0.22, z, 0.23, h * 0.44, iron)
  cyl(x, y + h, z, 0.18, 0.24, 0xff3a0c)
}
function mill(kind, team) {
  let c = color[team],
    base = kind === 'hq',
    car = kind === 'car',
    h = base ? 3.7 : 2.7,
    w = base ? 9.8 : 7.6,
    d = base ? 7.4 : 5.7
  rb(0, 0.27, 0, w + 0.54, 0.65, d + 0.54, ink)
  rb(0, 0.59, 0, w, 0.46, d, silver)
  rb(0, h / 2 + 0.39, 0, w - 0.56, h, d - 0.53, iron)
  rb(0, h - 0.05, 0, w - 0.23, 0.84, d - 0.24, c)
  rb(0, h + 0.5, 0, w - 0.46, 0.48, d - 0.52, black)
  rb(0, h + 0.8, 0, w - 0.65, 0.32, d - 0.73, base ? c : 0x858283)
  for (let s of [-1, 1]) {
    for (let f of [-1, 1]) {
      let x = s * (w / 2 - 0.73),
        z = f * (d / 2 - 0.7)
      rb(x, h * 0.51, z, 1.34, h + 0.4, 1.42, ink)
      box(x, h * 0.72, z, 1.39, h * 0.49, 1.5, c)
      box(x, h * 0.23, z, 1.56, 0.76, 1.6, silver)
      rb(x, h + 0.36, z, 1.34, 0.4, 1.4, iron)
      box(x, h + 0.61, z, 0.72, 0.14, 0.67, gold)
    }
    for (let i = 0; i < 6; i++)
      box(s * (w / 2 - 0.21), h * 0.51, -1.35 + i * 0.54, 0.25, h * 0.52, 0.24, black)
    box((s * w) / 2, h * 0.54, 0, 0.29, 0.26, 2.4, c)
    // recessed garage door and hazard header
    let z = (s * d) / 2
    box(0, h * 0.45, z, 4.27, h * 0.85, 0.2, black)
    for (let j = 0; j < 6; j++)
      box(0, 0.74 + (j * (h - 0.97)) / 6, z + s * 0.13, 3.54, ((h - 0.97) / 6) * 0.79, 0.09, iron)
    for (let k of [-1, 1]) {
      box(k * 2, h * 0.51, z + s * 0.17, 0.32, h * 0.79, 0.42, 0x89949a)
      box(k * 1.62, h * 0.62, z + s * 0.24, 0.13, 0.43, 0.09, 0xffdb40)
    }
    stripes(0, h * 0.87, z + s * 0.35, 10, s)
    for (let k of [-1, 1]) box(k * 1.77, 0.16, z + s * 0.7, 0.32, 0.24, 1.62, gold, 0, s * 0.14)
  }
  if (base) {
    rb(0, h + 1.24, 0, 5.9, 0.83, 4.4, ink)
    rb(0, h + 1.85, 0, 5.55, 1.08, 4.03, c)
    rb(0, h + 2.35, 0, 5.72, 0.38, 4.2, black)
    rb(0, h + 2.6, 0, 5.44, 0.32, 4, bone)
    for (let s of [-1, 1]) {
      box(0, h + 1.88, s * 2.03, 4.88, 0.61, 0.09, black)
      for (let j = -2; j <= 2; j++) box(j * 0.96, h + 1.91, s * 2.1, 0.78, 0.28, 0.05, 0x74dadd)
      box(s * 2.8, h + 1.88, 0, 0.1, 0.6, 3, black)
      for (let j = -1; j < 2; j++) box(s * 2.86, h + 1.91, j, 0.05, 0.28, 0.75, 0x54bed8)
    }
    cyl(0, h + 2.92, 0, 2.35, 0.36, ink)
    cyl(0, h + 3.12, 0, 1.89, 0.16, c)
    for (let s of [-1, 1]) aerial(-3.45, h + 1, s * 1.09, s === 1 ? 2.45 : 4.7)
    cyl(3.35, h + 1.5, -0.4, 0.51, 1.4, iron)
    part(tube, 3.35, h + 2.3, -0.4, 2.44, 0.31, 2.44, bone, 0.25, -0.67, -0.44)
    cyl(3.35, h + 2.86, -0.4, 0.1, 1.1, black)
    cyl(3.35, h + 3.4, -0.4, 0.38, 0.32, gold)
  } else {
    rb(-0.62, h + 1.19, 0.25, 3.55, 0.63, 3.44, c)
    for (let i = 0; i < 7; i++) box(-0.65, h + 1.53, -0.92 + i * 0.39, 2.6, 0.09, 0.19, ink)
    for (let i = 0; i < 2; i++) {
      let x = 2,
        z = -1.24 + 2.3 * i,
        b = h + 1,
        l = i ? 2.3 : 3.72
      cyl(x, b + 0.14, z, 1.7, 0.45, black)
      cyl(x, b + l / 2, z, 1.03, l, iron)
      for (let f of [0.24, 0.49, 0.79, 0.96]) cyl(x, b + l * f, z, 1.12, l * 0.14, f === 0.49 ? bone : c)
      cyl(x, b + l, z, 1.29, 0.35, ink)
      cyl(x, b + l + 0.19, z, 0.93, 0.06, 0x141219)
    }
    if (car) for (let s of [-1, 1]) cyl(-2.87, h + 1.23, s * 0.95, 1.24, 1.6, rust, Math.PI / 2)
    else aerial(-2.8, h + 1, -1.4, 1.94)
  }
  return finish()
}
function flag(team) {
  const c = team ? color[team] : bone
  cyl(0, 0.1, 0, 3.69, 0.23, ink)
  cyl(0, 0.25, 0, 3.32, 0.19, c)
  cyl(0, 0.41, 0, 2.78, 0.27, iron)
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8
    box(Math.sin(a) * 1.44, 0.47, Math.cos(a) * 1.44, 0.59, 0.37, 0.45, ink, a)
    box(Math.sin(a) * 1.46, 0.69, Math.cos(a) * 1.46, 0.41, 0.13, 0.24, gold, a)
  }
  cyl(0, 0.79, 0, 1.34, 0.73, black)
  cyl(0, 1.12, 0, 1.42, 0.24, c)
  cyl(0, 2.99, 0, 0.17, 4.3, ink)
  cyl(0, 5.15, 0, 0.32, 0.29, gold)
  for (let i = 0; i < 12; i++) {
    let a = i / 12
    box(
      0.22 + i * 0.194,
      4.27 - 0.18 * a,
      Math.sin(a * 7) * 0.23,
      0.245,
      1.32,
      0.08,
      c,
      -Math.cos(a * 7) * 0.55,
    )
    if (i === 2 || i === 3)
      box(
        0.22 + i * 0.194,
        4.27 - 0.18 * a,
        Math.sin(a * 7) * 0.23,
        0.21,
        1.32,
        0.1,
        team ? bone : iron,
        -Math.cos(a * 7) * 0.55,
      )
  }
  return finish()
}
function bridge(alive) {
  for (let s of [-1, 1]) {
    for (let f of [-1, 1]) {
      box(4.5 * s, -0.2, 2.93 * f, 0.88, 2.5, 0.87, iron)
      box(4.5 * s, 0.68, 2.93 * f, 1, 0.6, 1, gold)
      box(4.5 * s, 1.04, 2.93 * f, 1.02, 0.16, 1.02, ink)
    }
    if (alive) {
      box(0, 0.25, 2.93 * s, 9.3, 0.7, 0.42, black)
      box(0, 1.32, 2.93 * s, 9.1, 0.23, 0.27, gold)
      for (let j = -4; j <= 4; j++) box(j, 0.94, 2.93 * s, 0.24, 1.44, 0.25, iron, 0, 0, j % 2 ? 0.62 : -0.62)
      stripes(0, 0.36, 3.17 * s, 18, s)
    }
  }
  if (alive) {
    box(0, -0.08, 0, 10, 0.4, 5.91, ink)
    for (let i = -9; i <= 9; i++) {
      box(i * 0.52, 0.17, 0, 0.47, 0.13, 5.6, i % 2 ? iron : 0x64636a)
      for (let s of [-1, 1]) box(i * 0.52, 0.25, s * 2.25, 0.48, 0.06, 0.19, gold)
      if (i % 3 === 0) box(i * 0.52, 0.25, 0, 0.7, 0.05, 0.12, bone)
    }
  } else
    for (let i = 0; i < 13; i++) box(range(-4, 4), -0.64, range(-2, 2), 1, 0.25, 3, iron, rnd(), rnd(), rnd())
  return finish()
}
// Reusable robot joints. The same head, visor and arm geometry are used in a vehicle.
const robotScale = [1, 0.85, 1.14]
function robotPiece(t, team, piece) {
  const c = color[team]
  if (piece === 'foot') {
    cyl(0, -0.22, 0, 0.29, 0.55, iron)
    rb(0, -0.41, 0.08, 0.56, 0.4, 0.78, black)
    box(0, -0.34, 0.09, 0.58, 0.14, 0.72, iron)
    box(0, -0.31, 0.45, 0.32, 0.09, 0.05, c)
  } else if (piece === 'trunk') {
    rb(0, 0, 0, 1.04, 0.75, 0.73, ink)
    rb(0, 0.15, 0.08, 0.97, 0.45, 0.82, c)
    box(0, 0.16, 0.5, 0.49, 0.25, 0.07, black)
    box(0, 0.16, 0.55, 0.29, 0.11, 0.04, gold)
    cyl(0, 0.44, 0, 0.56, 0.23, silver)
    // battery pack
    rb(0, 0.06, -0.4, 0.74, 0.57, 0.34, iron)
    for (let i = 0; i < 3; i++) box(0, i * 0.13 - 0.09, -0.58, 0.46, 0.066, 0.05, black)
  } else if (piece === 'head') {
    rb(0, 0, 0, 1.54, 1.11, 1.23, c)
    rb(0, -0.05, 0.51, 1.37, 0.79, 0.45, black)
    box(0.34, 0.559, 0, 0.16, 0.022, 1.05, bone)
    for (let f of [-1, 1]) {
      cyl(f * 0.79, -0.07, 0, 0.61, 0.23, ink, 0, 1.571)
      cyl(f * 0.92, -0.07, 0, 0.39, 0.09, iron, 0, 1.571)
      cyl(f * 0.98, -0.07, 0, 0.17, 0.055, gold, 0, 1.571)
      box(f * 0.37, -0.04, -0.625, 0.41, 0.13, 0.048, ink)
    }
    if (t === 1) {
      box(0, 0.56, -0.3, 1.99, 0.18, 0.35, ink)
      box(0, 0.57, -0.05, 0.27, 0.05, 1.04, bone)
    }
    if (t === 2) {
      rb(0, 0.57, 0, 1.52, 0.25, 1.18, ink)
      for (let f of [-1, 1]) box(f * 0.42, 0.707, 0, 0.24, 0.05, 1.04, gold)
    }
  } else if (piece === 'eyes') {
    for (let f of [-1, 1]) {
      rb(
        f * 0.29,
        0,
        0,
        t === 1 ? 0.4 : 0.18,
        t === 1 ? 0.19 : 0.39,
        0.075,
        t === 1 ? 0x59fcff : 0xffffae,
        0,
        0,
        t === 2 ? -0.37 * f : 0,
      )
    }
  } else if (piece === 'aerial') {
    aerial(0, 0, 0, t === 1 ? 0.94 : 0.66)
  } else if (piece === 'arm' || piece === 'tool') {
    rb(0, 0, 0, 0.45, 0.56, 0.63, c)
    cyl(0, -0.29, 0.07, 0.35, 0.47, black, -0.31)
    if (t === 2) rb(0, 0.04, 0, 0.61, 0.68, 0.85, iron)
    if (piece === 'tool') {
      rb(0, -0.19, 0.57, 0.47, 0.49, 0.99, ink)
      cyl(0, -0.14, 1.16, 0.29, 0.44, silver, Math.PI / 2)
      cyl(0, -0.14, 1.35, 0.32, 0.19, black, Math.PI / 2)
    } else {
      rb(0, -0.64, 0.18, 0.43, 0.48, 0.44, c)
      cyl(0, -0.83, 0.18, 0.42, 0.12, iron)
      rb(0, -0.99, 0.19, 0.39, 0.31, 0.4, black)
      for (let x of [-0.135, 0.045, 0.225]) rb(x, -1.15, 0.22, 0.13, 0.26, 0.23, silver)
    }
  }
  return finish()
}
function mount(parent, child, x = 0, y = 0, z = 0) {
  child.position.set(x, y, z)
  parent.add(child)
  return child
}
function rig(parent, t, team, pilot = false) {
  let part = (k) => prefab('bot-' + t + '-' + team + k, () => robotPiece(t, team, k))
  const base = mount(parent, new T.Group()),
    trunk = mount(base, part('trunk'), 0, 0.85),
    head = mount(trunk, part('head'), 0, 1.04),
    eyes = mount(head, part('eyes'), 0, -0.05, 0.753),
    antenna = mount(head, part('aerial'), -0.52, 0.4, -0.31),
    left = mount(trunk, part('arm'), -0.76, 0.17, 0.04),
    right = mount(trunk, part(pilot ? 'arm' : 'tool'), 0.76, 0.17, 0.04)
  base.scale.setScalar(pilot ? 0.83 : robotScale[t])
  const feet = pilot ? [] : [-1, 1].map((f) => mount(base, part('foot'), f * 0.32, 0.61))
  return { base, t, trunk, head, eyes, antenna, left, right, feet }
}
function lid(team) {
  cyl(0, 0, 0.82, 1.66, 0.15, iron)
  cyl(0, 0.11, 0.82, 1.45, 0.12, color[team])
  box(0, 0.18, 0.82, 0.22, 0.055, 1.3, bone)
  cyl(0, -0.1, 0.82, 1.39, 0.07, ink)
  cyl(0, -0.15, 0.82, 0.95, 0.055, 0x44464a)
  cyl(0, 0, 0, 0.2, 0.85, ink, 0, Math.PI / 2)
  return finish()
}
function addHatch(s, u) {
  const team = u.reservedFor?.team ?? u.team
  const size = u.t === 3 ? 0.89 : u.t === 5 ? 1.18 : 1
  let top = mount(
    s.body,
    new T.Group(),
    0,
    (u.t === 3 ? 2.22 : 2.52) * size,
    (u.t === 3 ? 0.22 : -0.19) * size,
  )
  top.scale.setScalar(size)
  mount(
    top,
    prefab('rim', () => {
      cyl(0, 0.04, 0, 1.79, 0.15, iron)
      cyl(0, 0.135, 0, 1.55, 0.09, black)
      return finish()
    }),
  )
  s.lid = mount(
    top,
    prefab('lid' + team, () => lid(team)),
    0,
    0.235,
    -0.82,
  )
  if (!u.pilot) {
    if (!u.fixed && !u.reservedFor && !u.abandonedBy) {
      s.sealed = top
      top.visible = blenderMode
      return
    }
    s.lid.rotation.x = -1.98
    return
  }
  s.rider = rig(top, u.pilot.t, team, true)
  s.rider.base.visible = false
  s.open = u.hatchOpen ?? (game.time - u.returnTime < 0.25 ? 0.46 : 0)
}
const smooth = (x) => {
  x = clamp(x, 0, 1)
  return x * x * (3 - 2 * x)
}
const phase = (x, len, edge = 0.38) => smooth(x / edge) * smooth((len - x) / edge)
// Idle props use the same material and lights as the characters.
function oilCan() {
  const yellow = 0xffd12d,
    blue = 0x143346
  cyl(0, 0, 0, 0.68, 0.94, blue)
  for (let sign of [-1, 1]) {
    cyl(0, sign * 0.46, 0, 0.73, 0.079, silver)
    cyl(0, sign * 0.32, 0, 0.696, 0.115, yellow)
  }
  cyl(0, 0.5, 0, 0.575, 0.035, iron)
  cyl(0, 0.524, -0.15, 0.19, 0.02, black)
  box(0, 0.54, 0.07, 0.115, 0.025, 0.236, bone)
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2
    origin(0, 0, a)
    // A black oil drop in a yellow badge, readable from either side.
    cyl(0, 0, 0.342, 0.476, 0.025, yellow, Math.PI / 2)
    part(ball, 0, -0.055, 0.365, 0.202, 0.192, 0.044, black)
    part(cone, 0, 0.059, 0.364, 0.194, 0.234, 0.04, black)
  }
  return finish()
}
function sprocket() {
  // Hollow, striped scrap cog with alternating worn teeth.
  for (let i = 0; i < 12; i++) {
    let a = (i * tau) / 12
    const p = (r, y) => [r * Math.sin(a), y, r * Math.cos(a)]
    box(...p(0.236, 0), 0.161, 0.36, 0.19, i % 2 ? iron : 0x778893, a)
    box(...p(0.344, 0), 0.139, 0.29, 0.118, i % 3 === 0 ? rust : ink, a)
    for (const s of [-1, 1]) {
      box(...p(0.234, s * 0.187), 0.135, 0.045, 0.147, i % 3 === 0 ? gold : bone, a)
      box(...p(0.136, s * 0.184), 0.077, 0.052, 0.04, black, a)
    }
  }
  return finish()
}
function cartoonStar() {
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5
    part(cone, -Math.sin(a) * 0.12, Math.cos(a) * 0.12, 0, 0.193, 0.31, 0.095, 0xffd32b, 0, 0, a)
  }
  part(ball, 0, 0, 0, 0.215, 0.21, 0.115, 0xffe332)
  return finish(false)
}
function snooze() {
  for (const i of [-1, 1]) box(0, i * 0.16, 0, 0.36, 0.085, 0.075, bone)
  box(0, 0, 0, 0.086, 0.454, 0.077, bone, 0, 0, -0.73)
  return finish(false)
}
function accessory(r, key, parent, fn) {
  const o = (r.items[key] ??= mount(parent, prefab('rest-' + key, fn)))
  o.visible = true
  return o
}
const lookHand = new T.Vector3(),
  armAxis = new T.Vector3(0, -1.06, 0.2).normalize(),
  aim = new T.Quaternion()

function playBreak(r, u, time, yaw, root) {
  const action = u.rest
  if (!action) return
  const { base, trunk, left, right, eyes, head, antenna, feet } = r
  const { players, start, duration, kind } = action
  const t = time - start
  if (t <= 0 || t >= duration) return
  const weight = phase(t, duration, 0.54)
  const second = players[0] !== u,
    partner = players[second ? 0 : 1],
    size = robotScale[u.t]
  const angle = partner
    ? Math.atan2(partner.x - u.x, partner.z - u.z)
    : view.yaw + (kind === 'oil' ? -0.82 : 0.22)
  const gap = partner ? dist(u, partner) : 0
  const localYaw = Math.atan2(Math.sin(angle - yaw), Math.cos(angle - yaw))
  const mix = (v, w) => v + (w - v) * weight
  const tilt = (obj, x, y, z) =>
    obj.rotation.set(mix(obj.rotation.x, x), mix(obj.rotation.y, y), mix(obj.rotation.z, z), 'YXZ')
  const bounce = (at, width) => phase(t - at, width, width * 0.48)
  const cue = (at, name) => {
    if (
      t >= at &&
      (second ? (action.last2 ?? -1) : action.last) < at &&
      Math.abs(view.x - u.x) < view.width * 0.58 &&
      Math.abs(view.z - u.z) < view.width * 0.51
    )
      sound(name)
  }
  base.rotation.y = mix(base.rotation.y, localYaw)
  trunk.position.y = mix(trunk.position.y, 0.854 + 0.025 * Math.sin(t * 4))
  tilt(trunk, 0, 0, 0)
  tilt(head, -0.13, 0, 0)
  tilt(left, -0.3, 0, -0.23)
  tilt(right, 0.39, 2.77, 0.14)
  for (const f of feet) f.position.y = mix(f.position.y, 0.61)
  function stepForward(offset) {
    base.position.set(Math.sin(localYaw) * offset * weight, 0, Math.cos(localYaw) * offset * weight)
  }
  function dizzy(power) {
    for (let i = 0; i < 3; i++) {
      const star = accessory(r, 'star' + i, base, cartoonStar)
      const a = t * 5 + (i * tau) / 3
      star.position.set(Math.sin(a) * 0.97, 2.88 + Math.sin(2 * a) * 0.12, Math.cos(a) * 0.97)
      star.scale.setScalar(power)
      star.rotation.set(-view.pitch, view.yaw - angle, a, 'YXZ')
    }
  }
  if (kind === 'nap') {
    const sit = phase(t - 0.12, duration - 0.24, 0.76),
      sleep = phase(t - 1.42, 4.92, 0.68)
    const breath = Math.sin(t * 3.1)
    trunk.position.y = mix(trunk.position.y, 0.85 - 0.42 * sit + 0.025 * breath)
    tilt(trunk, -0.25 * sit, 0, 0.054 * breath * sleep)
    tilt(head, 0.1 + sleep * (0.36 + 0.158 * breath) - 0.43 * bounce(5.77, 0.85), 0.08 * breath, 0.28 * sleep)
    tilt(left, -1.01 * sit, 0, -0.22)
    tilt(right, 0.15, 2.77, 0.18)
    eyes.scale.y *= 1 - sleep * 0.93
    antenna.rotation.z += sleep * 0.31 * Math.sin(t * 3)
    feet.forEach((f, i) => {
      f.rotation.x = mix(0, -1.48 * sit)
      f.rotation.y = (i ? 1 : -1) * 0.19 * sit
      f.position.x = (i ? 1 : -1) * (0.32 + 0.116 * sit)
      f.position.y = 0.61 - 0.084 * sit
      f.position.z = (0.39 + (i ? 0.04 : 0)) * sit
    })
    for (let i = 0; i < 3; i++) {
      const z = accessory(r, 'sleep' + i, base, snooze),
        f = (t * 0.57 + i / 3) % 1
      z.scale.setScalar(sleep * phase(f, 1, 0.21) * (0.52 + f * 0.9))
      z.position.set(0.56 + 0.72 * f + 0.08 * Math.sin(10 * f), 2.02 + f * 1.6, 0.38)
      z.rotation.set(-view.pitch, view.yaw - angle, 0.18 * Math.sin(t + f * 4), 'YXZ')
    }
    cue(1.95, 'snore')
    cue(4.04, 'snore')
  } else if (kind === 'oil') {
    const sip = phase(t - 1.04, 3.04, 0.72),
      gulp = bounce(1.83, 0.41) + bounce(2.53, 0.39) + bounce(3.21, 0.36)
    const hiccup = bounce(4.37, 0.38)
    const pull = phase(t - 0.1, 5.25, 0.78)
    tilt(trunk, -0.086 * sip, 0.04, 0.05 * hiccup)
    tilt(head, 0.23 - 0.84 * sip - 0.13 * gulp - 0.62 * hiccup, -0.14 + 0.14 * sip, 0.09 - 0.31 * hiccup)
    tilt(left, -0.34 - 0.72 * pull - 0.998 * sip - 0.1 * gulp, 0.21 + 0.045 * sip, -0.14 + 0.14 * sip)
    trunk.position.y += hiccup * 0.156
    eyes.scale.y *= 1 - 0.88 * gulp
    antenna.rotation.z += 0.73 * hiccup
    const can = accessory(r, 'oil', trunk, oilCan)
    // Wrist trajectory is derived from the animated shoulder, including each gulp.
    can.position.set(0, -1.065, 0.205).applyQuaternion(left.quaternion).add(left.position)
    can.position.x += 0.289
    can.position.y += 0.083 + 0.086 * sip
    can.position.z += 0.157
    can.rotation.set(-1.85 * sip - 0.14 * gulp, -0.07, -0.12 + 0.17 * sip, 'YXZ')
    can.scale.setScalar(phase(t - 0.32, 4.95, 0.26))
    cue(0.79, 'tab')
    cue(1.96, 'gulp')
    cue(2.64, 'gulp')
    cue(3.32, 'gulp')
    cue(4.48, 'hic')
  } else if (kind === 'prank') {
    // Tap the other bot's headset twice. The return tap comes from the victim.
    const back = t > 3.1,
      attacker = second === back
    const reach = phase(t - 0.41, 2.47, 0.56) + phase(t - 3.18, 2.4, 0.51)
    const tap = bounce(1.05, 0.47) + bounce(1.87, 0.45) + bounce(3.89, 0.51)
    const impact = bounce(1.23, 0.54) + bounce(2.03, 0.54) + bounce(4.09, 0.61)
    const tickle = phase(t - 1.29, 1.57, 0.26) + phase(t - 4.1, 1.43, 0.31)
    const otherSize = robotScale[partner.t]
    const advance = clamp(gap - (1.58 * size + 0.61 * otherSize), 0, 1.48)
    if (attacker) {
      stepForward(advance * reach)
      tilt(head, -0.15 - 0.17 * reach, 0.12 * Math.sin(6 * t), 0.17 * reach)
      tilt(trunk, 0.12 * tap, 0, Math.sin(t * 22) * tickle * 0.1)
      eyes.scale.y *= 1 - 0.62 * reach
      // Reach in local shoulder coordinates so Zip can also tease taller bots.
      lookHand.set(
        0.44,
        (otherSize * 1.73) / size - 1.03,
        (gap - advance - 0.62 * otherSize) / size - 0.34 * (1 - tap),
      )
      const length = lookHand.length()
      aim.setFromUnitVectors(armAxis, lookHand.normalize())
      left.quaternion.slerp(aim, reach)
      left.scale.y = 1 + reach * (clamp(length / 1.055, 0.85, 1.53) - 1)
      if (back) cue(4.12, 'ping')
      else {
        cue(1.27, 'ping')
        cue(2.06, 'ping')
      }
    } else {
      const wiggle = Math.sin(t * 31) * tickle
      stepForward(-0.24 * impact)
      trunk.position.y += 0.37 * impact
      for (let f of feet) f.position.y += 0.37 * impact
      tilt(head, -0.09 - 0.49 * impact, wiggle * 0.21, 0.19 * wiggle)
      antenna.rotation.z += wiggle * 1.19
      eyes.scale.y *= 1 + 0.44 * tickle
      tilt(left, -0.53, 0, -0.23 - 2.17 * tickle)
      dizzy(tickle)
    }
  } else {
    const step = Math.max(0, 4.65 - gap) * 0.43
    stepForward(-step)
    const first = 1.12,
      interval = 1.245
    const at = t - first,
      idx = clamp(Math.floor(at / interval), 0, 3)
    const f = clamp((at - interval * idx) / interval, 0, 1)
    const pass = idx % 2 ? 1 - f : f
    const arc = 4 * f * (1 - f),
      last = idx === 3
    const strike = first + 4 * interval
    let kick = 0,
      pull = 0
    for (let n = second ? 1 : 0; n < 4; n += 2) {
      let k = first + n * interval
      kick += bounce(k - 0.24, 0.49)
      pull += bounce(k - 0.59, 0.42)
      cue(k, 'kick')
    }
    const header = !second ? bounce(strike - 0.18, 0.55) : 0
    const stunned = !second ? phase(t - strike, 1.38, 0.22) : 0
    tilt(trunk, 0.17 * pull - 0.24 * kick, 0, 0.13 * (kick + pull))
    tilt(
      head,
      0.23 - 0.38 * arc - (last ? 0.46 * f : 0) - header * 0.41,
      0,
      stunned * 0.19 * Math.sin(t * 19),
    )
    tilt(left, -0.19, 0, -0.31 - kick * 1.18 - pull * 0.4 - stunned * 2)
    const foot = feet[0]
    foot.rotation.x = 0.68 * pull - 1.15 * kick
    foot.position.z = 0.29 * kick - 0.19 * pull
    foot.position.x = -0.32 + 0.24 * kick
    foot.position.y += 0.19 * kick + 0.18 * pull
    antenna.rotation.z += Math.sin(t * 27) * stunned
    if (second) {
      eyes.scale.y *= 1 - 0.71 * phase(t - strike, 1.32, 0.22)
      trunk.rotation.z += 0.13 * phase(t - strike, 1.32, 0.22) * Math.sin(t * 21)
    } else {
      dizzy(stunned)
      cue(strike, 'ping')
      const gear = accessory(r, 'football', root, sprocket)
      const shadow = (r.items.shade ??= mount(root, blob.clone()))
      shadow.visible = true
      const near = size * 1.06 - step,
        far = gap + step - robotScale[partner.t] * 1.06
      let z = near + (far - near) * pass
      const dt = Math.max(0, t - strike)
      // A final lob bonks the first player, then bounces back to the sand.
      let h = 0.42 + arc * (0.65 + idx * 0.225) + (last ? f * size * 1.68 : 0)
      if (dt > 0) {
        const q = clamp(dt / 0.91, 0, 1)
        z += q * Math.min(1.36, gap * 0.31)
        h =
          0.42 +
          size * 1.68 * (1 - q * q) +
          1.85 * q * (1 - q) +
          0.22 * Math.abs(Math.sin(8 * Math.max(0, dt - 0.91)))
      }
      const scale = phase(t - 0.52, duration - 0.74, 0.31)
      gear.scale.setScalar(scale)
      gear.position.set(z * Math.sin(angle), h, z * Math.cos(angle))
      gear.rotation.set(
        0.72 + 0.46 * Math.cos(t * 6),
        angle + 1.6 + t,
        9.3 * Math.sin((at / interval) * 1.57),
        'YXZ',
      )
      shadow.position.set(gear.position.x, 0.075, gear.position.z)
      shadow.scale.setScalar(scale * (1.16 + 0.2 * h))
    }
  }
  if (second) action.last2 = t
  else action.last = t
}

function animateRobot(r, u, time, sitting, yaw) {
  const { t, base, trunk, head, eyes, left, right, feet, antenna } = r
  if (!sitting) {
    r.items ??= {}
    for (const item of Object.values(r.items)) item.visible = false
    base.position.set(0, 0, 0)
    left.scale.y = 1
    feet.forEach((f, i) => {
      f.position.x = (i ? 1 : -1) * 0.32
      f.rotation.y = 0
    })
  }
  const seed = u.id * 2.39,
    now = time + seed,
    age = time - (u.talkStart ?? -20),
    combat = !!u.cover || !!u.protects || time < (u.alertUntil || 0)
  const radio = u.radioPose
  const reaction = !sitting && fieldReaction(u, time)
  const chat = radio?.active ?? phase(age, (u.talkEnd || 0) - (u.talkStart || 0), 0.24)
  const moving = !sitting && u.move,
    idle = !moving && !combat
  const stride = u.walk * [2.95, 3.54, 2.38][t],
    step = moving ? Math.sin(stride) : 0
  const cycle = now % (t === 1 ? 5.7 : 8.3),
    odd = Math.floor(now / (t === 1 ? 5.7 : 8.3)) % 2
  const pose = idle && !reaction ? phase(cycle, 2.52, 0.55) * (1 - chat) : 0
  const wave = sitting ? phase(time - (u.peekStart ?? 0) - 0.69, 2.15) : chat
  let face = idle ? Math.max(chat, pose * 0.38) : 0
  let pitch = -0.16,
    yawOffset = 0.18 * Math.sin(now * 1.6),
    roll = 0.04 * Math.sin(now * 2),
    bob = 0.039 * Math.sin(now * 3)
  let lift = 0.12,
    elbow = 0.1,
    tool = 0,
    turn = 0,
    jump = 0
  if (t === 0) {
    // Bolt alternates between scratching his antenna and a very uncertain salute.
    lift += pose * (odd ? 2.86 : 2.38) + pose * 0.15 * Math.sin(12 * cycle)
    elbow = pose * (odd ? 0.01 : -0.64)
    roll += pose * (odd ? 0.28 : -0.13)
    yawOffset += pose * 0.8 * Math.sin(cycle * 2.9)
    pitch -= pose * 0.2
  } else if (t === 1) {
    // Zip bounces on his toes and checks both sides in quick succession.
    jump = pose * 0.37 * Math.pow(Math.sin(cycle * 7), 2)
    lift += pose * (1.73 + 0.8 * Math.sin(cycle * 11))
    roll += pose * 0.28 * Math.sin(cycle * 6)
    yawOffset += pose * 0.93 * Math.tanh(Math.sin(cycle * 6) * 3)
    tool = pose * 0.38 * Math.sin(cycle * 8)
    bob += 0.034 * Math.sin(now * 11)
  } else {
    // Brutus pumps his fist, rolls his shoulders and holds his chin high.
    lift += pose * (1.88 + 0.55 * Math.sin(cycle * 6))
    tool = -pose * 0.41
    pitch -= pose * 0.41
    turn = pose * 0.47 * Math.sin(cycle * 3)
    bob += pose * 0.075 * Math.sin(cycle * 6)
  }
  if (moving) {
    pitch = -0.08
    yawOffset = step * 0.1
    roll = 0.08 * step
    lift = 0.24
    elbow = 0.65 * step
    tool = -0.16 * step
    bob = [0.14, 0.21, 0.115][t] * Math.abs(step)
    turn = 0.14 * step
  }
  if (wave > 0 && !radio) {
    lift += (2.43 + 0.4 * Math.sin(time * (t === 1 ? 15 : 9)) - lift) * wave
    elbow -= 0.18 * wave
  }
  if (sitting) {
    const looking = time - (u.peekStart ?? 0)
    base.rotation.y = Math.atan2(Math.sin(view.yaw - yaw), Math.cos(view.yaw - yaw))
    pitch = -0.34
    roll = 0.13 * Math.sin(looking * 4)
    yawOffset = 0.83 * Math.sin(looking * 3.35)
    right.rotation.set(-1.35, 0, 0.48)
    jump = 0
    turn = 0
  } else {
    const target = Math.atan2(Math.sin(view.yaw - yaw), Math.cos(view.yaw - yaw))
    const look = idle && time < u.lookEnd ? phase(time - u.lookTime, u.lookEnd - u.lookTime, 0.42) : 0
    base.rotation.y =
      target * face * 0.77 * (1 - look) +
      look * Math.atan2(Math.sin((u.lookAngle || 0) - yaw), Math.cos((u.lookAngle || 0) - yaw))
    yawOffset *= 1 - 0.88 * look
    right.rotation.set(tool, 0, 0.06)
  }
  // The field rig uses the transmission's actual speech clock. Keep locomotion,
  // cover and the short throwing animation in control of their own joints.
  if (radio && !u.cover && !u.protects) {
    const expressive = idle && !sitting && game.time - (u.throwAt ?? -1) > 0.55
    pitch += radio.pitch - 0.18 * chat
    yawOffset += radio.yaw
    roll += radio.roll
    if (expressive || sitting) {
      lift += radio.tap ? 3.22 * radio.reach : 2.6 * radio.reach + radio.swing
      elbow += radio.tap ? -0.46 * radio.reach : -0.35 * radio.reach
      if (t === 2 && !radio.cheer) {
        lift -= radio.swing * 3.48
        elbow -= 1.85 * radio.reach + 0.76 * radio.swing
        turn += 0.4 * radio.swing
      }
      bob += radio.rise + 0.04 * radio.level
      if (t === 1 && expressive) jump += Math.max(0, radio.rise * 1.6)
    }
  }
  const action = reaction && game.time - (u.throwAt ?? -1) > 0.55 && u.order?.hopAt == null ? 1 - chat : 0
  if (action) {
    lift += action * reaction.arm
    elbow += action * reaction.elbow
    turn += action * reaction.turn
    pitch += action * reaction.tilt
    bob -= action * reaction.down * 0.25
  }
  // Lower the chassis over the feet and tuck in the arms. The movement
  // is local to the robot rig, leaving the collision and selection at ground level.
  // The head moves first. The chassis then follows over the leading
  // foot, while both feet stay close to the ground during the side step.
  const glance = !sitting && u.cover?.peek
  const lookingOut = glance && glance.phase !== 'back'
  const ease = 1 - Math.exp(-Math.max(0, Math.min(0.1, time - (r.poseTime ?? time))) * 17)
  const ready = lookingOut ? (glance.phase === 'look' ? 0.24 : glance.phase === 'out' ? 0.72 : 1) : 0
  const shoulder = lookingOut
    ? glance.side * (glance.phase === 'look' ? 0.68 : glance.phase === 'out' ? 1 : 0.68)
    : 0
  r.lean = (r.lean || 0) + (shoulder - (r.lean || 0)) * ease
  r.raised = (r.raised || 0) + (ready - (r.raised || 0)) * ease
  const lean = r.lean,
    raised = r.raised
  const recoil = glance?.shotAt ? Math.exp(-16 * (game.time - glance.shotAt)) : 0
  const tuck = !sitting && u.cover ? (u.cover.arrived ? 1 - raised : 0.29) : 0
  r.tuck =
    (r.tuck || 0) + (tuck - (r.tuck || 0)) * (1 - Math.exp(-Math.min(0.1, time - (r.poseTime ?? time)) * 16))
  r.poseTime = time
  const crouch = r.tuck
  if (glance) {
    bob *= 0.46
    lift = 0.55 + 0.47 * raised
    elbow = -0.14 - 0.35 * raised
    tool = 0
    turn = -0.12 * raised
    roll = -0.13 * lean
    yawOffset = glance.phase === 'look' ? 0.38 * lean : 0.05 * lean
    pitch = -0.08 - 0.13 * recoil
  }
  trunk.position.x = 0.17 * lean
  head.position.x = 0.145 * lean
  right.position.y = 0.17 + 0.23 * raised
  right.position.z = 0.04 + 0.14 * raised - 0.34 * recoil
  bob -= crouch * 0.42
  pitch += crouch * 0.29
  yawOffset += crouch * 0.32 * Math.sin(now * 3.6)
  lift += crouch * 0.42
  elbow -= crouch * 0.73
  if (!sitting) {
    right.rotation.x = (glance ? -0.13 * raised : tool) - 0.49 * crouch - 0.27 * recoil
    right.rotation.z = 0.06 + 0.1 * lean
  }
  const blink = now % (3.1 + (u.id % 4) * 0.38)
  eyes.scale.y = Math.max(
    0.07,
    1 - 0.93 * phase(blink, 0.18, 0.075) + (radio?.level || 0) * 0.2 - (radio?.wink || 0) * 0.63,
  )
  eyes.position.x = 0.092 * Math.sin(yawOffset * 2)
  head.rotation.set(pitch, yawOffset * (1 - 0.34 * chat), roll, 'YXZ')
  antenna.rotation.z =
    0.12 * Math.sin(now * 3) + 0.26 * step + (radio?.level || 0) * 0.29 + (radio?.swing || 0) * 0.25
  trunk.position.y = 0.85 + bob + jump
  trunk.rotation.set(
    (moving && !glance ? 0.13 : 0) + crouch * 0.24 - 0.1 * recoil,
    turn,
    step * 0.071 - 0.23 * lean,
  )
  if (action) trunk.rotation.x += action * reaction.down * 0.47
  const throwing = (game.time - (u.throwAt ?? -1)) / 0.49
  if (throwing >= 0 && throwing < 1) {
    const swing = Math.sin(Math.PI * Math.sqrt(throwing))
    elbow -= 2.38 * swing
    lift += 0.52 * swing
    trunk.rotation.y += 0.51 * Math.sin(throwing * Math.PI * 2)
    trunk.rotation.x += 0.39 * swing
  }
  left.rotation.set(elbow, 0, -lift)
  feet.forEach((f, i) => {
    let side = i ? 1 : -1
    f.position.z = side * (step * (t === 2 ? 0.35 : 0.285) + crouch * 0.26)
    f.position.y = 0.61 + jump + Math.max(0, side * Math.cos(stride)) * (moving ? 0.23 : 0)
    f.rotation.x = -side * step * 0.32
    if (glance) {
      f.position.x += 0.09 * side * raised + 0.19 * side * step * glance.side
      f.position.z -= side * step * 0.2
      f.rotation.y = 0.34 * lean
    }
  })
}
// Animate the full robot between its ground position and the open hatch. The
// same arc runs backwards on exit. Keep the selection ring anchored on the ground.
function hopThroughHatch(s, u) {
  const car = u.parked || (u.order?.hopAt != null && u.order.target.abandonedBy && u.order.target)
  const t = !car
    ? 0
    : u.order?.hopAt != null
      ? (game.time - u.order.hopAt) / hopDuration
      : 1 - (game.time - u.exitTime) / hopDuration
  s.frame.position.set(0, 0, 0)
  s.frame.scale.setScalar(1)
  if (!(t > 0)) return
  const size = car.t === 3 ? 0.89 : car.t === 5 ? 1.18 : 1
  const z = (car.t === 3 ? 0.22 : -0.19) * size
  const reach = smooth(t / 0.8),
    tuck = smooth((t - 0.72) / 0.28),
    arc = 4 * t * (1 - t)
  const height = (car.t === 3 ? 2.22 : 2.52) * size
  s.frame.position.set(
    (car.x - u.x + Math.sin(car.yaw) * z) * reach,
    height * t + 1.6 * arc - 1.6 * tuck,
    (car.z - u.z + Math.cos(car.yaw) * z) * reach,
  )
  s.frame.scale.setScalar(1 - 0.17 * tuck)
  const r = s.robot
  r.trunk.rotation.x = 0.24 * arc
  r.left.rotation.z = -1.48 * arc
  r.right.rotation.z = 1.05 * arc
  r.feet.forEach((f, i) => {
    f.rotation.x = (i ? -0.65 : 0.75) * arc
    f.position.y += 0.21 * arc
  })
}
// Visual reactions only. The simulation owns positions, damage and orders.
export function vehicleReaction(source, target) {
  if (!target && source.fixed) {
    const mount = all.get(source)?.userData
    if (mount) mount.kick = source.t === 9 ? 0.17 : 0.31
    return
  }
  if (!target) {
    const shooter = all.get(source)?.userData.motion
    if (shooter && source.pilot) jolt(shooter, -0.15, 0)
    return
  }
  const victim = all.get(target)?.userData
  if (!victim?.motion || !target.pilot) return
  const direction = Math.atan2(target.x - source.x, target.z - source.z) - victim.frame.rotation.y
  jolt(victim.motion, 0.17 * Math.cos(direction), -0.17 * Math.sin(direction))
}
function animateVehicle(s, u, time, dt, turnRate) {
  if (u.fixed) {
    s.kick = (s.kick || 0) * Math.exp(-dt * 12)
    s.body.position.z = -s.kick
    s.body.rotation.x = -s.kick * 0.19
  } else {
    const m = s.motion
    bounce(m, u, time, dt, turnRate)
    s.spring.position.y = s.pivot + m.lift * s.size
    s.spring.rotation.set(m.pitch, 0, m.roll, 'ZXY')
    // While the hull tilts, a flexible aerial lags behind and the wheels
    // keep turning about their own axles at ground level.
    s.aerial.rotation.set(-0.066 * m.vp - 0.11 * m.speed, 0, -0.079 * m.vr)
    for (const axle of s.axles) axle.rotation.x = m.travel / s.radius
  }
  if (s.sealed) s.sealed.visible = blenderMode
  if (!s.rider) return
  const combat = time < (u.alertUntil || 0)
  if (u.nextPeek == null) u.nextPeek = time + 0.45 + (u.id % 5) * 0.24
  if (combat) {
    u.peekUntil = 0
    u.nextPeek = time + 2.7
  }
  if (!combat && time > u.nextPeek && time > (u.peekUntil || 0)) {
    u.peekStart = time
    u.peekUntil = time + 3.9
    u.nextPeek = time + 10.2 + ((u.id * 7.31 + time * 0.5) % 7)
  }
  const want = !combat && time < u.peekUntil
  s.open = clamp(s.open + (want ? dt * 1.26 : -dt * (combat ? 3.9 : 1.55)), 0, 1)
  if (want) u.nextPeek = Math.max(u.nextPeek, u.peekUntil + 6.6)
  const lidAngle = smooth(s.open / 0.52),
    rise = smooth((s.open - 0.39) / 0.61)
  s.lid.rotation.x = -1.98 * lidAngle
  u.hatchOpen = s.open
  u.peekHeight = rise
  s.rider.base.visible = rise > 0
  if (rise > 0) {
    s.rider.base.position.y = -2.54 + 2.23 * rise
    animateRobot(s.rider, u, time, true, s.frame.rotation.y)
  }
}
function undercarriage(bug) {
  rb(0, 0.75, 0, 2.22, 0.86, 3.48, iron)
  if (!bug)
    for (const side of [-1, 1]) {
      rb(side * 1.21, 0.64, 0, 0.77, 1.25, 4.1, black)
      rb(side * 1.25, 1.2, 0, 0.8, 0.27, 4, iron)
      for (let j = 0; j < 6; j++) box(side * 1.25, 1.35, -1.68 + j * 0.66, 0.74, 0.05, 0.09, ink)
    }
  return finish()
}
function wheels(bug) {
  for (const side of [-1, 1]) {
    cyl(side * 1.33, 0, 0, bug ? 1.37 : 0.87, 0.79, black, 0, Math.PI / 2)
    cyl(side * 1.35, 0, 0, bug ? 0.85 : 0.56, 0.84, iron, 0, Math.PI / 2)
    cyl(side * 1.37, 0, 0, 0.32, 0.88, ink, 0, Math.PI / 2)
    if (bug)
      for (let i = 0; i < 10; i++) {
        const a = (i * tau) / 10
        box(side * 1.33, Math.cos(a) * 0.655, Math.sin(a) * 0.655, 0.73, 0.065, 0.145, ink, 0, a)
      }
    const r = bug ? 0.29 : 0.215
    for (let i = 0; i < 3; i++) {
      const a = (i * tau) / 3
      cyl(side * 1.77, r * Math.cos(a), r * Math.sin(a), bug ? 0.107 : 0.067, 0.05, silver, 0, Math.PI / 2)
    }
  }
  return finish()
}
function fleetMesh(key, team) {
  const accents = ['adb5b4', 'ffad35', '57e3df']
  const dark = ['716751', 'ae3016', '00777e']
  for (const [shape, x, y, z, w, h, d, paint, b, yaw, tilt, roll] of fleetParts[key]) {
    const tint =
      paint === 'ff6017'
        ? color[team]
        : paint === 'ae3016'
          ? '#' + dark[team]
          : paint === 'ffad35'
            ? '#' + accents[team]
            : '#' + paint
    if (shape === 'round') cyl(x, y, z, 2 * w, h, tint, tilt, roll)
    else (b ? rb : box)(x, y, z, w, h, d, tint, yaw, tilt, roll)
  }
  return finish()
}
function rigVehicle(s, u, c) {
  if (u.fixed) {
    const key = 'plinth' + u.t
    mount(
      s.frame.parent,
      prefab(key, () => fleetMesh(key, 0)),
    )
    s.body = mount(
      s.frame,
      prefab('vehicle' + u.t + c, () => fleetMesh('vehicle' + u.t, c)),
    )
    addHatch(s, u)
    return
  }
  const t = u.t,
    bug = [3, 6, 7].includes(t),
    size = bug ? 0.89 : t === 5 ? 1.18 : 1
  s.size = size
  s.motion = suspension(u)
  s.pivot = 0.82 * size
  s.radius = (bug ? 0.685 : 0.435) * size
  const base = mount(
    s.frame,
    prefab('base-' + bug, () => undercarriage(bug)),
  )
  base.scale.setScalar(size)
  s.axles = (t === 6 ? [-1.4, 0, 1.4] : bug ? [-1.325, 1.325] : [-1.5, -0.5, 0.5, 1.5]).map((z) =>
    mount(
      base,
      prefab('axle-' + bug, () => wheels(bug)),
      0,
      bug ? 0.685 : 0.65,
      z,
    ),
  )
  s.spring = mount(s.frame, new T.Group(), 0, s.pivot, 0)
  s.body = mount(
    s.spring,
    prefab('vehicle' + t + c + (u.abandonedBy ? 'free' : ''), () => vehicle(t, c, u.abandonedBy, size)),
    0,
    -s.pivot,
    0,
  )
  s.aerial = mount(
    s.body,
    prefab('vehicle-aerial', () => {
      aerial(0, 0, 0, 1.45)
      return finish()
    }),
    -0.9 * size,
    1.44 * size,
    -1.27 * size,
  )
  s.aerial.scale.setScalar(size)
  addHatch(s, u)
}
function vehicle(t, team, abandoned, size) {
  if (t >= 6) return fleetMesh('vehicle' + t, team)
  const c = team ? color[team] : 0xa79875,
    bug = t === 3
  origin(0, 0, 0, size)
  rb(0, 1.01, 0, 2.41, 0.64, 3.73, iron)
  rb(0, 1.28, 0, 2.56, 0.62, 3.58, c)
  for (const side of [-1, 1]) {
    if (!bug) rb(side * 1.18, 1.46, 0, 0.59, 0.18, 3.67, c)
    box(side * 0.81, 1.06, 1.86, 0.41, 0.28, 0.13, 0xffdf85)
  }
  if (bug) {
    rb(0, 1.62, 0.24, 2.1, 0.99, 1.8, black)
    rb(0, 2.11, 0.24, 2.28, 0.19, 1.86, c)
    for (let s of [-1, 1]) box(s * 0.94, 1.8, 1.1, 0.16, 0.89, 0.16, iron)
    for (let i = 0; i < 4; i++) box(0, 1.57, -1.52 + i * 0.23, 1.74, 0.11, 0.12, ink)
  } else {
    cyl(0, 1.62, 0, 2.3, 0.61, black)
    rb(0, 2, 0, 2.37, 1, 2.31, c)
    if (!team && !abandoned) {
      cyl(0, 2.59, -0.34, 1.17, 0.23, iron)
      cyl(0, 2.72, -0.34, 0.83, 0.09, black)
    }
    for (let i of t === 5 ? [-0.38, 0.38] : [0]) {
      cyl(i, 2.13, 1.88, 0.41, 2.95, ink, 1.57)
      cyl(i, 2.13, 3.11, 0.57, 0.65, iron, 1.57)
      cyl(i, 2.13, 3.44, 0.32, 0.06, black, 1.57)
    }
    box(0.77, 2.51, 0, 0.24, 0.05, 1.91, bone)
  }
  return finish()
}
// Scanner pivots remain dynamic even while a software renderer caches the plinth.
const dishes = new Map()
// During an upgrade, stop the smokestacks and erect a temporary gantry.
// The moving crossmember follows the actual progress, including sector bonuses.
const lifts = new T.InstancedMesh(cube, new T.MeshStandardMaterial({ roughness: 0.65 }), 320)
lifts.frustumCulled = false
detailShape(lifts, 'spark')
function animateGantry() {
  let count = 0
  function segment(x, y, z, w, h, d, tint) {
    m.makeScale(w, h, d)
    m.setPosition(x, y, z)
    lifts.setMatrixAt(count, m)
    lifts.setColorAt(count++, col.setHex(tint))
  }
  for (const b of buildings) {
    if (!b.expansion) continue
    const f = b.expansion.done / b.expansion.total
    const y = 1.2 + 4.4 * f
    for (const s of [-1, 1]) {
      if (!blenderMode) {
        const x = b.x + s * 4.11
        for (const q of [-1, 1]) {
          const z = b.z + q * 3.35
          segment(x, 0.55, z, 0.64, 1.1, 0.64, 0x1b2b36)
          segment(x, 3.2, z, 0.24, 6.1, 0.24, 0xf5a114)
          segment(x, 5.86, z, 0.48, 0.48, 0.48, 0x354357)
          segment(x, 6.24, z, 0.27, 0.39, 0.27, Math.sin(game.time * 7) > 0 ? 0xff5029 : 0xffe26b)
        }
        segment(x, 5.86, b.z, 0.29, 0.26, 6.76, 0xfda323)
        segment(x, y, b.z, 0.35, 0.29, 6.8, 0x354357)
        segment(b.x, y, b.z + s * 3.4, 8.55, 0.27, 0.28, 0xffac20)
      }
      for (let j = 0; j < 6; j++) {
        const phase = (game.time * 2 + j * 0.234) % 1
        segment(
          b.x + 3.45 * Math.sin(game.time * 2.8 + phase * 0.28),
          y - (blenderMode ? 0.61 : 0) + 0.63 * phase - 1.6 * phase * phase,
          b.z + s * ((blenderMode ? 3.99 : 3.52) + phase * 0.53),
          0.08,
          0.22 * (1 - phase),
          0.09,
          j % 2 ? 0xafffff : 0xffe84b,
        )
      }
    }
  }
  lifts.count = count
  lifts.instanceMatrix.needsUpdate = true
  if (lifts.instanceColor) lifts.instanceColor.needsUpdate = true
}
function scan() {
  for (const b of facilities) {
    if (b.kind !== 'radar') continue
    let dish = dishes.get(b)
    if (!dish || dish.userData.team !== b.team) {
      dish?.removeFromParent()
      dish = prefab('scanner' + b.team, () => fleetMesh('scanner', b.team))
      dish.userData.team = b.team
      dish.position.set(b.x, 4.74, b.z)
      dishes.set(b, dish)
      groundEffects.add(dish)
    }
    dish.rotation.y = 0.42 + (b.team ? game.time * 1.35 : 0)
  }
}
function shadowTex() {
  let cv = document.createElement('canvas')
  cv.width = cv.height = 128
  stamp(cv.getContext('2d'), 64, 64, 64, 0.85)
  return new T.CanvasTexture(cv)
}
const blob = new T.Mesh(
  new T.PlaneGeometry(1, 1),
  new T.MeshBasicMaterial({ map: shadowTex(), transparent: true, opacity: 0.77, depthWrite: false }),
)
blob.rotation.x = -Math.PI / 2
const cache = new Map(),
  fixed = [...buildings, ...facilities, ...flags, ...bridges],
  all = new Map()
function prefab(key, fn) {
  if (!cache.has(key)) cache.set(key, fn())
  const model = cache.get(key).clone()
  if (!/^[rz]\d+$|^sel/.test(key)) {
    model.userData.asset = key
    if (blenderMode) swapModel(model, true)
  }
  return model
}
function ring(r, col, inner = 0.94) {
  let m = new T.Mesh(
    new T.RingGeometry(r * inner, r, 56),
    new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.98, depthWrite: false }),
  )
  m.rotation.x = -Math.PI / 2
  return m
}
// A temporarily parked vehicle keeps its team paint but has no pilot at the hatch.
const modelKey = (u) =>
  u.kind === 'bridge' ? +!!u.hp : u.reservedFor ? -u.reservedFor.team : (u.pilot ?? u.team)
function model(u) {
  let root = new T.Group(),
    t = u.t,
    c = u.reservedFor?.team ?? u.team,
    k = u.kind,
    s = root.userData
  root.position.set(u.x, 0, u.z)
  if (k === 'unit') {
    const frame = mount(root, new T.Group())
    frame.rotation.y = u.yaw
    s.frame = frame
    if (t < 3) s.robot = rig(frame, t, c)
    else rigVehicle(s, u, c)
    let sh = blob.clone()
    sh.scale.setScalar(u.r * 3.84)
    sh.position.y = 0.044
    root.add(sh)
    if (software) {
      let shade = blob.clone()
      shade.position.set(0.66, 0.039, -0.47)
      shade.scale.set(u.r * 3.72, u.r * 2.78, 1)
      root.add(shade)
    }
    s.ring = prefab('r' + t, () => ring(1.48 * u.r + 0.16, 0xfffdd8, 0.912))
    s.ring.position.y = 0.079
    root.add(s.ring)
  } else if (k === 'flag') {
    s.flag = prefab('f' + c, () => flag(c))
    root.add(s.flag)
    let r = prefab('z' + c, () => ring(2.27, c ? color[c] : bone, 0.956))
    r.position.y = 0.065
    root.add(r)
  } else if (k === 'bridge') root.add(prefab('b' + !!u.hp, () => bridge(u.hp)))
  else {
    let b = prefab(k + c, () => (u.special ? fleetMesh(k, c) : mill(k, c)))
    root.add(b)
    if (k === 'hq') s.hqShell = b
    s.ring = prefab('sel' + k, () => ring(k === 'hq' ? 6.5 : 5.2, bone, 0.97))
    s.ring.position.y = 0.08
    root.add(s.ring)
  }
  s.key = modelKey(u)
  ;(k === 'unit' ? scene : fixedWorld).add(root)
  all.set(u, root)
  return root
}
const borderMat = new T.LineDashedMaterial({
  color: 0xfff5be,
  dashSize: 0.73,
  gapSize: 0.55,
  transparent: true,
  opacity: 0.64,
})
const borders = []
for (let path of zones) {
  let line = new T.Line(
    new T.BufferGeometry().setFromPoints([...path, path[0]].map((p) => new T.Vector3(p.x, 0.057, p.z))),
    borderMat,
  )
  line.computeLineDistances()
  line.material = borderMat.clone()
  borders.push(line)
  scene.add(line)
}
const edge = new T.Line(
  new T.BufferGeometry().setFromPoints(
    [
      [-W, -H],
      [W, -H],
      [W, H],
      [-W, H],
      [-W, -H],
    ].map(([x, z]) => new T.Vector3(x, 0.08, z)),
  ),
  new T.LineBasicMaterial({ color: 0xe7390c }),
)
scene.add(edge)
const clouds = new T.InstancedMesh(
  ball,
  new T.MeshBasicMaterial({ color: 0xf6eadb, transparent: true, opacity: 0.32, depthWrite: false }),
  80,
)
clouds.frustumCulled = false
scene.add(clouds)
// Project the actual animated hand in either asset set.
export function robotFlashOrigin(u) {
  const arm = all.get(u)?.userData.robot?.right
  return arm?.localToWorld(new T.Vector3(0, -0.14, 1.43))
}
export function draw(time, selection, focus, dt, alpha = 1) {
  if (blenderMode) details.update()
  paintFlight(dt, view.width, alpha, blenderMode)
  paintExtras(blenderMode)
  scan()
  animateGantry()
  const overview = document.body.classList.contains('overview')
  updateScenery()
  if (jungle) tipTrees()
  const waterY = blenderMode ? -0.811 : -1
  animateGround(dt, waterY, view.width, blenderMode)
  for (let [u, o] of all) {
    if ((u.kind === 'unit' && !game.units.includes(u)) || o.userData.key !== modelKey(u)) {
      o.removeFromParent()
      all.delete(u)
    }
  }
  for (const u of [...fixed, ...game.units]) {
    const o = all.get(u) || model(u),
      s = o.userData
    if (s.ring) s.ring.visible = selection.includes(u) || focus === u
    if (s.flag) s.flag.rotation.y = 0.12 * Math.sin(time * 2 + u.x)
    if (u.kind === 'hq') {
      s.hqShell.visible = !!u.hp || !blenderMode
      o.scale.y = u.hp ? 1 : 0.14
      o.rotation.z = u.hp ? 0 : 0.18
    }
    if (!s.frame) continue
    o.visible = !overview || industry.contact(1, u)
    const wet = u.surface === 'water'
    const y = wet ? waterY - 0.94 : u.surface === 'bridge' ? 0.26 : 0
    if (s.h == null) s.h = y
    else s.h += (y - s.h) * (1 - Math.exp(-dt * 15))
    o.position.set(u.x, s.h, u.z)
    if (s.ring) s.ring.position.y = wet ? waterY + 0.13 - s.h : 0.079
    let a = s.frame.rotation.y,
      d =
        u.yaw -
        a +
        (u.fixed && u.team && !u.contact && !u.order?.target ? 0.42 * Math.sin(time * 0.98 + u.id) : 0)
    const turn = Math.atan2(Math.sin(d), Math.cos(d)) * (s.robot ? 0.32 : 1 - Math.exp(-dt * 14))
    s.frame.rotation.y += turn
    if (s.robot) {
      details?.cargo(s.robot, u.grenades)
      animateRobot(s.robot, u, time, false, s.frame.rotation.y)
      hopThroughHatch(s, u)
      playBreak(s.robot, u, time, s.frame.rotation.y, o)
    } else animateVehicle(s, u, time, dt, dt > 0 ? turn / dt : 0)
  }
  for (let k = 0; k < borders.length; k++) {
    const t = sectors[k].team,
      material = borders[k].material
    material.color.set(
      frost
        ? t === 2
          ? 0x008490
          : t === 1
            ? 0xf66b14
            : 0x526986
        : t === 2
          ? 0x4afdf3
          : t === 1
            ? 0xffc270
            : 0xfff5be,
    )
    material.opacity = t ? 0.86 : 0.6
  }
  let i = 0
  for (let b of buildings)
    if (b.team && b.kind !== 'hq' && !b.expansion)
      for (let j = 0; j < 8; j++) {
        const f = (time * 0.37 + j / 8) % 1
        m.makeScale(0.42 + f, 0.55 + f, 0.42 + f)
        m.setPosition(
          b.x + 2 + f * 2.57 + Math.sin(j) * 0.25,
          b.kind === 'car' ? 7.6 + f * 4 : 7.5 + f * 4,
          b.z - 1.24 + Math.cos(j) * 0.24,
        )
        clouds.setMatrixAt(i++, m)
      }
  clouds.count = i
  clouds.instanceMatrix.needsUpdate = true
  if (!software) {
    render.render(scene, camera)
    return
  }
  // On software WebGL cache the scenery. Dynamic units remain 3D and selectable above props.
  let key = [view.x, view.z, view.width, view.yaw, view.pitch, innerWidth, innerHeight].join('/')
  let staticKey =
    fixed.map((u) => (u.kind === 'bridge' || u.kind === 'hq' ? +!!u.hp : u.team)).join('') +
    '-' +
    game.terrainRevision +
    '-' +
    focus?.sec?.id +
    (blenderMode
      ? '/' +
        game.crates.map((c) => +!!c.stock).join('') +
        '/' +
        buildings.map((b) => b.level * 2 + (b.expansion ? 1 : 0)).join(',')
      : '')
  if (key !== lastView || staticKey !== lastStatic) {
    fixedWorld.visible = true
    groundEffects.visible = false
    clouds.visible = false
    for (let u of game.units) all.get(u).visible = false
    if (!lastSun || dist(lastSun, view) > 18 || lastStatic !== staticKey) {
      render.shadowMap.needsUpdate = true
      lastSun = pos(view.x, view.z)
    }
    render.render(scene, camera)
    if (back.width !== canvas.width || back.height !== canvas.height) {
      back.width = canvas.width
      back.height = canvas.height
    }
    back.getContext('2d', { alpha: false }).drawImage(canvas, 0, 0)
    fixedWorld.visible = false
    groundEffects.visible = true
    clouds.visible = true
    for (let u of game.units) all.get(u).visible = !overview || industry.contact(1, u)
    lastView = key
    lastStatic = staticKey
  }
  const bg = scene.background
  scene.background = null
  render.render(scene, camera)
  scene.background = bg
}
export let blenderMode = false
const classicWorld = new T.Group()
terrain()
nature()
for (let m of [...scene.children])
  if (!m.isLight && m !== sun.target && m !== clouds) {
    if (m.isLine) fixedWorld.add(m)
    else classicWorld.add(m)
  }
fixedWorld.add(classicWorld, sandLayer())
if (jungle) classicWorld.add(wetlandPlants())
makeScenery()
groundEffects.add(flightEffects, lifts)
const paintExtras = createEffects(groundEffects, software)
scene.add(fixedWorld, groundEffects)
let library, loading, details
function swapModel(mesh, enabled) {
  const key = mesh.userData.asset
  if (!key) return
  const source = enabled ? library.get(key) : cache.get(key)
  mesh.geometry = source.geometry
  mesh.material = source.material
  mesh.castShadow = source.castShadow
  mesh.receiveShadow = source.receiveShadow
}
// Swap just the surface and mesh attached to each animated joint. This leaves
// every pose, hatch timer, suspension spring and simulation object intact.
export async function setBlenderMode(enabled) {
  if (enabled === blenderMode) return
  if (enabled && !library) {
    try {
      const pack = await (loading ??= buildBlenderView())
      details = detailLibrary(pack, groundEffects, software)
      library = pack
      fixedWorld.add(library.world)
      library.world.visible = false
    } finally {
      loading = null
    }
  }
  if (enabled) for (const key of cache.keys()) if (!/^[rz]\d+$|^sel/.test(key)) library.get(key)
  for (const dish of dishes.values()) swapModel(dish, enabled)
  for (const model of all.values()) model.traverse((o) => swapModel(o, enabled))
  for (const { root } of features.values()) root.traverse((o) => swapModel(o, enabled))
  for (const o of falling.values()) o.traverse((m) => swapModel(m, enabled))
  clouds.geometry = enabled ? library.get('smoke').geometry : ball
  details.set(enabled)
  classicWorld.visible = !!mission || !!generated || !enabled
  library.world.visible = enabled
  sun.color.set(jungle ? 0xfff1d8 : frost ? 0xfff6e5 : enabled ? 0xffebcc : 0xffefd7)
  sun.intensity = frost ? 2.12 : enabled ? 2.54 : 2.32
  blenderMode = enabled
  lastView = lastStatic = ''
  lastSun = null
}
