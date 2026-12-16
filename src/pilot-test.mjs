import assert from 'node:assert/strict'
import {
  game,
  flags,
  order,
  init,
  step,
  spawn,
  dist,
  pos,
  eject,
  stop,
  autoRadius,
  captureRadius,
  hopDuration,
} from './sim.js'
function run(seconds) {
  for (let i = 0; i < Math.round(seconds * 20); i++) step(0.05)
}
function setup() {
  init()
  game.units = []
  return flags.at(-1)
}
const events = () => game.events.map((e) => e.type).filter((k) => ['exit', 'capture', 'enter'].includes(k))
const roundTrip = ['exit', 'capture', 'enter']
// A pilot landing inside the ring only counts once the exit animation has finished.
for (const team of [1, 2]) {
  const f = setup()
  const car = spawn(team, 3, -6, f.z + 2, 1)
  const goal = pos(19, f.z + 2)
  order([car], f)
  order([car], goal, true)
  step(0.05)
  const pilot = car.reservedFor
  assert(pilot && dist(f, pilot) < captureRadius)
  while (game.time - pilot.exitTime < hopDuration) {
    assert.equal(f.team, 0)
    step(0.05)
  }
  assert.equal(f.team, team)
  assert.equal(f.cap, 0)
  run(5)
  assert.deepEqual(events(), roundTrip)
  assert(car.pilot && dist(car, goal) < 0.4)
}
game.instantCapture = false
// Both sides, all pilot and vehicle combinations, neutral and opposing sectors.
// A vehicle cannot capture by itself. Its actual pilot has to walk into the ring.
for (const team of [1, 2])
  for (const type of [3, 4, 5])
    for (const role of [0, 1, 2]) {
      const f = setup()
      if (role === 1) f.build.team = f.team = 3 - team
      const car = spawn(team, type, -11, f.z, role)
      car.hp -= 13
      car.pilot.hp -= 4
      const original = { ...car.pilot }
      run(0.1)
      const bot = car.reservedFor
      assert(bot && bot.parked === car && !car.pilot && car.team === 0)
      assert.equal(bot.t, role)
      assert.equal(bot.hp, original.hp)
      assert.equal(f.cap, 0)
      assert(dist(f, bot) > captureRadius)
      run(2)
      assert(f.cap > 0 && dist(f, bot) < captureRadius)
      bot.hp -= 2
      run(7)
      assert.equal(f.team, team)
      assert.equal(f.build.team, team)
      assert.equal(car.team, team)
      assert.equal(car.hp, car.max - 13)
      assert.deepEqual(car.pilot, { t: role, hp: original.hp - 2 })
      assert.deepEqual(events(), roundTrip)
      assert(!car.reservedFor && !game.units.includes(bot))
      assert.equal(game.units.length, 1)
      assert.equal(game.events.find((e) => e.type === 'enter').obj, car)
    }
// Automatic pass-by, explicit flag order followed by a waypoint, or a new waypoint
// appended while on foot. Each route continues in the original vehicle.
for (const mode of ['passing', 'direct', 'during']) {
  const f = setup(),
    car = spawn(1, 3, -19, f.z + 2, 1),
    goal = pos(19, f.z + 2)
  order([car], mode === 'passing' ? goal : f)
  if (mode === 'direct') order([car], goal, true)
  run(2)
  const bot = car.reservedFor
  assert(bot?.order.target === f && bot.queue[0].target === car)
  if (mode === 'during') order([bot], goal, true)
  run(10)
  assert(dist(car, goal) < 0.4 && !car.order && !car.queue.length)
  assert.deepEqual(events(), roundTrip)
}
// A nearer free vehicle must not divert the driver. Fresh teammates cannot take
// the reserved vehicle, and a second vehicle doesn't dispatch another pilot.
{
  const f = setup(),
    car = spawn(1, 4, -10, f.z, 2),
    spare = spawn(1, 3, 11, f.z)
  run(0.5)
  const owner = car.reservedFor
  assert(owner && spare.pilot)
  const other = spawn(1, 0, -18, f.z)
  order([other], car)
  run(0.5)
  assert(!other.order && car.reservedFor === owner)
  const empty = spawn(0, 3, 3, f.z)
  run(8)
  assert.equal(car.pilot.t, 2)
  assert.equal(empty.team, 0)
  assert.deepEqual(events(), roundTrip)
}
// Explicit halt prevents dismount. A fresh capture order re-enables it.
// A deliberate exit using R continues to leave the vehicle parked.
{
  const f = setup(),
    car = spawn(1, 5, 6, f.z, 0)
  stop(car)
  run(1)
  assert(car.pilot && !car.reservedFor)
  order([car], f)
  run(8)
  assert.deepEqual(events(), roundTrip)
  const pilot = eject(car)
  run(2)
  assert(!car.team && !pilot.parked && !pilot.order)
}
for (const action of ['stop', 'redirect', 'loss']) {
  const f = setup(),
    car = spawn(1, 3, -11, f.z)
  run(0.15)
  const pilot = car.reservedFor
  if (action === 'stop') stop(pilot)
  if (action === 'redirect') order([pilot], pos(-19, f.z))
  if (action === 'loss') pilot.hp = 0
  run(3)
  assert(!car.reservedFor && !pilot.parked && !car.pilot)
  assert(!f.team)
  if (action === 'redirect') assert(pilot.x < -18)
  if (action === 'loss') {
    spawn(1, 1, -17, f.z)
    run(1.5)
    assert.equal(car.reservedFor?.t, 1)
    run(6)
    assert.equal(car.pilot.t, 1)
  }
}
// An already controlled flag, a distant flag and an attack-move don't trigger an exit.
for (const mode of ['own', 'far', 'push', 'chain']) {
  const f = setup(),
    car = spawn(1, 3, mode === 'own' ? 2 : -autoRadius - 4, f.z)
  if (mode === 'own') f.team = f.build.team = 1
  if (mode === 'push') order([car], pos(18, f.z), false, 'push')
  if (mode === 'chain') {
    order([car], pos(17, f.z))
    order([car], pos(18, f.z + 1), true)
  }
  run(6)
  assert(car.pilot && !car.reservedFor)
  assert.deepEqual(events(), [])
}
console.log('Pilot capture and return checks passed')
