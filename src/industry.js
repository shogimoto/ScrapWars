import { generated, volcanic, frost, jungle, mission } from './maps.js'
import { depots, types } from './fleet.js'

// Ordinary flags gain a second role. Keep each structure inside its own sector
// and rotate it with the flag so both sides have the same approach.
const locations = generated
  ? generated.facilities
  : mission
    ? mission.facilities
    : volcanic
      ? [
          [3, 'radar', -50, -55],
          [6, 'workshop', -9, 20],
        ]
      : jungle
        ? [
            [3, 'radar', -55, -49],
            [6, 'workshop', -5, 18],
          ]
        : frost
          ? [
              [3, 'workshop', -13, 15],
              [6, 'radar', -5, 59],
            ]
          : [
              [3, 'workshop', -41.5, 14],
              [5, 'radar', 1.5, -52.5],
            ]

export function makeFacilities(sectors) {
  return locations.flatMap(([id, kind, x, z]) =>
    (mission ? [1] : [1, -1]).map((s) => {
      const f = sectors[id]
      const sec = sectors.find((p) => p.x === s * f.x && p.z === s * f.z)
      if (!sec || sec.build || sec.facility) throw Error('Missing free sector for ' + kind)
      return (sec.facility = {
        kind,
        x: x * s,
        z: z * s,
        sec,
        special: true,
        get team() {
          return sec.team
        },
        target: null,
        cycle: 0,
      })
    }),
  )
}
export const tier = [1, 2, 3, 1, 3, 4, 2, 2, 5, 1, 4]
export const isFactory = (b) => b?.kind === 'car' || b?.kind === 'bot'
export const catalogue = (b) =>
  b.kind === 'bot'
    ? mission?.no === 2
      ? [0, 1]
      : [0, 1, 2]
    : b.kind === 'car'
      ? mission
        ? [3, 4, 7]
        : depots
      : []
export const maxTier = (b) => (mission ? (b.kind === 'bot' && mission.no === 2 ? 2 : 3) : 5)
export const unlocked = (b, t) => catalogue(b).includes(t) && b.level >= tier[t]
export const levelBonus = (b) => (isFactory(b) ? (b.level - 1) * 10 : 0)
export const outputTime = (b, t = b.prod) =>
  mission && b.team === 1
    ? (b.kind === 'hq' ? 30 : [11, 9, 16, 24, 20, 30, 18, 22][t]) / (1 + levelBonus(b) / 100)
    : b.kind === 'hq'
      ? 32
      : types[t][5] / (1 + levelBonus(b) / 100)
export const upgradeTime = (b) => (mission ? 12 : [0, 18, 24, 32, 42][b.level] || 0)
export const starterStock = (b) => (b.kind === 'bot' ? (b.level === 5 ? 3 : b.level === 4 ? 1 : 0) : 0)

export function initialLevel(b) {
  if (!isFactory(b)) return 0
  if (generated) return generated.levels[b.sec.id % generated.sectors.length]
  if (mission) return mission.sites[b.sec.id][6] || 1
  if (b.kind === 'bot') return b.sec.id % (frost || jungle || volcanic ? 7 : 6) === 1 ? 2 : 4
  if (!b.x) return 5
  if (Math.abs(b.x) < 40) return frost ? 5 : 4
  return volcanic ? 1 : frost ? 3 : 2
}
export function upgrade(b) {
  if (!isFactory(b) || !b.team || b.expansion || b.level >= maxTier(b)) return false
  b.expansion = { done: 0, total: upgradeTime(b) }
  return true
}
export function cancelUpgrade(b) {
  if (!b?.expansion) return false
  b.expansion = null
  return true
}
export const serviceRange = 11.5
export const needsService = (u) =>
  u?.hp > 0 && u.team && u.pilot && !u.fixed && (u.hp < u.max || u.pilot.hp < types[u.pilot.t][0])
export const workshopRate = 18
export const crewRate = 8
export const facilityNames = { workshop: 'Werkstatt', radar: 'Radarstation' }
export function createIndustry({ game, dist, facilities, buildings, order, free, straight, event }) {
  function radar(team) {
    return facilities.some((p) => p.kind === 'radar' && p.team === team)
  }
  // Only the two map overlays use long-range radar. Local combat AI and
  // close-up 3D vision still work when the last antenna changes hands.
  function contact(team, u) {
    if (!u.team || u.team === team || radar(team)) return true
    return (
      game.units.some((v) => v.team === team && v.hp && dist(v, u) <= 24) ||
      buildings.some((b) => b.team === team && dist(b, u) <= (b.kind === 'hq' ? 30 : 19)) ||
      facilities.some((b) => b.team === team && dist(b, u) <= 19)
    )
  }
  function repairBay(b, u, slot = 0) {
    const angle = Math.atan2(u.z - b.z, u.x - b.x)
    for (let i = 0; i < 24; i++) {
      const n = ((slot + Math.ceil(i / 2) * (i % 2 ? -1 : 1)) * Math.PI) / 12 + angle
      const p = { x: b.x + 7.7 * Math.cos(n), z: b.z + 7.7 * Math.sin(n) }
      if (
        free(p.x, p.z, u.t) &&
        straight(p, { x: b.x + 5.25 * Math.cos(n), z: b.z + 5.25 * Math.sin(n) }) &&
        !game.units.some((v) => v !== u && v.fixed && dist(p, v) < 4)
      )
        return p
    }
  }
  function send(b, list, append = false) {
    if (b?.kind !== 'workshop' || !b.team) return 0
    let i = 0
    for (const u of list) {
      if (u.team !== b.team || !u.pilot || u.fixed || !u.hp) continue
      const bay = repairBay(b, u, 4 * Math.ceil(i / 2) * (i % 2 ? 1 : -1))
      if (!bay) continue
      order([u], { ...bay, facility: b }, append, 'service')
      i++
    }
    return i
  }
  function maintain(b, dt) {
    const valid = (u) => needsService(u) && b.team === u.team && dist(b, u) <= serviceRange
    const prev = b.target
    if (!valid(prev)) {
      b.target = b.team
        ? game.units.filter(valid).sort((a, c) => a.hp / a.max - c.hp / c.max)[0] || null
        : null
      b.cycle = 0
    }
    const u = b.target
    if (!u) return
    if ((b.cycle += dt) < 0.49999) return
    b.cycle = 0
    u.hp = Math.min(u.max, u.hp + workshopRate / 2)
    u.pilot.hp = Math.min(types[u.pilot.t][0], u.pilot.hp + crewRate / 2)
    if (!needsService(u)) {
      event('repaired', b, u)
      b.target = null
    }
  }
  function assistAI(idle) {
    for (const b of facilities) {
      if (
        b.team !== 2 ||
        b.kind !== 'workshop' ||
        b.target ||
        game.units.some((u) => u.order?.target?.facility === b)
      )
        continue
      const car = idle
        .filter((u) => needsService(u) && dist(u, b) < 65)
        .sort((a, c) => dist(a, b) - dist(c, b))[0]
      if (car && send(b, [car])) idle.splice(idle.indexOf(car), 1)
    }
  }
  function tick(dt) {
    for (const p of facilities) if (p.kind === 'workshop') maintain(p, dt)
  }
  return { radar, contact, send, assistAI, tick }
}
