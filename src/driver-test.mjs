import assert from 'node:assert/strict'
import { game, types, step, init, order, pos, stop, spawn, exposed, eject, bases, rng } from './sim.js'
function setup(team = 1, vehicle = 4, role = 0, attacker = 0, roll = 0.05) {
  init(typeof roll === 'function' ? roll : () => roll)
  game.units = []
  const car = spawn(3 - team, vehicle, 0, 15, role)
  car.hp -= 33
  car.cd = 90
  const bot = spawn(team, attacker, -6, 15)
  return { car, bot }
}
function advance(t) {
  for (let i = 0; i < Math.round(20 * t); i++) step(0.05)
}
const events = (t) => game.events.filter((e) => e.type === t)

// Both teams, all vehicles, all pilot roles, from an ordinary right click
// or with no order whatsoever. No additional input after the first shot.
for (const team of [1, 2])
  for (const vehicle of [3, 4, 5])
    for (const role of [0, 1, 2]) {
      const { car, bot } = setup(team, vehicle, role)
      order([car], pos(4, 17))
      order([car], pos(9, 18), true)
      const hp = car.hp
      car.pilot.hp = 7
      bot.hp = 34
      if (role === 0) order([bot], car)
      if (role === 1) order([bot], pos(10, 15), false, 'push')
      advance(0.25)
      assert.equal(car.team, 0)
      assert.equal(car.pilot, null)
      assert.equal(car.order, null)
      assert(!car.reservedFor && !car.queue.length && !car.path.length && !car.move && !car.hold)
      assert.equal(events('driverLost').length, 1)
      assert.equal(events('driverLost')[0].info.team, 3 - team)
      assert.equal(events('exit').length + events('boom').length, 0)
      assert.equal(car.hp, hp)
      advance(2)
      assert.equal(car.team, team)
      assert.equal(car.hp, hp)
      assert.deepEqual(car.pilot, { t: bot.t, hp: 34 })
      assert.equal(game.units.length, 1)
      assert.equal(events('enter').length, 1)
      assert.equal(events('enter')[0].detail.takeover, true)
      assert.equal(car.abandonedBy, 0)
      if (role === 1) assert.equal(car.order.kind, 'push')
    }

// At either side of each threshold, damage goes to just one health pool.
for (const [vehicle, chance] of [
  [3, 0.32],
  [4, 0.2],
  [5, 0.13],
]) {
  for (const directed of [true, false])
    for (const [roll, peek, pilotHit] of [
      [chance - 0.0001, false, true],
      [chance, false, false],
      [0.999, true, true],
    ]) {
      const { car, bot } = setup(1, vehicle, 0, 0, roll)
      car.peekHeight = +peek
      assert.equal(exposed(car), peek)
      const hp = car.hp,
        crew = car.pilot.hp
      if (directed) order([bot], car)
      advance(0.25)
      assert.equal(car.hp, hp - (pilotHit ? 0 : types[0][3]))
      assert.equal(car.pilot.hp, crew - (pilotHit ? 8 * (peek ? 2 : 1) : 0))
      assert.equal(!!events('damage')[0].detail?.driver, pilotHit)
      const remaining = car.pilot.hp
      const driver = eject(car)
      assert.equal(driver.hp, remaining)
      order([driver], car)
      step(0.05)
      assert.equal(car.pilot.hp, remaining)
      assert.equal(events('enter')[0].detail.takeover, false)
    }
}

// A fixed sequence of independent rolls covers a whole fight from full
// health, including mixed hull and driver hits and the destruction branch.
for (const directed of [true, false])
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const { car, bot } = setup(1, 4, 0, 0, rng(seed))
    car.hp = car.max
    if (directed) order([bot], car)
    for (let n = 0; n < 50 && car.hp && car.pilot; n++) {
      bot.cd = 0
      advance(0.25)
    }
    const shots = events('damage').filter((e) => e.info === car)
    const crewHits = shots.filter((e) => e.detail?.driver).length
    assert(crewHits > 0 && crewHits < shots.length)
    if (crewHits === 8) {
      assert.equal(car.hp, car.max - (shots.length - crewHits) * types[0][3])
      const remaining = car.hp
      advance(2)
      assert.equal(car.team, 1)
      assert.equal(car.hp, remaining)
    } else {
      assert.equal(car.hp, 0)
      assert(!game.units.includes(car))
      assert.equal(events('boom').length, 1)
      assert.equal(events('driverLost').length, 0)
    }
  }

// A nearby robot can recover its own vehicle. Vehicles cannot board one another.
{
  const { car, bot } = setup(1, 5, 0, 4)
  const friend = spawn(2, 1, 4, 15)
  stop(friend)
  car.pilot.hp = 1
  order([bot], car)
  advance(0.65)
  assert(!car.team && !bot.order)
  order([friend], car)
  advance(0.95)
  assert.equal(car.team, 2)
  assert.equal(car.pilot.t, 1)
  assert.equal(events('enter')[0].detail.takeover, false)
}
// Only one robot can enter during a race.
{
  const { car, bot } = setup()
  car.pilot.hp = 1
  order([bot], car)
  advance(0.2)
  const rival = spawn(2, 1, 3.8, 15)
  advance(0.54)
  assert(rival.order?.hopAt != null && !car.pilot)
  advance(0.8)
  assert.equal(car.team, 2)
  assert.equal(events('enter').length, 1)
  assert.equal(car.pilot.t, 1)
  assert(!bot.order && bot.hp > 0)
}
// X and explicit waypoints still take precedence over an automatic takeover.
for (const mode of ['stop', 'waypoint']) {
  const { car, bot } = setup()
  car.pilot.hp = 2
  if (mode === 'stop') stop(bot)
  else {
    order([bot], car)
    order([bot], pos(-10, 15), true)
  }
  advance(0.5)
  if (mode === 'stop') assert(bot.hold)
  else assert.equal(bot.order.p.x, -10)
  assert(!car.team && !events('enter').length)
}
// Automatic base defence uses the same calculation.
for (const roll of [0.1, 0.9]) {
  init(() => roll)
  game.units = []
  const base = bases[0],
    car = spawn(2, 4, base.x + 9, base.z)
  stop(car)
  car.cd = 10
  advance(0.35)
  assert.equal(car.hp, car.max - (roll > 0.2 ? 18 : 0))
  assert.equal(car.pilot.hp, 60 - (roll < 0.2 ? 15 : 0))
}
console.log('Automatic crew hits, hull damage, takeover, attack-move, queues, base defence and races passed.')
