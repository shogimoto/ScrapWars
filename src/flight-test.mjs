import assert from 'node:assert/strict'
import {
  game,
  types,
  step,
  init,
  spawn,
  order,
  stop,
  pos,
  dist,
  blockers,
  bridges,
  surfaceAt,
  free,
  rng,
  river,
} from './sim.js'
import { physicsEncounter } from './drill.js'
function clear() {
  init(() => 0.88)
  game.units = []
}
function target(team, t, x, z = 16) {
  const u = spawn(team, t, x, z)
  stop(u)
  u.cd = 50
  return u
}
function run(t) {
  for (let i = 0; i < Math.round(20 * t); i++) step(0.05)
}
function fire(u, v) {
  order([u], v)
  step(0.05)
  const p = game.projectiles.find((p) => p.source === u)
  assert(p)
  assert.equal(p.age, 0)
  assert.equal(p.target, v)
  u.cd = 50
  return p
}
const events = (t) => game.events.filter((e) => e.type === t)
for (const team of [1, 2])
  for (let t = 0; t < 6; t++) {
    clear()
    const u = spawn(team, t, -6, 16),
      v = target(3 - team, 2, -6 + types[t][2] - 0.5)
    const p = fire(u, v),
      a = { ...p }
    assert.equal(v.hp, v.max)
    step(0.05)
    assert(p.x > a.x && p.vy < a.vy)
    assert(Math.abs(p.y - (a.y + a.vy * p.age - 11 * p.age ** 2)) < 1e-6)
    assert.equal(v.hp, v.max)
    run(0.8)
    assert.equal(game.projectiles.length, 0)
    assert.equal(v.hp, v.max - types[t][3])
    assert.equal(events('impact').length, 1)
    assert.equal(events('damage').length, 1)
    assert.equal(events('blast').length, t >= 4 ? 1 : 0)
  }
// Moving out of the way, losing the shooter and replacement contacts.
for (const extra of [true, false]) {
  clear()
  const a = spawn(1, 0, -6, 16),
    b = target(2, 1, 0.6)
  const other = extra ? target(2, 0, 4) : null
  fire(a, b)
  a.hp = 0
  order([b], pos(0.6, 25))
  run(0.75)
  assert.equal(b.hp, b.max)
  assert.equal(events('impact').length, 1)
  assert(events('impact')[0].info === other)
  if (other) assert.equal(other.hp, other.max - 9)
  else assert(Math.abs(events('impact')[0].obj.y) < 1e-6)
}
{
  clear()
  const a = spawn(1, 0, -6, 16),
    b = target(2, 1, 0.7),
    closer = target(2, 1, -2.6)
  fire(a, b)
  run(0.35)
  assert.equal(closer.hp, closer.max - 9)
  assert.equal(b.hp, b.max)
}
// An intact wall and a wall destroyed by this same impact both shield
// the robot behind them for that pulse. Only the next shot can get through.
for (const hp of [84, 1]) {
  clear()
  const wall = blockers.find((o) => o.x === -37 && o.z === -9)
  const a = spawn(1, 5, -45, -9),
    b = target(2, 0, -35, -9)
  wall.hp = hp
  fire(a, b)
  run(0.88)
  assert.equal(wall.hp, Math.max(0, hp - 52))
  assert.equal(b.hp, b.max)
  assert(events('impact')[0].info === wall)
  if (!wall.hp) {
    a.cd = 0
    run(0.92)
    assert(b.hp < b.max)
    assert.equal(surfaceAt(wall.x, wall.z), 'rubble')
  }
}
// Wave has a delay, a finite lifetime and a single contact per unit.
// A friendly unit and an unoccupied car remain intact.
function checkPulse(t, offset) {
  clear()
  const a = spawn(1, 5, -9, 16),
    b = target(2, 2, 1)
  const near = target(2, t, 0.11, 16 + offset),
    before = pos(near.x, near.z)
  const friend = target(1, 0, -0.8, 13.3),
    empty = spawn(0, 3, -4, 19)
  fire(a, b)
  for (let i = 0; i < 18 && !game.waves.length; i++) step(0.05)
  assert.equal(game.waves.length, 1)
  assert.equal(near.hp, near.max)
  const [wave] = game.waves
  run(0.05)
  assert(wave.distance > 0 && wave.distance < wave.radius)
  run(0.7)
  assert.equal(game.waves.length, 0)
  assert.equal(events('damage').filter((e) => e.info === near).length, 1)
  assert.equal(friend.hp, friend.max)
  assert.equal(empty.hp, empty.max)
  assert(free(near.x, near.z, near.t))
  return { loss: near.max - near.hp, push: dist(near, before) }
}
const close = checkPulse(0, 2.7),
  far = checkPulse(0, 4.1),
  heavy = checkPulse(5, 3.55)
assert(close.loss > far.loss && far.loss > 0)
assert(close.push > far.push && close.push > heavy.push && heavy.push > 0)
{
  clear()
  const a = spawn(1, 0, -6, 16),
    car = target(2, 3, 0),
    second = target(2, 3, 3.4)
  car.hp = second.hp = 1
  fire(a, car)
  run(1)
  assert.equal(events('boom').length, 2)
  assert.equal(game.waves.length, 0)
}
{
  clear()
  const b = bridges[0],
    a = spawn(1, 4, b.x - 8, b.z)
  fire(a, b)
  run(0.8)
  assert.equal(b.hp, b.max - types[4][3])
}
{
  clear()
  const x = river(-21, -1)
  const a = spawn(1, 4, x - 7, -21),
    v = target(2, 0, x, -21)
  fire(a, v)
  v.hp = 0
  run(0.95)
  assert(events('impact')[0].detail.water)
  assert.equal(events('blast')[0].obj.kind, 'water')
}
init(rng(24596))
physicsEncounter()
run(3.35)
assert(events('collapse').some((e) => e.obj.kind === 'wall'))
assert(events('impact').some((e) => !e.info))
assert(events('damage').some((e) => !e.detail.direct))
init()
assert(!game.waves.length && !game.events.length && !game.projectiles.length)
console.log(
  'Flight OK: delay, gravity, both sides, dodge, near contact, cover, push, splash, chains, bridge, water, reset',
)
