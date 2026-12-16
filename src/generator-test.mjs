import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { parseCode, mapCode, generate, generatedShape, biomes, sizes, crossingsOptions } from './generator.js'

if (!process.argv[2]) {
  for (const bad of [
    'z1-wk0-1',
    'z1-dk1-123456',
    'z1-wm0--99999',
    'z2-sm3-111111',
    'z1-wg2-123456_',
    'constructor',
    null,
  ])
    assert.equal(parseCode(bad), null)
  const { readSave } = await import('./saves.js')
  let total = 0
  for (const biome of Object.keys(biomes))
    for (const size of Object.keys(sizes))
      for (const water of Object.keys(crossingsOptions)) {
        const id = mapCode({ biome, size, water, seed: total * 32931 })
        assert.equal(mapCode(parseCode(id)), id)
        const a = generate(id)
        assert.equal(JSON.stringify(a), JSON.stringify(generate(id)))
        assert.notDeepEqual(a.sectors, generate(mapCode({ ...a, seed: 999999 })).sectors)
        const raw = execFileSync(process.execPath, [fileURLToPath(import.meta.url), id], { encoding: 'utf8' })
        const result = readSave(raw)
        assert.equal(result.map, id)
        assert(result.owned >= 2)
        assert.deepEqual(
          result.state.mapState.map((t) => t.length),
          generatedShape(a),
        )
        total++
      }
  console.log(total, 'Kartentypen mit Wegen, Nachschub, Fabrikstufen und Spielstandwechsel geprüft.')
} else {
  const id = (process.env.SCRAP_MAP = process.argv[2])
  const { generated: m } = await import('./maps.js')
  const {
    W,
    H,
    sectors,
    buildings,
    scenery,
    flags,
    bridges,
    bases,
    facilities,
    free,
    dist,
    init,
    step,
    game,
    route,
    river,
    surfaceAt,
    order,
  } = await import('./sim.js')
  const { saveGame, restoreGame } = await import('./saves.js')
  const { rocks } = await import('./sim.js')
  assert.equal(W, m.w)
  assert.equal(H, m.h)
  assert.equal(bases.length, 2)
  assert.equal(sectors.filter((s) => s.team === 1).length, 2)
  assert.equal(bridges.length, m.water)
  assert.equal(facilities.length, 4)
  assert.equal(game.crates.length, 10)
  assert.equal(game.units.length, 12 + m.fleet.length * 2)
  assert.deepEqual(
    [sectors, buildings, facilities, bridges, scenery].map((t) => t.length),
    generatedShape(m).slice(0, 5),
  )
  assert.equal(rocks.length, m.hills.length * 2)
  for (const s of sectors) {
    const other = sectors.find((p) => p.x === -s.x && p.z === -s.z)
    assert(other)
    assert.equal(other.build?.kind, s.build?.kind)
    assert.equal(other.build?.level, s.build?.level)
    assert.equal(other.facility?.kind, s.facility?.kind)
    assert.equal(other.team, s.team ? 3 - s.team : 0)
  }
  for (const b of bridges) {
    assert.equal(river(b.z, b.s), b.x)
    for (let dx = -7; dx <= 7; dx++) assert(free(b.x + dx, b.z, 3), id + ' span')
    assert.equal(surfaceAt(b.x, b.z), 'bridge')
  }
  for (const b of buildings)
    for (const sign of [-1, 1]) {
      const x = b.x + sign * 1.3,
        z = b.z + sign * (b.kind === 'hq' ? 5 : 3.7)
      assert(free(x, z, 3), id + ' exit ' + x + '/' + z)
    }
  for (const u of game.units) assert(free(u.x, u.z, u.t))
  const origins = [
    { x: m.start[0], z: m.start[1], t: 3 },
    { x: -m.start[0], z: -m.start[1], t: 4 },
  ]
  // Cardinal flood from one team. Also exercise the live path finder between
  // opposing banks for both locomotion types.
  const reached = new Set(),
    queue = [m.start]
  while (queue.length) {
    const [x, z] = queue.pop(),
      index = z * (W * 2 + 1) + x
    if (reached.has(index) || !free(x, z, 3)) continue
    reached.add(index)
    queue.push([x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1])
  }
  for (const p of [...game.units, ...flags, ...game.crates, ...bridges]) {
    assert(
      reached.has(Math.round(p.z) * (W * 2 + 1) + Math.round(p.x)),
      id + ' unreachable ' + p.x + '/' + p.z,
    )
  }
  for (const [a, b] of [origins, origins.slice().reverse()]) assert(dist(route(a, b).at(-1), b) < 0.1)
  const player = game.units.filter((u) => u.team === 1)
  order(
    player,
    flags.find((f) => f.team === 0),
  )
  for (let i = 0; i < 120; i++) step(0.05)
  const ui = {
    view: { x: 1, z: 0, pitch: 0.6, yaw: 0, width: 96 },
    selection: player,
    groups: {},
    frameTime: 8,
    acc: 0,
    playing: true,
    slow: false,
  }
  const raw = saveGame(ui, 784)
  const time = game.time
  init()
  restoreGame(raw)
  assert.equal(game.time, time)
  step(0.05)
  assert(game.time > time)
  process.stdout.write(raw)
}
