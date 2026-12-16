import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
const path = (p) => new URL('./blender/' + p, import.meta.url)
for (const id of ['rust', 'frostwerk', 'delta', 'vulkan']) {
  const volcanic = id === 'vulkan',
    frost = id === 'frostwerk',
    jungle = id === 'delta'
  const data = JSON.parse(
    readFileSync(
      path(
        volcanic
          ? 'vulkan-assets.json'
          : jungle
            ? 'delta-assets.json'
            : frost
              ? 'winter-assets.json'
              : 'assets.json',
      ),
      'utf8',
    ),
  )
  const layout = JSON.parse(
    readFileSync(path((volcanic ? 'vulkan-' : jungle ? 'delta-' : frost ? 'winter-' : '') + 'layout.json')),
  )
  assert.equal(layout.crates.length, 10)
  assert.deepEqual(data.wetlands, layout.wetlands)
  assert.equal(!!data.wetlands.length, jungle)
  for (const [key, x, z, size, a] of data.wetlands) {
    assert(data.shapes[key])
    assert([x, z, size, a].every(Number.isFinite) && size > 0)
  }
  for (const b of layout.buildings) if (b.kind !== 'hq') assert(data.shapes['rank-' + b.level])
  const wanted = [
    ...[0, 1, 2].flatMap((t) =>
      ['foot', 'trunk', 'head', 'eyes', 'arm', 'tool', 'aerial'].map((k) => 'bot' + t + '.' + k),
    ),
    'radar',
    'scanner',
    'workshop',
    'vehicle3',
    'vehicle4',
    'vehicle5',
    'vehicle6',
    'vehicle7',
    'vehicle8',
    'vehicle9',
    'vehicle10',
    'plinth9',
    'plinth10',
    'base-true',
    'base-false',
    'axle-true',
    'axle-false',
    'lid',
    'rim',
    'vehicle-aerial',
    'rest-star',
    'rest-sleep',
    'rest-football',
    'rest-oil',
    'hq',
    'car',
    'bot',
    'flag',
    'btrue',
    'bfalse',
    'smoke',
    'supply-case',
    'supply-ring',
    'pulse-orb',
    'cargo-1',
    'cargo-2',
    'cargo-3',
    'gantry',
    'carriage',
    'welder',
    'beacons',
    'hq-ruin',
    'rank-1',
    'rank-2',
    'rank-3',
    'rank-4',
    'rank-5',
    'pulse',
    'burst',
    'spark',
    'shard',
    'plume',
    'chip',
    'dust',
    'drop',
    'wave',
    'shock',
    'scorch',
    'cinder',
    ...(jungle
      ? ['water-lily', 'heliconia', 'lily-pad', 'reed', 'fern']
      : volcanic
        ? ['magma', 'lava-dome', 'ash']
        : frost
          ? ['snowflake']
          : []),
    ...(jungle ? ['kapok', 'palm', 'stump'] : [frost ? 'pine' : 'cactus']),
    'scrap',
    'fence',
    'wall',
    'rock-pile',
    'metal-pile',
    ...layout.rocks.map((r) => r.mesh),
  ]
  const world = [
    'Sand',
    'Fluss',
    'Ufer',
    'Horizont',
    ...(volcanic ? ['Vulkane'] : []),
    volcanic
      ? 'Basaltsplitter'
      : jungle
        ? 'Farne und Kies'
        : frost
          ? 'Eiskristalle und Kies'
          : 'Agaven und Kies',
  ]
  assert.deepEqual(Object.keys(data.shapes).sort(), [...wanted, ...world].sort())
  assert.deepEqual(
    readFileSync(path(volcanic ? 'basalt.jpg' : jungle ? 'jungle.jpg' : frost ? 'snow.jpg' : 'sand.jpg')),
    Buffer.from(data.sand, 'base64'),
  )
  assert.equal(data.teams.length, 3)
  assert.equal(data.colors.length < 256, true)
  assert(data.colors[data.flagStripe])
  for (const color of [...data.colors, ...data.teams.flat()]) assert.match(color, /^[a-f0-9]{6}$/i)
  const binary = gunzipSync(Buffer.from(data.binary, 'base64'))
  let cursor = 0,
    total = 0
  for (const [name, [start, n, triangles, scale, land]] of Object.entries(data.shapes)) {
    assert.equal(!!land, world.includes(name), name)
    assert.equal(start, cursor, name)
    assert(n > 0 && triangles > 0 && scale > 0)
    const base = start + Math.ceil((6 * n) / 4) * 4
    const Ix = n < 65536 ? Uint16Array : Uint32Array
    const index = new Ix(binary.buffer, binary.byteOffset + base, triangles * 3)
    for (const entry of index) assert(entry < n, name)
    const colors = base + index.byteLength
    for (let i = 0; i < triangles; i++) assert(binary[colors + i] < data.colors.length, name)
    cursor = Math.ceil((colors + triangles + n) / 4) * 4
    total += triangles
  }
  assert.equal(cursor, binary.length)
  console.log('Blender meshes OK:', Object.keys(data.shapes).length, 'groups,', total, 'triangles')
}
