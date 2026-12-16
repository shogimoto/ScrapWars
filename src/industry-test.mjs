import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
if (!process.argv[2]) {
  for (const name of ['rust', 'frostwerk', 'delta', 'vulkan'])
    execFileSync(process.execPath, [fileURLToPath(import.meta.url), name], { stdio: 'inherit' })
  process.exit(0)
}
const map = (process.env.SCRAP_MAP = process.argv[2])
const {
  game,
  facilities,
  industry,
  init,
  change,
  order,
  spawn,
  stop,
  eject,
  step,
  sectors,
  buildings,
  dist,
  types,
  rng,
  free,
  route,
  bonus,
} = await import('./sim.js')
const {
  upgrade,
  upgradeTime,
  cancelUpgrade,
  unlocked,
  tier,
  initialLevel,
  outputTime,
  levelBonus,
  serviceRange,
  isFactory,
  catalogue,
} = await import('./industry.js')
const { title } = await import('./maps.js')
Math.random = rng(1782)
function run(n) {
  for (let i = 0; i < Math.round(20 * n); i++) step(0.05)
}
function empty() {
  init(() => 0.85)
  game.units = []
}
const file = map === 'rust' ? '' : map === 'frostwerk' ? 'winter-' : map + '-'
const scene = JSON.parse(readFileSync(new URL('./blender/' + file + 'layout.json', import.meta.url)))
assert.equal(facilities.length, 4)
for (const kind of ['workshop', 'radar']) assert.equal(facilities.filter((p) => p.kind === kind).length, 2)
for (const p of facilities) {
  assert.equal(p.team, 0)
  assert.equal(p.sec.facility, p)
  assert(!p.sec.build && !free(p.x, p.z, 0) && !free(p.x, p.z, 3))
  assert(sectors.every((f) => dist(f, p) >= dist(p.sec, p)))
  assert(scene.facilities.some((q) => q.x === p.x && q.z === p.z && q.kind === p.kind))
  assert(facilities.some((q) => q.x === -p.x && q.z === -p.z && q.kind === p.kind))
  assert(game.units.every((u) => dist(u, p) > u.r + 3.45))
  for (const team of [1, 2]) {
    const u = game.units.find((v) => v.team === team)
    const path = route(u, p.sec)
    assert(path.length && dist(p.sec, path.at(-1)) < 0.1)
  }
}
for (const b of buildings.filter(isFactory)) {
  assert(unlocked(b, b.prod))
  assert(b.level >= 1 && b.level <= 5)
  assert(
    b.x === 0 ||
      buildings.some((o) => o.kind === b.kind && b.x === -o.x && b.z === -o.z && b.level === o.level),
  )
}
assert(!upgrade(buildings[0]))
assert(!upgrade(buildings.find((b) => !b.team)))
for (const kind of ['car', 'bot']) {
  const b = buildings.find((b) => b.kind === kind)
  for (let level = 1; level <= 5; level++) {
    empty()
    b.team = b.sec.team = 1
    b.level = level
    assert.equal(levelBonus(b), 10 * (level - 1))
    assert.equal(outputTime(b), types[b.prod][5] / (1 + 0.1 * (level - 1)))
    for (const t of catalogue(b)) {
      const prev = b.prod
      change(b, t)
      assert.equal(b.prod, tier[t] <= level ? t : prev)
    }
    if (kind === 'bot') {
      b.progress = 0.99999
      step(0.05)
      const u = game.events.find((e) => e.type === 'spawn' && e.info === b).obj
      assert.equal(u.grenades, level === 5 ? 3 : level === 4 ? 1 : 0)
    }
    if (level === 5) {
      assert(!upgrade(b))
      continue
    }
    b.progress = 0.4
    const old = b.prod
    assert(upgrade(b))
    assert(!upgrade(b))
    run(0.5)
    assert.equal(b.progress, 0.4)
    assert(!change(b, 0))
    assert(cancelUpgrade(b))
    assert(!b.expansion)
    assert.equal(b.progress, 0.4)
    assert(upgrade(b))
    const total = upgradeTime(b) / (1 + bonus(1) / 100)
    run(total - 0.1)
    assert(b.expansion && b.level === level && b.progress === 0.4)
    run(0.2)
    assert.equal(b.level, level + 1)
    assert(!b.expansion)
    assert.equal(b.prod, old)
    assert(b.progress > 0.4)
    assert(game.events.some((e) => e.type === 'upgraded' && e.obj === b))
  }
}
empty()
const plant = buildings.find((b) => b.kind === 'bot' && b.team === 1)
plant.level = 3
plant.progress = 0.52
assert(upgrade(plant))
const invader = spawn(2, 0, plant.sec.x, plant.sec.z)
stop(invader)
step(0.05)
assert.equal(plant.team, 2)
assert.equal(plant.level, 3)
assert(!plant.expansion && plant.progress < 0.05)
init()
assert.equal(plant.level, initialLevel(plant))
assert.equal(plant.progress, 0)
for (const b of facilities) {
  empty()
  const scout = spawn(1, 0, b.sec.x, b.sec.z)
  stop(scout)
  run(4.7)
  assert.equal(b.team, 1)
  if (b.kind === 'radar') {
    const foe = spawn(2, 0, 101, -70)
    stop(foe)
    assert(industry.radar(1) && industry.contact(1, foe))
    b.sec.team = 2
    assert(!industry.radar(1) && industry.radar(2))
    assert(!industry.contact(1, foe))
    const guard = spawn(1, 0, foe.x + 9, foe.z)
    assert(industry.contact(1, foe))
  } else {
    scout.hp = 0
    const car = spawn(1, 4, b.sec.x, b.sec.z)
    stop(car)
    car.hp -= 36
    car.pilot.hp -= 16
    run(0.55)
    assert.equal(car.hp, car.max - 27)
    assert.equal(car.pilot.hp, types[0][0] - 12)
    b.sec.team = 2
    run(0.6)
    assert(!b.target && car.hp === car.max - 27)
    b.sec.team = 1
    run(1.6)
    assert.equal(car.hp, car.max)
    assert.equal(car.pilot.hp, types[0][0])
    assert(game.events.some((e) => e.type === 'repaired' && e.info === car))
    car.hp -= 50
    eject(car)
    run(0.6)
    assert(!b.target && car.hp === car.max - 50)
  }
}
for (const b of facilities.filter((b) => b.kind === 'workshop')) {
  empty()
  b.sec.team = 1
  let car
  for (let i = 0; i < 36; i++) {
    const x = b.x + 16 * Math.sin(i),
      z = b.z + 16 * Math.cos(i)
    if (!free(x, z, 3) || route({ x, z, t: 3 }, b.sec).length > 3) continue
    car = spawn(1, 3, x, z)
    break
  }
  car.hp -= 50
  assert.equal(industry.send(b, [car]), 1)
  assert.equal(car.order.kind, 'service')
  run(10)
  assert.equal(car.hp, car.max)
  assert(dist(b, car) < serviceRange)
}
init()
const cpu = buildings.find((b) => b.kind === 'bot' && b.team === 2)
run(70)
assert(game.nextUpgrade > 70)
assert(buildings.some((b) => b.team === 2 && b.expansion))
init()
assert(!facilities.some((b) => b.team || b.target) && !buildings.some((b) => b.expansion))
console.log(
  title,
  'OK – 5 tiers, time and progress, unlocks, capture, radar, service, AI, restart, Blender parity',
)
