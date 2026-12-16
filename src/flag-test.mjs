import assert from 'node:assert/strict'
import {
  game,
  flags,
  order,
  stop,
  init,
  step,
  spawn,
  dist,
  count,
  bonus,
  pos,
  autoRadius,
  captureRadius,
} from './sim.js'
function run(seconds) {
  for (let i = 0; i < Math.round(seconds * 20); i++) step(0.05)
}
function setup() {
  init()
  game.units = []
  return flags.at(-1)
}
// On first contact only the inner circle counts, for both teams and both kinds of target.
assert.equal(game.instantCapture, true)
for (const team of [1, 2]) {
  for (const owner of [0, 3 - team]) {
    const target = setup()
    target.team = target.build.team = owner
    const robot = spawn(team, 0, target.x + 8, target.z)
    step(0.05)
    assert(robot.order?.auto && robot.order.target === target)
    for (let i = 0; i < 40 && dist(robot, target) >= captureRadius; i++) {
      assert.equal(target.team, owner)
      step(0.05)
    }
    assert(dist(robot, target) < captureRadius)
    assert.equal(target.team, team)
    assert.equal(target.build.team, team)
    assert.equal(target.cap, 0)
    run(0.5)
    assert.equal(game.events.filter((e) => e.type === 'capture').length, 1)
  }
}
// A contested flag stays with its owner until only one side remains.
let f = setup()
f.team = f.build.team = 2
const defender = spawn(2, 0, -2, f.z)
spawn(1, 0, 2, f.z)
step(0.05)
assert.equal(f.team, 2)
assert.equal(f.cap, 0)
defender.x = -20
step(0.05)
assert.equal(f.team, 1)

// Switching rules while a capture is pending must not delay the other team.
game.instantCapture = false
f = setup()
const first = spawn(1, 0, -2, f.z)
run(1)
assert(Math.abs(f.cap - 1 / 4.5) < 1e-6)
first.x = -20
spawn(2, 1, 2, f.z)
game.instantCapture = true
step(0.05)
assert.equal(f.team, 2)
assert.equal(f.cap, 0)

// Preserve the capture speed, flip associated production, and pick a single nearby foot robot.
game.instantCapture = false
f = setup()
const before = bonus(1),
  oldCount = count(1)
const far = spawn(1, 1, -11, f.z)
const near = spawn(1, 0, 9, f.z)
const car = spawn(1, 3, -6, f.z)
run(0.25)
assert.equal(near.order?.auto, true)
assert.equal(near.order.target, f)
assert(!far.order && !car.order)
run(2)
assert(f.cap > 0 && f.cap < 1 && f.team === 0)
run(5)
assert.equal(f.team, 1)
assert.equal(f.build.team, 1)
assert(f.build.progress > 0 && bonus(1) > before)
assert.equal(count(1), oldCount + 1)
assert.equal(game.events.filter((e) => e.type === 'capture').length, 1)
assert(!near.order && !far.order && !car.order)
assert(dist(near, f) < captureRadius)
assert.equal(far.x, -11)
assert.equal(car.x, -6)
// Neither unoccupied vehicles nor robots beyond the scan area can take ownership.
f = setup()
spawn(0, 3, f.x + 2, f.z)
const tooFar = spawn(1, 1, -autoRadius - 0.3, f.z)
run(7)
assert.equal(f.team, 0)
assert.equal(f.cap, 0)
assert(!tooFar.order)
// A held position blocks movement, and a fresh order re-enables it.
f = setup()
let bot = spawn(1, 0, -11, f.z)
run(0.25)
assert(bot.order?.auto)
stop(bot)
const held = pos(bot.x, bot.z)
run(7)
assert.equal(dist(held, bot), 0)
assert.equal(f.team, 0)
order([bot], pos(-8, f.z))
run(7)
assert.equal(f.team, 1)
// A normal march can detour once, then reaches its exact original destination.
f = setup()
bot = spawn(1, 1, -19, f.z + 6)
const destination = pos(19, f.z + 6)
order([bot], destination)
const march = bot.order
run(2)
assert(bot.order?.auto)
assert.equal(bot.queue[0], march)
run(10)
assert.equal(f.team, 1)
assert(dist(bot, destination) < 0.4)
assert(!bot.order && !bot.queue.length)
// A new move issued inside the perimeter supersedes the detour and its suspended route.
f = setup()
bot = spawn(1, 1, -19, f.z)
order([bot], pos(19, f.z))
run(1.5)
assert(bot.order?.auto)
order([bot], pos(-18, f.z))
run(6)
assert.equal(f.team, 0)
assert.equal(f.cap, 0)
assert(bot.x < -17.5 && !bot.queue.length)
// Explicit waypoint chains and attack moves have priority over incidental objectives.
for (const mode of ['', 'push']) {
  f = setup()
  bot = spawn(1, 1, -19, f.z)
  order([bot], pos(18, f.z), false, mode)
  if (!mode) order([bot], pos(19, f.z + 6), true)
  run(7)
  assert(bot.x > 17.5)
  assert.equal(f.team, 0)
  assert.equal(f.cap, 0)
}
// Enemy territory works for both teams. A second runner takes over on loss of the first.
for (const team of [1, 2]) {
  f = setup()
  f.team = f.build.team = 3 - team
  const lead = spawn(team, 0, 8, f.z)
  const reserve = spawn(team, 2, -10, f.z)
  run(0.3)
  assert(lead.order?.auto && !reserve.order)
  lead.hp = 0
  run(0.4)
  assert(reserve.order?.auto)
  run(7)
  assert.equal(f.team, team)
  assert.equal(f.build.team, team)
}
// No capture progress when both teams are present, including at the first scan.
f = setup()
spawn(1, 2, 2, f.z)
spawn(2, 2, -2, f.z)
run(0.75)
assert.equal(f.team, 0)
assert.equal(f.cap, 0)
console.log('Nearby flag capture checks passed')
