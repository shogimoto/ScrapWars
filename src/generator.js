// Versioned, self-contained map codes. Never use the gameplay random stream:
// a preview, a fresh match and a saved match must reconstruct the same anchors.
export const biomes = { w: 'Wüste', s: 'Schnee', d: 'Dschungel' }
export const sizes = {
  k: { label: 'Klein', w: 92, h: 64, extra: 0 },
  m: { label: 'Mittel', w: 120, h: 84, extra: 1 },
  g: { label: 'Groß', w: 144, h: 100, extra: 3 },
}
export const crossingsOptions = { 0: 'Trocken', 2: '2 Brücken', 3: '3 Brücken' }
export function parseCode(id) {
  const match = typeof id === 'string' && /^z1-([wsd])([kmg])([023])-([0-9]{6})$/.exec(id)
  return match ? { biome: match[1], size: match[2], water: Number(match[3]), seed: match[4] } : null
}
export function mapCode({ biome, size, water, seed }) {
  return 'z1-' + biome + size + water + '-' + String(seed).padStart(6, '0')
}
export function sequence(seed) {
  let x = seed | 0
  return () => {
    x = (x + 0x6d2b79f5) | 0
    let r = Math.imul(x ^ (x >>> 15), 1 | x)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}
// Radii are taken from the first twelve pairs in the matching Blender exports.
const sizesOfRock = {
  w: [6, 3.5, 2.1, 4, 6, 3.6, 2.7, 2.2, 6, 3.4, 2.6, 5.2].map((n) => n * 1.12),
  s: [6.6, 3.8, 2.7, 5.5, 3.7, 2.3, 6.2, 4.1, 2.4, 5.7, 3.3, 2.7],
  d: [6.3, 3.8, 2.1, 4.5, 3, 4.7, 2.7, 6.4, 3.1, 5.1, 2.8, 3.5],
}
const square = (a, b) => a * a + b * b
const distance = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1])
function segmentDistance([x, z], [a, b], [c, d]) {
  const u = c - a,
    v = d - b
  const t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / (square(u, v) || 1)))
  return Math.hypot(x - a - u * t, z - b - v * t)
}

// Plan the west side, then rotate it half a turn. In particular every bridge
// has a road arriving from both banks at the exact same world coordinates.
export function generate(id) {
  const opts = parseCode(id)
  if (!opts) throw Error('Ungültiger Kartencode')
  // Bounded attempts also handle unusually crowded small maps.
  for (let attempt = 0; attempt < 32; attempt++) {
    const m = place(id, opts, attempt)
    if (m) return m
  }
  throw Error('Kein freier Bauplatz')
}
function place(id, opts, attempt) {
  const { biome, size, water, seed } = opts
  const { w, h, extra } = sizes[size]
  const rand = sequence(Number(seed) + w * 1000000 + water * 971 + Math.imul(attempt, 0x4589fe1))
  const range = (a, b) => a + rand() * (b - a)
  const roll = (a, b) => Math.floor(range(a, b + 1))
  const pick = (arr) => arr[roll(0, arr.length - 1)]
  const sign = () => (rand() < 0.5 ? -1 : 1)
  const span = Math.round(h * range(water === 2 ? 0.35 : 0.51, water === 2 ? 0.62 : 0.77))
  const bend = sign() * range(2.4, Math.min(span * 0.135, 6.3))
  const lean = sign() * range(0.013, 0.052)
  const river = (z) => (water ? lean * z + bend * Math.sin((z * Math.PI) / span) ** 3 : 0)
  const lanes = water === 2 ? [-span, span] : [-span, 0, span]
  const bridges = water ? lanes.map((z) => [1, z]) : []
  const posts = lanes.map((z) => [river(z) - 14, z])
  const sites = [],
    facilities = [],
    levels = [],
    obstacles = [],
    claimed = []
  const hold = (x, z, r) => claimed.push([x, z, r])
  const clear = (x, z, r) =>
    x < -r - 1 &&
    x > -w + r + 1 &&
    Math.abs(z) < h - r - 1 &&
    (!water || x < river(z) - 5 - r * 1.15) &&
    !claimed.some(([u, v, k]) => square(x - u, z - v) < (r + k) ** 2)
  for (const [x, z] of posts) hold(x, z, 5)
  const hq = [-w + roll(11, 15), roll(-Math.floor(0.4 * h), Math.floor(0.4 * h))]
  const start = [Math.round(-w * range(0.58, 0.65)), Math.round(hq[1] * 0.73) + roll(-5, 5)]
  hold(...start, 9)
  function site(x, z, kind, owned = 0, level = 0, dir = -1) {
    const special = kind === 'radar' || kind === 'workshop'
    const fx = x + (kind === 'hq' ? 0 : dir * 9)
    if (special) facilities.push([sites.length, kind, fx, z])
    sites.push([x, z, special ? '' : kind, fx, z, owned])
    levels.push(level)
    hold(x, z, kind === 'hq' ? 9 : 5.6)
    hold(fx, z, 7)
    obstacles.push([fx, z, kind === 'hq' ? 7.2 : 5.85])
  }
  site(...hq, 'hq', 1)
  const side = sign()
  site(start[0] + roll(4, 8), start[1] + side * roll(17, 21), 'bot', 1, 2)
  // Score multiple positions, favouring a mix of rear and contested sites.
  // The owned robot plant is always close to the squad, the first car plant
  // is on the other flank. Keep a berth on both sides of each factory door.
  const kinds = ['car', 'workshop', 'radar', 'bot', ...['car', 'bot', 'car'].slice(0, extra)]
  if (rand() < 0.5) [kinds[1], kinds[2]] = [kinds[2], kinds[1]]
  for (const [index, kind] of kinds.entries()) {
    let best = null,
      score = -Infinity
    const aim =
      index === 0
        ? [start[0] + range(-10, 16), start[1] - side * range(21, 36)]
        : [index === 1 ? -20 : -range(17, w - 20), range(-0.8 * h, 0.8 * h)]
    for (let n = 0; n < 200; n++) {
      const x = roll(-w + 11, -14),
        z = roll(-h + 10, h - 10)
      const dir = sign()
      if (!clear(x, z, 6) || !clear(x + dir * 9, z, 7)) continue
      const sep = Math.min(...sites.map((p) => distance(p, [x, z])))
      const value = Math.min(sep, w * 0.43) - distance(aim, [x, z]) * (index === 0 ? 1.42 : 0.32) + rand() * 3
      if (value > score) {
        best = [x, z, dir]
        score = value
      }
    }
    if (!best) return null
    const [x, z, dir] = best
    site(x, z, kind, 0, kind === 'bot' ? 4 : kind === 'car' ? (index === 0 ? 2 : pick([3, 4, 5])) : 0, dir)
  }
  const tracks = [],
    widths = []
  const addRoad = (points, width) => {
    tracks.push(points)
    widths.push(width)
  }
  const nodes = [[hq[0] + 9, hq[1]], start, ...sites.slice(1).map((s) => s.slice(0, 2)), ...posts]
  const edges = []
  for (let i = 0; i < nodes.length; i++)
    for (let j = 0; j < i; j++) {
      const a = nodes[i],
        b = nodes[j]
      const penalty = obstacles.filter((o) => segmentDistance(o, a, b) < o[2]).length * 26
      edges.push({ i, j, weight: distance(a, b) + penalty })
    }
  // A minimum spanning tree connects all gates. A few secondary links give
  // the player alternative approaches and prevent a single winding convoy.
  edges.sort((a, b) => a.weight - b.weight)
  const groups = nodes.map((_, i) => i),
    degree = nodes.map(() => 0)
  let spare = 2 + extra
  for (const e of edges) {
    if (groups[e.i] === groups[e.j]) continue
    const g = groups[e.j]
    for (let k = 0; k < groups.length; k++) if (groups[k] === g) groups[k] = groups[e.i]
    e.used = true
    degree[e.i]++
    degree[e.j]++
  }
  for (const { i, j, used } of edges) {
    if (!used) {
      if (!spare || degree[i] >= 3 || degree[j] >= 3) continue
      degree[i]++
      degree[j]++
      spare--
    }
    const a = nodes[i],
      b = nodes[j]
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      len = distance(a, b)
    let mid,
      score = Infinity
    for (const off of [range(-3, 3), -5, 5, -10, 10, -16, 16]) {
      const x = (a[0] + b[0]) / 2 - (dz * off) / len,
        z = (a[1] + b[1]) / 2 + (dx * off) / len
      if (x < -w + 4 || x > river(z) - 8 || Math.abs(z) > h - 5) continue
      const q = [x, z]
      let cost = Math.abs(off) * 0.15
      for (const o of obstacles)
        cost += Math.max(0, o[2] - Math.min(segmentDistance(o, a, q), segmentDistance(o, q, b))) ** 2
      if (cost < score) {
        mid = q
        score = cost
      }
    }
    addRoad(mid ? [a, mid, b] : [a, b], used ? 1.99 : 1.43)
  }
  posts.forEach(([x, z]) =>
    addRoad(
      [
        [x, z],
        [x + 7, z],
        [x + 14, z],
      ],
      2.03,
    ),
  )
  const fleet = [],
    cases = [],
    hills = [],
    walls = [],
    patches = [],
    scrap = [],
    fences = [],
    plants = []
  function drop(r, score = null, first = false) {
    let best,
      high = -Infinity
    for (let i = 0; i < (score ? 95 : 350); i++) {
      const x = roll(-w + 3, -2),
        z = roll(-h + 3, h - 3)
      if (!clear(x, z, r)) continue
      const value = score ? score(x, z) : 0
      if (value > high) {
        high = value
        best = [x, z]
      }
      if (best && (!score || first)) break
    }
    if (best) hold(...best, r)
    return best
  }
  const roadGap = (x, z) => {
    let d = Infinity
    tracks.forEach((track, i) => {
      for (let j = 1; j < track.length; j++)
        d = Math.min(d, segmentDistance([x, z], track[j - 1], track[j]) - widths[i])
    })
    return d
  }
  const vehicleTypes = [
    3,
    4,
    5,
    6,
    7,
    8,
    9,
    10,
    ...(extra ? [9] : []),
    ...(extra === 3 ? [pick([3, 4, 6]), pick([5, 7, 8])] : []),
  ]
  for (const t of vehicleTypes) {
    const spot = drop(3.2, (x, z) => {
      const gap = roadGap(x, z)
      const d = distance(start, [x, z])
      if (d < 18) return -Infinity
      if (t === 3) return -Math.abs(d - 22) - Math.abs(gap - 2)
      return -Math.abs(gap - 3) + rand() * 12 + (t >= 9 ? x * 0.19 : 0)
    })
    if (!spot) return null
    fleet.push([t, ...spot])
  }
  for (let i = 0; i < 5; i++) {
    const spot = drop(
      1.7,
      (x, z) => -Math.abs(roadGap(x, z) - 1) + (i ? rand() * 10 : -Math.abs(distance(start, [x, z]) - 13)),
    )
    if (!spot) return null
    cases.push(spot)
  }
  // Rocks and barricades never cover lanes. Everything with a collision
  // footprint is allocated before the small, crushable decorations.
  const area = (w * h) / 10000
  for (let i = 0; i < Math.round(4 * area); i++) {
    const p = drop(6.6, (x, z) => (roadGap(x, z) > 7 ? rand() : -Infinity))
    if (p) walls.push([...p, pick([0, Math.PI / 2])])
  }
  for (let i = 0; i < Math.round(23 * area); i++) {
    const variant = roll(0, 11),
      r = sizesOfRock[biome][variant]
    const p = drop(r + 1.1, (x, z) => (roadGap(x, z) > r + 1.5 ? rand() : -Infinity))
    if (p) hills.push([...p, r, variant * 2])
  }
  for (let i = 0; i < Math.round(9 * area); i++) {
    const x = roll(-w + 13, -19),
      z = roll(-h + 13, h - 13)
    patches.push([x, z, range(5, 10), range(3, 8), range(-1, 1)])
  }
  for (let i = 0; i < Math.round(6 * area); i++) {
    const p = drop(1.65),
      q = drop(2.1)
    if (p) scrap.push(p)
    if (q) fences.push([...q, range(-1, 1)])
  }
  for (let i = 0; i < Math.round((biome === 'w' ? 46 : 75) * area); i++) {
    const k = range(0.62, 1.19),
      palm = rand() < 0.44
    const p = drop(1.63, (x, z) => (roadGap(x, z) > 2 ? 1 : -Infinity), true)
    if (p) plants.push([...p, k, palm, range(0, Math.PI * 2)])
  }
  const marshes =
    biome === 'd'
      ? patches.flatMap(([x, z, w, d, a]) =>
          [1, -1].map((side) => ({ x: x * side, z: z * side, w, d, c: Math.cos(a), s: Math.sin(a), side })),
        )
      : []
  return {
    id,
    ...opts,
    w,
    h,
    start,
    river,
    bridges,
    sectors: sites,
    levels,
    facilities,
    tracks,
    widths,
    fleet,
    cases,
    hills,
    walls,
    patches,
    marshes,
    plants,
    scrap,
    fences,
  }
}
export function generatedShape(m) {
  return [
    m.sectors.length * 2,
    m.sectors.filter((s) => s[2]).length * 2,
    m.facilities.length * 2,
    m.bridges.length,
    2 * (m.hills.length + 3 * m.walls.length + m.scrap.length + m.fences.length + m.plants.length),
    4,
  ]
}
