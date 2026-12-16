import { generate, parseCode } from './generator.js'
import { findMission } from './campaign.js'
import { caldera } from './caldera.js'
import { delta } from './delta.js'
// Pick a layout before creating the navigation grid, scene and sound field.
// The training scenarios use Rust Valley's original landmarks.
const query = new URLSearchParams(globalThis.location?.search)
export const drills = ['trupp', 'deckung', 'fels', 'physik', 'fuhrpark', 'werke']
const requested =
  globalThis.history?.state?.scrapTransfer?.map ??
  (drills.includes(query.get('start')) ? 'rust' : (query.get('karte') ?? globalThis.process?.env?.SCRAP_MAP))
export const mission = findMission(requested)
const code = typeof requested === 'string' ? requested.toLowerCase() : ''
export const generated = parseCode(code) ? generate(code) : null
export const frost = generated?.biome === 's' || requested === 'frostwerk',
  volcanic = requested === 'vulkan',
  jungle = generated?.biome === 'd' || requested === 'delta'
export const title = generated
  ? generated.id.toUpperCase()
  : mission
    ? mission.name
    : volcanic
      ? 'Feuerschlund'
      : jungle
        ? 'Smaragddelta'
        : frost
          ? 'Frostwerk'
          : 'Rust Valley'
export const cameraStart = generated
  ? { x: generated.start[0] + 4, z: generated.start[1], yaw: 0.115 }
  : mission
    ? { x: mission.camera[0], z: mission.camera[1], yaw: mission.camera[2] }
    : volcanic
      ? { x: -55, z: 5, yaw: 0.14 }
      : jungle
        ? { x: -57, z: -9, yaw: 0.14 }
        : frost
          ? { x: -56, z: 21, yaw: -0.15 }
          : { x: -56, z: 2, yaw: 0.19 }
export const channels = generated
  ? generated.water
    ? [1]
    : []
  : mission
    ? mission.bridges.length
      ? [1]
      : []
    : frost
      ? [1]
      : [-1, 1]
export const crossings = generated
  ? generated.bridges
  : mission
    ? mission.bridges
    : volcanic
      ? [
          [-1, -36],
          [-1, 0],
          [1, 0],
          [1, 36],
        ]
      : jungle
        ? [
            [-1, -48],
            [-1, -6],
            [1, 6],
            [1, 48],
          ]
        : frost
          ? [
              [1, -52],
              [1, 0],
              [1, 52],
            ]
          : [
              [-1, -9],
              [1, 9],
            ]
export function glacialRiver(z) {
  return (7 * z) / 52 + 9 * Math.sin((Math.PI * z) / 52) ** 3
}

// One half of the pass. Mirroring by 180 degrees gives both sides the same
// distance to each approach. Every pair of road endpoints meets at a bridge.
export const winter = {
  // Western team's flags and associated buildings in world coordinates
  sectors: [
    [-94, 30, 'hq', -94, 30, 1],
    [-56, 7, 'bot', -65, 7, 1],
    [-48, 45, 'car', -57, 45],
    [-15, 6, '', 0, 0],
    [-80, -35, 'bot', -89, -35],
    [-27, -46, 'car', -36, -46],
    [-14, 59, '', 0, 0],
  ],
  hills: [
    [-103, 9, 6.6],
    [-98, 7, 3.8],
    [-94, 11, 2.7],
    [-87, 52, 5.5],
    [-82, 56, 3.7],
    [-75, 57, 2.3],
    [-63, 66, 6.2],
    [-54, 68, 4.1],
    [-45, 70, 2.4],
    [-29, 36, 5.7],
    [-26, 31, 3.3],
    [-32, 30, 2.7],
    [-43, 9, 4.6],
    [-40, 8, 2.8],
    [-77, -11, 5.8],
    [-71, -9, 3.7],
    [-67, -10, 2.4],
    [-106, -58, 7.8],
    [-96, -57, 4.3],
    [-59, -31, 5.3],
    [-55, -27, 3.2],
    [-55, -62, 5.4],
    [-33, -17, 4.7],
    [-29, -21, 3.1],
    [-19, -71, 5.1],
    [-14, -68, 2.5],
  ],
  walls: [
    [-37, 0, Math.PI / 2],
    [-61, -43, 0],
    [-27, 51, Math.PI / 2],
    [-18, 23, 0],
  ],
  scrap: [
    [-76, 33],
    [-51, 0],
    [-34, 10],
    [-38, 49],
    [-71, -25],
    [-14, -48],
  ],
  fences: [
    [-88, 20, -0.35],
    [-70, 31, -0.23],
    [-53, 38, 0.22],
    [-47, -43, 0.41],
    [-54, -16, 0],
    [-31, 60, -0.1],
  ],
  pines: [
    [-84, 17],
    [-78, 39],
    [-45, 8],
    [-45, 32],
    [-34, 41],
    [-35, 23],
    [-21, 11],
    [-12, 34],
    [-82, -7],
    [-67, -26],
    [-46, -31],
    [-49, -62],
    [-22, -62],
    [-31, -8],
    [-98, 55],
    [-66, 60],
    [-104, -41],
    [-90, -65],
    [-31, 70],
    [-102, -18],
    [-13, 69],
    [-67, 2],
    [-58, 32],
    [-53, -7],
  ],
  fleet: [
    [3, -47, 20],
    [4, -42, 55],
    [5, -54, -48],
    [6, -73, 0],
    [7, -85, 24],
    [8, -35, -33],
    [9, -16, -59],
    [10, -10, -6],
    [9, -4, 45],
  ],
  tracks: [
    [
      [-92, 30],
      [-77, 26],
      [-63, 23],
      [-46, 21],
      [-34, 12],
      [-28, 2],
      [-16, 0],
      [0, 0],
    ],
    [
      [-74, 26],
      [-74, 11],
      [-78, 1],
      [-87, -9],
      [-82, -31],
      [-71, -46],
      [-58, -52],
      [-40, -54],
      [-21, -52],
      [-7, -52],
    ],
    [
      [-63, 23],
      [-61, 33],
      [-48, 45],
      [-38, 59],
      [-25, 60],
      [-12, 53],
      [-4, 52],
      [7, 52],
    ],
    [
      [-47, 45],
      [-44, 32],
      [-46, 21],
      [-55, 6],
      [-54, -9],
      [-44, -19],
      [-45, -34],
      [-36, -40],
      [-27, -46],
      [-21, -52],
    ],
    [
      [-16, 0],
      [-20, 14],
      [-16, 29],
      [-12, 42],
      [-12, 53],
    ],
  ],
  widths: [2.5, 1.93, 2.07, 1.55, 1.43],
  snow: [
    [-91, -16, 5.6, 8.2, 0.25],
    [-63, -17, 7, 4.5, -0.35],
    [-68, -57, 7, 7, 0.2],
    [-41, -65, 8.5, 5, 0.3],
    [-28, -34, 6.8, 4.3, 0.42],
    [-43, -8, 6.2, 4.5, 0.4],
    [-24, 14, 5, 8, 0.14],
    [-69, 41, 9, 5.2, 0.4],
    [-82, 8, 7.2, 4.4, -0.14],
    [-97, 51, 6, 9, -0.35],
    [-39, 29, 5.4, 8, -0.4],
    [-38, 64, 7, 3.6, 0.24],
    [-4, 40, 4.8, 6.2, 0.43],
  ],
}

export const layout = generated ?? mission ?? (volcanic ? caldera : jungle ? delta : frost ? winter : null)
