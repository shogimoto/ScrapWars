import assert from 'node:assert/strict'
import { game, flags, order, init, step, spawn, dist, pos, eject, stop, autoRadius } from './sim.js'
function run(seconds) {
  for (let i = 0; i < Math.round(seconds * 20); i++) step(0.05)
}
function setup() {
  init()
  game.units = []
}
const entered = () => game.events.filter((e) => e.type === 'enter')
// Every robot chassis can pilot every vehicle, including the largest combination.
// An abandoned vehicle retains its damage. Boarding preserves the pilot's health.
for (const team of [1, 2])
  for (const role of [0, 1, 2])
    for (const chassis of [3, 4, 5]) {
      setup()
      const car = spawn(0, chassis, 0, 15),
        bot = spawn(team, role, 10, 15)
      bot.hp -= 7
      car.hp -= 13
      run(0.25)
      assert.equal(bot.order?.target, car)
      assert(bot.order.auto && bot.order.kind === 'enter')
      run(3)
      assert.equal(car.team, team)
      assert.equal(car.hp, car.max - 13)
      assert.deepEqual(car.pilot, { t: role, hp: bot.max - 7 })
      assert(!game.units.includes(bot))
      assert.equal(entered().length, 1)
      assert.equal(entered()[0].info, bot)
      const driver = eject(car)
      assert.equal(driver.t, role)
      assert.equal(driver.hp, bot.max - 7)
    }
// One volunteer per empty vehicle. Pick the closest eligible unit for each.
setup()
const other = spawn(1, 2, -11, 15),
  first = spawn(1, 1, -7, 15),
  second = spawn(1, 0, 7, 15)
const left = spawn(0, 4, -3, 15),
  right = spawn(0, 3, 3, 15)
run(0.25)
assert.equal(first.order.target, left)
assert.equal(second.order.target, right)
assert(!other.order)
run(2)
assert.equal(entered().length, 2)
assert.equal(left.pilot.t, 1)
assert.equal(right.pilot.t, 0)
// After R, nearby teammates leave the vehicle free too. A manual order still works.
const passenger = eject(left)
run(4)
assert(!left.team && !passenger.order && !other.order)
order([other], left)
run(3)
assert.equal(left.pilot.t, 2)
// Walk out of range, then return to re-enable automatic boarding.
setup()
let car = spawn(1, 3, 0, 15),
  bot = eject(car)
order([bot], pos(17, 15))
run(4)
assert(!car.team && bot.x > 16)
order([bot], pos(8, 15))
run(5)
assert.equal(car.team, 1)
// During a march, the vehicle inherits the destination, including the formation slot.
setup()
car = spawn(0, 4, 0, 15)
bot = spawn(1, 0, -18, 15)
const destination = pos(18, 15)
order([bot], destination)
const march = bot.order
run(2)
assert.equal(bot.queue[0], march)
run(3)
assert.equal(car.order, march)
run(4)
assert(dist(car, destination) < 0.4 && !car.order)
// Explicitly assigned pilots take precedence over a closer volunteer.
setup()
car = spawn(0, 3, 0, 15)
bot = spawn(1, 0, 8, 15)
const choice = spawn(1, 1, -11, 15)
run(0.25)
assert.equal(bot.order.target, car)
order([choice], car)
run(0.25)
assert(!bot.order)
run(2)
assert.equal(car.pilot.t, 1)
// Halt, attack-move, a waypoint chain and a new direct move all override auto boarding.
for (const mode of ['stop', 'push', 'chain', 'retreat']) {
  setup()
  car = spawn(0, 4, 0, 15)
  bot = spawn(1, 1, -18, 15)
  order([bot], pos(18, 15), false, mode === 'push' ? 'push' : '')
  if (mode === 'chain') order([bot], pos(19, 17), true)
  run(1.3)
  if (mode === 'stop' || mode === 'retreat') {
    assert.equal(bot.order.target, car)
    if (mode === 'stop') stop(bot)
    else order([bot], pos(-18, 15))
  }
  run(6)
  assert.equal(car.team, 0)
  if (mode === 'stop') assert(bot.hold)
  else if (mode === 'retreat') assert(bot.x < -17)
  else assert(bot.x > 17)
}
// A lost boarding race or a wreck must not strand the marching volunteer.
for (const lost of ['taken', 'wrecked']) {
  setup()
  car = spawn(0, 3, 0, 15)
  bot = spawn(1, 0, -18, 15)
  order([bot], destination)
  run(1.6)
  assert.equal(bot.order.target, car)
  if (lost === 'taken') {
    car.team = 1
    car.pilot = { t: 1, hp: 30 }
  } else car.hp = 0
  run(7)
  assert(dist(bot, destination) < 0.4 && !entered().length)
  if (lost === 'taken') assert(dist(car, pos(0, 15)) < 0.1)
}
// A newly arrived teammate can take an intentionally parked vehicle.
setup()
car = spawn(1, 4, 0, 15)
const former = eject(car)
const arrival = spawn(1, 1, -9, 15)
run(2)
assert.equal(entered()[0].info, arrival)
assert(game.units.includes(former))
// Even if both teams send a volunteer, only one robot can enter.
setup()
car = spawn(0, 5, 0, 15)
const winner = spawn(1, 1, 6, 15)
const rival = spawn(2, 0, -12, 15)
run(1)
assert.equal(entered().length, 1)
assert.equal(entered()[0].info, winner)
assert.equal(car.team, 1)
assert(!rival.order)
// A vehicle on the opposite bank, one beyond the radius, and occupied cars are ignored.
setup()
bot = spawn(1, 0, -31, 20)
car = spawn(0, 3, -20, 20)
assert(dist(car, bot) < autoRadius)
spawn(0, 4, -31 - autoRadius - 0.1, 20)
spawn(1, 4, -37, 20)
run(1)
assert(!bot.order && !car.team && bot.x === -31)
// Even when a nearby flag changes hands immediately, boarding must come second.
setup()
const target = flags.at(-1)
spawn(1, 0, -2, target.z)
car = spawn(0, 3, -8, target.z - 3)
step(0.05)
assert.equal(target.team, 1)
assert.equal(car.team, 0)
run(3)
assert.equal(car.team, 1)
game.instantCapture = false
// A single robot secures a flag first, including passive captures inside the ring.
// With two robots, a second one can take the vehicle while capture is in progress.
for (const count of [1, 2])
  for (const distance of [2, 6]) {
    setup()
    const f = flags.at(-1)
    bot = spawn(1, 0, -distance, f.z)
    car = spawn(0, 3, -8, f.z - 3)
    if (count === 2) spawn(1, 1, -11, f.z - 3)
    run(2)
    assert(f.cap > 0 && f.team === 0)
    assert.equal(car.team, count === 2 ? 1 : 0)
    run(7)
    assert.equal(f.team, 1)
    assert.equal(car.team, 1)
    assert.equal(car.pilot.t, count === 2 ? 1 : 0)
  }
console.log('Automatic vehicle boarding checks passed')
