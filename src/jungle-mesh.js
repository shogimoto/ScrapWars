// Low-poly botanical geometry shared by the realtime renderer and Blender.
// A piece has local coordinates, oriented faces, and one sRGB swatch.
const tau = 2 * Math.PI
const { sin, cos } = Math
const at = (x, y, z, a, r) => [x + sin(a) * r, y, z + cos(a) * r]
export function jungleModels() {
  const models = {}
  let pieces = []
  function save(key) {
    models[key] = pieces
    pieces = []
  }
  function add(v, f, c) {
    pieces.push([v, f, c])
  }
  function shell(rows, n, colors, off = 0) {
    let prev = null
    for (const [j, [x, y, z, r, h = 1]] of rows.entries()) {
      const ring = Array.from({ length: n }, (_, i) => [
        x + r * sin(off + (i * tau) / n),
        y,
        z + h * r * cos(off + (i * tau) / n),
      ])
      if (prev) {
        const faces = Array.from({ length: n }, (_, i) => [i, (i + 1) % n, n + ((i + 1) % n), n + i])
        add([...prev, ...ring], faces, colors[Math.min(j - 1, colors.length - 1)])
      } else add(ring, [ring.map((_, i) => n - 1 - i)], colors[0])
      prev = ring
    }
    add(prev, [prev.map((_, i) => i)], colors.at(-1))
  }
  function crown(x, y, z, r, c, angle, h = 1) {
    shell(
      [
        [x, y - 0.72 * r * h, z, 0.48 * r, 0.95],
        [x - 0.04 * r, y - 0.26 * r * h, z, r, 0.89],
        [x + 0.09 * r, y + 0.36 * r * h, z, 0.94 * r, 0.88],
        [x, y + 0.72 * r * h, z, 0.59 * r],
        [x + 0.05 * r, y + 0.84 * r * h, z, 0.2 * r],
      ],
      7,
      c,
      angle,
    )
  }
  function root(x, z, dir, k) {
    const l = at(x, 0, z, dir, k * 1.52)
    shell(
      [
        [l[0], 0.025, l[2], 0.235 * k],
        [x + 0.81 * k * sin(dir), 0.49 * k, z + 0.81 * k * cos(dir), 0.27 * k],
        [x, 0.97 * k, z, 0.23 * k],
      ],
      5,
      ['57342a', '845133'],
      dir,
    )
  }
  // The cut surface and growth rings stay after the crown has fallen.
  shell(
    [
      [0, -0.055, 0, 0.91],
      [0, 0.27, 0, 0.66],
      [0, 0.48, 0, 0.59],
      [0, 0.5, 0, 0.45],
      [0, 0.515, 0, 0.32],
      [0, 0.53, 0, 0.13],
    ],
    9,
    ['4b3027', '805035', 'f3bd6a', 'be7738', 'f5bc63'],
  )
  for (let i = 0; i < 6; i++) root(0, 0, (tau * i) / 6, 0.53)
  for (let i = 0; i < 7; i++) {
    const a = 2.4 * i,
      r = 1.1 + 0.5 * cos(a)
    shell(
      [
        [r * sin(a), 0.02, r * cos(a), 0.18],
        [r * sin(a), 0.095, r * cos(a), 0.15],
      ],
      4,
      [i % 2 ? '986539' : '5f9a30'],
      a,
    )
  }
  save('stump')
  // Kapok with spreading buttresses, three branches and layered leaf clusters.
  shell(
    [
      [0, -0.06, 0, 1.04],
      [0, 0.62, 0, 0.81],
      [-0.11, 2, 0, 0.56],
      [0.18, 4, 0, 0.49],
      [0.09, 4.9, 0, 0.28],
    ],
    9,
    ['523129', '79402b', '99542e', '5c3525'],
  )
  for (let i = 0; i < 6; i++) root(0, 0, (tau * i) / 6, 1 + 0.12 * cos(i * 8))
  for (let i = 0; i < 4; i++) {
    const a = (i * tau) / 4 + 0.37,
      x = sin(a) * 1.44,
      z = cos(a) * 1.44,
      y = 4.25 + 0.41 * cos(a * 3)
    shell(
      [
        [0, 1.97, 0, 0.4],
        [x * 0.65, 3, z * 0.65, 0.24],
        [x, y, z, 0.17],
      ],
      6,
      ['78422c', '93562d'],
      a,
    )
    crown(x, y, z, 1.44, ['0b4935', '117048', '309240', '78b537'], a, 0.95)
    crown(x * 1.6, y - 0.33, z * 1.6, 0.65, ['155136', '187446', '4ba03a', 'a0c839'], a)
    if (i % 2 === 0)
      shell(
        [
          [x * 1.5, 2.1, z * 1.5, 0.045],
          [x * 1.68, 3.2, z * 1.68, 0.083],
          [x * 1.35, 4.3, z * 1.35, 0.105],
        ],
        5,
        ['46772c', '598e32'],
      )
  }
  crown(0.24, 5.25, 0.04, 1.99, ['116541', '238b37', '71b82f', 'acda45'], 0.62, 0.92)
  save('kapok')
  // A segmented arching palm frond with a raised spine and notched edges.
  function blade(a, x, y, z, len, w, h, drop, c1, c2) {
    let last = null
    for (let i = 0; i < 7; i++) {
      const t = i / 6,
        r = len * t,
        width = w * (i == 0 || i == 6 ? 0.046 : sin(Math.PI * t) ** 0.53) * (i % 2 ? 1 : 0.74)
      const p = at(x, y + h * sin(t * 2.35) - drop * t * t, z, a, r)
      const edge = p[1] - 0.42 * width
      const band = [
        at(p[0], edge, p[2], a - Math.PI / 2, width),
        p,
        at(p[0], edge, p[2], a + Math.PI / 2, width),
      ]
      if (last) {
        for (const [j, c] of [
          [0, c1],
          [1, c2],
        ]) {
          const vertices = [last[j], last[j + 1], band[j + 1], band[j]]
          add(
            vertices,
            [
              [0, 2, 1],
              [0, 3, 2],
            ],
            c,
          )
        }
      }
      last = band
    }
  }
  for (let i = 0; i < 8; i++) {
    const x = 0.52 * Math.sin((i / 9) * 1.6)
    shell(
      [
        [x, -0.04 + i * 0.663, 0, 0.47 - i * 0.015],
        [0.52 * sin(((i + 1) / 9) * 1.6), 0.61 + i * 0.663, 0, 0.35 - i * 0.015],
        [0.52 * sin(((i + 1) / 9) * 1.6), 0.66 + i * 0.663, 0, 0.39 - i * 0.015],
      ],
      7,
      ['94512d', 'e39749'],
      0.2 * i,
    )
  }
  for (let i = 0; i < 5; i++) root(0, 0, (i * tau) / 5, 0.76)
  for (let i = 0; i < 9; i++)
    blade(
      (i * tau) / 9,
      0.5,
      5.27,
      0,
      3 + 0.18 * sin(i),
      0.66,
      1.09,
      1.89 + 0.44 * cos(i * 2.4),
      '086239',
      '159049',
    )
  for (let i = 0; i < 6; i++)
    blade(0.34 + (i * tau) / 6, 0.5, 5.3, 0, 2.34, 0.53, 1.51, 0.85, '4ca630', 'a0cb2d')
  for (let i = 0; i < 4; i++)
    crown(
      0.5 + 0.45 * sin(i * 1.57),
      4.93,
      0.45 * cos(i * 1.57),
      0.33,
      ['88401e', 'b96113', 'f5931c', 'ffbf3a'],
      i,
    )
  save('palm')
  return models
}
