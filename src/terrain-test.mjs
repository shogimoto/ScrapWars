import assert from 'node:assert/strict'
import {
  game,
  init,
  step,
  spawn,
  order,
  pos,
  dist,
  river,
  bridges,
  blockers,
  rocks,
  props,
  free,
  route,
  intercept,
  types,
  surfaceAt,
} from './sim.js'
import { pace } from './terrain.js'

function reset() {
  init(() => 0.9)
  game.units = []
}
function run(seconds) {
  for (let i = 0; i < Math.round(seconds * 20); i++) step(0.05)
}
reset()
assert.equal(rocks.length, 48)
assert.equal(blockers.length - rocks.length, 18)
assert.equal(props.length, 90)
for (const p of blockers) assert(!free(p.x, p.z, 0))

// Test complete journeys. There is a shortcut through the water here,
// but vehicles have to leave the line of travel to get to the bridge.
const x = river(-22, -1)
for (let t = 0; t < 6; t++) {
  reset()
  assert.equal(free(x, -22, t), t < 3)
  const u = spawn(1, t, x - 7, -22),
    b = pos(x + 7, -22),
    seen = new Set()
  order([u], b)
  while (dist(u, b) > 0.4 && game.time < 12) {
    step(0.05)
    seen.add(u.surface)
    if (t >= 3) assert(free(u.x, u.z, t))
  }
  assert(dist(u, b) < 0.4)
  assert.equal(seen.has('water'), t < 3)
  assert.equal(seen.has('bridge'), t >= 3)
  reset()
  const v = spawn(1, t, -50, -22)
  order([v], pos(-45, -22))
  step(0.05)
  assert.equal(v.surface, 'dune')
  assert(Math.abs(v.walk - 0.05 * types[t][1] * 1.12 * pace('dune', t)) < 1e-6)
}

// A queued move has to use the opening, while adjacent panels remain solid.
reset()
const wall = blockers.find((o) => o.x === -37 && o.z === -9)
const scrap = props.find((p) => p.x === -42 && p.z === -9.6)
const near = pos(-41, -9),
  far = pos(-33, -9),
  end = pos(-31, -9)
assert.equal(intercept(near, far), wall)
assert.equal(intercept(far, near), wall)
assert(route({ ...near, t: 4 }, end).some((p) => Math.abs(p.z + 9) > 4))
const tank = spawn(1, 4, -46, -9)
order([tank], wall)
order([tank], end, true)
run(2.15)
assert.equal(wall.hp, 22)
assert.equal(wall.stage, 2)
assert(!free(wall.x, wall.z))
run(2)
assert.equal(wall.hp, 0)
assert.equal(wall.stage, 3)
assert.equal(intercept(near, far), far)
assert(free(wall.x, wall.z))
assert.equal(surfaceAt(wall.x, wall.z), 'rubble')
assert(!route({ ...near, t: 4 }, end).some((p) => Math.abs(p.z + 9) > 2))
run(3.55)
assert(dist(tank, end) < 0.4)
assert.equal(scrap.hp, 0)
for (const z of [-5, -13]) assert(!free(-37, z))
reset()
assert.equal(wall.hp, wall.max)
assert.equal(scrap.hp, scrap.max)
assert(!free(wall.x, wall.z))

const rock = rocks.find((o) => o.x === -103.5 && o.z === 21)
const heavy = spawn(1, 5, rock.x + 10, rock.z)
order([heavy], rock)
run(5)
assert.equal(rock.hp, 0)
assert.equal(surfaceAt(rock.x, rock.z), 'rubble')
assert(free(rock.x, rock.z))
reset()
assert(!free(rock.x, rock.z))
assert(bridges.every((b) => surfaceAt(b.x, b.z) === 'bridge'))
console.log(
  'Terrain OK: six unit types, crossing routes, speed, cover, queued breakthrough, crushing, rubble and reset',
)
