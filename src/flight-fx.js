import { detailShape } from './details.js'
import * as T from 'three'
import { game, rng, surfaceAt, clamp } from './sim.js'

// Effect transforms and per-instance colours are shared by both graphics sets.
export const flightEffects = new T.Group()
const batches = [],
  m = new T.Matrix4(),
  q = new T.Quaternion(),
  e = new T.Euler(),
  v = new T.Vector3(),
  size = new T.Vector3(),
  tone = new T.Color(),
  up = new T.Vector3(0, 1, 0),
  dir = new T.Vector3()
function batch(geom, material, count) {
  const mesh = new T.InstancedMesh(geom, material, count)
  mesh.count = 0
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  batches.push(mesh)
  flightEffects.add(mesh)
  return mesh
}
const solid = new T.MeshBasicMaterial()
const hot = batch(new T.IcosahedronGeometry(1, 1), solid, 520)
const streaks = batch(new T.CylinderGeometry(0.96, 0.14, 1, 6), solid, 860)
const metal = batch(
  new T.BoxGeometry(1, 1, 1),
  new T.MeshStandardMaterial({ roughness: 0.7, metalness: 0.25, flatShading: true }),
  350,
)
const smoke = batch(
  new T.DodecahedronGeometry(1),
  new T.MeshBasicMaterial({ transparent: true, opacity: 0.45, depthWrite: false }),
  360,
)
const halo = batch(
  new T.IcosahedronGeometry(1, 1),
  new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0.116,
    blending: T.AdditiveBlending,
    depthWrite: false,
  }),
  360,
)
const shock = batch(
  new T.RingGeometry(0.947, 1, 56),
  new T.MeshBasicMaterial({ side: T.DoubleSide, transparent: true, opacity: 0.6, depthWrite: false }),
  96,
)
const shadow = batch(
  new T.CircleGeometry(1, 16),
  new T.MeshBasicMaterial({ transparent: true, opacity: 0.29, depthWrite: false }),
  220,
)
const pulse = detailShape(batch(new T.IcosahedronGeometry(1, 0), solid, 220), 'pulse')
for (const [mesh, key] of [
  [hot, 'burst'],
  [streaks, 'spark'],
  [metal, 'shard'],
  [smoke, 'plume'],
  [halo, 'burst'],
  [shock, 'shock'],
  [shadow, 'scorch'],
])
  detailShape(mesh, key)
const rand = rng(317)
let pieces = [],
  scars = []
export function clearFlightEffects() {
  pieces = []
  scars = []
  for (const a of batches) a.count = 0
}
function draw(mesh, x, y, z, sx, sy, sz, color) {
  if (mesh.count >= mesh.instanceMatrix.count || sx <= 0) return
  mesh.setMatrixAt(mesh.count, m.compose(v.set(x, y, z), q, size.set(sx, sy, sz)))
  mesh.setColorAt(mesh.count++, tone.set(color))
}
function streak(x, y, z, dx, dy, dz, r, c) {
  const l = dir.set(dx, dy, dz).length()
  if (l < 0.001) return
  q.setFromUnitVectors(up, dir.normalize())
  draw(streaks, x - dx * 0.5, y - dy * 0.5, z - dz * 0.5, r, l, r, c)
}
const groundAt = (x, z) => {
  const s = surfaceAt(x, z)
  return s === 'water' ? -0.81 : s === 'bridge' ? 0.33 : 0.05
}
function ring(mesh, x, y, z, r, c) {
  q.setFromEuler(e.set(-Math.PI / 2, 0, 0))
  draw(mesh, x, y, z, r, r, 1, c)
}
function emit(a) {
  if (pieces.length >= 1120) pieces.shift()
  a.age = 0
  a.angle = rand() * 6.28
  a.spin = (rand() - 0.5) * 18
  pieces.push(a)
}
function spray(p, r, water, wreck = false, flash = false) {
  const scale = r / 4,
    origin = { x: p.x, y: p.y, z: p.z }
  const sparks = flash ? 5 : water ? 22 : Math.round(15 + 10 * scale)
  for (let i = 0; i < sparks; i++) {
    const a = rand() * 6.28,
      s = (flash ? 3 : 6 + scale * 6) * (0.38 + rand() * 0.82)
    emit({
      ...origin,
      type: 'spark',
      water,
      vx: s * Math.cos(a),
      vz: s * Math.sin(a),
      vy: (rand() - 0.16) * s * (water ? 1.8 : 1.55),
      life: (0.2 + rand() * 0.35) * (flash ? 0.58 : 1),
      r: (flash ? 0.033 : 0.047 + scale * 0.013) * (1 + rand()),
      color: water ? 0xbffffc : i % 3 === 0 ? 0xff8a15 : 0xfffaba,
    })
  }
  if (flash) {
    emit({ ...origin, type: 'fire', vx: 0, vz: 0, vy: 1, r: 0.32, life: 0.15 })
    return
  }
  if (!water)
    for (let i = 0; i < (wreck ? 18 : 8); i++) {
      const a = i * 2.399 + rand(),
        s = 3.1 + rand() * 5.4
      emit({
        ...origin,
        type: 'scrap',
        vx: Math.cos(a) * s,
        vz: Math.sin(a) * s,
        vy: 3 + rand() * 8.5,
        r: (0.09 + rand() * 0.15) * Math.min(scale, 1.3) * (wreck ? 1.83 : 1),
        color: [0x3e3542, 0x263344, 0x552f27, 0xd66a25, 0xffbb39][i % 5],
        life: 1.05 + rand() * 0.85,
      })
    }
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4,
      s = (i ? 2.3 + rand() * 7.8 : 0) * scale
    emit({
      ...origin,
      water,
      type: 'fire',
      vx: Math.cos(a) * s,
      vz: Math.sin(a) * s,
      vy: (1 + rand() * 5) * scale,
      life: 0.34 + rand() * 0.22,
      r: scale * (i ? 0.5 + rand() * 0.47 : 1.21),
    })
    const dust = i % 2 === 0
    emit({
      ...origin,
      y: dust ? groundAt(p.x, p.z) + 0.1 : p.y + 0.22,
      water,
      dust,
      type: 'smoke',
      vx: Math.cos(a) * s * (dust ? 2 : 0.78),
      vz: Math.sin(a) * s * (dust ? 2 : 0.78),
      vy: dust ? 0.73 : 1.4 + rand() * 2.2,
      r: (0.76 + rand() * 0.65) * scale,
      life: dust ? 0.69 : 1.13 + rand() * 0.49,
      color: water ? 0xbffff8 : dust ? 0xffc686 : i % 3 ? 0x48404a : 0x866254,
    })
  }
  emit({ ...origin, type: 'ring', water, r, life: Math.max(0.16, r / 21 + 0.1) })
}
export function flashAt(p, water) {
  spray(p, 0.5, water, false, true)
}
export function explodeAt(p) {
  if (p.kind !== 'water' && surfaceAt(p.x, p.z) !== 'water') {
    scars.push({ x: p.x, z: p.z, r: p.radius * (p.kind === 'wreck' ? 0.47 : 0.23) })
    if (scars.length > 48) scars.shift()
  }
  spray(p, p.radius, p.kind === 'water', p.kind === 'wreck')
}

export function paintFlight(dt, width, alpha, detailed = false) {
  for (const a of batches) a.count = 0
  for (const a of scars) {
    const y = groundAt(a.x, a.z) + 0.008
    ring(shadow, a.x, y, a.z, a.r, 0x793f2a)
    ring(shadow, a.x + 0.1 * a.r, y + 0.006, a.z, a.r * 0.67, 0x351e1c)
  }
  const factor = clamp(width / 50, 1, 2.4)
  for (const p of game.projectiles) {
    // Interpolate the last resolved interval. Never extrapolate through
    // an obstacle when rendering is faster than the simulation.
    const lag = Math.min(p.age, (1 - alpha) * 0.05)
    const x = p.x - p.vx * lag,
      y = p.y - p.vy * lag - 11 * lag * lag,
      z = p.z - p.vz * lag
    const vy = p.vy + 22 * lag
    const big = p.radius > 0,
      r = factor * (big ? 0.167 : 0.092),
      c = p.team === 1 ? 0xff721b : 0x12f9f8
    const length = Math.min(p.age - lag + 0.016, big ? 0.16 : 0.083)
    streak(x, y, z, p.vx * length, vy * length + 11 * length * length, p.vz * length, r * 0.98, c)
    streak(
      x,
      y,
      z,
      p.vx * length * 0.72,
      vy * length * 0.72 + 5.7 * length * length,
      p.vz * length * 0.72,
      r * 0.47,
      0xfffcdd,
    )
    if (detailed) {
      q.setFromUnitVectors(up, dir.set(p.vx, vy, p.vz).normalize())
      draw(pulse, x, y, z, r, r, r, 0xfffee4)
    }
    q.identity()
    if (!detailed) draw(hot, x, y, z, r, r, r, 0xfffee4)
    draw(halo, x, y, z, r * 2.23, r * 2.23, r * 2.23, c)
    if (big) {
      for (let j = 1; j <= 6; j++) {
        const f = j * 0.032
        if (f > p.age - lag) break
        const s = (0.093 + 0.017 * j) * factor
        draw(smoke, x - p.vx * f, y - vy * f - 11 * f * f, z - p.vz * f, s, s, s, 0xffde9b)
      }
      ring(shadow, x, groundAt(x, z) + 0.02, z, r * 1.35, 0x3e271c)
    }
  }
  for (let i = pieces.length - 1; i >= 0; i--) {
    const a = pieces[i]
    const elapsed = a.fresh === false ? dt : 0
    a.fresh = false
    a.age += elapsed
    const t = a.age / a.life
    if (t >= 1) {
      pieces.splice(i, 1)
      continue
    }
    const ember = a.type === 'spark',
      metallic = a.type === 'scrap'
    if (a.type === 'ring') {
      const r = Math.min(a.age * 21, a.r)
      ring(
        shock,
        a.x,
        groundAt(a.x, a.z) + 0.055,
        a.z,
        r,
        a.water ? 0xd4fffa : t < 0.53 ? 0xfffbd1 : 0xffc981,
      )
      continue
    }
    const n = Math.max(1, Math.ceil(elapsed * 80)),
      h = elapsed / n
    for (let j = 0; j < n; j++) {
      a.angle += a.spin * h
      if (ember || metallic) {
        a.vy -= 22 * h
        a.x += a.vx * h
        a.z += a.vz * h
        a.y += a.vy * h
        const f = groundAt(a.x, a.z) + a.r * 0.44
        if (a.y < f) {
          if (surfaceAt(a.x, a.z) === 'water' || a.water) {
            a.age = a.life
            break
          }
          a.y = f
          a.vy = Math.abs(a.vy) * 0.39
          a.vx *= 0.64
          a.vz *= 0.64
          a.spin *= 0.56
        }
      } else {
        const drag = Math.exp(-h * (a.type === 'fire' ? 3.1 : 2.55))
        a.vx *= drag
        a.vz *= drag
        a.x += (a.vx + (a.dust ? 0 : 0.54 * t)) * h
        a.z += a.vz * h
        a.y += h * a.vy
      }
    }
    if (ember) {
      const f = 0.12 * (1 - t)
      streak(a.x, a.y, a.z, a.vx * f, a.vy * f, a.vz * f, a.r * (1 - t * t), a.color)
    } else if (metallic) {
      const s = a.r * Math.min(1, 5 * (1 - t))
      q.setFromEuler(e.set(a.angle * 0.69, a.angle, a.angle * 1.27))
      draw(metal, a.x, a.y, a.z, s * 1.88, s * 0.7, s, a.color)
      ring(shadow, a.x, groundAt(a.x, a.z) + 0.026, a.z, s * 0.82, 0x342322)
    } else if (a.type === 'fire') {
      const s = a.r * (0.49 + 0.71 * Math.sin(t ** 0.7 * Math.PI)) * (1 - t ** 2)
      const c = a.water ? 0xd9fff9 : t < 0.14 ? 0xfff0ac : t < 0.32 ? 0xffbb39 : t < 0.6 ? 0xff6310 : 0xc83812
      q.identity()
      draw(hot, a.x, a.y, a.z, s, s * 1.08, s, c)
      draw(halo, a.x, a.y, a.z, s * 1.51, s * 1.5, s * 1.51, a.water ? c : 0xff9d36)
    } else {
      const k = clamp((t - (a.dust ? 0 : 0.15)) / (a.dust ? 1 : 0.85), 0, 1)
      const s = a.r * Math.sin(k * Math.PI) ** 0.62
      q.setFromEuler(e.set(0.2, a.angle * 0.19, 0.12))
      draw(smoke, a.x, a.y, a.z, s, s * (a.dust ? 0.46 : 0.93), s, a.color)
    }
  }
  for (const mesh of batches) {
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }
}
