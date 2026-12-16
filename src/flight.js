// Fixed-step arcade physics for all maps. The simulation owns the contact
// point and damage. The renderer is free to skip frames or change asset sets.
const gravity = 22
const speeds = [35, 41, 32, 37, 14.5, 12.5, 43, 30, 12.7, 42, 17]
const mass = [1, 0.78, 1.55, 2.4, 4.1, 6, 2.7, 3.4, 4.6, Infinity, Infinity]
const deck = (s) => (s === 'bridge' ? 0.26 : s === 'water' ? -1.65 : 0)
const floor = (s) => (s === 'water' ? -0.86 : s === 'bridge' ? 0.26 : 0)
const clamp01 = (n) => Math.max(0, Math.min(1, n))

// Clip the entire segment against a box or a vertical cylinder. Coordinates
// are relative to the moving object's centre at each end of the substep.
function clip(x, y, z, dx, dy, dz, r, h, w, d) {
  let a = 0,
    b = 1
  if (Math.abs(dy) < 1e-8) {
    if (y < 0 || y > h) return Infinity
  } else {
    const low = -y / dy,
      high = (h - y) / dy
    a = Math.max(0, Math.min(low, high))
    b = Math.min(1, Math.max(low, high))
    if (a > b) return Infinity
  }
  if (w) {
    if (Math.abs(dx) < 1e-8) {
      if (Math.abs(x) > w) return Infinity
    } else {
      const k = (-w - x) / dx,
        l = (w - x) / dx
      a = Math.max(a, Math.min(k, l))
      b = Math.min(b, Math.max(k, l))
    }
    if (Math.abs(dz) < 1e-8) {
      if (Math.abs(z) > d) return Infinity
    } else {
      const k = (-d - z) / dz,
        l = (d - z) / dz
      a = Math.max(a, Math.min(k, l))
      b = Math.min(b, Math.max(k, l))
    }
  } else {
    const v = dx * dx + dz * dz,
      p = x * dx + z * dz,
      q = x * x + z * z - r * r
    if (v < 1e-10) return q <= 0 ? a : Infinity
    const discriminant = p * p - q * v
    if (discriminant < 0) return Infinity
    const s = Math.sqrt(discriminant)
    a = Math.max(a, (-p - s) / v)
    b = Math.min(b, (-p + s) / v)
  }
  return a <= b ? a : Infinity
}

function shape(v) {
  if (v.kind === 'wall') return v.angle ? [1, 2] : [2, 1]
  if (v.kind === 'hq') return [4.6, 3.8]
  if (v.kind === 'bridge') return [5.5, 2.2]
}
function distanceTo(p, v) {
  const x = Math.abs(v.x - p.x),
    z = Math.abs(v.z - p.z),
    box = shape(v)
  return box
    ? Math.hypot(Math.max(0, x - box[0]), Math.max(0, z - box[1]))
    : Math.max(0, Math.hypot(x, z) - v.r)
}
function screened(w, v) {
  // Freeze the silhouette of each piece of cover for this pulse, even
  // if the direct contact or the pulse itself breaks it apart.
  return w.cover.some((o) => {
    if (o === v) return false
    const dims = shape(o)
    return clip(w.x - o.x, 0, w.z - o.z, v.x - w.x, 0, v.z - w.z, o.r, 1, dims?.[0], dims?.[1]) < 1
  })
}
export function createFlight({
  conesInPlay = [],
  game,
  types,
  blockers,
  props,
  bases,
  bridges,
  surfaceAt,
  free,
  event,
  damage,
  chip,
}) {
  function launch(u, v) {
    const base = u.kind === 'hq',
      heavy = [4, 5, 8, 10].includes(u.t)
    const dx = v.x - u.x,
      dz = v.z - u.z,
      range = Math.hypot(dx, dz) || 0.001
    let forward = Math.min(
      range * 0.48,
      base ? 2.45 : u.t < 3 ? 0.73 * u.r : [1.52, 3.47, 4.03, 2.31, 1.82, 1.91, 2.36, 3.05][u.t - 3],
    )
    // Keep the launch point on this side of nearby obstacles even when
    // the animated model extends beyond the available gap.
    if (!base) {
      for (const obj of [...blockers, ...game.units]) {
        if (!obj.hp || (obj.kind === 'unit' && (!obj.team || obj.team === u.team))) continue
        const reach = distanceTo(u, obj)
        if (reach > forward + 0.06) continue
        const dims = shape(obj)
        const f = clip(
          u.x - obj.x,
          0,
          u.z - obj.z,
          (forward * dx) / range,
          0,
          (forward * dz) / range,
          obj.r,
          1,
          dims?.[0],
          dims?.[1],
        )
        if (f <= 1) forward = Math.max(0, forward * f - 0.06)
      }
    }
    const speed = base ? 33 : speeds[u.t]
    const time = Math.max(0.035, (range - forward) / speed)
    const y = base
      ? 3.55
      : Math.max(
          -0.32,
          deck(u.surface) + [1.46, 1.31, 1.58, 1.56, 2.1, 2.38, 1.88, 1.74, 2.5, 2.06, 2.12][u.t],
        )
    const goal =
      v.kind === 'bridge'
        ? 0.18
        : v.kind === 'hq'
          ? 2.35
          : v.solid
            ? Math.min(1.1, v.height * 0.65)
            : Math.max(-0.34, deck(v.surface) + (heavy ? 0.68 : 1.28))
    const p = {
      x: u.x + (forward * dx) / range,
      y,
      z: u.z + (forward * dz) / range,
      vx: (dx * speed) / range,
      vy: (goal - y) / time + 0.5 * gravity * time,
      vz: (dz * speed) / range,
      born: game.time,
      age: 0,
      source: u,
      team: u.team,
      power: base ? 18 : types[u.t][3],
      radius: heavy ? { 4: 3.7, 5: 4.7, 8: 5.4, 10: 4.4 }[u.t] : 0,
      target: v,
    }
    game.projectiles.push(p)
    event('shot', u, v, { origin: { x: p.x, y: p.y, z: p.z }, heavy, team: p.team })
  }
  function burst(p, radius, power, exclude, kind) {
    const w = {
      x: p.x,
      y: p.y,
      z: p.z,
      source: p.source,
      team: p.team,
      radius,
      power,
      kind,
      age: 0,
      distance: 0,
      seen: new Set([exclude]),
      cover: blockers.filter((b) => b.hp && distanceTo(p, b) <= radius),
    }
    if (power) game.waves.push(w)
    event('blast', w, exclude, { kind, radius })
  }
  function wreck(v, p) {
    const big = v.kind === 'hq',
      small = v.kind === 'unit' && v.t < 3
    burst(
      {
        x: v.x,
        y: v.kind === 'bridge' ? 0.45 : Math.max(-0.2, deck(v.surface) + 1),
        z: v.z,
        source: p.source,
        team: p.team,
      },
      big ? 7 : small ? 1.9 : 4.9,
      big ? 45 : small ? 0 : 30,
      v,
      'wreck',
    )
  }
  function pulse(w, dt) {
    w.age += dt
    w.distance = Math.min(w.radius, w.distance + dt * 21)
    for (const v of [
      ...game.units,
      ...bases,
      ...blockers,
      ...props,
      ...(w.kind === 'grenade' ? bridges : []),
    ]) {
      if (!v.hp || w.seen.has(v) || (v.kind !== 'bridge' && !v.scenery && (!v.team || v.team === w.team)))
        continue
      const d = distanceTo(w, v)
      if (d > w.distance) continue
      w.seen.add(v)
      if (!w.team && v.kind === 'hq') continue
      if (screened(w, v)) continue
      const k = clamp01(1 - d / w.radius)
      const amount = Math.round(w.power * k * k)
      if (!amount) continue
      if (v.scenery) {
        chip(v, v.solid ? amount : Math.ceil(w.power * k * 1.6), w)
        continue
      }
      damage(w, v, amount, false)
      kick(v, w, amount)
    }
  }
  function kick(v, w, amount) {
    if (!v.hp || !v.team || v.kind !== 'unit' || v.parked || v.fixed) return
    const x = v.x - w.x,
      z = v.z - w.z,
      s = Math.hypot(x, z)
    if (s > 0.001) {
      const strength = Math.min(12, amount * 0.65) / mass[v.t] / s
      v.slideX = (v.slideX || 0) + strength * x
      v.slideZ = (v.slideZ || 0) + strength * z
    }
  }
  // Integrate sliding separately from pathfinding. Short probes keep even
  // a stack of pulses from moving a unit through a wall or off a bridge.
  function slide(v, dt) {
    if (!v.slideX && !v.slideZ) return
    if (!v.hp || !v.team || v.parked) {
      v.slideX = v.slideZ = 0
      return
    }
    const damping = v.surface === 'water' ? 11 : v.surface === 'road' ? 5 : 7
    const drag = Math.exp(-damping * dt),
      k = (1 - drag) / damping
    const n = Math.max(1, Math.ceil((Math.hypot(v.slideX, v.slideZ) * k) / 0.12))
    for (let i = 0; i < n; i++) {
      const x = v.x + (v.slideX * k) / n,
        z = v.z + (v.slideZ * k) / n
      if (free(x, v.z, v.t)) v.x = x
      else v.slideX = 0
      if (free(v.x, z, v.t)) v.z = z
      else v.slideZ = 0
    }
    v.slideX *= drag
    v.slideZ *= drag
    if (Math.abs(v.slideX) + Math.abs(v.slideZ) < 0.04) v.slideX = v.slideZ = 0
  }
  function fly(p, h, start, end) {
    const dx = p.vx * h,
      dy = p.vy * h - 0.5 * gravity * h * h,
      dz = p.vz * h
    let at = Infinity,
      victim = null
    function test(v) {
      if (
        !v.hp ||
        v === p.source ||
        ((v.kind === 'unit' || v.kind === 'hq') && (!v.team || v.team === p.team))
      )
        return
      const unit = v.kind === 'unit',
        limit = (v.r || 6) + 2
      if (Math.abs(v.x - p.x) > limit + Math.abs(dx) || Math.abs(v.z - p.z) > limit + Math.abs(dz)) return
      const vx = unit ? v.x - (v.lastX ?? v.x) : 0,
        vz = unit ? v.z - (v.lastZ ?? v.z) : 0
      const foot = unit ? deck(v.surface) : v.kind === 'bridge' ? -0.9 : 0
      const height = unit
        ? [2.48, 2.22, 2.78, 2.45, 3, 3.37, 2.85, 2.9, 3.12, 3, 3.1][v.t]
        : v.kind === 'hq'
          ? 7
          : v.kind === 'bridge'
            ? 1.21
            : v.height
      const dims = shape(v)
      const f = clip(
        p.x - v.x + vx * (1 - start),
        p.y - foot,
        p.z - v.z + vz * (1 - start),
        dx - vx * (end - start),
        dy,
        dz - vz * (end - start),
        v.r,
        height,
        dims?.[0],
        dims?.[1],
      )
      if (f < at) {
        at = f
        victim = v
      }
    }
    for (const v of conesInPlay) {
      const f = clip(p.x - v.x, p.y, p.z - v.z, dx, dy, dz, v.r * 0.84, v.h)
      if (f < at) {
        at = f
        victim = null
      }
    }
    for (const v of blockers) test(v)
    for (const v of bridges) test(v)
    for (const v of bases) test(v)
    for (const v of game.units) test(v)
    const s = surfaceAt(p.x + dx, p.z + dz),
      ground = floor(s)
    if (p.y + dy <= ground) {
      const f = p.y <= ground ? 0 : clamp01((ground - p.y) / dy)
      if (f < at) {
        at = f
        victim = null
      }
    }
    const f = Math.min(1, at)
    p.x += dx * f
    p.y += dy * f
    p.z += dz * f
    p.vy -= gravity * h * f
    p.age += h * f
    if (at === Infinity) return p.age < 2
    const water = !victim && s === 'water'
    if (!victim) p.y = ground
    // Keep the wave just outside the face it struck.
    const impact = { x: p.x - 0.001 * p.vx, y: p.y, z: p.z - 0.001 * p.vz, source: p.source, team: p.team }
    event('impact', p, victim, { water })
    if (p.radius)
      burst(
        impact,
        water ? p.radius * 0.55 : p.radius,
        p.power * (water ? 0.22 : 0.78),
        victim,
        water ? 'water' : 'shell',
      )
    if (victim) {
      if (victim.solid) chip(victim, p.power, p.source)
      else {
        damage(p, victim, p.power, true)
        if (p.radius) kick(victim, impact, p.power * 0.54)
      }
    }
    return false
  }
  function advance(dt) {
    // Process only waves that already existed. A chain reaction starts
    // a fresh front next tick instead of recursing in object-list order.
    const count = game.waves.length
    for (let i = 0; i < count; i++) pulse(game.waves[i], dt)
    if (count) game.waves = game.waves.filter((w) => w.distance < w.radius)
    if (game.projectiles.length)
      game.projectiles = game.projectiles.filter((p) => {
        if (p.born === game.time) return true
        const n = Math.max(1, Math.ceil(dt * 80))
        for (let i = 0; i < n; i++) if (!fly(p, dt / n, i / n, (i + 1) / n)) return false
        return true
      })
  }
  return { launch, advance, wreck, slide, burst }
}
