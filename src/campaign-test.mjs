import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { missions } from './campaign.js'
if (!process.argv[2]) {
  const { readSave } = await import('./saves.js')
  for (const [index, m] of missions.entries()) {
    if (index) assert(m.w > missions[index - 1].w && m.h > missions[index - 1].h)
    const file = execFileSync(process.execPath, [fileURLToPath(import.meta.url), m.id], { encoding: 'utf8' })
    const result = readSave(file)
    assert.equal(result.map, m.id)
    console.log(m.name, m.w * 2, '×', m.h * 2, '– Ziele, Fortsetzung, Sieg und Neustart OK')
  }
  process.exit(0)
}
process.env.SCRAP_MAP = process.argv[2]
const { mission } = await import('./maps.js')
const { init, game, rng, step, sectors, buildings, scenery, bridges, bases, order, change, free, W, H } =
  await import('./sim.js')
const { upgrade } = await import('./industry.js')
const { currentTask } = await import('./campaign-panel.js')
const { saveGame, restoreGame } = await import('./saves.js')
Math.random = rng(14)
init()
const ours = () => game.units.filter((u) => u.team === 1)
assert.equal(W, mission.w)
assert.equal(H, mission.h)
assert.equal(game.units.length, mission.units.length)
assert.equal(game.lesson, 0)
assert.equal(game.crates.length, mission.cases.length)
assert(scenery.every((o) => Math.abs(o.x) < W && Math.abs(o.z) < H && o.mesh !== 'rock--2'))
assert(sectors.every((f) => f.build?.kind === 'hq' || free(f.x, f.z, 0)))
const snapshot = () =>
  saveGame({
    selection: ours(),
    groups: { 1: ours() },
    frameTime: game.time,
    acc: 0,
    playing: true,
    slow: false,
    view: { x: 0, z: 0, pitch: 1, yaw: 0.1, width: 70 },
  })
function cycle() {
  const state = snapshot(),
    stage = game.lesson,
    time = game.time
  init()
  const ui = restoreGame(state)
  assert.equal(game.time, time)
  assert.equal(game.lesson, stage)
  assert.deepEqual(
    ui.selection.map((u) => u.id),
    ours().map((u) => u.id),
  )
  assert(currentTask(ui.selection, null, () => 1).target)
}
function until(check, max) {
  for (let i = 0; i < max * 20 && !check(); i++) {
    step(0.05)
    game.events = []
    if (i === 20 && !game.winner) cycle()
  }
  assert(check(), mission.name + ' at ' + game.time + ' phase ' + game.lesson)
}
const goal = (phase) => () => game.lesson === phase
const won = () => game.winner === 1
let transferable
switch (mission.no) {
  case 1: {
    assert.equal(ours().length, 1)
    assert.equal(game.units.length, 1)
    assert.equal(ours()[0].t, 0)
    order(ours(), sectors[0])
    until(goal(1), 15)
    assert.equal(sectors[0].team, 1)
    transferable = snapshot()
    order(ours(), sectors[1])
    until(won, 18)
    assert.equal(sectors[1].build.team, 1)
    break
  }
  case 2: {
    assert(!game.units.some((u) => u.team === 2))
    assert(change(buildings[0], 1))
    until(goal(1), 15)
    order(
      [ours().find((u) => u.t === 1)],
      game.units.find((u) => u.t === 3),
    )
    until(goal(2), 10)
    order([ours().find((u) => u.t === 3)], sectors[1])
    until(() => ours().some((u) => u.parked), 12)
    transferable = snapshot()
    cycle()
    until(won, 15)
    assert.equal(ours().find((u) => u.t === 3).pilot.t, 1)
    assert.equal(sectors[1].team, 1)
    break
  }
  case 3: {
    assert(!bridges[0].hp)
    order(ours(), game.crates[0])
    until(goal(1), 15)
    assert(ours().some((u) => u.grenades === 3))
    order(ours(), bridges[0])
    until(() => bridges[0].repair > 1, 18)
    transferable = snapshot()
    until(goal(2), 10)
    assert.equal(bridges[0].hp, bridges[0].max)
    order(ours(), sectors[3])
    until(won, 42)
    assert.equal(sectors[3].facility.team, 1)
    break
  }
  case 4: {
    const depot = sectors[1].build
    assert(!change(depot, 4))
    assert(upgrade(depot))
    until(goal(1), 20)
    assert(change(depot, 4))
    until(goal(2), 24)
    assert(ours().some((u) => u.t === 4))
    order(ours(), sectors[6])
    until(goal(3), 55)
    assert.equal(sectors[6].facility.team, 1)
    transferable = snapshot()
    order(ours(), bases[1])
    until(won, 60)
    assert.equal(bases[1].hp, 0)
    break
  }
}
assert.equal(game.winner, 1)
init()
assert(!game.winner && !game.time && !game.lesson)
assert.equal(game.units.length, mission.units.length)
if (mission.broken) assert.equal(bridges[0].hp, 0)
process.stdout.write(transferable)
