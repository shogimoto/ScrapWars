// Alternate starting position. Combat uses the usual simulation, including
// the ability to issue new orders or leave the encounter at any time.
import { spawn, order, pos, stop, blockers, game, sectors } from './sim.js'
import { joinSquad } from './tactics.js'
export function encounter() {
  const orange = [
    spawn(1, 1, -6.2, 14),
    spawn(1, 0, -7.3, 17.6),
    spawn(1, 2, -9.6, 11.1),
    spawn(1, 4, -10.9, 21.5, 2),
  ]
  const teal = [
    spawn(2, 0, 8.1, 15),
    spawn(2, 0, 14.4, 15.2),
    spawn(2, 1, 12.6, 11.2),
    spawn(2, 3, 9.3, 19.1, 0),
  ]
  for (const u of orange) u.yaw = Math.PI / 2
  for (const u of teal) u.yaw = -Math.PI / 2
  joinSquad(orange)
  order(teal, pos(-15, 16), false, 'push')
  return orange
}

// A small, playable encounter at the corner of the barricade or a sandstone
// outcrop. No scripted hits or forced behaviour on the player's side.
export function shelterEncounter(rock) {
  const [x, z, side] = rock ? [-43.47, -50.07, -1] : [-38.9, -16.3, -1]
  const bot = spawn(1, 0, x, z)
  const partner = spawn(1, 2, x - (rock ? 2 : 1.1), z + side * 3.6)
  const foe = spawn(2, 2, x + (rock ? 7.5 : 7.3), z - 0.6)
  bot.yaw = partner.yaw = Math.PI / 2
  foe.yaw = -Math.PI / 2
  joinSquad([bot, partner])
  stop(foe)
  return [bot, partner]
}

// Both vehicles have an ordinary initial order. Everything after contact
// (including a possible dodge or loss of the driver) is live gameplay.
export function physicsEncounter() {
  // Move the unoccupied starting buggy to the turnout for this drill.
  const buggy = game.units.find((u) => !u.team && u.t === 3 && u.x < 0)
  if (buggy) Object.assign(buggy, pos(-52, -3))
  const panel = blockers.find((o) => o.x === -37 && o.z === -9)
  const heavy = spawn(1, 5, -46.25, -8.5, 2),
    light = spawn(1, 4, -44.6, -14.5, 0)
  const guard = spawn(2, 2, -33.5, -9),
    left = spawn(2, 0, -33.8, -12.1),
    right = spawn(2, 1, -33.8, -6.2)
  for (const u of [guard, left, right]) {
    u.yaw = -Math.PI / 2
    stop(u)
  }
  for (const u of [heavy, light]) {
    u.yaw = Math.atan2(panel.x - u.x, panel.z - u.z)
    order([u], panel)
  }
  light.cd = 0.74
  joinSquad([heavy, light])
  return [heavy, light]
}

// A vacant emplacement, a damaged friendly post and a mobile patrol.
// The patrol and defenders use the same commands as the player.
export function fleetEncounter() {
  const depot = sectors[12]
  depot.build.team = depot.team = 1
  const blitz = spawn(1, 6, -11.4, 10.9, 1),
    shop = spawn(1, 7, -9.6, 17.1),
    comet = spawn(1, 8, -11.3, 23.2, 2)
  const bot = spawn(1, 0, -5.7, 13.4),
    guard = spawn(0, 9, -1.7, 12.7),
    fort = spawn(1, 10, -3.3, 19.8, 2)
  const incoming = [spawn(2, 4, 12.4, 11.9, 2), spawn(2, 6, 16.3, 16.3, 1), spawn(2, 5, 11.35, 20, 2)]
  for (const u of [blitz, shop, comet, bot, guard, fort]) u.yaw = Math.PI / 2
  for (const u of incoming) u.yaw = -Math.PI / 2
  fort.hp -= 84
  stop(shop)
  joinSquad([blitz, shop, comet, bot])
  order(incoming, pos(-11, 17), false, 'push')
  return [blitz, shop, comet, bot, fort]
}

// A short, freely playable workshop lesson. The scout, repairs, capture,
// build timers and radar all use the regular sector simulation.
export function worksEncounter() {
  const depot = sectors[2].build
  depot.team = depot.sec.team = sectors[3].team = 1
  depot.progress = 0.33
  const spare = game.units.find((u) => u.t === 6 && u.x < 0)
  Object.assign(spare, pos(-76, 19))
  const patient = spawn(1, 4, -48, 14, 0)
  patient.hp = 58
  patient.pilot.hp = 18
  patient.yaw = 0.75
  stop(patient)
  const antenna = sectors[5]
  const scout = spawn(1, 1, antenna.x, antenna.z)
  stop(scout)
  return depot
}
