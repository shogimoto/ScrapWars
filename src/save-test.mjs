import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
if (!process.argv[2]) {
  for (const map of ['rust', 'frostwerk', 'delta', 'vulkan'])
    execFileSync(process.execPath, [fileURLToPath(import.meta.url), map], { stdio: 'inherit' })
  process.exit(0)
}
const map = (process.env.SCRAP_MAP = process.argv[2])
const { game, init, step, spawn, order, pos, dist, sectors, flags, buildings, scenery, bridges, rng } =
  await import('./sim.js')
const { upgrade } = await import('./industry.js')
const { vents } = await import('./caldera.js')
const { saveGame, readSave, restoreGame } = await import('./saves.js')
const { createSlots } = await import('./save-slots.js')
Math.random = rng(2760)
const ui = (extras = {}) => ({
  selection: [],
  groups: {},
  frameTime: game.time + 5,
  acc: 0.017,
  playing: true,
  slow: true,
  view: { x: 1, z: 0, pitch: 0.6, yaw: 0, width: 30 },
  ...extras,
})
function run(seconds) {
  for (let i = 0; i < Math.round(20 * seconds); i++) step(0.05)
}
init()
const plant = buildings.find((b) => b.kind === 'bot' && b.team === 1),
  level = plant.level
assert(upgrade(plant))
run(7)
const duration = plant.expansion.done
const raw = saveGame(ui({ focus: plant }), 1234)
const info = readSave(raw)
assert.equal(info.map, map)
assert.equal(info.stamp, 1234)
assert.equal(info.time, game.time)
assert.equal(info.state.instantCapture, true)
assert.equal(info.owned, sectors.filter((f) => f.team === 1).length)
// The same simulation from a checkpoint must produce the same result, including
// the next production cycle, CPU orders, IDs and random state.
function advance() {
  run(35)
  assert.equal(plant.level, level + 1)
  return createHash('sha256').update(saveGame(ui(), 5678)).digest('hex')
}
const uninterrupted = advance()
init()
game.instantCapture = false
const loaded = restoreGame(raw)
assert.equal(game.instantCapture, true)
assert.equal(loaded.focus, plant)
assert.equal(loaded.slow, true)
assert.deepEqual(loaded.view, ui().view)
assert.equal(plant.expansion.done, duration)
if (map === 'vulkan') {
  assert.equal(game.lobs.length, 6)
  assert(vents.includes(game.lobs[0].from))
  assert.equal(game.lobs[0].source, game.lobs[0].from)
}
assert.equal(advance(), uninterrupted)
const obstacle = scenery.find((o) => o.kind === 'tree') ?? scenery[0]
Object.assign(obstacle, { hp: 0, stage: 3 })
Object.assign(bridges[0], { hp: 0, repair: 3.5 })
game.crates[0].stock = 0
const damaged = saveGame(ui(), 100)
init()
restoreGame(damaged)
assert.equal(obstacle.hp, 0)
assert.equal(obstacle.stage, 3)
assert.equal(bridges[0].hp, 0)
assert.equal(bridges[0].repair, 3.5)
assert.equal(game.crates[0].stock, 0)
// Check file errors before any live objects or map landmarks are changed.
const before = game.units
for (const bad of [
  '{',
  raw.slice(0, -8),
  raw.replace('"stamp":1234', '"stamp":5'),
  JSON.stringify({ ...JSON.parse(raw), version: 999 }),
]) {
  assert.throws(() => restoreGame(bad), /Spielstand/)
  assert.equal(game.units, before)
  assert.equal(bridges[0].hp, 0)
}
console.log(map, '– Ausbau, Zeitablauf, Kartenobjekte und Dateiprüfung OK')
if (map !== 'rust') process.exit(0)

init()
game.instantCapture = false
game.units = []
const flag = flags.at(-1),
  car = spawn(1, 3, -19, flag.z + 2, 1),
  goal = pos(19, flag.z + 2)
order([car], flag)
order([car], goal, true)
run(2)
const pilot = car.reservedFor
assert(pilot?.parked === car)
const saved = saveGame(ui({ selection: [pilot], groups: { 1: [pilot] } }))
const progress = flag.cap
assert(progress > 0 && progress < 1)
init()
game.instantCapture = true
const restored = restoreGame(saved)
assert.equal(game.instantCapture, false)
const [bot] = restored.selection
assert.equal(bot, restored.groups[1][0])
assert(game.units.includes(bot))
assert.equal(bot.order.target, flag)
assert.equal(bot.queue[0].target, bot.parked)
assert.equal(bot.parked.reservedFor, bot)
assert.equal(flag.cap, progress)
const parked = bot.parked
run(10)
assert.equal(flag.team, 1)
assert(parked.pilot && dist(parked, goal) < 0.4 && !parked.order && !parked.queue.length)
console.log('Pilot, Reservierung, Auswahl, Gruppe und Folgeauftrag OK')
game.instantCapture = true

const { elapsed } = await import('./save-menu.js')
assert.equal(elapsed(59.99999999999), '01:00')
assert.equal(elapsed(59.95), '00:59')
const { physicsEncounter, shelterEncounter } = await import('./drill.js')
for (const setup of [physicsEncounter, shelterEncounter]) {
  init()
  setup()
  const checkWave = setup === physicsEncounter
  for (let i = 0; i < 200; i++) {
    step(0.05)
    if (checkWave ? game.waves.length : game.units.some((u) => u.cover)) break
  }
  restoreGame(saveGame(ui()))
  if (checkWave) {
    const wave = game.waves[0]
    assert(wave.seen instanceof Set)
    assert(wave.cover.every((o) => scenery.includes(o)))
  } else {
    const bot = game.units.find((u) => u.cover)
    assert(scenery.includes(bot.cover.object))
    assert(game.units.includes(bot.cover.threat))
  }
  run(2)
}
console.log('Spieluhr, Druckwellen und Deckung OK')

const storage = new Map()
let full = false
const provider = () => ({
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => {
    if (full) throw Error('quota')
    storage.set(key, value)
  },
})
const slots = createSlots(provider)
let stamp = 0
const capture = () => saveGame(ui(), ++stamp)
slots.put('m1', raw)
for (let t = 60; t <= 240; t += 60) {
  assert(!slots.backup(t - 0.05, capture))
  assert(slots.backup(t, capture))
  assert(!slots.backup(t, capture, true))
}
assert.deepEqual(
  slots.automatic().map((row) => row.stamp),
  [4, 3, 2],
)
assert(slots.backup(241, capture, true))
assert.deepEqual(
  slots.automatic().map((row) => row.stamp),
  [5, 4, 3],
)
assert.equal(slots.get('m1'), raw)
slots.toggle()
assert(!createSlots(provider).enabled)
assert(!slots.backup(400, capture, true))
slots.toggle()
slots.reset(17)
assert(!slots.backup(76, capture))
assert(slots.backup(77, capture))
assert.throws(() => slots.put('m1', 'invalid'))
full = true
assert.throws(() => slots.put('m1', saved), /Speicher/)
assert.throws(() => slots.backup(140, capture), /Speicher/)
assert.equal(slots.get('m1'), raw)
assert.deepEqual(
  slots.automatic().map((row) => row.stamp),
  [6, 5, 4],
)
const blocked = createSlots(() => {
  throw Error('blocked')
})
assert(!blocked.enabled)
assert.throws(() => blocked.get('m2'), /Speicher/)
console.log('Speicherplätze, Automatik, Rotation und Speicherfehler OK')
