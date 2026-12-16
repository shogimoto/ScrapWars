import assert from 'node:assert/strict'
import { game, init, order, pos, step, spawn } from './sim.js'
import { breakTogether, clearBreaks, updateBreaks } from './idle.js'
const team = () => game.units.filter((u) => u.team === 1)
init()
clearBreaks(0)
const bots = team()
const fixed = bots.map((u) => pos(u.x, u.z))
updateBreaks(2)
assert.ok(bots.every((u) => !u.rest))
updateBreaks(3)
assert.deepEqual([...new Set(bots.map((u) => u.rest?.kind))].sort(), ['football', 'nap', 'oil', 'prank'])
assert.equal(game.time, 0)
updateBreaks(5)
assert.deepEqual(
  bots.map((u) => pos(u.x, u.z)),
  fixed,
)
assert.ok(bots.every((u) => !u.order))
const [a, b] = bots.find((u) => u.rest.kind === 'football').rest.players
order([a], pos(-30, 4))
updateBreaks(5.01)
assert(!a.rest && !b.rest)
assert(a.order)
step(0.05)
assert(a.move)
const [joker, victim] = bots.find((u) => u.rest?.kind === 'prank').rest.players
victim.alertUntil = 10
updateBreaks(5.1)
assert(!joker.rest && !victim.rest)
for (const bot of bots) if (bot.rest) bot.hp = 0
updateBreaks(5.2)
assert(bots.every((u) => !u.rest))
clearBreaks(6)
init()
assert(
  !breakTogether(
    game.units.filter((u) => u.t >= 3),
    6,
  ),
)
const [x, y, z] = team()
assert(breakTogether([x], 6))
assert(['oil', 'nap'].includes(x.rest.kind))
clearBreaks(7)
assert(breakTogether([x, z], 7))
assert([x, z].every((u) => u.rest.players.length === 1)) // y blocks the lane
clearBreaks(8)
spawn(2, 0, x.x - 2, x.z)
assert(!breakTogether([x, y], 8))
clearBreaks(10)
init()
let seen = new Set()
for (let i = 0; i < 2200; i++) {
  updateBreaks(10 + i * 0.05)
  for (const u of game.units)
    if (u.rest) {
      seen.add(u.rest.kind)
      for (const v of u.rest.players) {
        assert.equal(u.team, v.team)
        assert.equal(v.rest, u.rest)
      }
    }
}
assert.equal(seen.size, 4)
console.log('Idle animation checks passed')
