import assert from 'node:assert/strict'
import { init, step, game, spawn, order, pos, stop, intercept, dist, types, free, surfaceAt } from './sim.js'
import { joinSquad } from './tactics.js'
import { shelterEncounter } from './drill.js'
function run(seconds) {
  for (let i = 0; i < Math.round(seconds * 20); i++) step(0.05)
}
function scene(rock = false, team = 1, t = 0) {
  init(() => 0.8)
  game.units = []
  const x = rock ? -43.47 : -38.9,
    z = rock ? -50.07 : -16.3
  const bot = spawn(team, t, x, z),
    buddy = spawn(team, 2, x - (rock ? 2 : 1.1), z - 3.6)
  const foe = spawn(3 - team, 2, x + (rock ? 7.5 : 7.3), z - 0.6)
  joinSquad([bot, buddy])
  stop(foe)
  return { bot, buddy, foe }
}
// Both teams, all three chassis. Visibility must actually change,
// and the ally must hit the opponent during the manoeuvre.
for (const team of [1, 2])
  for (const rock of [false, true])
    for (const t of [0, 1, 2]) {
      const { bot, buddy, foe } = scene(rock, team, t)
      const origin = pos(bot.x, bot.z)
      step(0.05)
      assert.equal(bot.hp, types[t][0])
      run(0.2)
      assert.equal(bot.hp, types[t][0] - 18)
      assert(!bot.cover)
      run(0.2)
      assert(bot.cover && bot.move)
      assert.equal(bot.cover.object.kind, rock ? 'rock' : 'wall')
      assert.equal(bot.cover.partner, buddy)
      assert.equal(buddy.protects, bot)
      assert.equal(buddy.contact, foe)
      for (let i = 0; i < 38 && !bot.cover?.arrived; i++) {
        step(0.05)
        assert(free(bot.x, bot.z))
        assert.notEqual(bot.surface, 'water')
      }
      assert(bot.cover?.arrived)
      assert.equal(intercept(foe, bot), bot.cover.object)
      const remaining = bot.hp
      run(0.6)
      assert.equal(bot.hp, remaining)
      assert(game.events.some((e) => e.type === 'shot' && e.obj === buddy && e.info === foe))
      foe.hp = 0
      run(2.4)
      assert(!bot.cover && !buddy.protects)
      assert(dist(bot, origin) < 0.5)
    }
// A participating robot can change places with the one it has just protected.
init(() => 0.8)
const [a, b] = shelterEncounter(false)
run(0.7)
assert.equal(b.protects, a)
run(2.85)
assert.equal(a.protects, b)
assert.equal(b.cover.partner, a)
// Player instructions are never lost.
for (const mode of ['stop', 'move', 'push', 'attack']) {
  const { bot, buddy, foe } = scene()
  const dest = pos(-50, -16)
  if (mode === 'push' || mode === 'attack') {
    if (mode === 'push') order([bot], dest, false, 'push')
    else order([bot], foe)
    order([bot], pos(-49, -21), true)
  }
  run(0.4)
  assert(bot.cover)
  if (mode === 'stop') {
    stop(bot)
    const p = pos(bot.x, bot.z)
    run(0.65)
    assert(bot.hold && !bot.cover && !buddy.protects)
    assert(dist(bot, p) < 0.01)
  } else if (mode === 'move') {
    order([bot], dest)
    run(0.8)
    assert(bot.x < -41 && !bot.cover && !buddy.protects)
  } else {
    assert.equal(bot.order.kind, mode)
    assert.equal(bot.queue.length, 1)
    foe.hp = 0
    run(6.5)
    assert(!bot.order && !bot.cover && !bot.queue.length)
    assert(dist(bot, pos(-49, -21)) < 0.5)
  }
}
// Collapsing the actual obstacle must remove the protection immediately.
{
  const { bot, buddy, foe } = scene()
  run(0.95)
  const wall = bot.cover.object
  wall.hp = 1
  const breaker = spawn(2, 5, -32, -13)
  order([breaker], wall)
  run(0.48)
  assert(!wall.hp && surfaceAt(wall.x, wall.z) === 'rubble')
  assert.notEqual(bot.cover?.object, wall)
  assert.notEqual(intercept(foe, bot), wall)
}
// A change of angle and the loss of the support unit each invalidate stale assignments.
{
  const { bot, buddy, foe } = scene()
  run(0.95)
  const c = bot.cover
  buddy.hp = 0
  run(0.2)
  assert(!bot.cover?.partner)
  Object.assign(foe, pos(-42, -15))
  run(0.2)
  assert.notEqual(bot.cover, c)
}
// No cover in the open, no movement on X, no driver abandoning a vehicle.
for (const mode of ['empty', 'hold', 'vehicle']) {
  const { bot, foe } = scene(false, 1, mode === 'vehicle' ? 4 : 0)
  if (mode === 'empty') {
    Object.assign(bot, pos(0, 15))
    Object.assign(foe, pos(6, 15))
  }
  if (mode === 'hold') stop(bot)
  run(0.7)
  assert(bot.hp < bot.max && !bot.cover)
  if (mode === 'vehicle') assert(bot.pilot)
}
console.log(
  'Cover OK: both teams, all robots, rocks, barricades, support, role reversal, lost cover, orders and open ground',
)
