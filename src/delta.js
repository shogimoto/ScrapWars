// The western team, its obstacles and the two approaches to the central island.
// Rotate positions through 180° for the eastern team. The island has one shared depot.
export const delta = {
  sectors: [
    [-96, -26, 'hq', -96, -26, 1],
    [-60, -29, 'bot', -69, -29, 1],
    [-55, 14, 'car', -64, 14],
    [-45, -52, '', 0, 0],
    [-81, 53, 'bot', -90, 53],
    [-10, -52, 'car', -10, -61],
    [-12, 23, '', 0, 0],
  ],
  hills: [
    [-106, -56, 6.3],
    [-100, -58, 3.8],
    [-95, -56, 2.1],
    [-69, -45, 4.5],
    [-63, -46, 3],
    [-87, 5, 4.7],
    [-83, 8, 2.7],
    [-107, 36, 6.4],
    [-101, 38, 3.1],
    [-64, 66, 5.1],
    [-61, 61, 2.8],
    [-45, 33, 3.5],
    [-49, 31, 2.6],
    [-19, -24, 3.8],
    [-15, -23, 2.4],
    [-6, 43, 3.7],
    [-11, 43, 2.7],
    [-39, 72, 5.1],
  ],
  walls: [
    [-54, -39, 0],
    [-18, 4, 0],
    [-61, 40, Math.PI / 2],
  ],
  scrap: [
    [-84, -31],
    [-76, -21],
    [-48, 9],
    [-64, 26],
    [-23, -51],
    [-7, 12],
  ],
  fences: [
    [-85, -18, 0.15],
    [-61, -20, 0.13],
    [-71, 23, 0.32],
    [-78, 45, -0.4],
    [-18, -57, -0.2],
  ],
  fleet: [
    [3, -50, -17],
    [4, -76, 26],
    [5, -5, -42],
    [6, -75, -37],
    [7, -83, -11],
    [8, -35, 55],
    [9, -41, 1],
    [10, -24, -44],
    [9, -18, 31],
  ],
  tracks: [
    [
      [-96, -26],
      [-85, -21],
      [-67, -12],
      [-53, -9],
      [-42, -6],
      [-24, -6],
      [-11, -7],
      [0, -5],
    ],
    [
      [-67, -12],
      [-61, -29],
      [-49, -47],
      [-34, -48],
      [-18, -48],
      [-10, -52],
      [9, -55],
      [30, -47],
      [43, -41],
      [55, -37],
    ],
    [
      [-69, -12],
      [-67, -1],
      [-56, 13],
      [-53, 23],
      [-68, 44],
      [-82, 53],
      [-93, 62],
    ],
    [
      [-82, 53],
      [-62, 52],
      [-47, 50],
      [-34, 40],
      [-20, 36],
      [-11, 21],
      [-7, 9],
      [-9, -8],
      [-5, -22],
      [0, -37],
      [-10, -52],
    ],
    [
      [-96, -26],
      [-101, -8],
      [-94, 9],
      [-81, 23],
      [-80, 40],
      [-82, 53],
    ],
  ],
  widths: [2.24, 1.73, 1.97, 1.6, 1.32],
  // Semi-axes and rotation of the wetland basins, independent of the rivers.
  basins: [
    [-82, -51, 12.5, 8.5, 0.36],
    [-63, -58, 11, 7, -0.3],
    [-47, -26, 9.7, 7, -0.95],
    [-78, 0, 9, 7, 0.21],
    [-70, 3, 7, 5.2, 0.35],
    [-46, 21, 10.4, 8, -0.25],
    [-70, 36, 12, 8.3, 0.57],
    [-101, 62, 8, 10, 0.22],
    [-47, 59, 12, 7, 0.14],
    [-15, -36, 10.1, 6.5, 0.15],
    [-19, 15, 8.4, 6.1, -0.28],
    [-5, 29, 8.7, 6.2, 0.7],
    [-17, 66, 10.6, 8.3, -0.67],
    [-100, -4, 8, 5, -0.4],
  ],
  groves: [
    [-110, -38],
    [-91, -41],
    [-88, -64],
    [-60, -69],
    [-52, -62],
    [-74, -34],
    [-53, -32],
    [-39, -34],
    [-90, -11],
    [-79, -16],
    [-65, -20],
    [-56, -2],
    [-46, 3],
    [-45, -13],
    [-48, 24],
    [-58, 32],
    [-74, 11],
    [-82, 18],
    [-101, 20],
    [-98, 46],
    [-84, 66],
    [-64, 54],
    [-51, 43],
    [-42, 66],
    [-24, 47],
    [-20, 3],
    [-14, -12],
    [-20, -30],
    [-12, -46],
    [-20, -62],
    [-6, -71],
    [-6, 18],
    [-18, 29],
    [-25, -72],
    [-40, -70],
    [-91, 31],
    [-77, -73],
    [-108, 70],
    [-110, -10],
    [-56, 73],
    [-69, 23],
  ],
}
export function deltaRiver(z, s) {
  const u = ((s * z - 6) * Math.PI) / 42
  return s * (32 + 4 * Math.sin(u) ** 3 + 1.5 * Math.sin(0.5 * u) ** 3)
}
export const marshes = delta.basins.flatMap(([x, z, w, d, a]) =>
  [1, -1].map((side) => ({ x: x * side, z: z * side, w, d, c: Math.cos(a), s: Math.sin(a), side })),
)
export function depth(p, x, z) {
  const a = (x - p.x) * p.side,
    b = (z - p.z) * p.side
  const u = (a * p.c + b * p.s) / p.w,
    v = (b * p.c - a * p.s) / p.d
  return (
    1 -
    u * u -
    v * v +
    0.13 * Math.cos(a * 0.75 + b * 0.14) +
    0.087 * Math.sin(b * 1.13 - a * 0.43) +
    0.038 * Math.cos(b * 2.7 + a * 1.8)
  )
}
// A few large roots obstruct the shortcut itself. For the other trees leave
// access to crossings, parked vehicles, flag circles and factory doors.
export function growForest({ add, roads, wet, buildings, flags, blockers, props, random }) {
  const avoid = [
    ...buildings,
    ...flags,
    ...blockers,
    ...props,
    ...delta.fleet.flatMap(([t, x, z]) => [1, -1].map((k) => ({ x: x * k, z: z * k, r: 2.6 }))),
  ]
  function pair(x, z, k, palm) {
    const angle = random() * Math.PI * 2
    for (const s of [1, -1]) {
      const tree = { x: s * x, z: s * z, r: k * (palm ? 0.86 : 1.13), mesh: palm ? 'palm' : 'kapok' }
      add(
        tree,
        'tree',
        Math.round((palm ? 31 : 47) * k),
        k * (palm ? 6.6 : 6.25),
        angle + (s < 0 ? Math.PI : 0),
        k,
      )
      avoid.push(tree)
    }
  }
  pair(-49, -8, 1.05, false)
  pair(-39, -6, 0.88, true)
  pair(-67, 44, 1.02, true)
  for (const [x, z] of delta.groves) {
    for (let i = 0, n = 2 + Math.floor(random() * 3); i < 15 && n > 0; i++) {
      const d = i ? 3 + random() * 5.6 : 0,
        a = i * 2.4
      const u = x + d * Math.cos(a),
        v = z + d * Math.sin(a),
        k = 0.75 + random() * 0.46
      if (
        Math.abs(u) > 116 ||
        Math.abs(v) > 80 ||
        Math.hypot(u + 66, v + 12) < 10 ||
        wet(u, v, -1, 2.4) ||
        wet(u, v, 1, 2.4)
      )
        continue
      if (roads.some((path) => path.points.some(([p, q]) => Math.hypot(u - p, v - q) < path.width + 2)))
        continue
      if (marshes.some((p) => Math.abs(p.x - u) < 16 && Math.abs(p.z - v) < 16 && depth(p, u, v) > 0.19))
        continue
      if (avoid.some((p) => Math.hypot(p.x - u, p.z - v) < (p.r || (p.kind === 'flag' ? 4.3 : 6.1)) + 2.6))
        continue
      pair(u, v, k, random() < 0.58)
      n--
    }
  }
}
