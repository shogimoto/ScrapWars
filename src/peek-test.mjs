import assert from 'node:assert/strict'
import { init, step, game, spawn, order, pos, stop, intercept, dist, types, free, surfaceAt } from './sim.js'
import { joinSquad } from './tactics.js'
import { shelterEncounter } from './drill.js'

function wait(test, limit = 110) {
  for (let i = 0; i < limit && !test(); i++) step(0.05)
  assert(test(), 'Timed out at ' + game.time + ' waiting for ' + test)
}
const shots = (bot) => game.events.filter((e) => e.type === 'shot' && e.obj === bot && e.detail?.fromCover)
function scene(rock, team, t) {
  init(() => 0.8)
  game.units = []
  const x = rock ? -43.47 : -38.9,
    z = rock ? -50.07 : -16.3
  const bot = spawn(team, t, x, z),
    buddy = spawn(team, 2, x - (rock ? 2 : 1.1), z - 3.6)
  const foe = spawn(3 - team, 2, x + 5.75, z - 0.6)
  joinSquad([bot, buddy])
  stop(foe)
  return { bot, buddy, foe }
}
for (const rock of [false, true])
  for (const team of [1, 2])
    for (const t of [0, 1, 2]) {
      const { bot, buddy, foe } = scene(rock, team, t)
      wait(() => bot.cover?.peek?.phase === 'look')
      const cover = bot.cover,
        home = cover.peek.home
      assert(intercept(foe, bot) !== bot)
      assert.equal(cover.object.kind, rock ? 'rock' : 'wall')
      let firedAt
      const seen = new Set()
      for (let n = 0; n < 100 && cover.peek; n++) {
        assert(bot.cover === cover)
        assert(cover.partner === buddy && buddy.protects === bot)
        assert(free(bot.x, bot.z))
        assert.notEqual(surfaceAt(bot.x, bot.z), 'water')
        seen.add(cover.peek.phase)
        if (cover.peek.phase === 'aim') buddy.cd = 9
        const before = foe.hp,
          start = pos(bot.x, bot.z)
        step(0.05)
        assert(dist(start, bot) < 0.85)
        if (cover.peek?.shotAt === game.time) {
          assert(intercept(bot, foe) === foe && intercept(foe, bot) === bot)
          assert(dist(bot, foe) <= types[t][2])
          firedAt = game.time
          assert.equal(before, foe.hp)
          assert(game.projectiles.some((p) => p.source === bot && p.target === foe))
          assert(bot.cd > 0)
        }
      }
      assert.deepEqual([...seen], ['look', 'out', 'aim', 'fire', 'back'])
      assert(cover.downUntil > game.time && bot.response === 'hidden')
      assert(dist(bot, home) < 0.15 && intercept(foe, bot) !== bot)
      wait(() => bot.cover !== cover)
      const contact = game.events.find(
        (e) => e.type === 'damage' && e.obj === bot && e.info === foe && e.detail.origin.born === firedAt,
      )
      assert.equal(contact?.detail.loss, types[t][3])
      assert.equal(shots(bot).length, 1)
      assert(shots(bot)[0].info === foe)
    }
console.log('Peek, one hit, duck and support OK on both teams, all three robots and both shelters')

function practice(rock = false, phase = 'aim') {
  init(() => 0.8)
  const [bot, buddy] = shelterEncounter(rock),
    foe = game.units.at(-1)
  wait(() => bot.cover?.peek?.phase === phase)
  assert(foe === bot.cover.threat)
  return { bot, buddy, foe, cover: bot.cover, home: bot.cover.peek.home }
}
for (const reason of ['gone', 'far', 'neutral', 'friendly', 'occupied']) {
  const { bot, foe, cover, home } = practice()
  if (reason === 'gone') foe.hp = 0
  if (reason === 'far') foe.x = -22
  if (reason === 'neutral') Object.assign(foe, { t: 3, team: 0, pilot: null })
  if (reason === 'friendly') foe.team = bot.team
  if (reason === 'occupied') spawn(1, 2, bot.x, bot.z)
  step(0.05)
  assert(cover.peek?.phase === 'back', reason)
  wait(() => cover.downUntil > game.time)
  assert.equal(shots(bot).length, 0)
  assert(dist(bot, home) < 0.15)
}
{
  const { bot, foe, buddy, cover, home } = practice(false, 'look')
  foe.hp = 1
  buddy.cd = 9
  wait(() => cover.downUntil > game.time)
  assert.equal(shots(bot).length, 1)
  assert(!foe.hp && dist(bot, home) < 0.15)
}
{
  const { bot, foe, cover } = practice(true)
  const hp = bot.hp
  order([foe], bot)
  foe.cd = 0.02
  wait(() => bot.hp < hp)
  assert(['aim', 'fire', 'back'].includes(cover.peek?.phase) && intercept(foe, bot) === bot)
  wait(() => cover.downUntil > game.time)
  assert(intercept(foe, bot) !== bot)
}
for (const reason of ['stop', 'move', 'destroyed']) {
  const { bot, cover } = practice()
  if (reason === 'stop') stop(bot)
  if (reason === 'move') order([bot], pos(-49, -21))
  if (reason === 'destroyed') cover.object.hp = 0
  step(0.05)
  assert(bot.cover !== cover)
  assert.equal(shots(bot).length, 0)
}
{
  const { bot } = scene(false, 1, 0)
  wait(() => bot.cover?.arrived)
  const original = bot.cover
  bot.cd = 40
  wait(() => bot.cover !== original)
  assert(!original.tried && !shots(bot).length)
}
console.log(
  'Retreat on lost target or occupied edge, finishing hit, return fire, commands, destroyed cover and cooldown OK',
)
