import { generated, volcanic, frost, jungle, mission } from './maps.js'
import { vents } from './caldera.js'

// A case contains a single refill. The first free robot to reach it owns it.
const points = volcanic
  ? [
      [-55, 11],
      [-44, -38],
      [-83, 50],
      [-14, -3],
      [-25, 27],
    ]
  : jungle
    ? [
        [-58, -5],
        [-42, -45],
        [-68, 47],
        [-15, -9],
        [-9, 34],
      ]
    : frost
      ? [
          [-54, 27],
          [-33, 3],
          [-79, -43],
          [-31, 52],
          [-49, -47],
        ]
      : [
          [-55, 9],
          [-33, -10],
          [-64, -34],
          [-13, 26],
          [-67, 48],
        ]
export function supplyCases() {
  if (mission) return mission.cases.map(([x, z]) => ({ kind: 'crate', x, z, stock: 3 }))
  return (generated?.cases ?? points).flatMap(([x, z]) =>
    [1, -1].map((s) => ({ kind: 'crate', x: x * s, z: z * s, stock: 3 })),
  )
}

export function createSupplies({ game, dist, straight, event, order, free, surfaceAt, burst }) {
  function collect() {
    for (const box of game.crates) {
      if (!box.stock) continue
      let nearest = null,
        best = 2.65
      for (const u of game.units) {
        if (
          !u.hp ||
          !u.team ||
          u.t >= 3 ||
          u.grenades ||
          Math.abs(box.x - u.x) > best ||
          (u.order?.kind === 'loot' && u.order.target !== box)
        )
          continue
        const d = dist(u, box)
        if (d < best && straight(u, box)) {
          nearest = u
          best = d
        }
      }
      if (nearest) {
        nearest.grenades = box.stock
        box.stock = 0
        event('pickup', nearest, box, { count: nearest.grenades })
      }
    }
  }
  function dispatch(idle) {
    for (const c of game.crates) {
      if (!c.stock || game.units.some((u) => u.team === 2 && u.order?.target === c)) continue
      const bot = idle
        .filter((u) => u.t < 3 && !u.grenades && !u.parked && dist(c, u) < 17 && straight(u, c))
        .sort((a, b) => dist(c, a) - dist(c, b))[0]
      if (bot) {
        order([bot], c)
        idle.splice(idle.indexOf(bot), 1)
        return
      }
    }
  }
  function toss(u, v) {
    if (
      !u.grenades ||
      u.t >= 3 ||
      game.time < (u.nextThrow || 0) ||
      !(v.kind === 'unit' || v.kind === 'hq' || v.solid || v.kind === 'bridge')
    )
      return false
    const d = dist(u, v),
      dx = (v.x - u.x) / (d || 1),
      dz = (v.z - u.z) / (d || 1)
    const offset = v.kind === 'hq' ? 4 : v.solid ? v.r : 0
    const to = { x: v.x - dx * offset, z: v.z - dz * offset }
    if (volcanic && vents.some((p) => dist(p, to) < p.r)) return false
    u.grenades--
    u.throwAt = game.time
    u.nextThrow = game.time + 2.55
    u.cd = 1.1
    game.lobs.push({
      kind: 'grenade',
      team: u.team,
      source: u,
      from: { x: u.x - 0.68 * dz, z: u.z + 0.68 * dx },
      to,
      startY: u.surface === 'water' ? 0.85 : 2.16,
      high: 2.6 + 0.1 * d,
      at: game.time + 0.15,
      duration: 0.72 + 0.029 * d,
      radius: 4.7,
      power: 49,
    })
    event('toss', u, to)
    return true
  }
  // No team targeting. Mirror the same pattern at the opposite crater.
  function eruption() {
    const n = game.eruptions++,
      index = n % 2
    for (const v of vents.filter((v) => v.index === index)) {
      v.eruptedAt = game.time
      event('eruption', v)
      for (let i = 0; i < 3; i++) {
        let to
        for (let j = 0; j < 20; j++) {
          const a = (index ? 0.21 : -1.73) + i * 2.34 + n * 1.29 + 0.33 * j
          const r = v.r + 6 + ((n + i * 5 + j) % 11)
          to = { x: v.x + Math.sin(a) * r * v.side, z: v.z + Math.cos(a) * r * v.side }
          if (free(to.x, to.z) && surfaceAt(to.x, to.z) !== 'bridge') break
        }
        game.lobs.push({
          kind: 'magma',
          team: 0,
          source: v,
          from: v,
          to,
          startY: v.h * 0.91,
          high: 10 + i * 1.2,
          at: game.time + 0.28 * i,
          duration: 2.4,
          radius: 5.1,
          power: 59,
        })
      }
    }
    game.nextEruption += 11
  }
  function animate() {
    if (volcanic && game.time + 1e-6 >= game.nextEruption) eruption()
    for (const p of game.lobs) {
      const t = (p.progress = Math.max(0, Math.min(1, (game.time - p.at) / p.duration)))
      p.x = p.from.x + (p.to.x - p.from.x) * t
      p.z = p.from.z + (p.to.z - p.from.z) * t
      p.y =
        p.startY * (1 - t) +
        (0.32 + (surfaceAt(p.to.x, p.to.z) === 'bridge' ? 0.26 : 0)) * t +
        4 * p.high * t * (1 - t)
      if (t >= 1) burst(p, p.radius, p.power, null, p.kind)
    }
    if (game.lobs.length) game.lobs = game.lobs.filter((p) => p.progress < 1)
  }
  return { collect, toss, dispatch, animate }
}
