// Scrap-built fleet. Dimensions are local to the moving body and shared
// by the classic WebGL builder and Blender's bevelled mesh workshop.
export const fleetParts = {}
const paint = 'ff6017',
  trim = 'ffad35',
  deep = 'ae3016',
  night = '142033',
  steel = '435872',
  iron = '778ca0',
  jet = '0b121e',
  cream = 'fff0c8',
  glass = '175276',
  gold = 'ffb32a',
  light = 'bdcfd5',
  mint = '46ffac',
  green = '096955',
  ruby = 'fc4840'
const sides = [-1, 1]
let parts
const start = (name) => {
  parts = fleetParts[name] = []
}
function box(x, y, z, w, h, d, c, bevel = 0.04, yaw = 0, tilt = 0, roll = 0) {
  parts.push(['box', x, y, z, w, h, d, c, Math.min(bevel, 0.38 * Math.min(w, h, d)), yaw, tilt, roll])
}
function round(x, y, z, r, h, c, tilt = 0, sides = 12) {
  parts.push(['round', x, y, z, r, h, 0, c, 0.035, 0, tilt, 0, sides])
}
function lens(x, y, z, r, c) {
  round(x, y, z, r, 0.16, jet, Math.PI / 2)
  round(x, y, z + 0.089, r * 0.74, 0.07, c, Math.PI / 2)
  round(x - r * 0.12, y + r * 0.12, z + 0.124, r * 0.33, 0.024, cream, Math.PI / 2, 8)
}
function stripe(x, y, z, w, d) {
  box(x, y, z, w, 0.049, d, night)
  for (let i = 0; i < 4; i++)
    box(x + ((i - 1.5) * w) / 4, y + 0.03, z, w * 0.117, 0.04, d * 0.97, gold, 0.005, 0.28)
}
for (const t of [6, 7, 8]) {
  start('vehicle' + t)
  box(0, 1.14, 0, 2.52, 0.79, 3.8, deep, 0.15)
  box(0, 1.4, 0, 2.62, 0.52, 3.72, paint, 0.11)
  box(0, 1.02, 1.94, 2.64, 0.27, 0.25, night, 0.055)
  for (const s of sides) {
    box(s * 1.27, 1.44, 0, 0.7, 0.25, 3.88, steel, 0.068)
    box(s * 1.26, 1.572, 0, 0.64, 0.14, 3.72, paint)
    box(s * 0.87, 1.28, -1.92, 0.55, 0.18, 0.11, ruby)
    lens(s * 0.92, 1.35, 1.9, 0.23, cream)
    for (let i = -1; i <= 1; i++) box(s * 1.29, 1.663, i * 1.29, 0.49, 0.038, 0.15, trim)
  }
  for (let i = -2; i <= 2; i++) box(i * 0.19, 1.33, 1.945, 0.099, 0.36, 0.15, steel)
  if (t === 6) {
    box(0, 1.93, 0.11, 2.11, 1.15, 2.39, night, 0.21)
    box(0, 2.28, -0.22, 2.26, 0.55, 2.02, paint, 0.124)
    box(0, 1.98, 1.23, 1.83, 0.56, 0.14, glass, 0.05, 0, -0.32)
    for (const s of sides) {
      box(s * 0.31, 1.692, 1.55, 0.174, 0.059, 0.71, cream)
      box(s * 1.21, 1.87, 0.71, 0.42, 0.49, 2.53, steel, 0.1)
      box(s * 1.21, 1.94, 0.39, 0.45, 0.44, 1.41, paint, 0.08)
      lens(s * 1.21, 1.88, 2.03, 0.256, gold)
      box(s * 0.91, 1.84, -1.51, 0.19, 0.68, 0.22, iron, 0.04, 0, -0.28)
      box(s * 0.93, 2.547, -0.2, 0.121, 0.046, 1.73, cream)
    }
    box(0, 2.12, -1.65, 2.78, 0.17, 0.51, jet, 0.058, 0, 0.15)
    stripe(0, 2.26, -1.69, 1.24, 0.29)
  }
  if (t === 7) {
    box(0, 2, 0.26, 2.11, 1.02, 2.98, cream, 0.19)
    box(0, 2, 1.75, 1.92, 0.59, 0.16, night, 0.052, 0, -0.14)
    box(0, 2, 1.823, 1.73, 0.41, 0.098, glass, 0.03, 0, -0.14)
    box(0, 2.48, 1.04, 2.29, 0.16, 1.57, paint, 0.055)
    box(0, 2.59, 1.21, 1.45, 0.12, 0.43, night)
    for (const s of sides) {
      box(s * 0.355, 2.692, 1.21, 0.61, 0.16, 0.34, mint)
      box(s * 1.27, 1.93, -0.33, 0.75, 1.14, 2.28, green, 0.14)
      box(s * 1.27, 2.52, -0.33, 0.79, 0.18, 2.31, cream)
      box(s * 1.27, 2.631, -0.33, 0.249, 0.053, 1.092, green)
      box(s * 1.27, 2.634, -0.33, 0.64, 0.059, 0.271, green)
      box(s * 1.665, 1.93, -0.36, 0.063, 0.71, 0.26, cream)
      box(s * 1.665, 1.93, -0.36, 0.065, 0.247, 0.75, cream)
      round(s * 0.52, 1.91, -1.54, 0.32, 1, steel)
      round(s * 0.52, 2.4, -1.54, 0.29, 0.145, mint)
    }
    stripe(0, 1.72, -1.42, 0.51, 0.38)
  }
  if (t === 8) {
    box(0, 2, -0.12, 2.11, 1.08, 2.48, paint, 0.18)
    box(0, 1.96, 1.12, 1.26, 0.42, 0.53, night, 0.1)
    lens(0, 1.99, 1.43, 0.234, '6fe4ff')
    for (const s of sides) {
      const x = s * 1.44
      box(x, 2.19, 0, 1.1, 1.32, 3.18, night, 0.17, 0, -0.16)
      box(x, 2.46, -0.11, 1.135, 0.91, 2.63, paint, 0.15, 0, -0.16)
      for (let j = 0; j < 3; j++)
        box(x, 2.84 + j * 0.069, -0.77 + j * 0.429, 1.056, 0.087, 0.189, steel, 0.024, 0, -0.16)
      for (const row of sides)
        for (const col of sides)
          lens(x + 0.244 * col, 2.45 + 0.253 * row, 1.59 - 0.04 * row, 0.229, row < 0 ? ruby : gold)
      box(x, 3.08, 0.96, 0.93, 0.055, 0.23, cream, 0.01, 0, -0.16)
    }
  }
}
for (const t of [9, 10]) {
  const big = t === 10
  start('plinth' + t)
  const r = big ? 1.82 : 1.55
  round(0, 0.27, 0, r, 0.51, night, 0, 12)
  round(0, 0.57, 0, r * 0.947, 0.29, steel, 0, 12)
  round(0, 0.76, 0, r * 0.86, 0.23, iron, 0, 16)
  round(0, 0.98, 0, 1.18, 0.4, jet, 0, 16)
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      x = Math.sin(a) * r,
      z = Math.cos(a) * r
    box(x, 0.34, z, 0.8, 0.67, 0.91, steel, 0.109, a)
    box(x, 0.647, z, 0.69, 0.14, 0.76, night, 0.029, a)
    box(x, 0.733, z, 0.643, 0.056, 0.21, gold, 0.016, a)
    round(x * 0.764, 0.84, z * 0.764, 0.096, 0.155, light, 0, 8)
  }
  start('vehicle' + t)
  round(0, 1.24, 0, big ? 1.56 : 1.32, 0.37, deep, 0, 16)
  round(0, 1.516, 0, 1.27, 0.28, paint, 0, 20)
  if (big) {
    box(0, 1.983, -0.23, 2.87, 1.135, 2.42, paint, 0.23)
    box(0, 1.99, 1.01, 1.59, 1.21, 1.15, night, 0.139)
    round(0, 2.105, 2.14, 0.427, 1.95, iron, Math.PI / 2)
    for (const z of [1.73, 2.05, 2.37, 2.83])
      round(0, 2.105, z, 0.554, 0.207, z === 2.83 ? jet : steel, Math.PI / 2)
    lens(0, 2.1, 3.09, 0.47, gold)
    for (const s of sides) {
      box(s * 1.32, 1.96, -0.27, 0.48, 1.46, 2.28, steel, 0.103)
      box(s * 1.32, 2.68, -0.27, 0.526, 0.15, 2.238, paint)
      for (let j = -1; j <= 1; j++) box(s * 1.34, 2.782, -0.39 + j * 0.44, 0.378, 0.051, 0.157, cream)
      lens(s * 1.078, 2, 1, 0.21, ruby)
    }
  } else {
    round(0, 1.99, 0, 1.19, 1.14, paint, 0, 16)
    box(0, 1.95, 0.85, 1.73, 0.57, 0.72, night, 0.12)
    box(0, 1.98, 1.213, 1.35, 0.17, 0.07, '87f9ef')
    for (const s of sides) {
      box(s * 1.18, 1.99, 0.1, 0.753, 0.929, 1.91, steel, 0.134)
      box(s * 1.18, 2.44, 0.132, 0.79, 0.243, 1.69, paint, 0.084)
      round(s * 1.18, 2, 1.48, 0.24, 1.72, night, Math.PI / 2)
      for (const z of [1.33, 1.72, 2.11]) round(s * 1.18, 2, z, 0.305, 0.132, iron, Math.PI / 2)
      lens(s * 1.18, 2, 2.35, 0.296, gold)
    }
  }
}

// Sector buildings. The scanner head has its own pivot above the radar tower.
start('radar')
for (const [y, r, h, c] of [
  [0.26, 3.55, 0.52, night],
  [0.62, 3.33, 0.27, iron],
  [0.93, 2.96, 0.4, deep],
  [1.35, 2.76, 0.49, paint],
  [1.89, 2.61, 0.62, night],
  [2.28, 2.73, 0.19, light],
  [2.58, 2.49, 0.47, steel],
  [2.97, 2.01, 0.31, paint],
  [3.32, 1.56, 0.42, night],
  [3.62, 1.34, 0.22, gold],
  [4.15, 0.85, 0.85, iron],
  [4.65, 1.22, 0.19, jet],
])
  round(0, y, 0, r, h, c, 0, 20)
for (let i = 0; i < 16; i++) {
  const a = (i * Math.PI) / 8,
    x = Math.sin(a),
    z = Math.cos(a)
  box(x * 2.6, 1.9, z * 2.6, 0.79, 0.33, 0.15, i % 4 === 0 ? mint : glass, 0.055, a)
  box(x * 3.17, 0.77, z * 3.17, 0.38, 0.07, 0.45, i % 2 ? steel : gold, 0.025, a)
  if (i % 4 === 2) box(x * 2.96, 1.32, z * 2.96, 0.53, 1.39, 0.5, night, 0.086, a)
}
start('scanner')
round(0, 0.28, 0, 0.89, 0.73, paint)
for (const s of sides) {
  box(1.03 * s, 0.85, 0, 0.38, 1.88, 0.8, steel, 0.14, 0, 0.16)
  box(1.03 * s, 1.58, 0, 0.47, 0.73, 0.85, trim, 0.16)
}
const angle = 0.91
for (const [z, r, h, c] of [
  [-0.43, 0.81, 0.65, night],
  [-0.17, 1.35, 0.35, paint],
  [0.05, 1.85, 0.23, iron],
  [0.23, 2.17, 0.18, steel],
  [0.36, 2.5, 0.19, paint],
  [0.5, 2.65, 0.18, cream],
  [0.605, 2.49, 0.065, night],
  [0.656, 2.31, 0.053, light],
  [0.704, 2, 0.057, cream],
  [0.77, 0.57, 0.17, iron],
  [1.65, 0.089, 1.91, night],
  [2.62, 0.31, 0.52, deep],
  [2.92, 0.23, 0.15, ruby],
]) {
  round(0, 1.65 + Math.cos(angle) * z, Math.sin(angle) * z, r, h, c, angle, 24)
}
start('workshop')
box(0, 0.23, 0, 7.61, 0.49, 6.1, night, 0.19)
box(0, 0.56, 0, 7.34, 0.26, 5.91, iron, 0.1)
box(0, 1.91, -0.32, 6.96, 2.92, 4.92, steel, 0.16)
box(0, 3.56, -0.13, 7.4, 0.61, 5.74, deep, 0.15)
box(0, 3.98, -0.13, 7.55, 0.52, 5.85, paint, 0.18)
box(0, 4.25, -0.13, 6.87, 0.2, 5.27, jet, 0.11)
box(0, 4.44, -0.13, 4.79, 0.23, 4.73, green, 0.14)
box(0, 4.61, -0.13, 3.71, 0.19, 1.14, mint, 0.05)
box(0, 4.62, -0.13, 1.14, 0.18, 3.71, mint, 0.05)
for (const s of sides) {
  box(3.28 * s, 2.11, 2.39, 0.76, 3.12, 0.86, paint, 0.1)
  box(3.28 * s, 1.22, 2.41, 0.84, 1.51, 0.97, night, 0.1)
  box(3.28 * s, 2.69, 2.85, 0.39, 0.79, 0.12, mint)
  box(3.42 * s, 1.97, -0.31, 0.38, 1.39, 3.66, night)
  for (let i = 0; i < 5; i++) {
    box(3.64 * s, 2.08, -1.69 + i * 0.68, 0.09, 0.8, 0.41, glass)
    box(2.94 * s, 4.38, -1.77 + i * 0.82, 0.64, 0.19, 0.53, iron)
  }
  box(1.42 * s, 1.93, 2.16, 2.69, 2.6, 0.31, jet)
  for (let i = 0; i < 6; i++) box(1.42 * s, 1.09 + i * 0.353, 2.36, 2.36, 0.281, 0.12, i === 4 ? glass : iron)
  box(1.41 * s, 3.17, 2.75, 2.23, 0.19, 0.15, cream)
  stripe(1.41 * s, 0.72, 2.64, 2.5, 0.68)
}
box(0, 2.01, 2.46, 0.36, 2.88, 0.82, night)
