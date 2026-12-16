import assert from 'node:assert/strict'
import { game, step, spawn, init, order, eject, stop, dist, pos, types, free, blockers } from './sim.js'
import { sight, joinSquad } from './tactics.js'
import { encounter } from './drill.js'
function reset() {
  init(() => 0.9)
  game.units = []
}
function run(seconds) {
  for (let i = 0; i < Math.round(seconds * 20); i++) step(0.05)
}
function sentry(team, t, x, z) {
  const u = spawn(team, t, x, z)
  stop(u)
  u.cd = 90
  return u
}
// Leave a visible adversary beyond normal reach. Both sides and all
// chassis should independently close, engage, and come back after a win.
for (const team of [1, 2])
  for (let t = 0; t < 6; t++) {
    reset()
    const u = spawn(team, t, -6, 16)
    const post = pos(u.x, u.z)
    const foe = sentry(3 - team, 0, u.x + types[t][2] + 3, 16)
    foe.hp = 1
    step(0.05)
    assert.equal(u.contact, foe)
    assert(u.move && !u.order)
    run(2.85)
    assert.equal(foe.hp, 0)
    assert(!u.post && !u.contact && dist(u, post) < 0.4)
    assert.equal(game.events.filter((e) => e.type === 'shot' && e.obj === u).length, 1)
    reset()
    const stationary = spawn(team, t, -5, 16)
    stop(stationary)
    const other = sentry(3 - team, 2, stationary.x + types[t][2] + 1, 16)
    run(0.5)
    assert.equal(stationary.x, -5)
    assert(!stationary.contact)
    other.x -= 1.5
    run(0.84)
    assert(other.hp < other.max)
    assert.equal(stationary.x, -5)
    assert(stationary.hold)
  }
// Direct orders, including withdrawal past an enemy, must survive contact.
reset()
const runner = spawn(1, 1, 0, 15),
  rival = sentry(2, 2, 5, 15)
order([runner], pos(-7, 15))
order([runner], pos(-15, 15), true)
run(0.2)
assert(runner.x < -0.8 && runner.queue.length === 1 && rival.hp < rival.max)
run(2.5)
assert(dist(runner, pos(-15, 15)) < 0.5 && !runner.order && !runner.post)
reset()
const walker = spawn(1, 0, -12, 15),
  opponent = sentry(2, 0, -1, 20)
opponent.hp = 1
order([walker], pos(3, 14), false, 'push')
order([walker], pos(13, 14), true)
run(0.2)
assert(walker.post && walker.order.kind === 'push')
run(6)
assert(!opponent.hp && !walker.order && !walker.post && dist(walker, pos(13, 14)) < 0.5)
reset()
const shooter = spawn(1, 2, 0, 16),
  priority = sentry(2, 0, 7, 16),
  car = sentry(2, 4, 0, 11)
order([shooter], priority)
run(0.35)
assert(priority.hp < priority.max && car.hp === car.max)
// Cover should not be demolished or walked through during an idle scan.
reset()
const guard = spawn(1, 4, -41, -9),
  hidden = sentry(2, 0, -33, -9)
const wall = blockers.find((o) => o.x === -37 && o.z === -9)
run(0.4)
assert(!guard.contact && !guard.post && hidden.hp === hidden.max && wall.hp === wall.max)
reset()
const land = spawn(1, 3, -32, 20),
  bank = sentry(2, 0, -19.8, 20)
run(1)
assert(!land.move && !land.post && free(land.x, land.z, land.t))
assert.equal(bank.hp, bank.max)
// A passing rival must not draw a sentry away from its guard area.
reset()
const watch = spawn(1, 0, -8, 15),
  moving = sentry(2, 2, 3, 15)
run(0.6)
assert(watch.x > -6)
moving.x = 17
run(1.3)
assert(!watch.post && !watch.contact && dist(watch, pos(-8, 15)) < 0.35)
// Escort, scout and heavy make different choices.
for (let t of [0, 1, 2]) {
  reset()
  const unit = spawn(1, t, 0, 15)
  const first = sentry(2, 0, 4, 15)
  const weak = sentry(2, 2, 0, 20)
  weak.hp = 9
  const tank = sentry(2, 4, -5, 15)
  step(0.05)
  assert.equal(unit.contact, [first, weak, tank][t])
}
reset()
const bolt = spawn(1, 0, -9, 16),
  zip = spawn(1, 1, -5, 13),
  target = sentry(2, 0, 6, 16)
joinSquad([bolt, zip])
assert(dist(bolt, target) > sight(bolt))
step(0.05)
assert.equal(bolt.assist, zip)
assert.equal(bolt.contact, target)
assert.equal(bolt.response, 'aid')
assert(bolt.move && zip.move)
reset()
const friend = spawn(1, 0, -2, 16),
  ally = spawn(1, 0, 2, 16)
const foe = sentry(2, 2, 4, 16),
  near = sentry(2, 0, -2, 12)
foe.cd = 0
order([foe], ally)
run(0.48)
assert.equal(friend.assist, ally)
assert.equal(friend.contact, foe)
assert.equal(friend.response, 'aid')
// A damaged robot backs off under cover, unless explicitly held.
for (const held of [false, true]) {
  reset()
  const bot = spawn(1, 0, -4, 16),
    support = spawn(1, 2, -4, 19),
    enemy = sentry(2, 0, 0, 16)
  bot.hp = 12
  if (held) stop(bot)
  step(0.05)
  assert.equal(bot.response, held ? 'engage' : 'withdraw')
  assert.equal(bot.x === -4, held)
  run(0.22)
  assert(enemy.hp < enemy.max)
}
// Distinct temperaments and their squad ties travel with the pilot.
reset()
const fellows = [spawn(1, 0, 0, 16), spawn(1, 0, 4, 16), spawn(1, 0, 8, 16)]
assert.equal(new Set(fellows.map(sight)).size, 3)
const empty = spawn(0, 3, -2, 16)
order([fellows[0], fellows[1]], empty)
const group = fellows[0].squad,
  trait = fellows[0].temper
step(0.05)
assert.equal(empty.team, 1)
assert.equal(empty.squad, group)
const pilot = eject(empty)
assert.equal(pilot.temper, trait)
assert.equal(pilot.squad, group)
assert(!empty.contact && !empty.squad)
// The fast unit eases its lead on a shared march and both finish.
reset()
const fast = spawn(1, 1, -17, 13),
  slow = spawn(1, 2, -17, 16.3)
order([fast, slow], pos(15, 15))
run(3)
assert(fast.stride < 0.8 && fast.x > slow.x && fast.x - slow.x < 8)
run(6)
assert(!fast.order && !slow.order && fast.squad === slow.squad)
init(() => 0.8)
const party = encounter()
run(1.5)
assert(game.events.some((e) => e.type === 'contact' && party.includes(e.obj) && e.detail.ally))
assert(game.events.some((e) => e.type === 'shot' && party.includes(e.obj)))
assert(party.every((u) => !u.order))
console.log(
  'Squad checks passed for both teams: contacts, guard, return, priorities, cover, withdrawal, pilot, pace, queues, scout and support.',
)
