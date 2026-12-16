import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
process.env.SCRAP_MAP = 'delta'
const {
  game,
  step,
  spawn,
  order,
  pos,
  rng,
  bridges,
  blockers,
  stop,
  init,
  route,
  surfaceAt,
  dist,
  intercept,
  flags,
  bases,
  buildings,
  scenery,
  count,
  sectors,
  free,
  W,
  H,
  types,
  change,
  validSite,
} = await import('./sim.js')
const { jungle } = await import('./maps.js')
const { delta } = await import('./delta.js')
const { pace } = await import('./terrain.js')
const { joinSquad } = await import('./tactics.js')
assert(jungle)
Math.random = rng(21932)
const isolate = () => {
  init(() => 0.85)
  game.units = []
}
const run = (n) => {
  for (let i = 0; i < 20 * n; i++) step(0.05)
}
init()
const trees = blockers.filter((o) => o.kind === 'tree')
assert.equal(sectors.length, 15)
assert.equal(flags.length, 13)
assert.equal(count(1), 2)
assert.equal(count(2), 2)
assert.equal(buildings.filter((b) => b.kind === 'car').length, 5)
assert.equal(buildings.filter((b) => b.kind === 'bot').length, 4)
assert.equal(bridges.length, 4)
assert.equal(trees.length, 188)
assert(trees.every((p) => p.solid && !free(p.x, p.z, 0) && p.hp === p.max))
const models = JSON.parse(readFileSync(new URL('./blender/delta-layout.json', import.meta.url)))
for (const [sources, items] of [
  [models.flags, flags],
  [models.buildings, buildings],
  [models.units, game.units],
  [models.bridges, bridges],
  [models.props, scenery.filter((p) => p.kind !== 'rock')],
  [models.rocks, scenery.filter((p) => p.kind === 'rock')],
]) {
  assert.equal(sources.length, items.length)
  items.forEach((v, i) => {
    const a = sources[i]
    assert(v.x === a.x && v.z === a.z && v.kind === a.kind && v.mesh === a.mesh)
  })
}
for (const t of trees) {
  assert(models.plants[t.mesh])
  assert(trees.some((p) => p.x === -t.x && p.z === -t.z && p.mesh === t.mesh && p.hp === t.hp))
}
assert(game.units.every((u) => free(u.x, u.z, u.t)))
for (const [t, x, z] of delta.fleet) assert(game.units.some((u) => u.t === t && u.x === x && u.z === z))
let marsh = 0
for (let x = -W; x <= W; x++)
  for (let z = -H; z <= H; z++)
    if (surfaceAt(x, z) === 'swamp') {
      marsh++
      assert.equal(surfaceAt(-x, -z), 'swamp')
    }
assert(marsh > 4500)
for (const f of flags) {
  assert(free(f.x, f.z, 3))
  for (const team of [1, 2])
    for (const t of [0, 3, 5]) {
      const u = game.units.find((u) => u.team === team)
      const path = route({ ...u, t }, f)
      assert(path.length && dist(path.at(-1), f) < 0.1, 'flag ' + f.id)
    }
}
for (const b of buildings.filter((b) => b.kind === 'car')) {
  isolate()
  spawn(1, 1, b.sec.x, b.sec.z)
  run(5)
  assert.equal(b.team, 1)
  change(b, 9)
  assert(validSite(b, b.site))
  b.progress = 0.9999
  run(0.25)
  assert(game.units.some((u) => u.t === 9 && u.fixed))
}
for (const b of bridges)
  for (const dir of [-1, 1]) {
    isolate()
    const u = spawn(1, 3, b.x - 10 * dir, b.z),
      dest = pos(b.x + 10 * dir, b.z)
    order([u], dest)
    assert(free(dest.x, dest.z))
    const tiles = new Set()
    for (let n = 0; n < 100; n++) {
      step(0.05)
      tiles.add(u.surface)
    }
    assert(tiles.has('bridge') && !tiles.has('water'))
    assert(dist(u, dest) < 0.25)
  }
for (const t of [0, 1, 2, 3, 4, 5, 6, 7, 8]) {
  isolate()
  const u = spawn(1, t, -49, -26)
  assert.equal(u.surface, 'swamp')
  const goal = pos(-46, -26)
  order([u], goal)
  step(0.05)
  const expected = t < 3 ? 0.6 : [3, 6, 7].includes(t) ? 0.32 : 0.72
  assert.equal(pace('swamp', t), expected)
  assert(Math.abs(u.walk - 0.05 * types[t][1] * 1.12 * expected) < 1e-6)
}
// The same two points result in a dry detour for wheels and a direct
// swamp crossing for tracks. Neither unit has to be piloted by hand.
for (const t of [3, 4]) {
  isolate()
  const v = spawn(1, t, -52.7, -23),
    dest = pos(-45.7, -33)
  order([v], dest)
  assert.equal(v.path.length > 1, t === 3)
  const terrain = new Set()
  for (let n = 0; n < 110; n++) {
    step(0.05)
    terrain.add(v.surface)
  }
  assert.equal(terrain.has('sand'), t === 3)
  assert(terrain.has('swamp') && dist(v, dest) < 0.25)
}
for (const s of [1, -1]) {
  const tree = trees.find((o) => o.x === -49 * s && o.z === -8 * s)
  for (const t of [0, 2, 4, 5, 8]) {
    isolate()
    const bot = spawn(s === 1 ? 1 : 2, t, -55 * s, -8 * s)
    const far = pos(-44 * s, -8 * s),
      start = pos(bot.x, bot.z)
    assert.equal(intercept(bot, far), tree)
    assert(route(bot, far).length > 1)
    order([bot], tree)
    order([bot], far, true)
    run(10)
    assert(!tree.hp && tree.stage === 3 && Number.isFinite(tree.fall.angle))
    assert(free(tree.x, tree.z) && surfaceAt(tree.x, tree.z) === 'road')
    assert.equal(intercept(start, far), far)
    assert.equal(route({ ...start, t }, far).length, 1)
    assert(dist(bot, far) < 0.25)
  }
  isolate()
  const bot = spawn(1, 0, -52 * s, -6 * s),
    buddy = spawn(1, 2, -54 * s, -4 * s),
    foe = spawn(2, 2, -45 * s, -6 * s)
  joinSquad([bot, buddy])
  stop(foe)
  run(1.2)
  assert.equal(bot.cover?.object, tree)
  assert.equal(intercept(foe, bot.cover.goal), tree)
}
isolate()
const palm = trees.find((o) => o.x === -39 && o.z === -6)
assert.equal(palm.mesh, 'palm')
const unit = spawn(1, 2, -44, -6)
order([unit], palm)
run(7)
assert.equal(palm.hp, 0)
assert(free(palm.x, palm.z))
init()
assert(trees.every((o) => o.hp === o.max && !o.stage && !o.fall && !free(o.x, o.z)))
console.log(
  'Smaragddelta OK: 188 trees, cover, both teams, palm and kapok felling, stump, queued moves, reset, ' +
    marsh +
    ' swamp cells, 9 movement profiles, detours, all flags, 5 depots, 4 bridges, Blender parity',
)
