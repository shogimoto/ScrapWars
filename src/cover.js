import { createPeek } from './peek.js'
// Cover is a temporary movement state, separate from explicit orders.
// A shelter has to interrupt the actual hit test. There is no armour bonus.
export function leaveCover(u) {
  if (u.protects?.cover?.partner === u) u.protects.cover.partner = null
  if (u.cover?.partner?.protects === u) u.cover.partner.protects = null
  u.cover = u.protects = u.incoming = u.relieved = null
  u.leavingCover = false
}
export function createCover({
  hit,
  game,
  types,
  dist,
  pos,
  straight,
  intercept,
  blockers,
  free,
  route,
  flags,
  captureRadius,
  start,
  canAssist,
}) {
  const peek = createPeek({ game, types, pos, dist, intercept, free, straight, hit })
  const settling = (c) => c.peek || game.time < c.downUntil
  const valid = (u, v) => u.hp && u.team && v?.hp && v.team && v.team !== u.team
  // Only test the narrow walkable band next to a solid object. The live
  // grid below handles adjoining segments, rubble and broken bridges.
  const rims = blockers.map((o) => {
    const points = []
    const r = o.r + 2.5
    for (let x = Math.ceil(o.x - r); x <= o.x + r; x++)
      for (let z = Math.ceil(o.z - r); z <= o.z + r; z++) {
        const p = pos(x, z)
        const gap =
          o.kind !== 'wall'
            ? dist(o, p) - o.r
            : Math.hypot(
                Math.max(0, Math.abs(x - o.x) - (o.angle ? 1 : 2)),
                Math.max(0, Math.abs(z - o.z) - (o.angle ? 2 : 1)),
              )
        if (gap >= 0.96 && gap <= 2.45) points.push(p)
      }
    return { o, points }
  })
  function shields(v, p) {
    const object = intercept(v, p)
    return object === p ? null : object
  }
  function findShelter(u, v) {
    const radius = [8.5, 7.5, 9.5][u.temper]
    const options = []
    for (const { o, points } of rims) {
      if (!o.hp || dist(o, u) > radius + o.r + 2.5) continue
      for (const p of points) {
        const d = dist(u, p)
        if (d > radius || d < 0.3 || !free(p.x, p.z) || dist(v, p) < 3 || shields(v, p) !== o) continue
        if (
          game.units.some(
            (a) =>
              a !== u &&
              a.hp &&
              (dist(a, p) < a.r + u.r + 0.5 || (a.cover && dist(a.cover.goal, p) < a.r + u.r + 1)),
          )
        )
          continue
        // Discard grazing lines that only protect the centre of a robot.
        const k = (0.62 * u.r) / dist(v, p),
          dx = (p.z - v.z) * k,
          dz = (v.x - p.x) * k
        if (!shields(v, pos(p.x + dx, p.z + dz)) || !shields(v, pos(p.x - dx, p.z - dz))) continue
        const score = d + Math.max(0, dist(u, v) - dist(p, v)) * 0.8 + (1 - o.hp / o.max) * 1.5
        options.push({ object: o, goal: p, score })
      }
    }
    options.sort((a, b) => a.score - b.score)
    let best = null,
      limit = Infinity,
      searches = 0
    for (const c of options) {
      if (c.score >= limit) break
      const direct = straight(u, c.goal)
      if (!direct && ++searches > 8) continue
      // Ground-only paths prevent a robot from diving into water to
      // reach a hiding place on another bank.
      const path = direct ? [c.goal] : route({ ...u, t: 3 }, c.goal)
      if (!path.length || dist(path.at(-1), c.goal) > 0.01) continue
      let length = 0,
        from = u
      for (const p of path) {
        if (!straight(from, p) || dist(p, v) < 2.4) {
          length = Infinity
          break
        }
        length += dist(from, p)
        from = p
      }
      const cost = c.score + length - dist(u, c.goal)
      if (length > radius + 1.6 || cost >= limit) continue
      best = {
        ...c,
        path,
        threat: v,
        partner: null,
        arrived: 0,
        expires: game.time + length / (types[u.t][1] * 0.72) + 0.95,
      }
      limit = cost
    }
    return best
  }
  function allowed(u) {
    const o = u.order
    return (
      u.t < 3 &&
      !u.hold &&
      !u.parked &&
      (!o ||
        o.kind === 'push' ||
        (o.kind === 'attack' && (o.target.kind === 'unit' || o.target.kind === 'hq'))) &&
      !flags.some((f) => f.team !== u.team && dist(u, f) < captureRadius)
    )
  }
  function finish(u, retry = false) {
    const v = u.cover.threat
    const partner = u.cover.partner
    leaveCover(u)
    if (partner?.incoming === v) partner.relieved = u
    u.leavingCover = u.order?.kind === 'attack'
    u.coverReady = game.time + (retry ? 0.15 : 2.6)
    if (u.order) {
      u.post = null
      start(u, u.order)
    }
    if (retry && valid(u, v)) {
      u.incoming = v
      u.alarm = game.time + 0.5
    }
  }
  function pair(u) {
    const c = u.cover,
      v = c.threat
    if (v.kind !== 'unit') return
    let best = null,
      score = Infinity
    for (const a of game.units) {
      if (a === u || !a.hp || a.team !== u.team || a.cover || (a.protects && a.protects !== u) || a.parked)
        continue
      if (a.order && a.order.kind !== 'push' && !(a.order.kind === 'attack' && a.order.target === v)) continue
      const squad = a.squad && a.squad === u.squad
      if (dist(a, u) > (squad ? 13 : 8) || !canAssist(a, v)) continue
      const distance = dist(a, v)
      const cost =
        Math.max(0, distance - types[a.t][2]) * 2 +
        distance * 0.18 +
        (squad ? 0 : 1.4) +
        (a.t >= 3 ? 1 : 0) +
        (1 - a.hp / a.max) * 3 -
        (c.partner === a ? 2 : 0)
      if (cost < score) {
        score = cost
        best = a
      }
    }
    if (c.partner && c.partner !== best) c.partner.protects = null
    c.partner = best
    if (best) best.protects = u
  }
  function plan() {
    // A replacement may take over if the first helper loses sight,
    // is destroyed, goes off on a new order or changes team.
    for (const u of game.units)
      if (u.cover) {
        const c = u.cover
        if (!allowed(u)) finish(u)
        else if (settling(c)) {
          // The shooter may have just won the encounter. Complete the
          // return before changing orders or releasing the guard post.
          if (!c.object.hp || (valid(u, c.threat) && !shields(c.threat, c.goal))) finish(u, true)
          else if (valid(u, c.threat)) pair(u)
          else if (c.partner) {
            c.partner.protects = null
            c.partner = null
          }
        } else if (!valid(u, c.threat) || dist(c.threat, u) > 22) finish(u)
        else if (c.arrived && u.incoming && u.incoming !== c.threat && valid(u, u.incoming)) {
          // A second opponent has a different angle on this hiding place.
          const newThreat = u.incoming
          finish(u)
          u.incoming = newThreat
          u.coverReady = game.time
        } else if (!c.object.hp || !shields(c.threat, c.goal)) finish(u, true)
        else if (c.arrived && game.time >= c.expires) finish(u)
        else pair(u)
      }
    const underFire = game.units.filter((u) => u.incoming && u.hp).sort((a, b) => a.hp / a.max - b.hp / b.max)
    for (const u of underFire) {
      if (game.time < (u.coverReady || 0)) continue
      const v = u.incoming
      if (!valid(u, v) || u.cover || !allowed(u) || game.time > u.alarm || shields(v, u)) {
        u.incoming = u.relieved = null
        continue
      }
      // Remember a hit while covering a teammate. Hand over once the
      // protected robot has emerged and can respond, without both hiding.
      if (u.protects && (u.hp > u.max * 0.25 || !u.protects.cover?.arrived)) continue
      if (
        u.relieved?.hp &&
        u.relieved.team === u.team &&
        game.time < u.alarm - 0.65 &&
        !canAssist(u.relieved, v) &&
        u.hp > u.max * 0.25
      )
        continue
      u.incoming = u.relieved = null
      const c = findShelter(u, v)
      if (!c) continue
      leaveCover(u)
      u.cover = c
      u.post ??= pos(u.x, u.z)
      u.homePath = null
      pair(u)
      game.events.push({ type: 'shelter', obj: u, info: c.object, detail: { partner: c.partner } })
    }
  }
  function move(u, stride) {
    const c = u.cover,
      v = c.threat
    if ((!valid(u, v) && !settling(c)) || (!c.arrived && game.time >= c.expires)) {
      finish(u)
      return false
    }
    if (!c.object.hp || (valid(u, v) && !shields(v, c.goal))) {
      finish(u, true)
      return false
    }
    if (c.arrived) {
      if (c.peek) {
        if (peek.tick(u, c, stride)) return true
        finish(u, true)
        return false
      }
      if (!valid(u, v)) return true
      if (!shields(v, u)) {
        finish(u, true)
        return false
      }
      u.yaw = Math.atan2(v.x - u.x, v.z - u.z)
      peek.begin(u, c)
      return true
    }
    while (c.path.length > 1 && dist(u, c.path[0]) < 0.08) c.path.shift()
    const p = c.path[0],
      d = dist(u, p)
    if (d < 0.16 && c.path.length === 1 && shields(v, u)) {
      c.arrived = game.time
      c.lookAt = game.time + [0.43, 0.34, 0.56][u.temper]
      c.expires = game.time + [2.1, 1.55, 2.7][u.temper]
      u.response = 'hidden'
      return true
    }
    if (!straight(u, p)) {
      finish(u, true)
      return false
    }
    const s = Math.min(d, stride * 1.14),
      dx = p.x - u.x,
      dz = p.z - u.z
    if (d > 0.001) {
      u.x += (dx * s) / d
      u.z += (dz * s) / d
      u.yaw = Math.atan2(dx, dz)
      u.walk += s
      u.move = true
    }
    return true
  }
  return { plan, move }
}
