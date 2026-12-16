// The same world-space surface is sampled once on map load and for the Blender
// material. Only the small regions around the centre lines need to be shaded.
import { roads } from './terrain.js'
import { volcanic, jungle, frost, channels } from './maps.js'
import { W, H, rng, river, riverEnd } from './sim.js'

export const roadResolution = 16
const seed = volcanic ? 7303 : jungle ? 19937 : frost ? 4177 : 9109
const random = rng(seed)
const noiseGrid = Float32Array.from({ length: 65536 }, () => random() * 2 - 1)
const sat = (v) => Math.min(1, Math.max(0, v))
const smooth = (v) => v * v * (3 - 2 * v)
const gate = (x) => smooth(sat(x))
const stripe = (x, radius) => gate(1 - Math.abs(x) / radius)
const lerp = (a, b, f) => a + (b - a) * f

function noise(x, z) {
  const i = Math.floor(x),
    j = Math.floor(z),
    u = smooth(x - i),
    v = smooth(z - j)
  const k = (i + Math.imul(j, 353)) & 65535
  return lerp(
    lerp(noiseGrid[k], noiseGrid[(k + 1) & 65535], u),
    lerp(noiseGrid[(k + 353) & 65535], noiseGrid[(k + 354) & 65535], u),
    v,
  )
}

const ground = volcanic
  ? [198, 137, 111]
  : jungle
    ? [210, 149, 83]
    : frost
      ? [155, 184, 207]
      : [242, 185, 112]
const bank = volcanic ? [83, 59, 68] : jungle ? [117, 78, 41] : frost ? [232, 245, 253] : [187, 113, 60]
const tint = volcanic ? [1, 0.93, 0.87] : jungle ? [1, 0.92, 0.72] : frost ? [1, 0.9, 0.72] : [0.85, 1, 0.91]

// Each row holds just the segments it touches. Store arc length independently
// of the segment index, so tread impressions have a constant pitch in bends.
function segments(res) {
  const lines = Array.from({ length: 2 * H * res }, () => [])
  for (const [id, path] of roads.entries()) {
    const { points, width: w } = path
    const radius = w + 1.62
    let length = 0
    const run = { id, w }
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        [xx, zz] = points[i],
        dx = xx - x,
        dz = zz - z
      const len = Math.hypot(dx, dz)
      if (!len) continue
      const a = Math.max(0, Math.floor((Math.min(z, zz) - radius + H) * res))
      const b = Math.min(lines.length, Math.ceil((Math.max(z, zz) + radius + H) * res))
      const left = Math.max(0, Math.floor((Math.min(x, xx) - radius + W) * res))
      const right = Math.min(2 * W * res, Math.ceil((Math.max(x, xx) + radius + W) * res))
      const part = { run, x, z, ux: dx / len, uz: dz / len, len, start: length, left, right }
      for (let j = a; j < b; j++) lines[j].push(part)
      length += len
    }
    run.length = length
  }
  return lines
}

// First combine the roadbeds, then overlay the deepest tyre impression of
// each path. The edges disappear at intersections while the tracks continue.
function scanline(size, res) {
  const vector = () => new Float32Array(size)
  const distance = vector(),
    station = vector(),
    sign = vector()
  const edge = vector(),
    traffic = vector(),
    wear = vector(),
    cut = vector(),
    ridge = vector(),
    marks = vector()
  const lo = vector(),
    hi = vector()
  const paint = (list, z) => {
    edge.fill(-5)
    traffic.fill(0)
    wear.fill(0)
    cut.fill(0)
    ridge.fill(0)
    marks.fill(0)
    distance.fill(100)
    let left = size,
      right = 0,
      first = size,
      last = 0
    for (let n = 0; n < list.length; n++) {
      const s = list[n],
        { x, ux, uz, run } = s
      const v = z - s.z
      left = Math.min(left, s.left)
      right = Math.max(right, s.right)
      for (let i = s.left; i < s.right; i++) {
        const u = (i + 0.5) / res - W - x
        const t = Math.max(0, Math.min(s.len, u * ux + v * uz))
        const a = u - t * ux,
          b = v - t * uz,
          d = a * a + b * b
        if (d >= distance[i]) continue
        distance[i] = d
        station[i] = s.start + t
        sign[i] = v * ux - u * uz < 0 ? -1 : 1
      }
      if (list[n + 1]?.run === run) continue
      first = Math.min(first, left)
      last = Math.max(last, right)
      const w = run.w,
        pathSeed = run.id * 101 + 93
      for (let i = left; i < right; i++) {
        const d = Math.sqrt(distance[i])
        if (d > w + 1.62) continue
        const inside = w + 0.13 - d
        // Smooth union at tight forks without accumulating paint.
        edge[i] = Math.max(edge[i], inside) + 0.13 * sat(1 - Math.abs(edge[i] - inside) / 0.53) ** 2
        // Open ends feather into the ground. A through road keeps full
        // coverage where another road meets it.
        const end = Math.min(station[i], run.length - station[i])
        const join = gate((end + 1.25) / 4.3)
        traffic[i] = Math.max(traffic[i], join * gate((inside + 1.25) * 2.1))
        if (inside < 0) continue
        const along = station[i],
          side = sign[i]
        const fade = gate(end / 2.65)
        const drift = 0.16 * noise(along * 0.16, pathSeed) + 0.048 * noise(along * 0.62, pathSeed + 3)
        const contact =
          0.76 + 0.28 * noise(along * 0.21, pathSeed + 5) + 0.1 * noise(along * 0.57, pathSeed + side + 9)
        const half = 0.173 + 0.047 * w
        const u = (d - w * 0.51 - side * drift) / half
        const lane = gate(1.43 - Math.abs(u) * 0.56)
        const tire = gate((1.2 - Math.abs(u)) * 2.02)
        const depth = fade * contact
        const swept = stripe(u - 1.6, 1.25)
        wear[i] = Math.max(wear[i], (lane + 0.29 * swept) * depth)
        if (tire > 0) {
          // A shallow chevron, interrupted by polished stretches and drifting soil.
          const phase = along * 2.35 - 0.26 * Math.abs(u) + 0.14 * side + pathSeed
          const pad = stripe(phase - Math.floor(phase) - 0.5, 0.34)
          const block = gate((contact - 0.49) * 2.8)
          marks[i] = Math.max(marks[i], pad * block * tire * fade)
        }
        cut[i] = Math.max(
          cut[i],
          depth * (tire * 0.69 + stripe(u, 0.89) * 0.31 + 0.32 * stripe(u - 1.87, 0.45)),
        )
        ridge[i] = Math.max(
          ridge[i],
          depth * (stripe(Math.abs(u) - 1.2, 0.51) + 0.39 * stripe(u + 1.78, 0.44)),
        )
      }
      distance.fill(100, left, right)
      left = size
      right = 0
    }
    return [first, last]
  }
  return { paint, edge, traffic, wear, cut, ridge, marks, lo, hi }
}

function shadeRow(data, state, j, x0, x1, res, z) {
  const stride = 2 * W * res
  const { edge, traffic, wear, cut, ridge, marks } = state
  const east = channels.includes(1) && z >= riverEnd - 0.04 ? river(z, 1) : Infinity
  const west = channels.includes(-1) && -z >= riverEnd - 0.04 ? river(z, -1) : Infinity
  for (let i = x0; i < x1; i++) {
    const inside = edge[i]
    if (inside < -1.42) continue
    const x = (i + 0.5) / res - W
    if (Math.abs(x - east) < 3.72 || Math.abs(x - west) < 3.72) continue
    const broad = noise(0.32 * x + 0.1 * z, 0.3 * z - 0.12 * x)
    const patch = noise(0.83 * x - 0.21 * z + 121, 0.88 * z + 0.2 * x)
    const pebbles = noise(x * 3.1 + z * 0.91, z * 3.1 - x * 0.91)
    const grit = noise(x * 7, z * 7 + 91)
    const grain = noiseGrid[(Math.imul(j, 2339) + i * 3) & 65535]
    const shoulder = inside + 0.21 * broad + 0.19 * patch + 0.105 * pebbles + 0.075 * grit + 0.035 * grain
    const opacity =
      gate((shoulder + 0.75) * 1.84) * 0.97 * gate(traffic[i] + 0.14 + 0.26 * patch + 0.14 * grit)
    if (opacity < 0.012) continue
    const trackWear = wear[i],
      track = cut[i],
      lip = ridge[i],
      mark = marks[i]
    const rim = gate((0.49 - shoulder) * 1.32)
    const scuff = patch * 10 + pebbles * 11 + grit * 10 + grain * 11
    let light = broad * 15 + scuff * (1 - 0.35 * trackWear + 0.42 * rim)
    light += stripe(shoulder - 0.47, 0.21) * 12 - stripe(shoulder - 0.04, 0.22) * 16
    light += lip * 19 - track * 35 - mark * 32 - trackWear * 15
    let r = lerp(ground[0], bank[0], rim)
    let g = lerp(ground[1], bank[1], rim)
    let b = lerp(ground[2], bank[2], rim)
    if (frost) {
      // Soft windblown banks and hard blue ice under compacted snow.
      const powder = gate((patch + 0.36 * broad + pebbles * 0.21 - 0.28 - trackWear * 0.27) * 3)
      const glint = gate((noise(1.3 * x, 5.7 * z + x * 1.6) - 0.63) * 5) * trackWear
      light +=
        powder * 34 + glint * 65 + stripe(shoulder + 0.08, 0.31) * 33 - stripe(shoulder + 0.38, 0.19) * 34
      b += 18 * trackWear
    } else if (jungle) {
      const moss = gate(1 - shoulder * 2 + patch * 0.82 + pebbles * 0.77 + grit * 0.44) * rim
      r -= 17 * moss
      g += 50 * moss
      b += 5 * moss
      // Shallow hollows trap water along the edges of wheel grooves.
      const hollow = patch * 0.31 - broad * 0.48 + 0.079 * pebbles + 0.034 * grit + trackWear * 0.35
      const pool = gate((hollow - 0.667) * 26) * gate(inside * 3)
      light -= stripe(hollow - 0.656, 0.062) * 32 * gate(inside * 3)
      light = lerp(light, noise(1.5 * x, 7 * z) * 12 + gate((noise(1.2 * x, 8 * z) - 0.29) * 6) * 85, pool)
      r = lerp(r, 93, pool)
      g = lerp(g, 133, pool)
      b = lerp(b, 123, pool)
    } else if (volcanic) {
      const slag = gate((broad * 0.6 - patch * 0.46 + pebbles * 0.26 + rim * 0.45 - 0.38) * 7)
      light -= slag * 36
      const seam = stripe(patch + 0.17 * pebbles + 0.028 * grit, 0.085)
      const heat = gate((broad * 0.47 + rim * 0.91 - 0.29) * 3.9)
      light -= seam * (24 + heat * 14)
      r += seam * heat * 182
      g += seam * heat * 81
      b -= seam * heat * 22
    } else {
      // Fine sand drifts cross the worn grooves and soften the old tread.
      const drift = gate((broad * 0.63 + patch * 0.32 + pebbles * 0.13 - 0.35) * 4)
      light = lerp(light, 11 + scuff * 0.6 + 9 * Math.sin(x * 5 + z * 13 + 2 * patch), drift * 0.75)
      const cracks = stripe(patch + 0.11 * pebbles + 0.04 * grit, 0.074) * gate((-broad - 0.22) * 4)
      light -= cracks * 22
      g += broad * 6 - track * 5
      b += patch * 6
    }
    const p = (j * stride + i) * 4
    data[p] = r + tint[0] * light
    data[p + 1] = g + tint[1] * light
    data[p + 2] = b + tint[2] * light
    data[p + 3] = 255 * opacity
    // A small height field is sufficient for a baked, sun-facing bevel.
    state.hi[i] =
      (frost ? 0.18 : 0.095) * stripe(shoulder + 0.08, 0.44) -
      0.036 * stripe(shoulder - 0.34, 0.31) +
      0.033 * lip -
      0.064 * track -
      0.024 * mark +
      0.014 * pebbles +
      0.011 * grit
  }
}

// Low-poly gravel and crumbled edges are clustered in the displaced banks.
// Small contact shadows and sunlit facets keep them readable in close-up.
function scatter(data, res) {
  const dice = rng(seed + 19),
    stride = W * 2 * res
  for (const path of roads) {
    for (let n = 1; n < path.points.length; n++) {
      const [x, z] = path.points[n - 1],
        [xb, zb] = path.points[n]
      const dx = xb - x,
        dz = zb - z,
        len = Math.hypot(dx, dz)
      if (!len) continue
      for (let m = dice(); m < len * 1.94; m++) {
        const d = (dice() < 0.5 ? -1 : 1) * (path.width + (dice() - 0.33) * 1.27)
        const px = x + (dx * m) / (len * 1.94) + (dz * d) / len,
          pz = z + (dz * m) / (len * 1.94) - (dx * d) / len
        const count = 1 + Math.floor(dice() ** 2 * 8)
        for (let l = 0; l < count; l++) {
          const a = px + (dice() - 0.5) * 1.42,
            b = pz + (dice() - 0.5) * 1.42
          if (channels.some((s) => b * s > riverEnd - 0.5 && Math.abs(a - river(b, s)) < 4.2)) continue
          const cx = (a + W) * res,
            cy = (b + H) * res
          const p = 4 * (Math.floor(cy) * stride + Math.floor(cx))
          if (data[p + 3] > 230 && dice() < 0.84) continue
          const r = (0.056 + dice() ** 2 * (l ? 0.112 : 0.21)) * res
          const squash = 1.05 + dice() * 0.86,
            skew = dice() - 0.5
          const leaf = jungle && dice() < 0.48
          const rgb = leaf ? (dice() < 0.73 ? [124, 156, 58] : [214, 182, 56]) : bank
          const value = (dice() - 0.54) * 67,
            alpha = 0.56 + 0.44 * dice()
          const extent = Math.ceil(1.72 * r)
          for (let j = Math.floor(cy - extent); j <= cy + extent; j++)
            for (let i = Math.floor(cx - extent); i <= cx + extent; i++) {
              const u = (i + 0.5 - cx) / r,
                v = ((j + 0.5 - cy) / r) * squash + skew * u
              const k = (j * stride + i) * 4,
                x = Math.abs(u),
                y = Math.abs(v)
              const f = leaf ? x * 0.88 + y : Math.max(x * 0.87 + y * 0.47, y * 0.96 - x * 0.15, x)
              const shadow = gate((1.4 - Math.hypot(u - 0.37, v + 0.21)) * 2.2)
              if (f > 1.17 && shadow === 0) continue
              const blend = gate((1.17 - f) * r * 1.25)
              const bevel = u - 0.56 * v < -0.15 ? 50 : u - 0.7 * v > 0.31 ? -43 : 0
              const amount = alpha * (blend + (1 - blend) * shadow * 0.41)
              const old = data[k + 3] / 255
              const result = amount + old * (1 - amount)
              if (!result) continue
              for (let c = 0; c < 3; c++) {
                const shade = lerp(rgb[c] * 0.41, rgb[c] + value + bevel, blend)
                data[k + c] = lerp(data[k + c], shade, amount / result)
              }
              data[k + 3] = result * 255
            }
        }
      }
    }
  }
}

export function paintRoads(data, res = roadResolution) {
  const stride = W * 2 * res
  if (!Number.isInteger(res) || res <= 0 || data.length !== stride * H * 2 * res * 4)
    throw new RangeError('Unexpected dimensions for road texture')
  data.fill(0)
  const lines = segments(res),
    state = scanline(stride, res)
  for (let j = 0; j < lines.length; j++) {
    const z = (j + 0.5) / res - H
    const [left, right] = state.paint(lines[j], z)
    state.hi.fill(0)
    shadeRow(data, state, j, left, right, res, z)
    for (let i = left; i < right; i++) {
      const k = (j * stride + i) * 4
      if (!data[k + 3]) continue
      // The directional light is above the southwest corner of the map.
      const slope = (state.hi[i] - state.hi[i - 1]) * 0.79 + (state.lo[i] - state.hi[i]) * 0.53
      const light = Math.max(-27, Math.min(27, slope * res * 41))
      data[k] += light
      data[k + 1] += light
      data[k + 2] += light
    }
    const tmp = state.lo
    state.lo = state.hi
    state.hi = tmp
  }
  scatter(data, res)
}
