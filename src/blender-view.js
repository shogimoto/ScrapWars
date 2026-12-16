import * as T from 'three'
import volcano from './blender/vulkan-assets.json'
import { volcanic, jungle, frost, title, mission, generated } from './maps.js'
import desert from './blender/assets.json'
import winter from './blender/winter-assets.json'
import delta from './blender/delta-assets.json'
const data = volcanic ? volcano : jungle ? delta : frost ? winter : desert

// The order of the colours and the binary layout are written by studio.py.
// Only the first use of Blender mode inflates the geometry or decodes the atlas.
async function unpack() {
  const raw = atob(data.binary)
  const bytes = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Response(stream).arrayBuffer()
}
function identify(key) {
  let m = /^bot-(\d)-(\d)([a-z]+)$/.exec(key)
  if (m) return ['bot' + m[1] + '.' + m[3], +m[2]]
  m = /^(vehicle(?:[3-9]|10)|hq-ruin|hq|bot|car|radar|workshop|scanner|f|lid)([012])(?:free)?$/.exec(key)
  if (m) return [m[1] === 'f' ? 'flag' : m[1], +m[2]]
  return [key.replace(/^(rest-star|rest-sleep)\d+$/, '$1'), 1]
}
export async function buildBlenderView() {
  const image = new Image()
  image.src = 'data:image/jpeg;base64,' + data.sand
  const [buffer] = await Promise.all([unpack(), image.decode()])
  const map = new T.Texture(image)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  map.needsUpdate = true
  const ground = new T.MeshStandardMaterial({ map, roughness: 1 })
  const lacquer = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.48,
    metalness: 0.105,
    flatShading: true,
  })
  const clay = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.96,
    flatShading: true,
    side: T.DoubleSide,
  })
  const water = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.37, flatShading: true })
  const cache = new Map()
  function get(key) {
    const [name, team] = identify(key)
    const id = name + ':' + team
    if (cache.has(id)) return cache.get(id)
    if (!data.shapes[name]) throw new Error('Blender mesh missing: ' + key)
    const [offset, n, triangles, scale, world, shadow] = data.shapes[name]
    const positions = new Int16Array(buffer, offset, 3 * n)
    const indexStart = offset + Math.ceil((6 * n) / 4) * 4
    const Index = n < 65536 ? Uint16Array : Uint32Array
    const index = new Index(buffer, indexStart, triangles * 3)
    const paint = new Uint8Array(buffer, indexStart + index.byteLength, triangles)
    const ao = new Uint8Array(buffer, paint.byteOffset + triangles, n)
    const colors = data.colors.map((h) => new T.Color('#' + h))
    const tint = data.teams[team === 0 ? 2 : team - 1]
    for (let i = 0; i < 3; i++) colors[i].set('#' + tint[i])
    if (name === 'flag' && team === 0) {
      colors[0].set('#fff8d8')
      colors[data.flagStripe].set('#304055')
    }
    const geo = new T.BufferGeometry()
    geo.name = 'Blender / ' + id
    const sand = name === 'Sand'
    const pos = new Float32Array(index.length * 3)
    const attr = new Float32Array(index.length * (sand ? 2 : 3))
    for (let i = 0; i < index.length; i++) {
      const v = index[i],
        a = i * 3,
        b = v * 3
      const x = (pos[a] = positions[b] / scale)
      pos[a + 1] = positions[b + 1] / scale
      const z = (pos[a + 2] = positions[b + 2] / scale)
      if (sand) {
        attr[i * 2] = x / 288 + 0.5
        attr[i * 2 + 1] = 0.5 - z / 216
      } else {
        const color = colors[paint[Math.floor(i / 3)]],
          shade = ao[v] / 255
        attr[a] = color.r * shade
        attr[a + 1] = color.g * shade
        attr[a + 2] = color.b * shade
      }
    }
    geo.setAttribute('position', new T.BufferAttribute(pos, 3))
    geo.setAttribute(sand ? 'uv' : 'color', new T.BufferAttribute(attr, sand ? 2 : 3))
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
    const result = {
      geometry: geo,
      material: sand
        ? ground
        : name === 'Fluss'
          ? water
          : world ||
              ['kapok', 'stump', 'palm', 'reed', 'water-lily', 'lily-pad', 'fern', 'heliconia'].includes(name)
            ? clay
            : lacquer,
      castShadow: shadow,
      receiveShadow: true,
    }
    cache.set(id, result)
    return result
  }
  const world = new T.Group()
  world.name = title + ' • Blender'
  for (const [name, meta] of Object.entries(data.shapes))
    // The Rust Valley terrain mesh encodes the free map. Campaign maps
    // keep their own ground, roads and waterways in both graphics modes.
    if (meta[4] && !mission && !generated) {
      const shape = get(name)
      const o = new T.Mesh(shape.geometry, shape.material)
      o.name = name
      o.castShadow = shape.castShadow
      o.receiveShadow = true
      world.add(o)
    }
  return { world, get, wetlands: generated ? [] : data.wetlands }
}
