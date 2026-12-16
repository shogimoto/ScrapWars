import assert from 'node:assert/strict'
import {
  game,
  types,
  names,
  flags,
  init,
  spawn,
  change,
  step,
  order,
  pos,
  buildings,
  validSite,
  placePost,
  eject,
  stop,
  dist,
  free,
} from './sim.js'
import { depots, armedPost, gear } from './fleet.js'
import { DriveField } from './drive-audio.js'
import { fleetEncounter } from './drill.js'
function reset() {
  init(() => 0.88)
  game.units = []
}
function run(seconds) {
  for (let n = 0; n < Math.round(20 * seconds); n++) step(0.05)
}
const events = (t) => game.events.filter((e) => e.type === t)
assert.equal(names.length, 11)
assert.equal(game.units.filter((u) => u.fixed && !u.team).length, 6)
for (const t of depots) assert(game.units.some((u) => u.t === t && free(u.x, u.z, t)))
for (const team of [1, 2])
  for (const t of [6, 7, 8, 9, 10]) {
    reset()
    const ride = spawn(0, t, 0, 16),
      bot = spawn(team, 0, -6, 16)
    bot.hp = 46
    run(1.6)
    assert(ride.team === team && ride.pilot?.hp === 46 && !game.units.includes(bot))
    const start = pos(ride.x, ride.z)
    const rival = spawn(3 - team, 2, 7, 16)
    stop(rival)
    rival.cd = 12
    run(0.55)
    assert(events('shot').some((e) => e.obj === ride && e.info === rival))
    assert(rival.hp < rival.max)
    const drive = new DriveField()
    const packet = drive.read(game, { x: 0, z: 16, width: 48 }, [], [], () => ({ x: 300, y: 150 }), 640, 360)
    if (armedPost(t)) assert(!packet)
    else assert(packet.some((p) => p.id === ride.id && p.t === gear(t)))
    if (t === 6) assert.equal(events('shot').filter((e) => e.obj === ride).length, 3)
    rival.hp = 0
    order([ride], pos(11, 15))
    run(0.59)
    if (armedPost(t)) {
      assert.equal(dist(ride, start), 0)
      assert(!ride.order && !ride.move && !ride.walk && ride.hold)
    } else assert(dist(ride, start) > 1)
    const driver = eject(ride)
    assert.equal(driver.hp, 46)
    assert(!ride.team && !ride.pilot)
    run(0.23)
    assert(!ride.pilot)
  }
// Fixed mounts keep their position under collisions, splash and group orders.
// A crew can be lost and replaced without converting the post to a vehicle.
for (const t of [9, 10]) {
  reset()
  const u = spawn(1, t, 0, 16),
    a = spawn(1, 2, -2.5, 16),
    enemy = spawn(2, 5, 9, 16)
  enemy.cd = 0
  u.cd = 3
  order([a, u], pos(-12, 16))
  order([u], enemy)
  assert.equal(u.order.target, enemy)
  order([enemy], u)
  run(1.1)
  assert.equal(dist(u, pos(0, 16)), 0)
  assert.equal(u.hp, u.max - types[5][3])
  assert(a.x < -3)
  order([u], flags[0])
  run(0.4)
  assert(!u.parked && u.pilot && u.hold && !u.walk)
  reset()
  const gun = spawn(1, t, 0, 16),
    captor = spawn(2, 0, 6, 16)
  gun.pilot.hp = 1
  gun.peekHeight = 1
  gun.cd = 40
  order([captor], gun)
  run(0.35)
  assert(!gun.team && !gun.pilot && gun.hp === gun.max)
  run(2.4)
  assert.equal(gun.team, 2)
  assert(gun.pilot && gun.hold && !gun.order && !gun.walk)
  assert(events('enter').some((e) => e.obj === gun && e.detail.takeover))
}
reset()
const wrench = spawn(1, 7, 0, 16),
  friend = spawn(1, 10, 5, 16),
  rival = spawn(2, 8, 0, 22)
for (const u of [friend, wrench, rival]) {
  u.hp -= 20
  u.cd = 50
  stop(u)
}
run(0.9)
assert.equal(friend.hp, friend.max - 10)
assert.equal(wrench.hp, wrench.max - 20)
assert.equal(rival.hp, rival.max - 20)
run(1.6)
assert.equal(friend.hp, friend.max)
assert.equal(events('service').length, 4)
reset()
const repair = spawn(1, 7, -40, -9),
  behind = spawn(1, 9, -34, -9)
behind.hp -= 30
run(0.6)
assert(!repair.repairTarget && behind.hp === behind.max - 30)
// At full level all three depots can place either gun. A blocked site waits at 100%.
// After construction, the factory resumes the previously selected vehicle.
for (const b of buildings.filter((b) => b.kind === 'car'))
  for (const t of depots) {
    reset()
    b.team = b.sec.team = 1
    b.level = 5
    const rally = pos(b.x + 9, b.z + 11)
    b.rally = rally
    change(b, 6)
    change(b, t)
    assert.equal(b.prod, t)
    if (armedPost(t)) {
      const start = b.site
      assert(validSite(b, b.site))
      assert(!placePost(b, b))
      assert(!placePost(b, pos(b.x + 25, b.z)))
      let p
      for (let i = 0; i < 32; i++) {
        const v = pos(b.x + 12 * Math.sin(i), b.z + 12 * Math.cos(i))
        if (validSite(b, v)) {
          p = v
          break
        }
      }
      assert(placePost(b, p) && dist(b.site, start) > 0.5)
      const blocking = spawn(0, 3, p.x, p.z)
      b.progress = 0.99999
      step(0.05)
      assert.equal(b.progress, 1)
      assert(!game.units.some((u) => u.fixed))
      blocking.hp = 0
    }
    b.progress = 0.99999
    step(0.05)
    const made = events('spawn').find((e) => e.info === b)?.obj
    assert(made && made.t === t && made.team === 1 && made.pilot)
    assert.equal(b.progress, 0)
    if (armedPost(t)) {
      assert(made.hold && made.fixed && !made.order && b.prod === 6 && !b.site)
      assert(b.rally === rally)
    } else assert(!made.fixed && made.order)
  }
init(() => 0.8)
const squad = fleetEncounter()
run(3.75)
assert(events('enter').some((e) => e.obj.t === 9))
assert(events('service').some((e) => e.obj.t === 7))
for (const t of [6, 8, 9, 10]) assert(events('shot').some((e) => e.obj.team === 1 && e.obj.t === t))
assert(squad.every((u) => Number.isFinite(u.x + u.z + u.walk)))
console.log(
  'Fleet OK: 3 vehicles, 2 posts, both teams, crews, movement, bursts, repair, factory placement and production restart',
)
