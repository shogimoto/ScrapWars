import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
process.env.SCRAP_MAP = 'frostwerk'
const {
  game,
  init,
  step,
  spawn,
  order,
  pos,
  dist,
  bridges,
  buildings,
  flags,
  sectors,
  free,
  surfaceAt,
  props,
  route,
  change,
  validSite,
  blockers,
  rng,
  river,
  count,
} = await import('./sim.js')
const { frost, winter } = await import('./maps.js')
const { pace, surfaces } = await import('./terrain.js')
assert(frost)
const draw = rng(843)
Math.random = draw
const run = (sec) => {
  for (let i = 0; i < sec * 20; i++) {
    step(0.05)
    game.events.length = 0
  }
}
function isolate() {
  init(() => 0.91)
  game.units = []
}
init()
const data = JSON.parse(readFileSync(new URL('./blender/winter-layout.json', import.meta.url)))
assert.deepEqual(
  data.props,
  JSON.parse(JSON.stringify([...blockers.filter((p) => p.kind === 'wall'), ...props])),
)
assert.deepEqual(
  data.rocks,
  blockers.filter((p) => p.kind === 'rock'),
)
for (const [models, items] of [
  [data.bridges, bridges],
  [data.flags, flags],
  [data.buildings, buildings],
  [data.units, game.units],
]) {
  assert.equal(models.length, items.length)
  items.forEach((v, i) => {
    assert(v.x === models[i].x && v.z === models[i].z)
    assert.equal(v.kind, models[i].kind)
  })
}
assert.equal(sectors.length, 14)
assert.equal(count(1), 2)
assert.equal(count(2), 2)
assert.equal(flags.length, 12)
assert.equal(buildings.length, 10)
assert.equal(bridges.length, 3)
assert.equal(game.units.length, 30)
assert.equal(game.units.filter((u) => u.fixed).length, 6)
for (const v of [...sectors, ...buildings, ...game.units, ...blockers, ...props]) {
  assert(
    [...sectors, ...buildings, ...game.units, ...blockers, ...props].some(
      (p) => p.kind === v.kind && v.t === p.t && p.x === -v.x && p.z === -v.z,
    ),
  )
}
for (const [t, x, z] of winter.fleet) {
  assert(game.units.some((u) => u.t === t && u.x === x && u.z === z))
}
for (const f of flags) {
  assert(free(f.x, f.z))
  for (const team of [1, 2])
    for (const t of [0, 3, 5]) {
      const u = game.units.find((u) => u.team === team)
      const path = route({ ...u, t }, f)
      assert(path.length && dist(path.at(-1), f) < 0.1, 'flag ' + f.id)
    }
}
for (const p of game.units) assert(free(p.x, p.z, p.t))
assert.equal(surfaces.dune.name, 'Tiefschnee')
assert(pace('dune', 4) > pace('dune', 3))
assert.equal(surfaceAt(-69, 41), 'dune')
assert(!free(river(26), 26, 5))
assert(free(river(26), 26, 2))
for (const factory of buildings.filter((b) => b.kind === 'car')) {
  isolate()
  const s = factory.x < 0 ? 1 : 2
  const crew = spawn(s, 1, factory.sec.x, factory.sec.z)
  run(5)
  assert.equal(factory.team, s)
  change(factory, 9)
  assert(validSite(factory, factory.site))
  factory.progress = 0.9999
  run(0.25)
  assert(game.units.some((u) => u.t === 9 && u.fixed))
  assert.equal(factory.prod, 3)
}
for (const b of bridges) {
  isolate()
  const u = spawn(1, 5, b.x - 9, b.z)
  order([u], b)
  run(11)
  assert(!b.hp)
  assert(!free(b.x, b.z, 4))
  const path = route(u, pos(b.x + 9, b.z))
  assert(
    path.some((p) => Math.abs(p.z - b.z) > 40),
    'use next bridge',
  )
  const bot = spawn(1, 2, b.x - 6, b.z)
  order([bot], b)
  run(8)
  assert.equal(b.hp, b.max)
  assert.equal(surfaceAt(b.x, b.z), 'bridge')
}
for (const b of bridges)
  for (const d of [1, -1]) {
    isolate()
    const u = spawn(1, 6, b.x - 9 * d, b.z),
      goal = pos(b.x + 9 * d, b.z)
    order([u], goal)
    const tiles = new Set()
    for (let n = 0; n < 65; n++) {
      step(0.05)
      tiles.add(u.surface)
    }
    assert(tiles.has('bridge') && !tiles.has('water'))
    assert(dist(u, goal) < 0.25)
  }
// With no spans left, a vehicle waits on shore. Foot units can still wade.
function cut() {
  isolate()
  for (const b of bridges) b.hp = 0
  game.groundChanged = true
  run(0.1)
}
cut()
const car = spawn(1, 3, -23, 0)
const dest = pos(21, 0)
order([car], dest)
const robot = spawn(1, 1, 1, 26)
order([robot], pos(21, 26))
let waded = false
for (let n = 0; n < 100; n++) {
  step(0.05)
  if (robot.surface === 'water') waded = true
}
assert(waded && robot.x > 20)
assert(car.order.waitBridge && car.x === -23)
const mechanic = spawn(1, 2, -6.5, 0)
order([mechanic], bridges[1])
run(15)
assert(dist(car, dest) < 0.25)
cut()
spawn(2, 1, 11, 0)
// The robot first captures its nearby flag. The next AI cycle can assign the repair.
run(25)
assert(bridges[1].hp, 'AI should reconnect the banks')
init()
assert(bridges.every((b) => b.hp === b.max))
assert.equal(count(1), 2)
assert.equal(count(2), 2)
console.log(
  'Frostwerk OK: Blender and classic layout match, symmetry, spawns, terrain, routes to 12 flags, 4 depots, bridge crossings, detours, waiting vehicles, wading, player and AI repairs, restart',
)
