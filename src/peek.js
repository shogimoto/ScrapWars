// A short excursion from the robot's actual hiding place. Both sides see
// the same position throughout, including the instant the robot fires.
export function createPeek({ game, types, pos, dist, intercept, free, straight, hit }) {
  const directions = Array.from({ length: 96 }, (_, i) => {
    const a = (2 * Math.PI * i) / 96
    return [Math.cos(a), Math.sin(a)]
  })
  const alive = (u, v) => v.hp > 0 && v.team && v.team !== u.team
  function clear(u, p, v) {
    return (
      alive(u, v) &&
      dist(p, v) <= types[u.t][2] + (v.kind === 'hq' ? 4 : 0) &&
      intercept(p, v) === v &&
      intercept(v, p) === p
    )
  }
  function occupied(u, p) {
    return game.units.some(
      (a) =>
        a !== u &&
        a.hp &&
        (dist(a, p) < a.r + u.r + 0.88 || (a.cover?.peek && dist(a.cover.peek.point, p) < a.r + u.r + 0.6)),
    )
  }
  // Prefer a small side step over leaving the obstacle. Do not send a
  // robot on a detour or through another robot's reserved position.
  function findEdge(u, v) {
    const base = pos(u.x, u.z)
    const gap = dist(base, v)
    const radius = [3.95, 4.35, 3.8][u.t]
    if (gap > types[u.t][2] + radius + (v.kind === 'hq' ? 4 : 0)) return null
    const frontX = (v.x - u.x) / gap,
      frontZ = (v.z - u.z) / gap
    for (let d = 0.55; d <= radius + 0.001; d += 0.2) {
      let point = null,
        best = -1,
        side = 1
      for (const [x, z] of directions) {
        const p = pos(base.x + d * x, base.z + d * z)
        if (!free(p.x, p.z) || !clear(u, p, v) || !straight(base, p) || !straight(p, base)) continue
        const cross = x * frontZ - z * frontX
        const score = Math.abs(cross) * 0.4 + (types[u.t][2] - dist(p, v)) * 0.05
        if (score <= best || occupied(u, p)) continue
        // Check the whole corridor, including corners crossed between ticks.
        let open = true
        for (let j = 0.12; j < d; j += 0.12) {
          const q = pos(base.x + x * j, base.z + z * j)
          if (
            !free(q.x, q.z) ||
            !free(q.x - 0.14, q.z) ||
            !free(q.x + 0.14, q.z) ||
            !free(q.x, q.z - 0.14) ||
            !free(q.x, q.z + 0.14) ||
            game.units.some((a) => a !== u && a.hp && dist(a, q) < a.r + u.r + 0.15)
          ) {
            open = false
            break
          }
        }
        if (open) {
          point = p
          best = score
          side = Math.sign(cross) || 1
        }
      }
      if (point) return { home: base, point, side }
    }
    return null
  }
  function enter(u, c, phase) {
    const p = c.peek
    p.phase = phase
    p.since = game.time
    u.response = phase === 'back' ? 'duck' : 'peek'
  }
  function begin(u, c) {
    if (c.tried || game.time < c.lookAt || u.cd > 0.33) return
    c.tried = true
    const p = findEdge(u, c.threat)
    if (!p) return
    c.peek = p
    p.deadline = game.time + 2.6 + dist(p.home, p.point) * 0.6
    enter(u, c, 'look')
  }
  function slide(u, goal, step) {
    const d = dist(u, goal)
    if (d < 0.001) return true
    const s = Math.min(d, step)
    const x = u.x + ((goal.x - u.x) * s) / d,
      z = u.z + ((goal.z - u.z) * s) / d
    if (!free(x, z) || !straight(u, { x, z })) return false
    u.x = x
    u.z = z
    u.walk += s
    u.move = true
    return d - s < 0.001
  }
  function tick(u, c, stride) {
    const p = c.peek,
      v = c.threat
    const age = game.time - p.since
    if (game.time > p.deadline) return false
    if (alive(u, v)) u.yaw = Math.atan2(v.x - u.x, v.z - u.z)
    if (
      p.phase !== 'back' &&
      !p.shotAt &&
      (!clear(u, p.point, v) || occupied(u, p.point) || !straight(u, p.point))
    ) {
      enter(u, c, 'back')
    }
    if (p.phase === 'look') {
      if (age >= [0.2, 0.15, 0.3][u.temper]) enter(u, c, 'out')
    } else if (p.phase === 'out') {
      if (slide(u, p.point, stride * 0.94)) enter(u, c, 'aim')
    } else if (p.phase === 'aim') {
      if (!clear(u, u, v)) enter(u, c, 'back')
      else if (age >= [0.21, 0.16, 0.28][u.t] && u.cd <= 0) {
        p.shotAt = game.time
        hit(u, v)
        enter(u, c, 'fire')
      }
    } else if (p.phase === 'fire') {
      if (age >= 0.09) enter(u, c, 'back')
    } else if (slide(u, p.home, stride * 1.35)) {
      c.peek = null
      u.response = 'hidden'
      c.downUntil = game.time + 0.36
      c.expires = Math.max(c.expires, c.downUntil)
      if (!alive(u, v)) c.expires = c.downUntil
    }
    return true
  }
  return { begin, tick }
}
