import { deltaRiver } from './delta.js'
import {
  createIndustry,
  makeFacilities,
  unlocked,
  initialLevel,
  outputTime,
  upgrade,
  starterStock,
  catalogue,
} from './industry.js'
import { createSupplies, supplyCases } from './supplies.js'
import { lavaX, vents } from './caldera.js'
import { creek } from './campaign.js'
import { generated, mission, volcanic, frost, jungle, layout, glacialRiver, crossings } from './maps.js'
import { names, types, armedPost, startFleet, postRadius, serviceRadius } from './fleet.js'
export { names, types }
import { createFlight } from './flight.js'
import { createCover } from './cover.js'
import { createTactics, handOver, hostile, joinSquad, standDown } from './tactics.js'
import { createLandscape, locomotion, pace, inside } from './terrain.js'
// Fixed-step game logic. World coordinates use X and Z in metres.
// Expand landmark spacing while preserving unit, building and bridge footprints.
export const spacing = 1.5,
  captureRadius = 4.8,
  autoRadius = 12,
  hopDuration = 0.42,
  W = generated?.w ?? mission?.w ?? 80 * spacing,
  H = generated?.h ?? mission?.h ?? 56 * spacing,
  riverEnd = mission || generated ? -H - 84 : volcanic ? -18 : frost ? -168 : -26 * spacing,
  startX = generated
    ? generated.start[0]
    : mission
      ? mission.units[0][2]
      : volcanic
        ? -65
        : jungle
          ? -66
          : frost
            ? -64
            : -42.4 * spacing,
  startZ = generated
    ? generated.start[1]
    : mission
      ? mission.units[0][3]
      : volcanic
        ? 6
        : jungle
          ? -12
          : frost
            ? 22
            : 2.6 * spacing
export const clamp = (a, b, c) => Math.min(c, Math.max(a, b)),
  dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
  pos = (x, z) => ({ x, z }),
  wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
export function rng(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
export function river(z, s) {
  if (generated) return generated.river(z)
  if (mission) return creek(z)
  if (volcanic) return lavaX(z, s)
  if (jungle) return deltaRiver(z, s)
  if (frost) return glacialRiver(z)
  return (
    s *
    (16.8 * spacing + 1.15 * Math.sin((z * s * 0.19) / spacing) + 1.55 * Math.cos((z * s * 0.35) / spacing))
  )
}
export function wet(x, z, s, pad = 0) {
  if (generated && (!generated.water || s !== 1)) return false
  return z * s > riverEnd - pad && Math.abs(x - river(z, s)) < 3.65 + pad
}
// Match each campaign rock to the existing Rust Valley mesh at its own scale.
const rockSizes = [6, 3.5, 2.1, 4, 6, 3.6, 2.7, 2.2, 6, 3.4, 2.6, 5.2, 2.8, 3.1]
export const rocks = mission
  ? mission.hills.map(([x, z, size]) => ({ x, z, r: size * 1.12, variant: rockSizes.indexOf(size) * 2 }))
  : layout
    ? layout.hills.flatMap(([x, z, r, variant]) =>
        [1, -1].map((s) => ({ x: x * s, z: z * s, r, ...(generated ? { variant } : {}) })),
      )
    : [
        [-63, -17, 6],
        [-57, -15, 3.5],
        [-53, -12, 2.1],
        [-69, 14, 4],
        [-60, 22, 6],
        [-54, 21, 3.6],
        [-49, 24, 2.7],
        [-46, 28, 2.2],
        [-39, 44, 6],
        [-31, 46, 3.4],
        [-35, 39, 2.6],
        [-28, -24, 5.2],
        [-31, -21, 2.8],
        [-26, -30, 3.1],
        [-24, 14, 2.5],
        [-23, 17, 1.5],
        [-71, 41, 6],
        [-60, -44, 7],
        [-53, -41, 3.4],
        [-7, -17, 3.4],
        [-4, -21, 4.3],
        [1, -22, 2.2],
        [-7, -50, 5.5],
        [-10, 31, 3.1],
      ].flatMap(([x, z, r]) => [1, -1].map((s) => ({ x: x * s * spacing, z: z * s * spacing, r: r * 1.12 })))
export const bridges = crossings.map(([s, z]) => ({
  x: river(z, s),
  z,
  s,
  kind: 'bridge',
  hp: 210,
  max: 210,
  team: 0,
}))
export const sectors = []
for (const s of mission ? [-1] : [-1, 1]) {
  const team = s < 0 ? 1 : 2
  const scale = layout ? -s : s * spacing
  for (let [x, z, kind, fx, fz, owned] of layout
    ? layout.sectors
    : [
        [59, 0, 'hq', 59, 0, 1],
        [34, 10, 'bot', 42, 9.5, 1],
        [41, -18, 'car', 34, -18],
        [27, -4, '', 0, 0],
        [53, -36, 'bot', 59, -34],
        [5, 35, '', 0, 0],
      ]) {
    const sec = {
      x: x * scale,
      z: z * scale,
      team: mission ? owned : owned ? team : 0,
      kind: 'flag',
      id: sectors.length,
      cap: 0,
      by: 0,
    }
    if (kind)
      sec.build = {
        kind,
        x: fx * scale,
        z: fz * scale,
        team: sec.team,
        sec,
        prod: kind === 'car' ? 3 : 0,
        progress: 0,
        hp: kind === 'hq' ? (mission && owned === 2 ? 620 : 4100) : 0,
        max: kind === 'hq' ? (mission && owned === 2 ? 620 : 4100) : 0,
      }
    sectors.push(sec)
  }
}
if (!frost && !mission && !generated) {
  sectors.push({
    x: 0,
    z: -5 * spacing,
    team: 0,
    kind: 'flag',
    id: sectors.length,
    cap: 0,
    by: 0,
    build: { kind: 'car', x: 0, z: 3 * spacing, prod: 4, team: 0, progress: 0 },
  })
  sectors.at(-1).build.sec = sectors.at(-1)
}
const initialTeams = sectors.map((a) => a.team)
const initialProduct = sectors.map((a) => a.build?.prod)
export const buildings = sectors.map((a) => a.build).filter(Boolean),
  flags = sectors.filter((a) => a.build?.kind !== 'hq'),
  bases = buildings.filter((a) => a.kind === 'hq')
export const facilities = makeFacilities(sectors)
export const zones = sectors.map((a) => {
  let poly = [pos(-W, -H), pos(W, -H), pos(W, H), pos(-W, H)]
  for (const b of sectors)
    if (a !== b) {
      const dot = (p) => (p.x - (a.x + b.x) / 2) * (b.x - a.x) + (p.z - (a.z + b.z) / 2) * (b.z - a.z)
      const out = []
      poly.forEach((p, i) => {
        const q = poly[(i + 1) % poly.length],
          u = dot(p),
          v = dot(q)
        if (u <= 0) out.push(p)
        if (u <= 0 != v <= 0)
          out.push(pos(p.x + ((q.x - p.x) * u) / (u - v), p.z + ((q.z - p.z) * u) / (u - v)))
      })
      poly = out
    }
  return poly
})
const cols = 2 * W + 1,
  rows = 2 * H + 1,
  N = cols * rows
const landscape = createLandscape(W, H, rocks, bridges, buildings, flags, wet, rng, facilities)
export const { blockers, props, all: scenery, surfaceAt } = landscape
const { costs, rebuild } = landscape
const point = (i) => pos((i % cols) - W, Math.floor(i / cols) - H),
  index = (x, z) => (Math.round(z) + H) * cols + Math.round(x) + W
export const free = (x, z, t = 3) =>
  Math.abs(x) < W && Math.abs(z) < H && costs[locomotion(t)][index(x, z)] < Infinity
function nearest(x, z, t = 3) {
  x = clamp(x, -W + 1, W - 1)
  z = clamp(z, -H + 1, H - 1)
  if (free(x, z, t)) return pos(x, z)
  for (let r = 0.7; r < 17; r += 0.7)
    for (let a = 0; a < 6.28; a += 0.6 / r)
      if (free(x + Math.sin(a) * r, z + Math.cos(a) * r, t))
        return pos(x + Math.sin(a) * r, z + Math.cos(a) * r)
  return pos(startX, startZ)
}
const g = new Float32Array(N),
  prev = new Int32Array(N),
  closed = new Uint8Array(N)
// Integrate travel time along a segment. A shortcut across a slow river
// should never replace a faster route across an intact bridge.
function lineCost(a, b, weights) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    d = Math.hypot(dx, dz),
    steps = Math.max(1, Math.ceil(d * 3))
  let total = 0,
    last = index(a.x, a.z)
  for (let k = 1; k <= steps; k++) {
    const i = index(a.x + (dx * k) / steps, a.z + (dz * k) / steps),
      diff = i - last
    if (weights[i] === Infinity) return Infinity
    if (Math.abs(diff) > 1 && Math.abs(diff) !== cols) {
      const offset = diff > 0 ? cols : -cols
      if (weights[last + offset] === Infinity || weights[i - offset] === Infinity) return Infinity
    }
    total += weights[i]
    last = i
  }
  return (d * total) / steps
}
function straight(a, b) {
  return lineCost(a, b, costs[1]) < Infinity
}
const dirs = [1, -1, cols, -cols, cols + 1, cols - 1, 1 - cols, -1 - cols]
const fastest = [1.14, 1.31, 1.17]
// On these maps the river reaches both edges. If every span has collapsed the two
// road networks are disconnected. Preserve orders until a repair reconnects them.
const splitBanks = generated ? !!generated.water : frost
const bank = (p) => Math.sign(p.x - river(p.z, 1))
function cutOff(a, b) {
  return splitBanks && bridges.every((b) => !b.hp) && bank(a) !== bank(b)
}
export function route(a, b) {
  const t = a.t ?? 3,
    k = locomotion(t),
    weights = costs[k],
    goal = nearest(b.x, b.z, t)
  if (k && cutOff(a, goal)) return []
  const direct = lineCost(a, goal, weights),
    length = dist(a, goal)
  if (direct <= length * (length < 13 ? 1.06 : 1.04 / fastest[k])) return [goal]
  const start = index(a.x, a.z),
    end = index(goal.x, goal.z),
    heap = [[0, start]]
  g.fill(1e8)
  closed.fill(0)
  g[start] = 0
  while (heap.length) {
    let i = heap[0][1],
      last = heap.pop()
    if (heap.length) {
      let k = 0
      while (k * 2 + 1 < heap.length) {
        let j = k * 2 + 1
        if (j + 1 < heap.length && heap[j + 1][0] < heap[j][0]) j++
        if (heap[j][0] >= last[0]) break
        heap[k] = heap[j]
        k = j
      }
      heap[k] = last
    }
    if (i === end) {
      if (direct <= g[i] * 1.035) return [goal]
      const path = [end],
        out = []
      while (i !== start) {
        i = prev[i]
        path.push(i)
      }
      let from = a,
        anchor = start
      for (let j = path.length - 2; j >= 0; j--) {
        if (j > 0) {
          const candidate = path[j - 1]
          if (
            lineCost(from, j === 1 ? goal : point(candidate), weights) <=
            (g[candidate] - g[anchor]) * 1.053 + 0.28
          )
            continue
        }
        anchor = path[j]
        from = j ? point(anchor) : goal
        out.push(from)
      }
      return out.length ? out : [goal]
    }
    if (closed[i]) continue
    closed[i] = 1
    for (let n = 0; n < 8; n++) {
      const d = dirs[n],
        j = i + d
      if (closed[j] || weights[j] === Infinity) continue
      const nextCost = g[i] + (weights[i] + weights[j]) * (n < 4 ? 0.5 : 0.707107)
      if (g[j] <= nextCost + 0.0001) continue
      if (
        n >= 4 &&
        (weights[i + Math.sign(d) * cols] === Infinity || weights[j - Math.sign(d) * cols] === Infinity)
      )
        continue
      prev[j] = i
      g[j] = nextCost
      const dx = Math.abs((j % cols) - (end % cols)),
        dz = Math.abs(Math.floor(j / cols) - Math.floor(end / cols))
      const item = [nextCost + ((Math.max(dx, dz) + 0.4142 * Math.min(dx, dz)) * 1.065) / fastest[k], j]
      let m = heap.length
      while (m > 0 && heap[(m - 1) >> 1][0] > item[0]) {
        heap[m] = heap[(m - 1) >> 1]
        m = (m - 1) >> 1
      }
      heap[m] = item
    }
  }
  return []
}
export const game = {
  time: 0,
  units: [],
  winner: 0,
  events: [],
  projectiles: [],
  waves: [],
  level: 1,
  instantCapture: true,
}
let uid = 0,
  brain = 0,
  nextNearbyScan = 0,
  nextSurvey = 0,
  wave = 0
export const count = (t) => sectors.filter((a) => a.team === t).length,
  bonus = (t) => Math.round(75 * (1 - Math.exp(-count(t) * 0.092)))
function event(type, obj, info, detail) {
  if (type === 'shot' && obj.cover?.peek?.shotAt === game.time) detail = { ...detail, fromCover: true }
  game.events.push({ type, obj, info, detail })
}
export const exposed = (u) => !!u.pilot && u.peekHeight > 0.35
// Heavier vehicles take more hits. Lower odds per hit keep a driver's
// survival competitive with the hull across the different chassis.
const crewChance = [0.32, 0.2, 0.13, 0.27, 0.23, 0.21, 0.29, 0.18]
// Keep the game random stream independent of sound, animation and menu activity.
// An explicit roll function remains available to deterministic test fixtures.
let combatRoll, randomState
function gameRoll() {
  randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0
  return randomState / 4294967296
}
export function simulationClock() {
  return { uid, brain, nextNearbyScan, nextSurvey, wave, randomState }
}
export function restoreClock(clock) {
  ;({ uid, brain, nextNearbyScan, nextSurvey, wave, randomState } = clock)
  combatRoll = gameRoll
  game.groundChanged = false
  game.terrainRevision++
  rebuild()
}
export const industry = createIndustry({ game, dist, facilities, buildings, order, free, straight, event })
const tactics = createTactics({ game, types, dist, pos, straight, intercept, flags, captureRadius, route })
const shelter = createCover({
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
  canAssist: tactics.canAssist,
})
export function spawn(team, t, x, z, pilot = 0) {
  const p = nearest(x, z, t)
  const u = {
    id: ++uid,
    temper: team ? (uid - 1) % 3 : null,
    squad: null,
    ...p,
    team,
    t,
    kind: 'unit',
    surface: surfaceAt(p.x, p.z),
    r: types[t][6],
    max: types[t][0],
    hp: types[t][0],
    yaw: team === 2 ? -2.25 : 0.82,
    grenades: 0,
    nextThrow: 0,
    cd: 0,
    path: [],
    queue: [],
    pilot: team && t >= 3 ? { t: pilot, hp: types[pilot][0] } : null,
    walk: 0,
    move: false,
    fixed: armedPost(t),
    hold: armedPost(t),
  }
  standDown(u)
  nextSurvey = 0
  game.units.push(u)
  return u
}
export function init(random = null) {
  randomState = (Math.random() * 4294967296) >>> 0
  combatRoll = random ?? gameRoll
  wave = 0
  for (const v of vents) v.eruptedAt = -100
  Object.assign(game, { crates: supplyCases(), lobs: [], eruptions: 0, nextEruption: 6.5 })
  Object.assign(game, { time: 0, units: [], winner: 0, events: [], projectiles: [], waves: [] })
  for (const p of scenery) {
    p.hp = p.max
    p.stage = 0
    if (p.kind === 'tree') p.fall = null
  }
  game.terrainRevision = (game.terrainRevision || 0) + 1
  game.groundChanged = false
  uid = 0
  nextSurvey = 0
  game.nextUpgrade = 58
  brain = 4
  nextNearbyScan = 0
  for (const b of bridges) {
    b.hp = mission?.broken ? 0 : b.max
    b.repair = 0
  }
  for (const p of facilities) {
    p.target = null
    p.cycle = 0
  }
  for (const a of sectors) {
    a.team = initialTeams[a.id]
    a.by = a.cap = 0
    if (a.build)
      Object.assign(a.build, {
        team: a.team,
        rally: null,
        site: null,
        resumeType: null,
        cd: 0,
        hp: a.build.max,
        level: initialLevel(a.build),
        expansion: null,
        progress: 0,
        prod: initialProduct[a.id],
      })
  }
  rebuild()
  if (mission) {
    game.lesson = 0
    game.level = 0
    for (const entry of mission.units) {
      const u = spawn(...entry)
      if (u.team === 2) stop(u)
    }
    joinSquad(game.units.filter((u) => u.team === 1))
    return
  }
  for (let s of [1, -1]) {
    let t = s > 0 ? 1 : 2
    for (let [x, z, role = 0] of [
      [-47.1, 1.39],
      [-44.1, 0.35],
      [-39.73, -1.13, 1],
      [-45.46, 6.21, 2],
      [-42.67, 5.25],
      [-37.65, 3.55],
    ])
      spawn(t, role, (startX + x + 42.4) * s, (startZ + z - 2.6) * s)
    joinSquad(game.units.filter((u) => u.team === t))
    if (layout) continue
    spawn(0, 3, -32 * s * spacing, -5 * s * spacing)
    spawn(0, 4, -47 * s * spacing, 32 * s * spacing)
    spawn(0, 5, -4 * s * spacing, -30 * s * spacing)
  }
  for (const [t, x, z] of layout ? layout.fleet : startFleet)
    for (const side of [1, -1]) spawn(0, t, x * side, z * side)
}
function releaseVehicle(pilot) {
  const car = pilot.parked
  if (!car) return
  if (car.reservedFor === pilot) {
    car.reservedFor = null
    if (!pilot.hp) car.stayEmptyFor = null
  }
  pilot.parked = null
}
function clearOrders(u) {
  standDown(u)
  releaseVehicle(u)
  u.path = []
  u.queue = []
  u.order = null
  u.hold = !!u.fixed
  u.salvo = 0
  u.repairTarget = null
}
export function stop(u) {
  clearOrders(u)
  u.hold = true
  nextSurvey = 0
}
const emptyVehicle = (v) => v.t >= 3 && !v.team && !v.pilot && !v.reservedFor && v.hp > 0
export function eject(u) {
  return dismount(u, pos(u.x + 2.35, u.z))
}
function dismount(u, point) {
  if (!u.pilot || !u.team) return
  let n = spawn(u.team, u.pilot.t, point.x, point.z)
  n.hp = u.pilot.hp
  n.grenades = u.pilot.grenades || 0
  n.nextThrow = u.pilot.nextThrow || 0
  handOver(u, n)
  u.move = false
  u.nextPeek = u.hatchOpen = null
  u.peekHeight = u.peekUntil = u.talkEnd = 0
  clearOrders(u)
  u.team = 0
  u.pilot = null
  // Leaving a parked vehicle is deliberate. Troops already next to it wait for an
  // explicit boarding order or a fresh approach from outside the search radius.
  if (u.hp) {
    u.stayEmptyFor = new WeakSet(
      game.units.filter((bot) => bot.t < 3 && bot.team === n.team && dist(bot, u) <= autoRadius),
    )
    for (const car of game.units) {
      if (emptyVehicle(car) && dist(car, n) <= autoRadius) {
        car.stayEmptyFor ??= new WeakSet()
        car.stayEmptyFor.add(n)
      }
    }
  }
  event('exit', n, u)
  return n
}
export function change(b, t) {
  if (!b.team || b.expansion || b.prod === t || !unlocked(b, t)) return false
  if (armedPost(t)) {
    if (!armedPost(b.prod)) b.resumeType = b.prod
    if (!b.site || !validSite(b, b.site)) b.site = defaultSite(b)
  } else b.site = b.resumeType = null
  b.progress = Math.min(0.92, (b.progress * types[b.prod][5]) / types[t][5])
  b.prod = t
  return true
}
// A gun is a single build. Keep the vehicle rally point and resume the
// previous production line after placement, including when a site is changed.
export function validSite(b, p) {
  if (!p || b.kind !== 'car' || !b.team || dist(b, p) > postRadius || dist(b, p) < 6.8) return false
  for (let j = 0; j < 12; j++) {
    const a = (j * Math.PI) / 6,
      x = p.x + 2.1 * Math.cos(a),
      z = p.z + 2.1 * Math.sin(a)
    if (!free(x, z, 4) || surfaceAt(x, z) === 'bridge') return false
  }
  return (
    free(p.x, p.z, 4) &&
    surfaceAt(p.x, p.z) !== 'bridge' &&
    !game.units.some((u) => u.hp && dist(u, p) < u.r + 2.45) &&
    !flags.some((f) => dist(f, p) < 5.4) &&
    !props.some((v) => v.hp && dist(v, p) < v.r + 1.85) &&
    !buildings.some((o) => o !== b && o.site && dist(o.site, p) < 4.5)
  )
}
function defaultSite(b) {
  for (const radius of [10, 14, 17, 8])
    for (let i = 0; i < 20; i++) {
      const a =
        Math.atan2(b.sec.z - b.z, b.sec.x - b.x) + (Math.ceil(i / 2) * (i % 2 ? -1 : 1) * Math.PI) / 10
      const p = pos(b.x + radius * Math.cos(a), b.z + radius * Math.sin(a))
      if (validSite(b, p)) return p
    }
  return null
}
export function placePost(b, p) {
  if (!armedPost(b.prod) || !validSite(b, p)) return false
  b.site = pos(p.x, p.z)
  return true
}
function start(u, o, path = route(u, o.p)) {
  o.waitBridge = u.t >= 3 && !path.length && cutOff(u, o.p)
  u.order = o
  if ('squad' in o) u.squad = o.squad
  u.path = path
  u.repath = 1
  u.block = 0
}
function next(u) {
  if (u.queue.length) start(u, u.queue.shift())
  else clearOrders(u)
}
export function order(list, target, append = false, mode = '') {
  if (!list.length) return
  if (target.reservedFor) {
    if (append || !list.includes(target.reservedFor)) return
    list = [target.reservedFor]
  }
  if (target.kind === 'crate') {
    if (!target.stock) return
    list = list
      .filter((u) => u.t < 3 && !u.grenades && u.hp)
      .sort((a, b) => dist(a, target) - dist(b, target))
      .slice(0, 1)
    if (!list.length) return
    mode = 'loot'
  }
  let kind = mode || 'move'
  if (!mode) {
    if (target.kind === 'flag') kind = 'cap'
    if (target.kind === 'unit')
      kind = !target.team ? 'enter' : target.team !== list[0].team ? 'attack' : 'move'
    if (target.kind === 'hq' && target.team !== list[0].team) kind = 'attack'
    if (target.kind === 'bridge') kind = target.hp ? 'attack' : 'fix'
  }
  if (target.solid && target.hp) kind = 'attack'
  // A group order moves only the mobile members. Fixed guns can take
  // a direct target, but never inherit any route or a pilot's waypoints.
  for (const u of list)
    if (
      u.fixed &&
      kind === 'attack' &&
      dist(u, target) <=
        types[u.t][2] + (target.solid ? target.r : target.kind === 'hq' || target.kind === 'bridge' ? 4 : 0)
    ) {
      clearOrders(u)
      u.order = { kind, target, p: pos(target.x, target.z) }
    }
  list = list.filter((u) => !u.fixed)
  if (!list.length) return
  if (kind === 'cap') list = [...list].sort((a, b) => (a.t >= 3) - (b.t >= 3))
  if (kind === 'enter') {
    list = [...list].sort((a, b) => (a.t >= 3) - (b.t >= 3) || dist(a, target) - dist(b, target))
    // Let an explicit choice of pilot replace an automatic volunteer.
    if (!append && !target.reservedFor && list[0].t < 3) {
      for (const bot of game.units)
        if (bot.team === list[0].team && bot.order?.auto && bot.order.target === target) next(bot)
    }
  }
  const squad = list.length > 1 ? {} : null
  nextSurvey = 0
  // Keep wide vehicles apart and use looser infantry ranks on open ground.
  const n = Math.ceil(Math.sqrt(list.length))
  const interval = Math.max(3.05, ...list.map((u) => 2 * u.r + 1.05))
  const slots = list.map((u, i) => {
    let k = kind
    if ((k === 'enter' && (i || u.t >= 3)) || (k === 'fix' && u.t >= 3)) k = 'move'
    let dx = ((i % n) - (Math.min(n, list.length - Math.floor(i / n) * n) - 1) * 0.5) * interval,
      dz = (Math.floor(i / n) - (Math.ceil(list.length / n) - 1) * 0.5) * interval
    if (k === 'cap') {
      // Arrange the squad around the beacon, leaving its centre readable.
      let a = ((i % 8) * 6.283) / Math.min(8, list.length) + 0.31,
        r = (u.t < 3 ? 4.18 : 7.35) + Math.floor(i / 8) * interval
      dx = Math.sin(a) * r
      dz = Math.cos(a) * r
    }
    if (k === 'enter' || k === 'attack' || k === 'fix') dx = dz = 0
    if (k === 'fix' || (k === 'attack' && target.kind === 'bridge'))
      dx = (splitBanks ? bank(u) < 0 : u.x < target.x) ? -5 : 5
    if (k === 'attack' && target.solid) {
      const d = Math.max(0.01, dist(u, target))
      dx = ((u.x - target.x) * (target.r + 0.92)) / d
      dz = ((u.z - target.z) * (target.r + 0.92)) / d
    }
    return { kind: k, target, p: pos(target.x + dx, target.z + dz) }
  })
  // Uncross paths by exchanging destination slots, keeping the inner capture ring for robots.
  if (kind === 'move' || kind === 'cap' || kind === 'push') {
    const from = list.map((u) => (append ? u.queue.at(-1)?.p || u.order?.p || u : u))
    for (let pass = 0; pass < 4; pass++) {
      let changed = false
      for (let i = 0; i < list.length; i++)
        for (let j = i + 1; j < list.length; j++) {
          if (kind === 'cap' && list[i].t < 3 !== list[j].t < 3) continue
          const a = from[i],
            b = from[j],
            p = slots[i].p,
            q = slots[j].p
          if ((a.x - b.x) * (p.x - q.x) + (a.z - b.z) * (p.z - q.z) < -0.01) {
            const temp = slots[i]
            slots[i] = slots[j]
            slots[j] = temp
            changed = true
          }
        }
      if (!changed) break
    }
  }
  if (list.length > 1 && (kind === 'move' || kind === 'push' || kind === 'cap')) {
    const from = list.map((u) => (append ? u.queue.at(-1)?.p || u.order?.p || u : u))
    const x = target.x - from.reduce((a, b) => a + b.x, 0) / from.length
    const z = target.z - from.reduce((a, b) => a + b.z, 0) / from.length
    const d = Math.hypot(x, z) || 1
    const leg = { x: x / d, z: z / d, gap: Math.max(4.4, interval * (n - 1) * 0.86) }
    for (const o of slots) o.leg = leg
  }
  list.forEach((u, i) => {
    const o = slots[i]
    o.squad = squad
    // Only interrupt normal walks that started outside the objective's neighbourhood.
    if (kind === 'move' && !target.kind && !append) o.from = pos(u.x, u.z)
    if (append && u.order) u.queue.push(o)
    else {
      clearOrders(u)
      start(u, o)
    }
  })
}
function replan() {
  rebuild()
  for (const u of game.units) {
    if (!free(u.x, u.z, u.t)) Object.assign(u, nearest(u.x, u.z, u.t))
    if (u.order && !u.fixed) start(u, u.order)
  }
}
function loseDriver(car) {
  const loss = { team: car.team, role: car.pilot.t, x: car.x, z: car.z }
  clearOrders(car)
  car.squad = car.temper = car.attacker = null
  car.abandonedBy = car.team
  car.team = 0
  car.pilot = null
  car.stayEmptyFor = null
  car.move = false
  car.nextPeek = car.hatchOpen = null
  car.cd = car.alertUntil = car.peekHeight = car.peekUntil = car.talkEnd = 0
  event('driverLost', car, loss)
}
// Cover belongs to neither team. Resolve the first intact obstacle on the
// segment, including when a unit has been ordered to break a second one.
export function intercept(u, target) {
  const dx = target.x - u.x,
    dz = target.z - u.z
  let first = target,
    limit = 1
  for (const p of shotObstacles) {
    if ((!p.hp && p.kind !== 'vent') || p === target) continue
    const x = p.x - u.x,
      z = p.z - u.z
    if (Math.abs(x) > Math.abs(dx) + p.r || Math.abs(z) > Math.abs(dz) + p.r) continue
    let a
    if (p.kind === 'wall') {
      const w = p.angle ? 1 : 2,
        d = p.angle ? 2 : 1
      const x1 = (x - w) / (dx || 1e-8),
        x2 = (x + w) / (dx || 1e-8),
        z1 = (z - d) / (dz || 1e-8),
        z2 = (z + d) / (dz || 1e-8)
      a = Math.max(Math.min(x1, x2), Math.min(z1, z2))
      if (a > Math.min(Math.max(x1, x2), Math.max(z1, z2))) continue
    } else {
      const len = dx * dx + dz * dz || 1,
        along = x * dx + z * dz
      const delta = along * along - len * (x * x + z * z - p.r * p.r)
      if (delta < 0) continue
      a = (along - Math.sqrt(delta)) / len
    }
    if (a >= 0 && a < limit) {
      first = p
      limit = a
    }
  }
  return first
}
function chip(p, force, source) {
  if (!p.hp) return
  p.hp = Math.max(0, p.hp - force)
  const stage = p.hp === 0 ? 3 : p.hp <= p.max / 3 ? 2 : p.hp <= (p.max * 2) / 3 ? 1 : 0
  if (p.stage !== stage) {
    p.stage = stage
    game.terrainRevision++
  }
  event(p.hp ? 'chip' : 'collapse', p, source)
  if (!p.hp && p.solid) {
    game.groundChanged = true
    if (p.kind === 'tree') {
      p.fall = { at: game.time, angle: Math.atan2(p.x - source.x, p.z - source.z) }
    } else scatter(p, p.r + 2.7)
  }
}
function scatter(origin, radius) {
  for (const p of props) if (p.hp && dist(p, origin) < radius + p.r) chip(p, p.max, origin)
}
const conesInPlay = volcanic ? vents : []
const shotObstacles = [...blockers, ...conesInPlay]
const flight = createFlight({
  conesInPlay,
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
})
const supplies = createSupplies({ game, dist, straight, event, order, free, surfaceAt, burst: flight.burst })
function hit(u, v) {
  if (supplies.toss(u, v)) return
  u.cd = u.kind === 'hq' ? 1.38 : types[u.t][4] * (0.93 + combatRoll() * 0.14)
  if (u.t === 6) {
    u.salvo = (u.salvo || 0) + 1
    if (u.salvo < 3) u.cd = 0.145
    else u.salvo = 0
  }
  flight.launch(u, v)
}
function damage(p, v, power, direct) {
  const u = p.source
  if (!v.hp) return
  if (v.kind === 'unit' && u.hp && u.team === p.team) {
    if (v.t < 3) v.incoming = u
    v.attacker = u
    v.alarm = game.time + 2.6
  }
  const open = exposed(v)
  const detail = { direct, team: v.team, origin: p }
  if (direct && v.pilot && (open || combatRoll() < crewChance[v.t - 3])) {
    const loss = Math.ceil(power * 0.8) * (open ? 2 : 1)
    v.pilot.hp = Math.max(0, v.pilot.hp - loss)
    event('damage', u, v, { ...detail, driver: true, open, loss })
    if (!v.pilot.hp) loseDriver(v)
    return
  }
  const loss = Math.ceil(power * (v.kind === 'hq' ? 0.65 : 1))
  v.hp = Math.max(0, v.hp - loss)
  event('damage', u, v, { ...detail, loss })
  if (!v.hp) {
    event('boom', v)
    flight.wreck(v, p)
    if (v.kind === 'hq' && !game.winner) game.winner = p.team
    if (v.kind === 'bridge') game.groundChanged = true
    if (u.kind !== 'hq' && v.pilot && combatRoll() < 0.42) eject(v)
  }
}
function service(u) {
  if (u.t !== 7) return
  const can = (v) =>
    v &&
    v !== u &&
    v.hp > 0 &&
    v.team === u.team &&
    v.t >= 3 &&
    v.hp < v.max &&
    dist(u, v) <= serviceRadius &&
    intercept(u, v) === v
  let v = u.repairTarget
  if (!can(v)) {
    v = game.units.filter(can).sort((a, b) => a.hp / a.max - b.hp / b.max)[0]
    u.repairTarget = v || null
  }
  if (v && !(u.serviceAt > game.time)) {
    u.serviceAt = game.time + 0.5
    v.hp = Math.min(v.max, v.hp + 5)
    event('service', u, v)
  }
}
function tickUnit(u, dt) {
  u.move = false
  if (!u.team || !u.hp) return
  let o = u.order,
    v = o?.target,
    range = types[u.t][2]
  u.cd -= dt
  if (
    u.fixed &&
    o &&
    (dist(u, v) > range + (v.solid ? v.r : v.kind === 'hq' || v.kind === 'bridge' ? 4 : 0) ||
      !v.hp ||
      (v.kind === 'unit' && !hostile(u, v)))
  ) {
    clearOrders(u)
    o = v = null
  }
  if (u.t === 6 && u.cd < -0.26) u.salvo = 0
  service(u)
  const stride = dt * types[u.t][1] * 1.12 * pace(surfaceAt(u.x, u.z), u.t)
  if (u.cover && shelter.move(u, stride)) return
  if (u.parked && game.time - u.exitTime < hopDuration) return
  if (o?.kind === 'service') {
    const b = v.facility
    if (!u.pilot || b.team !== u.team || !u.hp) {
      next(u)
      return
    }
    if (dist(b, u) <= 10.5) {
      if (u.hp >= u.max && u.pilot.hp >= types[u.pilot.t][0]) next(u)
      return
    }
  }
  if (o?.kind === 'loot' && (!v.stock || u.grenades)) {
    next(u)
    return
  }
  if (o?.auto && v.team === u.team) {
    next(u)
    return
  }
  if (o) {
    if (o.kind === 'attack') {
      if (!v.hp || v.team === u.team || (v.kind === 'unit' && !v.team)) {
        next(u)
        return
      }
      if (v.kind === 'unit' && (u.repath -= dt) < 0 && dist(v, o.p) > 1.8) {
        o.p = pos(v.x, v.z)
        start(u, o)
      }
    }
    if (o.kind === 'enter') {
      const returning = u.parked === v && v.reservedFor === u
      if (u.t >= 3 || !v.hp || v.team || (!returning && !emptyVehicle(v))) {
        if (returning) releaseVehicle(u)
        next(u)
        return
      }
      if (o.hopAt != null || dist(u, v) < Math.max(2.6, u.r + v.r + 0.4)) {
        if (returning || v.abandonedBy) {
          // The first robot to reach the hatch climbs in. If it is interrupted,
          // another contender may immediately try, regardless of team.
          if (
            o.hopAt == null &&
            game.units.some((other) => other.hp && other.order?.target === v && other.order.hopAt != null)
          )
            return
          o.hopAt ??= game.time
          if (game.time - o.hopAt < hopDuration) return
          v.returnTime = game.time
        }
        const takeover = !!v.abandonedBy && v.abandonedBy !== u.team
        v.abandonedBy = 0
        releaseVehicle(u)
        v.team = u.team
        handOver(u, v)
        nextSurvey = 0
        v.pilot = { t: u.t, hp: u.hp }
        if (u.grenades) Object.assign(v.pilot, { grenades: u.grenades, nextThrow: u.nextThrow })
        v.stayEmptyFor = null
        v.queue = v.fixed ? [] : u.queue
        next(v)
        u.hp = 0
        event('enter', v, u, { takeover })
        return
      }
    }
    if (o.kind === 'fix') {
      if (v.hp) {
        next(u)
        return
      }
      if (dist(u, v) < 7) {
        v.repair = (v.repair || 0) + dt
        if (v.repair >= 7) {
          v.hp = v.max
          v.repair = 0
          replan()
          event('fix', v)
        }
        return
      }
    }
  }
  // A direct order always has first claim. Opportunistic attacks during a
  // normal move never replace its destination, even for an injured unit.
  // Step around one's own cover before resuming a direct attack.
  if (u.leavingCover && (o?.kind !== 'attack' || intercept(u, v) === v)) u.leavingCover = false
  const directed =
    o?.kind === 'attack' &&
    !u.leavingCover &&
    dist(u, v) < range + (v.kind === 'hq' || v.kind === 'bridge' ? 4 : v.solid ? v.r : 1)
  const contact = hostile(u, u.contact) ? u.contact : null
  const base = bases[2 - u.team]
  const foe = directed
    ? v
    : contact && dist(u, contact) <= range && intercept(u, contact) === contact
      ? contact
      : base && dist(u, base) < range + 4 && intercept(u, base) === base
        ? base
        : null
  if (foe) {
    u.yaw = Math.atan2(foe.x - u.x, foe.z - u.z)
    if (u.cd <= 0) hit(u, foe)
    if (directed || (foe === base && (!o || o.kind === 'push'))) return
  }
  if (u.fixed) return
  if (!o || o.kind === 'push') {
    const actor = hostile(u, contact) ? contact : null
    const p = tactics.maneuver(u, actor, stride)
    if (p === 'resume') start(u, o)
    else if (p) {
      const look = actor || p
      u.yaw = Math.atan2(look.x - u.x, look.z - u.z)
      u.walk += dist(u, p)
      u.x = p.x
      u.z = p.z
      u.move = true
      return
    }
    if (!o || foe || (actor && !u.fallBack)) return
  }
  if (o.kind === 'cap' && v.team === u.team && u.queue.length) {
    next(u)
    return
  }
  if (!u.path.length) {
    if (o.waitBridge) return
    if (o.kind === 'cap' && v.team !== u.team && (u.parked || u.pilot)) {
      // Keep an explicit capture in the queue until the crew has taken the flag.
      // A pilot nudged outside the circle must walk back before returning.
      if (u.pilot ? dist(u, v) > autoRadius || !nearbyPath(u, v) : dist(u, v) >= captureRadius) {
        o.p = pos(v.x, v.z)
        start(u, o)
      }
      return
    }
    if (o.returning && v.hp && v.reservedFor === u) {
      o.p = pos(v.x, v.z)
      start(u, o)
      return
    }
    if (o.kind === 'attack' && v.kind === 'unit' && dist(u, v) > range) {
      o.p = pos(v.x, v.z)
      start(u, o)
      return
    }
    if (o.kind !== 'cap' || v.team === u.team || u.t >= 3 || dist(u, v) >= captureRadius) next(u)
    return
  }
  while (u.path.length > 1 && dist(u, u.path[0]) < 0.17) u.path.shift()
  let p = u.path[0],
    d = dist(u, p)
  if (d < 0.001 || (u.path.length === 1 && d < 0.24)) {
    u.path.shift()
    return
  }
  let dx = (p.x - u.x) / d,
    dz = (p.z - u.z) / d,
    s = Math.min(d, stride * u.stride)
  if (!foe) u.yaw = Math.atan2(dx, dz)
  if (free(u.x + dx * s, u.z + dz * s, u.t)) {
    u.x += dx * s
    u.z += dz * s
    u.move = true
    u.walk += s
    u.block = 0
  } else if ((u.block += dt) > 0.25) {
    Object.assign(u, point(index(u.x, u.z)))
    start(u, o)
  }
}
// Prefer a robot already on foot. Only park a vehicle if its driver is needed.
function nearbyObjectives() {
  const units = game.units.filter((u) => u.team && u.hp && !u.fixed && (u.t < 3 || u.pilot))
  assignNearby(units, flags, 'cap')
  const vehicles = game.units.filter(emptyVehicle)
  if (vehicles.length)
    assignNearby(
      units.filter((u) => u.t < 3),
      vehicles,
      'enter',
    )
}
function nearbyPath(u, target) {
  const path = route(u, target)
  let prev = u,
    length = 0
  for (const p of path) {
    // Nearby automation stays on the same bank. Explicit orders may wade.
    length += lineCost(prev, p, costs[1]) === Infinity ? Infinity : dist(prev, p)
    if (length > autoRadius + 2) return null
    prev = p
  }
  return path.length ? path : null
}
function parkForFlag(car, flag, approach) {
  // Step out on the accessible side facing the path, leaving room by the mast.
  const angle = Math.atan2(approach.x - car.x, approach.z - car.z)
  const radius = car.r + types[car.pilot.t][6] + 1
  for (const i of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8]) {
    const a = angle + (i * Math.PI) / 8
    const point = pos(car.x + Math.sin(a) * radius, car.z + Math.cos(a) * radius)
    if (!free(point.x, point.z) || !straight(car, point) || dist(point, flag) < 2.1) continue
    const path = nearbyPath(point, flag)
    if (!path) continue
    // The pilot carries the interrupted move and all subsequent orders. Boarding
    // transfers the remaining queue back to this same vehicle.
    const resume = car.queue.slice()
    if (car.order?.kind === 'move') resume.unshift(car.order)
    const pilot = dismount(car, point)
    pilot.exitTime = game.time
    pilot.yaw = a
    pilot.parked = car
    car.reservedFor = pilot
    pilot.queue = [
      { kind: 'enter', target: car, p: pos(car.x, car.z), auto: true, returning: true },
      ...resume,
    ]
    return { pilot, path }
  }
  return null
}
function assignNearby(units, targets, kind) {
  const boarding = kind === 'enter'
  const candidates = []
  for (const target of targets) {
    const covered = [true, target.team === 1, target.team === 2]
    for (const u of units) {
      if (boarding && target.fixed && u.order && u.order.target !== target) continue
      if (boarding && target.stayEmptyFor?.has(u)) {
        if (dist(u, target) > autoRadius) target.stayEmptyFor.delete(u)
        continue
      }
      if (covered[u.team] || u.cover || u.protects) continue
      const o = u.order
      const directed = o?.kind === kind && o.target === target
      if (directed && !u.pilot) {
        covered[u.team] = true
        continue
      }
      if (Math.abs(u.x - target.x) > autoRadius || Math.abs(u.z - target.z) > autoRadius) continue
      const d = dist(u, target)
      if (d > autoRadius) continue
      if (!boarding && !u.pilot && !o && d < captureRadius) {
        covered[u.team] = true
        continue
      }
      // One volunteer may take a nearby ride on first contact. The others
      // respond to the threat instead of all breaking for the same flag.
      if (
        !directed &&
        (u.contact || u.post) &&
        !(boarding && (target.abandonedBy || (!u.post && dist(u, u.contact) > types[u.t][2])))
      )
        continue
      if (u.hold || (!directed && (u.queue.length || (u.cd > 0 && !(boarding && target.abandonedBy)))))
        continue
      if (boarding && flags.some((f) => f.team !== u.team && dist(f, u) < captureRadius)) continue
      // Take a newly vacated vehicle during an attack-move, then continue
      // the march in it. Explicit waypoints and hold still take precedence.
      if (o && !directed && !(boarding && target.abandonedBy && o.kind === 'push')) {
        if (!o.from || dist(o.from, target) <= autoRadius || dist(o.p, target) <= autoRadius) continue
        const p = u.path[0]
        if (!p || (p.x - u.x) * (target.x - u.x) + (p.z - u.z) * (target.z - u.z) <= 0) continue
      }
      candidates.push({ u, target, d, covered })
    }
  }
  candidates.sort((a, b) => Number(!!a.u.pilot) - Number(!!b.u.pilot) || a.d - b.d || a.u.id - b.u.id)
  for (const { u, target, covered } of candidates) {
    if (covered[u.team] || u.order?.auto) continue
    let path = nearbyPath(u, target),
      runner = u
    if (!path) continue
    if (u.pilot) {
      const outing = parkForFlag(u, target, path[0])
      if (!outing) continue
      runner = outing.pilot
      path = outing.path
    }
    let p = path.at(-1)
    if (!boarding) {
      const last = path.at(-2) || runner
      const k = Math.min(1, 3.35 / Math.max(0.01, dist(last, target)))
      p =
        dist(runner, target) < captureRadius - 0.1
          ? pos(runner.x, runner.z)
          : pos(target.x + (last.x - target.x) * k, target.z + (last.z - target.z) * k)
      path[path.length - 1] = p
    }
    // Successful boarding transfers this queue to the vehicle. If another team
    // gets there first, the original robot resumes its walk instead.
    if (runner.order) runner.queue.unshift(runner.order)
    start(runner, { kind, target, p, auto: true }, path)
    covered[runner.team] = true
  }
}
function ai() {
  const bots = game.units.filter((u) => u.team === 2 && !u.fixed),
    idle = bots.filter(
      (u) =>
        !(u.alarm > game.time - 2) &&
        !u.hold &&
        !u.contact &&
        !u.post &&
        (!u.order || u.order.kind === 'muster'),
    ),
    lv = game.level
  // The AI pays the same construction time and respects every unlock.
  for (const b of buildings) {
    if (b.team !== 2 || b.kind === 'hq' || b.expansion || armedPost(b.prod)) continue
    if (
      game.time > 58 &&
      b.level < 5 &&
      !buildings.some((o) => o.team === 2 && o.expansion) &&
      game.time > game.nextUpgrade
    ) {
      const priority = buildings
        .filter((v) => v.team === 2 && v.kind !== 'hq' && v.level < 5 && !armedPost(v.prod))
        .sort((a, c) => a.level - c.level)[0]
      if (b === priority && upgrade(b)) {
        game.nextUpgrade = game.time + [96, 74, 55][lv]
        continue
      }
    }
    if (b.progress >= 0.08 || gameRoll() >= 0.48) continue
    const hasPost = game.units.some((u) => u.team === 2 && u.fixed && dist(u, b) < postRadius)
    const choices = catalogue(b).filter((t) => unlocked(b, t) && !(armedPost(t) && hasPost))
    change(b, choices[Math.floor(gameRoll() * choices.length)])
  }
  // The radar network can call a mobile reserve to a threatened factory.
  if (industry.radar(2) && idle.length) {
    const threat = game.units.find(
      (u) => u.team === 1 && buildings.some((b) => b.team === 2 && dist(u, b) < 22),
    )
    if (threat) {
      const guards = idle
        .filter((u) => dist(u, threat) < 52)
        .sort((a, b) => dist(a, threat) - dist(b, threat))
        .slice(0, 2)
      if (guards.length) {
        order(guards, threat, false, 'push')
        return
      }
    }
  }
  const danger = game.units.filter((u) => u.team === 1 && dist(u, bases[1]) < 20)
  if (danger.length) {
    order(
      idle.filter((u) => dist(u, bases[1]) < 46 * spacing),
      danger[0],
    )
    return
  }
  if (splitBanks && bridges.every((b) => !b.hp) && !bots.some((u) => u.order?.kind === 'fix')) {
    const engineer = idle.find((u) => u.t < 3 && !u.parked)
    if (engineer) {
      const closest = bridges.reduce((a, b) => (dist(a, engineer) < dist(b, engineer) ? a : b))
      order([engineer], closest)
      return
    }
  }
  industry.assistAI(idle)
  supplies.dispatch(idle)
  if (game.time > wave) {
    const force = bots.filter(
      (u) =>
        !u.parked &&
        u.order?.kind !== 'fix' &&
        u.order?.kind !== 'service' &&
        u.order?.kind !== 'loot' &&
        !u.hold &&
        !u.cover &&
        !u.protects &&
        (u.t >= 3 || gameRoll() < [0.39, 0.53, 0.74][lv]),
    )
    order(force, bases[0], false, 'push')
    wave = game.time + [116, 87, 56][lv]
    return
  }
  if (!idle.length) return
  const squad = idle.slice(0, [3, 4, 6][lv]),
    lead = squad[0]
  if (squad.some((u) => u.t < 3)) {
    let car = game.units.find(
      (c) => emptyVehicle(c) && dist(c, lead) < 24 * spacing && !bots.some((u) => u.order?.target === c),
    )
    if (car) {
      order([squad.find((u) => u.t < 3)], car)
      return
    }
  }
  let best = null,
    score = 1e4
  for (const f of flags)
    if (f.team !== 2) {
      let cost =
        dist(lead, f) / spacing +
        (bots.some((u) => u.order?.target === f) ? 50 : 0) -
        (f.build
          ? 12 + f.build.level * 2.5
          : f.facility?.kind === 'radar'
            ? industry.radar(2)
              ? 5
              : 17
            : f.facility
              ? 13
              : 0) +
        gameRoll() * 12
      if (cost < score) {
        score = cost
        best = f
      }
    }
  if (best && squad.some((u) => u.t < 3)) {
    if (best.x < -10 * spacing && game.time < [147, 101, 49][lv]) return
    order(squad, best)
  } else if (game.time > 115) order(squad, bases[0], false, 'push')
}
// Spread idle reinforcements into staggered rows outside the production hall.
function muster(b, t, s) {
  const pitch = t >= 3 ? 4.3 : 3.1
  const exit = b.kind === 'hq' ? 5.8 : 4.7
  for (let row = 0; row < 4; row++)
    for (const file of [0, 1, -1, 2, -2]) {
      const p = pos(b.x + s * (file + (row % 2) * 0.5) * pitch, b.z + s * (exit + row * pitch))
      if (!free(p.x, p.z) || flags.some((f) => dist(f, p) < 4.9)) continue
      if (game.units.some((u) => dist(u, p) < u.r + types[t][6] + 1.2)) continue
      return p
    }
  return null
}
// A passer-by whose route crosses a parked vehicle should walk around its hull.
// In particular, another pilot may have taken it while this robot was approaching.
function passVehicle(bot, car, clearance, dt) {
  const goal = bot.path[0]
  if (!bot.move || car.move || !goal || bot.order?.target === car) return false
  const x = bot.x - car.x,
    z = bot.z - car.z,
    tx = goal.x - car.x,
    tz = goal.z - car.z
  if (tx * tx + tz * tz <= clearance ** 2 || x * tx + z * tz >= clearance ** 2) return false
  const side = x * tz - z * tx < 0 ? -1 : 1
  const angle = Math.atan2(z, x) + (side * dt * types[bot.t][1] * 1.12) / clearance
  const px = car.x + Math.cos(angle) * clearance,
    pz = car.z + Math.sin(angle) * clearance
  if (!free(px, pz, bot.t)) return false
  bot.x = px
  bot.z = pz
  return true
}
function atCapacity(b, t) {
  const army = game.units.filter((u) => u.team === b.team)
  if (!mission) return army.length >= 75
  if (b.team === 2) return army.length >= 5
  // Leave room for the lesson unit even if the player experimented first.
  if ((mission.no === 2 && t === 1 && !game.lesson) || (mission.no === 4 && t === 4 && game.lesson < 2))
    return false
  return army.length >= [0, 3, 5, 10, 20][mission.no]
}
function advanceLesson() {
  if (game.winner) return
  const ours = (t) => game.units.find((u) => u.team === 1 && u.t === t)
  const owns = (i) => sectors[i].team === 1
  const done =
    mission.no === 1
      ? [owns(0), owns(1)]
      : mission.no === 2
        ? [
            ours(1) || ours(3)?.pilot?.t === 1,
            ours(3) || game.units.some((u) => u.reservedFor),
            owns(1) && ours(3)?.pilot,
          ]
        : mission.no === 3
          ? [!game.crates[0].stock, bridges[0].hp, owns(3)]
          : [sectors[1].build.level >= 3, ours(4), owns(6)]
  while (done[game.lesson]) game.lesson++
  if (game.lesson === mission.goals.length) game.winner = 1
  if (mission.no === 4 && game.lesson === 3 && game.time >= brain) {
    // A small sortie teaches the player to rally the new vehicles.
    const defenders = game.units.filter((u) => u.team === 2 && u.t < 3 && dist(u, bases[1]) < 26)
    order(defenders.slice(0, 2), sectors[6], false, 'push')
    brain = game.time + 48
  }
}
export function step(dt) {
  if (game.winner) return
  if (!game.time) wave = [172, 137, 89][game.level]
  game.time += dt
  for (const u of game.units) {
    u.lastX = u.x
    u.lastZ = u.z
    flight.slide(u, dt)
  }
  if (game.time + 0.00001 >= nextSurvey) {
    shelter.plan()
    tactics.survey()
    nextSurvey = game.time + 0.15
  }
  supplies.collect()
  if (game.time >= nextNearbyScan) {
    nearbyObjectives()
    nextNearbyScan = game.time + 0.2
  }
  if (!mission && game.time > brain) {
    ai()
    brain = game.time + [15, 10.5, 6.4][game.level]
  }
  for (const b of bases) {
    b.cd -= dt
    if (b.cd <= 0) {
      const foe = game.units.find((u) => u.team && u.team !== b.team && u.hp && dist(u, b) < 14)
      if (foe) hit(b, foe)
    }
  }
  for (let u of game.units) {
    tickUnit(u, dt)
    if (game.winner) return
  }
  supplies.animate()
  flight.advance(dt)
  for (const u of game.units)
    if (!u.hp) {
      standDown(u)
      if (u.reservedFor) releaseVehicle(u.reservedFor)
      releaseVehicle(u)
    }
  game.units = game.units.filter((u) => u.hp)
  for (let i = 0; i < game.units.length; i++) {
    let a = game.units[i]
    for (let j = i + 1; j < game.units.length; j++) {
      let b = game.units[j],
        r = a.r + b.r + (a.t >= 3 && b.t >= 3 && (a.fixed || b.fixed) ? 1.67 : a.move || b.move ? 0.4 : 0.96),
        x = a.x - b.x,
        z = a.z - b.z
      if (Math.abs(x) > r || Math.abs(z) > r) continue
      let d = Math.hypot(x, z)
      if (d >= r) continue
      if ((a.t < 3 || b.fixed) && b.t >= 3 && !a.fixed && passVehicle(a, b, r, dt)) continue
      if ((b.t < 3 || a.fixed) && a.t >= 3 && !b.fixed && passVehicle(b, a, r, dt)) continue
      if (!d) {
        x = 1
        d = 1
      }
      let s = Math.min(0.22, (r - d) * 0.37) / d
      if (a.team && !a.fixed && free(a.x + x * s, a.z + z * s, a.t)) {
        a.x += x * s
        a.z += z * s
      }
      if (b.team && !b.fixed && free(b.x - x * s, b.z - z * s, b.t)) {
        b.x -= x * s
        b.z -= z * s
      }
    }
  }
  for (const u of game.units) {
    u.surface = surfaceAt(u.x, u.z)
    if (u.move && u.t >= 3)
      for (const p of props)
        if (p.hp && Math.abs(p.x - u.x) < 4 && inside(p, u.x, u.z, u.r * 0.75)) chip(p, p.hp, u)
  }
  if (game.groundChanged) {
    game.groundChanged = false
    replan()
  }
  for (const a of flags) {
    let teams = [0, 0, 0]
    for (const u of game.units)
      if (u.t < 3 && (!u.parked || game.time - u.exitTime >= hopDuration) && dist(u, a) < captureRadius)
        teams[u.team]++
    let t = teams[1] ? 1 : teams[2] ? 2 : 0
    // A previous team's partial capture must not delay a takeover after switching modes.
    if (game.instantCapture) a.cap = 0
    if (teams[1] && teams[2]) continue
    if (!t || t === a.team || (a.cap && a.by !== t)) a.cap = Math.max(0, a.cap - dt * 0.42)
    else {
      a.by = t
      a.cap = game.instantCapture ? 1 : a.cap + (dt * (1 + 0.2 * Math.min(3, teams[t] - 1))) / 4.5
      if (a.cap >= 1) {
        let old = a.team
        a.team = t
        a.cap = 0
        if (a.build) {
          a.build.team = t
          a.build.expansion = null
          a.build.progress = 0
          a.build.rally = null
          if (armedPost(a.build.prod)) a.build.prod = a.build.resumeType ?? 3
          a.build.site = a.build.resumeType = null
        }
        event('capture', a, old)
      }
    }
  }
  industry.tick(dt)
  let bonuses = [0, bonus(1), bonus(2)]
  for (let b of buildings)
    if (b.team) {
      let h = b.kind === 'hq',
        t = h ? 0 : b.prod
      const work = dt * (1 + bonuses[b.team] / 100)
      if (b.expansion) {
        b.expansion.done += work
        if (b.expansion.done >= b.expansion.total) {
          b.level++
          b.expansion = null
          event('upgraded', b)
        }
        continue
      }
      b.progress += work / outputTime(b, t)
      if (b.progress >= 1) {
        if (atCapacity(b, t)) {
          b.progress = 1
          continue
        }
        if (armedPost(t)) {
          if (!validSite(b, b.site)) {
            if (!b.site || b.team === 2) b.site = defaultSite(b)
            if (!validSite(b, b.site)) {
              b.progress = 1
              continue
            }
          }
          const gun = spawn(b.team, t, b.site.x, b.site.z)
          gun.yaw = Math.atan2(b.site.x - b.x, b.site.z - b.z)
          event('spawn', gun, b)
          b.prod = b.resumeType ?? 3
          b.progress = 0
          b.site = b.resumeType = null
          continue
        }
        b.progress = 0
        let s = b.team === 1 ? 1 : -1
        const post = b.rally ? null : muster(b, t, s)
        let u = spawn(b.team, t, b.x + s * 1.3, b.z + s * (h ? 5 : 3.7))
        u.grenades = starterStock(b)
        event('spawn', u, b)
        if (b.rally) order([u], b.rally)
        else if (post) order([u], post, false, 'muster')
      }
    }
  if (mission) advanceLesson()
}
init()
