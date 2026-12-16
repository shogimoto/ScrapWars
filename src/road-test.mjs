import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

if (!process.argv[2]) {
  for (const name of ['rust', 'frostwerk', 'delta', 'vulkan'])
    execFileSync(process.execPath, [fileURLToPath(import.meta.url), name], { stdio: 'inherit' })
  process.exit(0)
}

const map = (process.env.SCRAP_MAP = process.argv[2])
const { W, H, wet, game, bridges, surfaceAt, river, riverEnd } = await import('./sim.js')
const { roads } = await import('./terrain.js')
const { channels, title } = await import('./maps.js')
const { paintRoads, roadResolution: res } = await import('./road-texture.js')
const prefix = { rust: '', frostwerk: 'winter-', delta: 'delta-', vulkan: 'vulkan-' }[map]
const { roadLayer } = JSON.parse(
  readFileSync(new URL('./blender/' + prefix + 'layout.json', import.meta.url)),
)
assert.equal(roadLayer.width, 2 * W * roadLayer.resolution)
assert.equal(roadLayer.height, 2 * H * roadLayer.resolution)
const stride = 2 * W * res,
  height = 2 * H * res
const pixels = new Uint8ClampedArray(stride * height * 4)
const offset = (x, z) => 4 * (Math.floor((z + H) * res) * stride + Math.floor((x + W) * res))
const alpha = (x, z) => pixels[offset(x, z) + 3]
const digest = () => createHash('sha256').update(pixels).digest('hex')
const paths = JSON.stringify(roads),
  revision = game.terrainRevision
const measure = performance.now()
paintRoads(pixels)
const duration = Math.round(performance.now() - measure)
const hash = digest()
assert.throws(() => paintRoads(new Uint8ClampedArray(128)), RangeError)
// Deterministic on repeated generation, independent of previous buffer contents.
pixels.fill(255)
paintRoads(pixels)
assert.equal(hash, digest())
assert.equal(paths, JSON.stringify(roads))
assert.equal(revision, game.terrainRevision)
for (const j of [0, height - 1])
  for (let i = 0; i < stride; i++) assert.equal(pixels[4 * (j * stride + i) + 3], 0)
let checked = 0,
  painted = 0
for (let j = 0; j < height; j++) {
  const z = (j + 0.5) / res - H
  for (const s of channels) {
    if (z * s < riverEnd) continue
    for (
      let i = Math.floor((river(z, s) + W - 3.65) * res);
      i <= Math.floor((river(z, s) + W + 3.65) * res);
      i++
    )
      assert.equal(pixels[4 * (j * stride + i) + 3], 0, 'Paint crosses water or lava')
  }
}
for (const { points, width } of roads) {
  let samples = 0
  for (let n = 4; n < points.length - 4; n++) {
    const [x, z] = points[n]
    if (channels.some((s) => wet(x, z, s, 0.3))) continue
    assert(alpha(x, z) > 178, 'Missing road at ' + x + ' / ' + z)
    samples++
    const [a, b] = points[n - 1]
    const len = Math.hypot(x - a, z - b)
    const shades = new Set()
    for (let k = -8; k <= 8; k++) {
      const d = (k * width) / (10 * len)
      shades.add(pixels[offset(x + (z - b) * d, z - (x - a) * d) + 1])
    }
    assert(shades.size >= 5, 'Texture has lost surface detail')
  }
  assert(samples > 8)
  checked += samples
}
for (const b of bridges) assert.equal(alpha(b.x, b.z), 0)
let covered = 0
for (let z = -H + 1; z < H; z++)
  for (let x = -W + 1; x < W; x++) {
    if (alpha(x, z) > 140) painted++
    if (surfaceAt(x, z) === 'road') {
      if (alpha(x, z) > 60) covered++
    }
  }
assert(covered > 0.85 * painted && covered > 1500)
console.log(
  title,
  checked,
  'centre points,',
  painted,
  'painted cells,',
  covered,
  'on roads, channels clear, repeatable,',
  duration,
  'ms',
)
