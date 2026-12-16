// The idle director owns animation data only. It never gives orders or moves units.
import { game, flags, bridges, free, dist } from './sim.js'
const duration = { nap: 7.6, oil: 5.95, prank: 6.1, football: 7.7 }
const actions = new Set()
const ready = new WeakMap()
let nextScan = 0,
  sequence = 0,
  startTime = 0
export function clearBreaks(now) {
  for (const a of actions) finish(a, now)
  nextScan = now + 2.7
  startTime = now
  sequence = 0
}
function finish(a, time) {
  actions.delete(a)
  for (const u of a.players) {
    u.rest = null
    ready.set(u, time + 3 + ((u.id * 2.7 + sequence) % 3.6))
  }
}
function idle(u, time) {
  return (
    u.team &&
    u.t < 3 &&
    u.hp > 0 &&
    !u.order &&
    !u.contact &&
    !u.post &&
    !u.move &&
    !(time < u.talkEnd || time < u.lookEnd || time < u.alertUntil || u.cd > 0)
  )
}
function safe(u) {
  return (
    !flags.some((f) => f.team !== u.team && dist(f, u) < 4.9) &&
    !bridges.some((b) => Math.abs(u.x - b.x) < 5.35 && Math.abs(u.z - b.z) < 3.6) &&
    !game.units.some((v) => v.team && v.team !== u.team && dist(u, v) < 13)
  )
}
function openLane(a, b) {
  const n = Math.ceil(dist(a, b) * 2)
  for (let i = 1; i < n; i++) {
    const p = { x: a.x + ((b.x - a.x) * i) / n, z: a.z + ((b.z - a.z) * i) / n }
    if (
      !free(p.x, p.z) ||
      flags.some((f) => dist(f, p) < 2.05) ||
      game.units.some((v) => v !== a && v !== b && Math.abs(v.x - p.x) < 3 && dist(v, p) < v.r + 0.49)
    )
      return false
  }
  return true
}
function cast(kind, players, start) {
  const a = {
    kind,
    players,
    start,
    duration: duration[kind],
    origin: players.map((u) => ({ x: u.x, z: u.z })),
    variant: sequence++,
    last: -1,
  }
  actions.add(a)
  for (const u of players) u.rest = a
  return a
}
function pair(bots, kind, time) {
  const close = kind === 'prank'
  for (const a of bots)
    if (!a.rest) {
      const choices = bots.filter((b) => {
        if (b.rest || a === b || a.team !== b.team) return false
        let d = dist(a, b)
        return close ? d > 2.05 && d < 3.65 : d >= 3 && d < 8.3
      })
      choices.sort(
        (x, y) => Math.abs(dist(a, x) - (close ? 2.9 : 5.7)) - Math.abs(dist(a, y) - (close ? 2.9 : 5.7)),
      )
      const b = choices.find((v) => openLane(a, v))
      if (b) return cast(kind, [a, b], time)
    }
}
export function breakTogether(list, time) {
  const bots = list.filter((u) => idle(u, time) && safe(u))
  if (!bots.length) return false
  for (const u of bots) if (u.rest) finish(u.rest, time)
  if (bots.length >= 5) {
    pair(bots, 'prank', time + 0.5)
    pair([...bots].reverse(), 'football', time + 0.1)
  } else if (bots.length > 1) {
    const first = sequence % 2 ? 'prank' : 'football'
    pair(bots, first, time) || pair(bots, first === 'prank' ? 'football' : 'prank', time)
  }
  let i = 0
  for (const u of bots)
    if (!u.rest && i < 2) {
      cast((bots.length === 1 ? sequence : i) % 2 ? 'nap' : 'oil', [u], time + i * 0.74)
      i++
    }
  return true
}
export function updateBreaks(time) {
  if (game.winner) {
    clearBreaks(time)
    return
  }
  for (const a of actions) {
    if (
      time >= a.start + a.duration ||
      a.players.some((u, i) => !idle(u, time) || !game.units.includes(u) || dist(u, a.origin[i]) > 0.45)
    )
      finish(a, time)
  }
  if (time < nextScan) return
  nextScan = time + 0.48
  for (const a of actions) {
    if (a.players.some((u) => !safe(u)) || (a.players.length === 2 && !openLane(...a.players)))
      finish(a, time)
  }
  for (const team of [1, 2]) {
    const all = game.units.filter((u) => u.team === team && u.t < 3)
    const freeBots = all.filter((u) => !u.rest && idle(u, time) && safe(u))
    if (!sequence && team === 1 && !game.time && freeBots.length === 6) {
      breakTogether(freeBots, time)
      continue
    }
    const available = freeBots.filter((u) => {
      if (!ready.has(u)) ready.set(u, (time - startTime < 3.4 ? startTime : time) + 3 + ((u.id * 1.234) % 4))
      return time >= ready.get(u)
    })
    if (!available.length) continue
    const active = all.filter((u) => u.rest).length
    if (active >= Math.max(3, all.length * 0.62)) continue
    const pick = sequence % 4
    if (available.length > 1 && pick % 2 === 0 && pair(available, pick === 0 ? 'football' : 'prank', time))
      continue
    const u = available[0]
    cast(u.lastSolo === 'oil' ? 'nap' : u.lastSolo === 'nap' ? 'oil' : pick === 1 ? 'oil' : 'nap', [u], time)
    u.lastSolo = u.rest.kind
  }
}
