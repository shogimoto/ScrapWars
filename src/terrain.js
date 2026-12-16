import { marshes, depth, growForest } from './delta.js'
import { vents } from './caldera.js'
import { generated, volcanic, frost, jungle, layout, channels, mission } from './maps.js'
// All maps. Coordinates are metres on the XZ plane. The renderer, the
// path planner and the Blender export share these footprints.
export const surfaces = {
  sand: {
    name: volcanic ? 'Vulkanasche' : jungle ? 'Waldboden' : frost ? 'Schnee' : 'Sand',
    pace: [1, 1, 1],
    bumps: 1,
    drag: 0,
  },
  road: { name: 'Piste', pace: [1.14, 1.31, 1.17], bumps: 0.57, drag: -0.2 },
  dune: { name: frost ? 'Tiefschnee' : 'Tiefsand', pace: [0.76, 0.55, 0.88], bumps: 1.55, drag: 0.43 },
  rubble: { name: 'Geröll', pace: [0.84, 0.62, 0.9], bumps: 1.92, drag: 0.33 },
  lava: { name: 'Lava · unpassierbar', pace: [0, 0, 0], bumps: 0, drag: 0 },
  water: { name: frost ? 'Eisfluss' : 'Fluss', pace: [0.42, 0, 0], bumps: 0, drag: 0 },
  swamp: { name: 'Sumpf', pace: [0.6, 0.32, 0.72], bumps: 0.53, drag: 0.64 },
  bridge: { name: 'Brücke', pace: [1.09, 1.17, 1.12], bumps: 0.78, drag: 0 },
}
export const locomotion = (t) => (t < 3 ? 0 : [3, 6, 7].includes(t) ? 1 : 2)
export const pace = (surface, t) => surfaces[surface].pace[locomotion(t)]
const tracks = layout
  ? layout.tracks
  : [
      [
        [-91, 0],
        [-75, 6],
        [-58, 4],
        [-48, -2],
        [-37, -9],
        [-18, -9],
        [-6, 1],
        [0, 0],
      ],
      [
        [-63, -15],
        [-60, -3],
        [-59, 7],
        [-53, 16],
        [-51, 27],
        [-72, 47],
        [-88, 52],
      ],
      [
        [-88, -4],
        [-79, -11],
        [-60, -11],
        [-54, -24],
        [-67, -56],
        [-45, -66],
        [-20, -54],
        [-6, -45],
      ],
      [
        [-57, 23],
        [-41, 36],
        [-31, 48],
        [-19, 59],
        [-9, 55],
      ],
    ]
export function spline(points, sign) {
  const out = []
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [
      points[Math.max(0, i - 1)],
      points[i],
      points[i + 1],
      points[Math.min(points.length - 1, i + 2)],
    ]
    for (let n = 0; n < 10; n++) {
      const t = n / 10
      out.push(
        [0, 1].map(
          (j) =>
            0.5 *
            sign *
            (2 * b[j] +
              t *
                (c[j] -
                  a[j] +
                  t * (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j] + t * (3 * b[j] - a[j] - 3 * c[j] + d[j])))),
        ),
      )
    }
  }
  out.push(points.at(-1).map((x) => x * sign))
  return out
}
const sides = mission ? [1] : [1, -1]
export const roads = sides.flatMap((sign) =>
  tracks.map((path, i) => ({
    width: (layout ? layout.widths : [2.09, 1.76, 1.235, 1.161])[i],
    points: spline(path, sign),
  })),
)
export const dunes = sides.flatMap((sign) =>
  (generated
    ? jungle
      ? []
      : generated.patches
    : mission
      ? mission.dunes
      : jungle || volcanic
        ? []
        : frost
          ? layout.snow
          : [
              [-79, 22, 10, 5.2, 0.25],
              [-46, -22, 8, 4.7, -0.31],
              [-42, 15, 7.8, 3.8, 0.18],
              [-15, 27, 6.1, 9.3, 0.24],
              [-74, -49, 7, 9.7, 0.35],
              [-95, 66, 8, 4, 0.2],
              [-37, 56, 11.5, 6.2, 0.42],
              [-14, -39, 6.8, 4.3, 0.05],
              [-105, -9, 6.5, 13, -0.24],
            ]
  ).map(([x, z, w, d, a]) => ({ x: x * sign, z: z * sign, w, d, a })),
)
export function duneDepth(p, x, z) {
  const u = (x - p.x) * Math.cos(p.a) + (z - p.z) * Math.sin(p.a),
    v = (z - p.z) * Math.cos(p.a) - (x - p.x) * Math.sin(p.a)
  return (
    1 -
    ((u / p.w) ** 2 + (v / p.d) ** 2) +
    0.066 * Math.cos(0.92 * u + v * 0.75) +
    0.047 * Math.cos(1.13 * v - 0.64 * u)
  )
}

export function createLandscape(W, H, rocks, bridges, buildings, flags, wet, rng, facilities = []) {
  const blockers = [],
    props = []
  function add(obj, kind, max, height, angle = 0, scale = 1) {
    const solid = kind === 'rock' || kind === 'wall' || kind === 'tree'
    Object.assign(obj, { kind, angle, scale, max, hp: max, height, stage: 0, team: 0, solid, scenery: true })
    ;(solid ? blockers : props).push(obj)
  }
  rocks.forEach((p, i) => {
    p.mesh = 'rock-' + (p.variant ?? i)
    add(p, 'rock', Math.round(51 + 17 * p.r), p.r * 1.1)
  })
  for (const s of mission ? [1] : [-1, 1]) {
    for (const [x, z, a] of layout
      ? layout.walls
      : [
          [-37, -9, Math.PI / 2],
          [-62, -40, 0],
          [-47, 36, 0],
        ]) {
      for (const i of [-4, 0, 4])
        add({ x: s * (x + i * Math.cos(a)), z: s * (z - i * Math.sin(a)), r: 2.06 }, 'wall', 84, 2.4, a)
    }
    for (const [x, z, k] of mission
      ? mission.cacti
      : layout
        ? []
        : [
            [-76, 14, 1.27],
            [-75, 15, 0.63],
            [-46.5, -19.5, 0.87],
            [-34, 1.55, 1.095],
            [-69, -5.7, 0.79],
            [-53, 16, 0.91],
          ])
      add({ x: x * s, z: z * s, r: k * 0.72 }, 'cactus', 9, 2.45 * k, 0, k)
    for (const [x, z] of layout
      ? layout.scrap
      : [
          [-79.5, -4.5],
          [-70.5, -18],
          [-57, 22.5],
          [-42, -9.6],
        ])
      add({ x: x * s, z: z * s, r: 1.36 }, 'scrap', 18, 1.3, s === 1 ? 0 : Math.PI)
    for (const [x, z, a] of layout
      ? layout.fences
      : [
          [-78, -9, 0.08],
          [-85, 16.5, 0.16],
          [-49, -24, 0.6],
          [-47, 18, -0.33],
        ])
      add({ x: x * s, z: z * s, r: 1.96 }, 'fence', 15, 1.45, a)
  }
  const dice = rng(4397)
  if (generated) {
    for (const [x, z, k, palm, angle] of generated.plants)
      for (const side of [1, -1]) {
        const p = { x: x * side, z: z * side, r: k * (jungle ? (palm ? 0.86 : 1.13) : frost ? 0.95 : 0.72) }
        const a = angle + (side < 0 ? Math.PI : 0)
        if (jungle) {
          p.mesh = palm ? 'palm' : 'kapok'
          add(p, 'tree', Math.round((palm ? 31 : 47) * k), k * (palm ? 6.6 : 6.25), a, k)
        } else add(p, frost ? 'pine' : 'cactus', 9, k * (frost ? 3.65 : 2.45), a, k)
      }
  } else if (jungle) growForest({ add, roads, wet, buildings, flags, blockers, props, random: dice })
  else if (frost) {
    // Pines form small asymmetric clumps with mirrored footprints. Keep
    // wheel lanes, staged units, entrances and capture circles clear.
    const avoid = [
      ...blockers,
      ...buildings,
      ...flags,
      ...props,
      ...layout.fleet.flatMap(([t, x, z]) => [1, -1].map((k) => ({ x: k * x, z: k * z, r: 2.6 }))),
    ]
    for (const [x, z] of layout.pines) {
      for (let i = 0; i < 8; i++) {
        const d = i ? 2.5 + 4.4 * dice() : 0,
          angle = i * 2.4
        const u = x + d * Math.cos(angle),
          v = z + d * Math.sin(angle),
          k = 0.55 + dice() * 0.76
        if (
          Math.hypot(u + 64, v - 22) < 10 ||
          wet(u, v, 1, 1.2) ||
          roads.some((path) => path.points.some(([a, b]) => Math.hypot(u - a, v - b) < path.width + 1.65))
        )
          continue
        if (avoid.some((p) => Math.hypot(p.x - u, p.z - v) < (p.r || (p.kind === 'flag' ? 4.3 : 6)) + 1.64))
          continue
        for (const side of [1, -1]) {
          const tree = { x: u * side, z: v * side, r: 0.95 * k }
          add(tree, 'pine', 9, 3.65 * k, dice() * 6.28, k)
          avoid.push(tree)
        }
      }
    }
  } else if (!volcanic && !mission)
    for (let n = 0; n < 108; n++) {
      const p = { x: dice() * 2 * (W - 2) - (W - 2), z: dice() * 2 * (H - 2) - (H - 2) }
      if (
        channels.some((s) => wet(p.x, p.z, s, 1.6)) ||
        (Math.abs(Math.abs(p.x) - 62) < 10 && Math.abs(p.z) < 12) ||
        [...blockers, ...flags, ...buildings, ...props].some(
          (o) => Math.hypot(p.x - o.x, p.z - o.z) < (o.r || 4.5) + 1.85,
        )
      )
        continue
      const k = 0.48 + dice() * 0.6
      add({ ...p, r: 0.72 * k }, 'cactus', 9, 2.45 * k, dice() * 6.28, k)
    }

  // Precompute static ground once. Rebuilds only copy those cells and
  // stamp the current crossings, barriers and debris into the grid.
  const cols = 2 * W + 1,
    N = cols * (2 * H + 1),
    index = (x, z) => (Math.round(z) + H) * cols + Math.round(x) + W
  const keys = Object.keys(surfaces),
    code = Object.fromEntries(keys.map((k, i) => [k, i]))
  const base = new Uint8Array(N),
    walls = new Uint8Array(N),
    tiles = new Uint8Array(N),
    solid = new Uint8Array(N)
  const costs = [0, 1, 2].map(() => new Float32Array(N))
  const weights = costs.map((_, k) => keys.map((name) => 1 / surfaces[name].pace[k] || Infinity))
  const patch = (p, r, fn) => {
    for (let z = Math.max(-H, Math.floor(p.z - r)); z <= Math.min(H, p.z + r); z++)
      for (let x = Math.max(-W, Math.floor(p.x - r)); x <= Math.min(W, p.x + r); x++) fn(index(x, z), x, z)
  }
  if (jungle)
    for (const p of generated?.marshes ?? marshes)
      patch(p, Math.max(p.w, p.d) * 1.2 + 1, (i, x, z) => {
        if (depth(p, x, z) > 0) base[i] = code.swamp
      })
  for (const p of dunes)
    patch(p, Math.max(p.w, p.d) + 2, (i, x, z) => {
      if (duneDepth(p, x, z) > 0) base[i] = code.dune
    })
  for (const { points, width } of roads)
    for (let k = 1; k < points.length; k++) {
      const [x, z] = points[k - 1],
        dx = points[k][0] - x,
        dz = points[k][1] - z
      patch({ x, z }, width + Math.hypot(dx, dz) + 0.5, (i, a, b) => {
        const t = Math.max(0, Math.min(1, ((a - x) * dx + (b - z) * dz) / (dx * dx + dz * dz)))
        if ((x + dx * t - a) ** 2 + (z + dz * t - b) ** 2 < (width + 0.29) ** 2) base[i] = code.road
      })
    }
  for (let z = -H; z <= H; z++)
    for (let x = -W; x <= W; x++) {
      const i = index(x, z)
      if (channels.some((s) => wet(x, z, s, 0.55))) base[i] = volcanic ? code.lava : code.water
      if (
        Math.abs(x) >= W ||
        Math.abs(z) >= H ||
        buildings.some(
          (b) =>
            Math.abs(x - b.x) < (b.kind === 'hq' ? 5 : 4) && Math.abs(z - b.z) < (b.kind === 'hq' ? 4 : 3),
        )
      )
        walls[i] = 1
    }
  if (volcanic)
    for (const p of vents)
      patch(p, p.r + 1, (i, x, z) => {
        if (inside(p, x, z, 0.32)) walls[i] = 1
      })
  for (const b of facilities)
    patch(b, 4.6, (i, x, z) => {
      const dx = Math.abs(b.x - x),
        dz = Math.abs(b.z - z)
      if (b.kind === 'radar' ? dx * dx + dz * dz < 14.5 : dx < 4.1 && dz < 3.45) walls[i] = 1
    })
  function rebuild() {
    solid.set(walls)
    tiles.set(base)
    for (const b of bridges)
      if (b.hp)
        patch(b, 6, (i, x, z) => {
          if (Math.abs(z - b.z) <= 2.2 && Math.abs(x - b.x) < 5.5) tiles[i] = code.bridge
        })
    for (const p of blockers)
      patch(p, p.r + 0.55, (i, x, z) => {
        if (!inside(p, x, z, 0.35)) return
        if (p.hp) solid[i] = 1
        else if (p.kind !== 'tree' && tiles[i] !== code.water && tiles[i] !== code.lava)
          tiles[i] = code.rubble
      })
    for (let k = 0; k < 3; k++) {
      const cost = costs[k],
        row = weights[k]
      for (let i = 0; i < N; i++) cost[i] = solid[i] ? Infinity : row[tiles[i]]
    }
  }
  return {
    blockers,
    props,
    all: [...blockers, ...props],
    rebuild,
    costs,
    surfaceAt: (x, z) => (Math.abs(x) > W || Math.abs(z) > H ? 'sand' : keys[tiles[index(x, z)]]),
  }
}

export function inside(p, x, z, pad = 0) {
  const dx = Math.abs(x - p.x),
    dz = Math.abs(z - p.z)
  if (p.kind === 'wall' || p.kind === 'fence')
    return p.angle > 1 ? dx < 1 + pad && dz < 2 + pad : dz < 1 + pad && dx < 2 + pad
  return dx * dx + dz * dz < (p.r + pad) ** 2
}
