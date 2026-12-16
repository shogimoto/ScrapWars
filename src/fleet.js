// The first six IDs are the original units. The same catalogue drives
// production, the HUD, the physics and the two sets of models.
export const names = [
  'Bolt',
  'Zip',
  'Brutus',
  'Flitzer',
  'Walze',
  'Koloss',
  'Blitz',
  'Flicker',
  'Komet',
  'Wächter',
  'Bollwerk',
]
export const types = [
  // Health, travel speed, reach, points per hit, recovery, build time, footprint.
  [60, 4.7, 7, 9, 1, 15, 0.74],
  [40, 7, 6, 6, 0.78, 20, 0.62],
  [125, 3.8, 8, 18, 1.35, 35, 0.89],
  [100, 7.8, 8, 12, 0.8, 30, 1.12],
  [205, 4.9, 10, 31, 1.55, 50, 1.38],
  [345, 3.35, 11, 52, 2.1, 80, 1.65],
  [122, 8.35, 8.8, 7, 1.46, 38, 1.26],
  [168, 5.6, 7, 8, 1.33, 46, 1.36],
  [147, 3.92, 15.5, 42, 3.16, 68, 1.53],
  [175, 0, 13, 9, 0.46, 37, 1.69],
  [280, 0, 16.5, 46, 2.44, 62, 1.95],
]
export const descriptions = [
  'Allrounder',
  'Schneller Späher',
  'Schwere Infanterie',
  'Schneller Buggy',
  'Mittlerer Panzer',
  'Schwerer Panzer',
  'Sechs Räder · Feuert drei schnelle Impulse pro Salve',
  'Werkstattwagen · Repariert verbündete Fahrzeuge und Geschütze in der Nähe',
  'Kettenfahrzeug · Große Reichweite und Flächenschaden',
  'Stationär · Kurze Schussfolge · Reichweite 13 m',
  'Stationär · Flächenschaden · Reichweite 16,5 m',
]
export const armedPost = (t) => t === 9 || t === 10
export const gear = (t) => (t === 6 || t === 7 ? 3 : t === 8 ? 5 : t)
export const postRadius = 19,
  serviceRadius = 7.5
export const roof = [0, 0, 0, 2.05, 2.52, 2.97, 2.52, 2.52, 2.52, 2.52, 2.52]
export const startFleet = [
  [6, -48, 14],
  [7, -72, -22],
  [8, -29, -42],
  [9, -34, 13],
  [10, -16, 29],
  [9, -56, 33],
]
export const depots = [3, 4, 5, 6, 7, 8, 9, 10]
