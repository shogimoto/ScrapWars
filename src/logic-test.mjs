import {
  game,
  W,
  H,
  startX,
  startZ,
  riverEnd,
  pos,
  step,
  init,
  change,
  eject,
  order,
  flags,
  buildings,
  bridges,
  bases,
  free,
  dist,
  count,
  bonus,
  types,
  route,
  spawn,
} from './sim.js'
import assert from 'node:assert/strict'
function run(seconds) {
  for (let i = 0; i < seconds * 20; i++) {
    step(0.05)
    game.events.length = 0
  }
}
const own = () => game.units.filter((u) => u.team === 1)
init()
assert.deepEqual([2 * W, 2 * H], [240, 168])
assert.equal(flags.length, 11)
assert.equal(dist(bases[0], bases[1]), 177)
assert(game.units.every((u) => free(u.x, u.z)))
for (let bridge of bridges) assert(free(bridge.x, bridge.z))
order(own(), pos(startX, startZ + 9))
const slots = own().map((u) => u.order.p)
for (const a of slots) for (const b of slots) if (a !== b) assert(dist(a, b) >= 3.04)
init()
for (let team of [1, 2])
  assert.deepEqual(
    game.units
      .filter((u) => u.team === team)
      .map((u) => u.t)
      .sort(),
    [0, 0, 0, 0, 1, 2],
  )
assert.equal(count(0), 9)
assert.equal(buildings.filter((b) => b.kind === 'bot').length, 4)
assert.equal(buildings.filter((b) => b.kind === 'car').length, 3)
assert.equal(game.units.filter((u) => !u.team && !u.fixed).length, 12)
for (const f of flags) assert(free(f.x, f.z))
order(own(), flags[2])
order(own(), flags[1], true)
run(23)
assert.equal(count(1), 4)
assert.equal(flags[1].build.team, 1)
assert(bonus(1) > 13)
init()
const factory = buildings[1]
const { upgrade } = await import('./industry.js')
assert.equal(change(factory, 2), false)
assert(upgrade(factory))
run(22)
assert.equal(factory.level, 3)
let firstHeavy = own().filter((u) => u.t === 2).length
change(factory, 2)
run(33)
assert(own().filter((u) => u.t === 2).length > firstHeavy)
init()
let car = game.units.find((u) => !u.team)
order(own(), car)
run(5)
assert.equal(car.team, 1)
let pilot = eject(car)
assert.equal(car.team, 0)
assert.equal(pilot.team, 1)
init()
for (let t of [0, 1, 2]) {
  let bot = own().find((u) => u.t === t),
    car = game.units.find((u) => !u.team)
  order([bot], car)
  run(7)
  assert.equal(car.pilot.t, t)
  assert.equal(eject(car).t, t)
  init()
}
for (const b of bridges) {
  order(own(), b)
  run(23)
  assert.equal(b.hp, 0)
  // Only vehicles must go around the river. Robots can now wade across.
  const detour = route({ ...own()[0], t: 4 }, bases[1])
  assert(detour.length > 0)
  assert(detour.some((p) => b.s * p.z < riverEnd))
  order(own(), b)
  run(17)
  assert.equal(b.hp, b.max)
  init()
}
for (let t of [1, 2]) {
  init()
  let enemy = bases[2 - t]
  enemy.hp = 4
  spawn(t, 2, enemy.x, enemy.z + 5)
  run(2)
  assert.equal(game.winner, t)
}
init()
for (let i = 0; i < 72; i++) spawn(1, i % 6, startX - 6 + Math.random() * 12, startZ - 4 + Math.random() * 10)
const t0 = performance.now()
run(1)
console.log('unit tick ms', (performance.now() - t0) / 20)
console.log('OK')
