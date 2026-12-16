import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
if (!process.argv[2]) {
  for (const map of ['rust', 'frostwerk', 'delta', 'vulkan']) {
    execFileSync(process.execPath, [fileURLToPath(import.meta.url), map], { stdio: 'inherit' })
  }
  process.exit(0)
}
process.env.SCRAP_MAP = process.argv[2]
const { game, step, spawn, init, order, eject, stop, free, dist, surfaceAt, rng, route } =
  await import('./sim.js')
const { title } = await import('./maps.js')
Math.random = rng(414)
const tick = (n) => {
  for (let i = 0; i < n; i++) step(0.05)
}
function empty() {
  init(() => 0.9)
  game.units = []
  return game.crates[0]
}
assert.equal(game.crates.length, 10)
for (const c of game.crates) {
  assert.equal(c.stock, 3)
  assert(free(c.x, c.z, 0) && free(c.x, c.z, 3))
  assert(!['lava', 'water', 'bridge'].includes(surfaceAt(c.x, c.z)))
  assert(game.crates.some((o) => o.x === -c.x && o.z === -c.z))
  for (const team of [1, 2]) {
    const path = route(
      game.units.find((u) => u.team === team),
      c,
    )
    assert(path.length && dist(path.at(-1), c) < 0.01)
  }
}
const squad = game.units.filter((u) => u.team === 1)
order(squad, game.crates[0])
assert.equal(squad.filter((u) => u.order?.kind === 'loot').length, 1)
tick(58)
assert.equal(game.crates[0].stock, 0)
assert.equal(game.events.filter((e) => e.type === 'pickup' && e.obj.team === 1).length, 1)
tick(69)
assert(
  game.events.some((e) => e.type === 'pickup' && e.obj.team === 2),
  'AI pickup',
)
if (process.argv[2] !== 'vulkan') {
  tick(50)
  assert(!game.eruptions)
}
for (const team of [1, 2]) {
  for (const role of [0, 1, 2]) {
    const c = empty()
    const u = spawn(team, role, c.x, c.z)
    const v = spawn(team, role, c.x + 1.6, c.z)
    stop(u)
    stop(v)
    tick(1)
    assert.equal(c.stock, 0)
    assert.equal(u.grenades, 3)
    assert.equal(v.grenades, 0)
    const car = spawn(0, 3, c.x + 2.25, c.z)
    order([u], car)
    tick(1)
    assert.equal(car.pilot?.grenades, 3)
    const pilot = eject(car)
    assert.equal(pilot.grenades, 3)
    assert.equal(car.team, 0)
  }
  const c = empty(),
    vehicle = spawn(team, 3, c.x, c.z)
  order([vehicle], c)
  tick(2)
  assert.equal(c.stock, 3)
  assert.equal(vehicle.grenades, 0)
}
const box = empty(),
  thrower = spawn(1, 0, box.x, box.z)
stop(thrower)
tick(1)
const target = spawn(2, 5, box.x - 4.9, box.z)
stop(target)
target.cd = 20
tick(5)
assert.equal(thrower.grenades, 2)
const p = game.lobs.find((p) => p.kind === 'grenade')
assert(p && p.source === thrower)
assert.equal(target.hp, target.max)
tick(8)
assert(p.y > p.startY)
tick(20)
assert(
  game.events.some((e) => e.type === 'damage' && e.detail.origin.kind === 'grenade' && e.info === target),
)
assert.equal(thrower.hp, thrower.max)
tick(133)
assert.equal(thrower.grenades, 0)
assert.equal(game.events.filter((e) => e.type === 'toss').length, 3)
assert.equal(game.events.filter((e) => e.type === 'blast' && e.detail.kind === 'grenade').length, 3)
init()
assert(game.crates.every((c) => c.stock === 3) && game.units.every((u) => !u.grenades))
console.log(
  title,
  'OK – 10 cases, direct order, AI, auto pickup, inventory, pilots, one-time supply, throwing and damage',
)
