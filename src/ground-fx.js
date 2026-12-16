import { detailShape } from './details.js'
import { paintWetlands } from './wetlands.js'
import { volcanic, jungle, frost, channels } from './maps.js'
import * as T from 'three'
import { paintRoads, roadResolution } from './road-texture.js'
import { dunes, duneDepth } from './terrain.js'
import { W, H, riverEnd, river, rng, clamp, game } from './sim.js'

// Draw the same terrain and wheel lanes used by the navigation grid in both
// graphics sets. Worn edges fade into the underlying artwork.
function looseGround() {
  const cv = document.createElement('canvas'),
    res = 11,
    rand = rng(529)
  cv.width = 2 * W * res
  cv.height = 2 * H * res
  const c = cv.getContext('2d')
  const im = c.createImageData(cv.width, cv.height),
    a = im.data
  for (const p of dunes) {
    const R = Math.max(p.w, p.d) + 2
    for (let i = Math.floor((p.x + W - R) * res); i < (p.x + W + R) * res; i++) {
      for (let j = Math.floor((p.z + H - R) * res); j < (p.z + H + R) * res; j++) {
        const x = i / res - W,
          z = j / res - H,
          d = duneDepth(p, x, z)
        if (d < -0.14) continue
        const wave =
          2.86 * (z - p.z) +
          0.68 * (x - p.x) +
          0.78 * Math.cos(0.55 * x + 0.39 * z) +
          0.27 * Math.sin(1.43 * z + x * 0.28)
        const ripple = Math.max(0, Math.sin(wave)) ** 2.5
        const v =
          54 * ripple +
          11 * Math.cos(2 * wave + 0.34) +
          29 * (rand() - 0.5) +
          12 * Math.cos(x * 0.43 + z * 0.45)
        const m = (j * cv.width + i) * 4
        a[m] = frost ? 214 + v : 224 + v * 0.93
        a[m + 1] = frost ? 233 + v * 0.78 : 133 + v * 1.35
        a[m + 2] = frost ? 247 + v * 0.39 : 52 + v
        a[m + 3] = Math.floor(166 * clamp((d + 0.14) * 2.77, 0, 1))
      }
    }
  }
  if (jungle) paintWetlands(c, im, res)
  else c.putImageData(im, 0, 0)
  c.scale(res, res)
  c.translate(W, H)
  c.lineJoin = 'round'
  c.globalCompositeOperation = 'destination-out'
  c.strokeStyle = '#000'
  c.lineWidth = 7.65
  for (const s of channels) {
    c.beginPath()
    for (let i = riverEnd; i <= H; i += 0.25) c.lineTo(river(i * s, s), i * s)
    c.stroke()
  }
  return cv
}

// A tiny seamless height texture keeps the surface granular at close zoom.
// At a distance its mip levels average to a flat normal.
function grainMap() {
  const n = 512,
    dice = rng(6135)
  const heights = new Uint8ClampedArray(n * n)
  for (let i = 0; i < heights.length; i++) heights[i] = 64 + 95 * dice()
  for (let i = 0; i < 4600; i++) {
    const x = Math.floor(dice() * n),
      y = Math.floor(dice() * n)
    const r = 1 + dice() ** 3 * 3,
      depth = dice() < 0.36 ? -97 : 110
    for (let j = -3; j <= 3; j++)
      for (let k = -3; k <= 3; k++) {
        const d = (j * j + 1.36 * k * k) / (r * r)
        if (d < 1) heights[((x + j) & 511) + n * ((y + k) & 511)] += depth * (1 - d)
      }
  }
  const texture = new T.DataTexture(new Uint8Array(heights.buffer), n, n, T.RedFormat)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.repeat.set(W / 4, H / 4)
  texture.generateMipmaps = true
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.magFilter = T.LinearFilter
  texture.needsUpdate = true
  return texture
}

export function sandLayer() {
  const cv = document.createElement('canvas')
  cv.width = 2 * W * roadResolution
  cv.height = 2 * H * roadResolution
  const c = cv.getContext('2d')
  const im = c.createImageData(cv.width, cv.height)
  paintRoads(im.data)
  c.putImageData(im, 0, 0)
  if (!volcanic) {
    c.globalCompositeOperation = 'destination-over'
    c.drawImage(looseGround(), 0, 0, cv.width, cv.height)
  }
  const map = new T.CanvasTexture(cv)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const mesh = new T.Mesh(
    new T.PlaneGeometry(W * 2, H * 2),
    new T.MeshStandardMaterial({
      map,
      bumpMap: grainMap(),
      bumpScale: frost ? 0.73 : 1.24,
      roughness: 1,
      transparent: true,
      depthWrite: false,
      alphaTest: 0.02,
    }),
  )
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = 0.018
  mesh.receiveShadow = true
  mesh.renderOrder = -2
  return mesh
}

const m = new T.Matrix4(),
  q = new T.Quaternion(),
  e = new T.Euler(),
  vec = new T.Vector3(),
  size = new T.Vector3(),
  tone = new T.Color()
const rand = rng(83053)
function batch(geom, material, cap) {
  const mesh = new T.InstancedMesh(geom, material, cap)
  mesh.count = 0
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return mesh
}
const chips = batch(
  new T.DodecahedronGeometry(0.57),
  new T.MeshStandardMaterial({ flatShading: true, roughness: 0.92 }),
  250,
)
const dust = batch(
  new T.DodecahedronGeometry(0.62),
  new T.MeshBasicMaterial({ transparent: true, opacity: 0.31, depthWrite: false }),
  310,
)
const rings = batch(
  new T.RingGeometry(0.91, 1, 18),
  new T.MeshBasicMaterial({ transparent: true, opacity: 0.81, depthWrite: false, side: T.DoubleSide }),
  100,
)
export const groundEffects = new T.Group()
const drops = detailShape(batch(new T.DodecahedronGeometry(0.57), chips.material, 250), 'drop')
detailShape(chips, 'chip')
detailShape(dust, 'dust')
detailShape(rings, 'wave')
groundEffects.add(chips, dust, rings, drops)
// A single point cloud in world space, separate from gameplay particles.
function snowfield() {
  const fall = rng(1417),
    count = 1680,
    geometry = new T.BufferGeometry()
  const points = new T.Float32BufferAttribute(new Float32Array(count * 3), 3)
  points.setUsage(T.DynamicDrawUsage)
  for (let i = 0; i < count; i++) points.setXYZ(i, (fall() - 0.5) * 310, fall() * 25, (fall() - 0.5) * 235)
  geometry.setAttribute('position', points)
  const flakes = new T.Points(
    geometry,
    new T.PointsMaterial({
      color: 0xffffff,
      opacity: 0.77,
      transparent: true,
      size: 1.9,
      sizeAttenuation: false,
      depthWrite: false,
    }),
  )
  flakes.frustumCulled = false
  const crystals = detailShape(
    batch(
      new T.PlaneGeometry(1, 1),
      new T.MeshBasicMaterial({
        color: 0xf8fdff,
        transparent: true,
        opacity: 0.83,
        depthWrite: false,
        side: T.DoubleSide,
      }),
      count,
    ),
    'snowflake',
  )
  groundEffects.add(flakes, crystals)
  const pose = new T.Object3D()
  let elapsed = 0
  return (dt, width, detailed) => {
    elapsed += dt
    flakes.visible = width < 190 && !detailed
    crystals.visible = width < 190 && detailed
    if (width >= 190) return
    flakes.material.size = clamp(245 / width, 1.3, 3.8)
    const wind = 1.27 + 0.54 * Math.cos(0.92 * elapsed)
    for (let i = 0; i < count; i++) {
      const y = points.getY(i) - dt * (1.9 + (i % 9) * 0.23)
      const x = points.getX(i) + dt * (wind + 0.41 * Math.sin(elapsed + i))
      points.setXYZ(i, x > 155 ? x - 310 : x, y < 0 ? y + 25 : y, points.getZ(i))
      if (detailed) {
        pose.position.fromBufferAttribute(points, i)
        pose.rotation.set(-1.2 + 0.22 * Math.sin(i + elapsed), 0, elapsed * (0.25 + 0.17 * (i % 4)) + i)
        pose.scale.setScalar(clamp(width * 0.00085, 0.045, 0.134) * (0.86 + 0.09 * (i % 5)))
        pose.updateMatrix()
        crystals.setMatrixAt(i, pose.matrix)
      }
    }
    if (detailed) {
      crystals.count = count
      crystals.instanceMatrix.needsUpdate = true
    }
    points.needsUpdate = true
  }
}
const drift =
  frost && !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? snowfield() : null
let particles = [],
  wakes = new WeakMap()
export function clearGroundEffects() {
  particles = []
  wakes = new WeakMap()
}
function emit(item) {
  if (particles.length >= 520) particles.shift()
  particles.push(item)
}
// Chunks leave the failed face at different speeds, bounce once or twice
// and lose horizontal momentum. Fine sediment rises and disperses.
export function fracture(p, source, collapse) {
  const rock = p.kind === 'rock',
    plant = p.kind === 'cactus' || p.kind === 'pine'
  const palette =
    p.kind === 'tree'
      ? [0x4c9f32, 0xc08137, 0x247042, 0x97be2b, 0x66371c]
      : rock
        ? frost
          ? [0x455475, 0x728aab, 0xc0e2fa, 0x7298ab]
          : [0x8e4829, 0xc45d30, 0xed9351, 0x79382c]
        : plant
          ? [0x21594a, 0x63975d]
          : [0x283546, 0xa44e2e, 0xffbb39, 0x566580]
  const n = collapse ? (p.solid ? 32 : 10) : 4
  const contact = Math.atan2(source.x - p.x, source.z - p.z)
  for (let i = 0; i < n; i++) {
    const a = collapse ? rand() * 6.283 : contact + rand() * 1.16 - 0.58
    const radius = collapse ? p.r * 0.73 * rand() : p.r * 0.79
    const speed = (collapse ? 2.8 : 1.55) * (1 + rand()) * (rock ? 1.26 : 1)
    const cloud = i % 3 === 0
    emit({
      type: cloud ? 'dust' : 'chip',
      x: p.x + Math.sin(a) * radius,
      z: p.z + Math.cos(a) * radius,
      y: cloud ? 0.23 : p.height * (0.2 + 0.49 * rand()),
      vx: Math.sin(a) * speed,
      vz: Math.cos(a) * speed,
      vy: cloud ? 1 + rand() : speed * (1.17 + rand()),
      age: 0,
      life: cloud ? 1.19 : 1.67,
      size: (collapse ? 1 : 0.48) * (cloud ? p.r * 0.66 + 0.5 : (0.2 + rand() * 0.65) * (p.solid ? 1 : 0.65)),
      color: cloud
        ? p.kind === 'tree'
          ? 0xbdd965
          : frost
            ? 0xe4f7ff
            : 0xffc583
        : palette[i % palette.length],
      rotation: rand() * 8,
      spin: rand() * 14 - 7,
    })
  }
}
function put(mesh, p, width, height, depth, rot, tilt, roll) {
  if (mesh.count >= mesh.instanceMatrix.count) return
  q.setFromEuler(e.set(tilt, rot, roll, 'YXZ'))
  mesh.setMatrixAt(mesh.count, m.compose(vec.set(p.x, p.y, p.z), q, size.set(width, height, depth)))
  mesh.setColorAt(mesh.count++, tone.set(p.color))
}
export function animateGround(dt, waterY, width, detailed = false) {
  drift?.(dt, width, detailed)
  drops.count = chips.count = dust.count = rings.count = 0
  for (const u of game.units) {
    if (!u.move || dt <= 0) continue
    const swamp = u.surface === 'swamp'
    const water = swamp || u.surface === 'water'
    const level = swamp ? 0.061 : waterY
    if (!water && (u.surface === 'bridge' || (u.t < 3 && u.surface !== 'dune'))) continue
    if (u.walk - (wakes.get(u) ?? -2) < (water ? 0.57 : u.surface === 'dune' ? 0.34 : 0.86)) continue
    wakes.set(u, u.walk)
    if (water) {
      emit({
        type: 'wave',
        x: u.x,
        y: level + 0.079,
        z: u.z,
        color: swamp ? 0xbde36b : 0xbbffed,
        age: 0,
        life: 0.84,
        size: u.r,
      })
    }
    const a = u.yaw
    for (const side of [-1, 1]) {
      const x = u.x + u.r * (side * 0.79 * Math.cos(a) - 0.74 * Math.sin(a)),
        z = u.z - u.r * (side * 0.79 * Math.sin(a) + 0.74 * Math.cos(a))
      if (water) {
        emit({
          type: 'drop',
          x,
          y: level,
          z,
          vx: side * 0.86,
          vz: 0.5,
          vy: (swamp ? 1.8 : 2.6) + rand(),
          life: 0.35,
          age: 0,
          size: 0.18,
          color: swamp ? 0x749549 : 0xa7ebde,
          rotation: a,
          spin: 3,
        })
      } else {
        emit({
          type: 'dust',
          x,
          y: 0.16,
          z,
          vx: rand() - 0.33,
          vz: rand() - 0.55,
          vy: rand() * 0.63,
          life: 0.55 + rand() * 0.34,
          age: 0,
          size: u.r * (u.surface === 'dune' ? 1.14 : u.surface === 'road' ? 0.38 : 0.73),
          color: frost ? 0xe0f3ff : u.surface === 'rubble' ? 0xc79177 : 0xf6cb8c,
          rotation: a,
          spin: 0,
        })
      }
    }
  }
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]
    p.age += dt
    const t = p.age / p.life
    if (t >= 1) {
      particles.splice(i, 1)
      continue
    }
    if (p.type === 'wave') {
      const r = p.size * (0.6 + t * 1.53)
      put(rings, p, r, r, 1, 0, -Math.PI / 2, 0)
      continue
    }
    p.rotation += p.spin * dt
    const cloud = p.type === 'dust'
    const s = p.size * (cloud ? (0.45 + 2.17 * t) * (1 - t ** 2) : Math.min(1, (1 - t) * 4))
    const steps = Math.max(1, Math.ceil(dt * 60)),
      h = dt / steps
    for (let j = 0; j < steps; j++) {
      if (!cloud) p.vy -= 19 * h
      p.x += p.vx * h
      p.z += p.vz * h
      p.y += p.vy * h
      if (p.type === 'chip' && p.y < s * 0.3) {
        p.y = s * 0.3
        p.vy = Math.abs(p.vy) * 0.36
        p.vx *= 0.62
        p.vz *= 0.62
        p.spin *= 0.56
      }
    }
    put(
      cloud ? dust : detailed && p.type === 'drop' ? drops : chips,
      p,
      s,
      s * (cloud ? 0.74 : 0.64),
      s * 0.9,
      p.rotation,
      0.7 * p.rotation,
      p.rotation * 0.84,
    )
  }
  for (const mesh of [chips, dust, rings, drops]) {
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }
}
