import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
process.env.SCRAP_MAP = 'vulkan'
const {
  game,
  step,
  spawn,
  init,
  stop,
  order,
  free,
  dist,
  intercept,
  river,
  surfaceAt,
  bridges,
  flags,
  sectors,
  buildings,
  route,
  rng,
} = await import('./sim.js')
const { vents, cones } = await import('./caldera.js')
const { volcanic, title } = await import('./maps.js')
Math.random = rng(311)
assert(volcanic)
assert.equal(title, 'Feuerschlund')
assert.equal(sectors.length, 15)
assert.equal(buildings.length, 11)
assert.equal(flags.length, 13)
assert.equal(bridges.length, 4)
assert.equal(vents.length, 4)
const data = JSON.parse(readFileSync(new URL('./blender/vulkan-layout.json', import.meta.url)))
assert.deepEqual(data.cones, cones())
for (const [models, items] of [
  [data.bridges, bridges],
  [data.flags, flags],
  [data.buildings, buildings],
  [data.units, game.units],
  [data.vents, vents],
]) {
  assert.equal(items.length, models.length)
  items.forEach((v, i) => {
    for (const key of ['x', 'z', 'kind']) assert.equal(models[i][key], v[key])
  })
}
for (const v of vents) {
  assert(!free(v.x, v.z, 3) && !free(v.x, v.z, 0))
  assert.equal(intercept({ x: v.x - v.r * 1.6, z: v.z }, { x: v.x + v.r * 1.6, z: v.z }), v)
}
function routes() {
  for (const t of [0, 3, 5])
    for (const team of [1, 2]) {
      const a = game.units.find((u) => u.team === team)
      for (const f of flags) {
        assert(free(f.x, f.z, t))
        const path = route({ ...a, t }, f)
        assert(path.length && dist(path.at(-1), f) < 0.1, 'flag ' + f.id)
      }
    }
}
function advance(ticks) {
  for (let i = 0; i < ticks; i++) step(0.05)
}
routes()
for (const x of game.units) assert(free(x.x, x.z, x.t))
for (const b of bridges) assert.equal(surfaceAt(b.x, b.z), 'bridge')
for (const s of [-1, 1])
  for (const z of [-8, 11, 26, 55, 78]) {
    const x = river(z * s, s)
    assert.equal(x, -river(-z * s, -s))
    assert.equal(surfaceAt(x, z * s), 'lava')
    for (const t of [0, 1, 2, 3, 4, 5, 6, 7, 8]) assert(!free(x, z * s, t))
  }
for (const b of bridges) b.hp = 0
game.groundChanged = true
advance(1)
for (const b of bridges) assert(!free(b.x, b.z, 0))
routes()
init()
game.units = []
const one = bridges[1],
  bot = spawn(1, 0, one.x - 6, one.z)
one.hp = 0
game.groundChanged = true
advance(1)
order([bot], one)
advance(149)
assert.equal(one.hp, one.max)
assert.equal(surfaceAt(one.x, one.z), 'bridge')
init()
game.units = []
advance(129)
assert.equal(game.lobs.length, 0)
advance(1)
const rocks = game.lobs.filter((p) => p.kind === 'magma')
assert.equal(rocks.length, 6)
for (const p of rocks) {
  assert.equal(p.team, 0)
  assert(free(p.to.x, p.to.z))
  assert(rocks.some((q) => q.to.x === -p.to.x && q.to.z === -p.to.z))
}
const actors = rocks.filter((p) => p.at === game.time).map((p, i) => spawn(i + 1, 2, p.to.x, p.to.z))
actors.forEach(stop)
advance(25)
assert(rocks[0].y > rocks[0].startY)
assert(actors.every((u) => u.hp === u.max))
advance(48)
assert.equal(game.lobs.length, 0)
assert(actors.every((u) => u.hp > 0 && u.hp < u.max))
assert.equal(game.events.filter((e) => e.type === 'blast' && e.detail.kind === 'magma').length, 6)
advance(150)
assert(game.lobs.every((p) => p.source.index === 1))
assert.equal(game.eruptions, 2)
assert.equal(game.winner, 0)
init()
assert(!game.eruptions && !game.lobs.length && vents.every((p) => p.eruptedAt < 0))
console.log(
  'Feuerschlund OK – 4 vents, 2 streams, 4 bridges, 13 flags, detours and repairs, warnings, both teams, reset, Blender scene',
)
