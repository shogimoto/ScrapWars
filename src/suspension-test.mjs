import assert from 'node:assert/strict'
import { suspension, bounce, jolt } from './suspension.js'
import { types } from './sim.js'

function vehicle(t, id = 1) {
  return { t, id, pilot: {}, walk: 0, move: false }
}
function motion(s) {
  return Math.max(Math.abs(s.lift), Math.abs(s.pitch), Math.abs(s.roll))
}
// Feed the actual 20 Hz simulation distance to the renderer at different rates.
function run(t, hz, turn = 0) {
  const car = vehicle(t),
    s = suspension(car)
  let peak = 0,
    cycles = 0,
    last = 0,
    lean = 0,
    stopping = 0
  for (let i = 0; i < 8 * hz; i++) {
    const time = i / hz
    car.move = time >= 1 && time < 6
    car.walk = (Math.min(100, Math.max(0, Math.floor((time - 1) * 20) + 1)) * types[t][1] * 1.12) / 20
    const before = { ...car }
    bounce(s, car, time, 1 / hz, turn)
    assert.deepEqual(car, before)
    assert(motion(s) <= 0.215)
    if (time >= 2 && time < 6) {
      peak = Math.max(peak, motion(s))
      lean += s.roll / (4 * hz)
      if (s.lift > 0 && last <= 0) cycles++
      last = s.lift
    }
    if (time >= 6 && time < 6.55) stopping = Math.max(stopping, s.pitch)
  }
  assert(peak > 0.085 && stopping > 0.05)
  assert(motion(s) < 0.04 && s.speed < 1e-6)
  return { cycles, peak, lean }
}
for (const t of [3, 4, 5]) {
  const car = vehicle(t),
    free = { ...car, pilot: null }
  const parked = suspension(free)
  for (let i = 0; i < 100; i++) bounce(parked, free, i / 20, 0.05, 0)
  assert.equal(motion(parked), 0)
  const still = suspension(car)
  let rumble = 0
  for (let i = 0; i < 100; i++) {
    bounce(still, car, i / 20, 0.05, 0)
    if (i > 50) rumble = Math.max(rumble, motion(still))
  }
  assert(rumble > 0.01 && rumble < 0.04)
  for (let i = 0; i < 15; i++) jolt(still, 0.18, -0.21)
  bounce(still, car, 5, 0.05, 0)
  assert(still.pitch > 0 && still.roll < 0)
  for (let i = 0; i < 10; i++) bounce(still, car, 5 + 0.25 * i, 0.25, 0)
  assert(motion(still) < 0.04)
  assert(run(t, 60, 4).lean > 0.05 && run(t, 60, -4).lean < -0.05)
  const slow = run(t, 20),
    fast = run(t, 120)
  assert(Math.abs(slow.cycles - fast.cycles) <= 1)
  assert(Math.abs(slow.peak - fast.peak) < 0.04)
}
const [light, medium, heavy] = [3, 4, 5].map((t) => run(t, 60))
assert(light.cycles > medium.cycles && medium.cycles > heavy.cycles)
console.log('Suspension tests passed. Bounce cycles over 4 s:', light.cycles, medium.cycles, heavy.cycles)
