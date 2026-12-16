import { leaveCover } from './cover.js'
// Local decisions are separate from the player's order and waypoint queue.
// A contact may interrupt a guard or attack march, but never consumes either.
export const roles = [
  'Begleitschutz',
  'Aufklärung',
  'Deckung',
  'Aufklärung',
  'Deckung',
  'Deckung',
  'Schnelle Salven',
  'Reparatur',
  'Fernkampf',
  'Festes Geschütz',
  'Festes Geschütz',
]
export const temperaments = ['besonnen', 'draufgängerisch', 'vorsichtig']
const boldness = [0, 1, -1]
const vision = [13, 17, 14, 16, 15, 16, 18, 13, 19, 13, 16.5]
export const sight = (u) => vision[u.t] + boldness[u.temper ?? 0]
export const hostile = (u, v) => !!(v?.hp && u.team && v.team && u.team !== v.team)
export function joinSquad(units) {
  const group = units.length > 1 ? {} : null
  for (const u of units) u.squad = group
}
export function standDown(u) {
  leaveCover(u)
  u.homePath = null
  u.contact = u.post = u.assist = u.choice = u.backing = null
  u.screening = false
  u.fallBack = false
  u.response = ''
  u.stride = 1
}
export function handOver(from, to) {
  to.temper = from.temper
  to.squad = from.squad
  from.temper = from.squad = null
  standDown(from)
  standDown(to)
  to.attacker = from.attacker = null
}

export function createTactics({ game, types, dist, pos, straight, intercept, flags, captureRadius, route }) {
  const mates = (u, a) => u.squad && u.squad === a.squad
  const supportDistance = (u, a) => (mates(u, a) ? 13 : 7)
  // Only compare colleagues travelling the same leg. An automatic detour,
  // a different river crossing or a straggler cannot pin the whole column.
  function marchPace(u, friends) {
    const leg = u.order?.leg
    if (!leg || !u.path.length || u.contact || u.post) return 1
    let pace = 1
    for (const a of friends) {
      if (a === u || a.order?.leg !== leg || !a.path.length || a.post || a.contact) continue
      const x = u.x - a.x,
        z = u.z - a.z
      if (x * x + z * z > 18 * 18) continue
      const lead = x * leg.x + z * leg.z
      if (lead <= leg.gap || !straight(u, a)) continue
      const ratio = types[a.t][1] / types[u.t][1]
      // Ease into a common speed, leaving Zip and the buggy a little lead.
      const k = Math.min(1, (lead - leg.gap) / 3)
      pace = Math.min(pace, 1 - k * Math.max(0, 1 - Math.max(0.35, ratio * 0.89)))
    }
    return pace
  }
  function mayClose(u) {
    return !u.fixed && !u.hold && !u.parked && (!u.order || u.order.kind === 'push')
  }
  function leash(u) {
    return [9.4, 11.7, 8.8, 10.3, 8.3, 7.6, 11.8, 7, 6, 0, 0][u.t] + boldness[u.temper] * 0.85
  }
  function pinned(u) {
    return flags.some((f) => f.team !== u.team && dist(f, u) < captureRadius)
  }
  function canAssist(u, v) {
    const d = dist(u, v),
      range = types[u.t][2]
    if (intercept(u, v) !== v) return false
    return (
      d <= range ||
      (mayClose(u) &&
        !pinned(u) &&
        d <= sight(u) + 4 &&
        dist(u.post || u, v) <= range + leash(u) - 0.1 &&
        canAdvance(u, v, range))
    )
  }
  // One snapshot for both sides. A report contains a directly seen unit,
  // never somebody else's report. This keeps information local.
  function survey() {
    const active = game.units.filter((u) => u.hp && u.team)
    const teams = [[], [], []]
    for (const u of active) teams[u.team].push(u)
    for (const u of active) {
      if (u.cover) {
        u.choice = u.backing = null
        u.fallBack = false
        continue
      }
      const team = teams[u.team],
        range = types[u.t][2]
      u.stride = marchPace(u, team)
      const friends = team.filter(
        (a) =>
          a !== u &&
          Math.abs(a.x - u.x) < 13 &&
          Math.abs(a.z - u.z) < 13 &&
          dist(u, a) < supportDistance(u, a),
      )
      if (u.attacker && (!hostile(u, u.attacker) || game.time > u.alarm)) u.attacker = null
      let best = null,
        help = null,
        value = -Infinity
      const mobile = mayClose(u) && !pinned(u)
      const reach = mobile ? sight(u) : range
      const guard = u.post || u
      const hurt = u.t < 3 && u.hp / u.max < [0.3, 0.21, 0.4][u.temper]
      for (const v of teams[3 - u.team]) {
        if (Math.abs(v.x - u.x) > 21 || Math.abs(v.z - u.z) > 21) continue
        const d = dist(u, v)
        if (d > reach + 4) continue
        const inRange = d <= range
        if (!inRange && (!mobile || dist(guard, v) > range + leash(u) - 0.1)) continue
        // Never start an incidental fight by dismantling cover.
        if (intercept(u, v) !== v) continue
        const backing = u.protects?.cover?.threat === v
        const threatened = backing
          ? u.protects
          : friends.find((a) => a.attacker === v && game.time <= a.alarm)
        const scout =
          !inRange &&
          d > reach &&
          friends.find(
            (a) =>
              mates(u, a) &&
              (a.t === 1 || a.t === 3 || a.t === 6) &&
              dist(a, v) <= sight(a) &&
              intercept(a, v) === v,
          )
        if (d > reach && !threatened && !scout) continue
        if (!inRange && !canAdvance(u, v, range)) continue
        // Stay on a useful target. Prefer a threat already in reach over
        // walking past it, even when another enemy matches the role better.
        let score = (inRange ? 60 : 0) - d + (u.contact === v ? 2.6 : 0)
        if (backing) score += 100
        if (u.attacker === v) score += 4
        if (threatened) score += u.t === 0 ? 10 : 4
        if (u.t === 1 || u.t === 3 || u.t === 6) score += (1 - v.hp / v.max) * 7
        if (u.t === 2 || (u.t >= 4 && u.t !== 6 && u.t !== 9)) score += v.t >= 3 ? 6 : 0
        if (u.t === 0 && friends.some((a) => a.contact === v)) score += 2
        if (score > value) {
          best = v
          value = score
          help = threatened || scout || null
        }
      }
      // When another member is coming up, a scout can report from the
      // edge of contact for a moment instead of outrunning all support.
      u.screening = !!(
        best &&
        u.squad &&
        (u.t === 1 || u.t === 3 || u.t === 6) &&
        friends.some(
          (a) =>
            mates(u, a) &&
            !a.hold &&
            mayClose(a) &&
            dist(a, best) > dist(u, best) + 4 &&
            dist(a, best) < sight(a) + 4,
        ) &&
        !friends.some((a) => mates(u, a) && dist(a, best) < dist(u, best) + 3)
      )
      u.choice = best
      u.backing = help
      u.fallBack = !!(
        best &&
        !u.protects &&
        mobile &&
        hurt &&
        dist(u, best) <= range &&
        friends.some((a) => a.hp / a.max > 0.4 && dist(a, best) < dist(u, best) + 4)
      )
    }
    for (const u of active) {
      const v = u.choice
      if (v && !u.contact) game.events.push({ type: 'contact', obj: u, info: v, detail: { ally: u.backing } })
      u.contact = v
      u.assist = u.backing
      u.response = u.cover?.peek
        ? u.cover.peek.phase === 'back'
          ? 'duck'
          : 'peek'
        : u.cover
          ? u.cover.arrived
            ? 'hidden'
            : 'shelter'
          : u.protects && v === u.protects.cover?.threat
            ? 'covering'
            : v
              ? u.fallBack
                ? 'withdraw'
                : u.assist
                  ? 'aid'
                  : 'engage'
              : u.post
                ? 'return'
                : ''
    }
  }
  function toward(u, v, distance, side = 0) {
    const len = dist(u, v) || 1,
      x = (v.x - u.x) / len,
      z = (v.z - u.z) / len
    return pos(u.x + x * distance - z * side, u.z + z * distance + x * side)
  }
  function canAdvance(u, v, range) {
    const p = toward(u, v, dist(u, v) - range + 0.08)
    return straight(u, p) && (!u.post || straight(u.post, p))
  }
  // Local steps keep a clear way home, even when a target changes direction.
  // Never send idle guards around a river, or start a new path search per frame.
  function safeStep(u, p) {
    return dist(p, u.post) <= leash(u) && straight(u, p) && straight(u.post, p)
  }
  function maneuver(u, v, stepSize) {
    if (!mayClose(u) || pinned(u)) return null
    if (!v) {
      if (!u.post) return null
      // A sentry can now round a corner to hide. Walk back along a
      // reachable path if the original post is behind that corner.
      if (!u.order && !straight(u, u.post)) {
        if (!u.homePath?.length || !straight(u, u.homePath[0])) u.homePath = route({ ...u, t: 3 }, u.post)
        while (u.homePath.length && dist(u, u.homePath[0]) < 0.17) u.homePath.shift()
        const p = u.homePath[0]
        if (
          p &&
          straight(u, p) &&
          u.homePath.reduce((sum, p, i, path) => sum + dist(i ? path[i - 1] : u, p), 0) < 24
        ) {
          u.response = 'return'
          return toward(u, p, Math.min(stepSize, dist(u, p)))
        }
        standDown(u)
        return null
      }
      if (u.order || dist(u, u.post) < 0.26) {
        const resume = !!u.order
        standDown(u)
        return resume ? 'resume' : null
      }
      u.response = 'return'
      return toward(u, u.post, Math.min(stepSize, dist(u, u.post)))
    }
    const d = dist(u, v),
      range = types[u.t][2]
    const retreat = u.fallBack && d < range - 0.35
    if (!retreat && (d <= range || u.fallBack)) return null
    u.post ??= pos(u.x, u.z)
    const speed = retreat
      ? -Math.min(stepSize * 0.72, range - 0.25 - d)
      : Math.min(stepSize * (u.screening ? 0.4 : 1), d - range + 0.15)
    // Scouts take the outside line if there is another unit to cover them.
    if (!retreat && u.squad && (u.t === 1 || u.t === 3 || u.t === 6) && d > range + 1.4) {
      const side = (u.id % 2 === 0 ? 1 : -1) * 0.34
      const p = toward(u, v, speed * 0.94, side * speed)
      if (safeStep(u, p)) return p
    }
    const p = toward(u, v, speed)
    return safeStep(u, p) ? p : null
  }
  return { survey, maneuver, canAssist }
}
