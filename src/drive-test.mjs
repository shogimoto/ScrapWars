import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DriveField } from './drive-audio.js'
import { DriveMixer, Engine, RunningGear } from './drive-model.js'
import { types } from './sim.js'

// Keep the entire drive path independent of tone generators and sample players.
for (const name of ['drive-audio', 'drive-model', 'drive-processor']) {
  const code = readFileSync(new URL('./' + name + '.js', import.meta.url), 'utf8')
  assert.doesNotMatch(code, /Oscillator|createBufferSource|decodeAudioData|PeriodicWave|Math\.(?:sin|cos)\(/)
}
function packet(t, fields = {}) {
  return { id: 22, t, start: true, speed: 0, turn: 0, bridge: false, gain: 0.92, pan: 0, ...fields }
}
function rms(mixer, seconds) {
  const n = Math.ceil((mixer.rate * seconds) / 128)
  const l = new Float32Array(128),
    r = l.slice()
  let left = 0,
    right = 0
  for (let i = 0; i < n; i++) {
    mixer.process(l, r)
    for (let j = 0; j < 128; j++) {
      assert(Math.abs(l[j]) <= 1.32 && Math.abs(r[j]) <= 1.32)
      left += l[j] ** 2
      right += r[j] ** 2
    }
  }
  return [left, right].map((v) => Math.sqrt(v / (n * 128)))
}
for (const t of [3, 4, 5]) {
  // Same odometer distance at different speeds must engage the same
  // number of links, up to link tolerances. Stopped wheels are silent.
  for (const speed of [2, 4]) {
    const side = new RunningGear(48000, t, 399)
    assert.equal(side.sample(0, 0, 0), 0)
    for (let j = 0; j < (48000 * 4) / speed; j++) side.sample(speed, 0, 0)
    assert(Math.abs(side.teeth - 4 / side.pitch) < 2)
    for (let j = 0; j < 48000; j++) side.sample(0, 0, 0)
    assert(Math.abs(side.sample(0, 0, 0)) < 1e-6)
  }
  for (const rate of [44100, 48000, 96000]) {
    const mixer = new DriveMixer(rate)
    assert.deepEqual(rms(mixer, 0.04), [0, 0])
    mixer.update([packet(t)])
    const v = mixer.sources[0]
    assert.equal(v.engine.shaft, 0)
    assert(Math.abs(v.p.top - types[t][1] * 1.12) < 1e-6)
    const [idle] = rms(mixer, 1)
    assert(idle > 0.005 && idle < 0.1)
    assert(v.engine.shaft > 0.75 * v.engine.idle)
    assert.equal(v.left.teeth + v.right.teeth, 0)
    mixer.update([packet(t, { start: false, speed: v.p.top, turn: 1.55, pan: 0.55, bridge: true })])
    const [left, right] = rms(mixer, 2.1)
    assert(right > idle * 2 && right > left * 1.9)
    assert(v.engine.shaft > v.engine.idle * 1.45)
    assert.equal(v.engine.gear, 3)
    assert(v.left.teeth > v.right.teeth)
    mixer.update(null)
    rms(mixer, 0.02)
    const a = v.engine.phase
    assert.deepEqual(rms(mixer, 0.03), [0, 0])
    assert.equal(a, v.engine.phase)
    mixer.update([packet(t, { start: false })])
    rms(mixer, 1.4)
    assert(v.engine.shaft < 1.24 * v.engine.idle)
    mixer.update([])
    rms(mixer, 0.26)
    assert.deepEqual(rms(mixer, 0.03), [0, 0])
    assert.equal(mixer.sources.length, 0)
  }
  // With the starter disengaged and no fuel, the flywheel and pipes settle.
  const motor = new Engine(48000, t, 99, false)
  for (let i = 0; i < 48000; i++) motor.sample(0, 0, false)
  assert.equal(motor.shaft, 0)
  assert(Math.abs(motor.sample(0, 0, false)) < 1e-6)
}
const field = new DriveField()
const bridge = { x: 1, z: 0, hp: 100 }
const unit = { id: 1, t: 4, pilot: null, team: 0, hp: 50, x: 1, z: 0, walk: 0, yaw: 3.1 }
const game = { time: 0, units: [unit] }
let x = 160
const read = () => field.read(game, { x: 0, z: 0, width: 60 }, [], [bridge], () => ({ x, y: 200 }), 800, 400)
assert.equal(read(), undefined)
unit.pilot = { t: 0 }
unit.team = 1
game.time += 0.05
const s = read()[0]
assert(s.start && s.bridge && s.pan < 0)
unit.walk += 0.24
unit.yaw = -3.1
game.time += 0.05
x = 610
const moving = read()[0]
assert(Math.abs(moving.speed - 4.8) < 1e-6 && moving.pan > 0 && moving.turn > 0 && moving.turn < 1)
x = 1100
game.time += 0.05
assert.deepEqual(read(), [])
x = 400
game.time += 0.05
assert(!read()[0].start)
unit.pilot = null
unit.team = 0
game.time += 0.05
assert.deepEqual(read(), [])
const crowd = new DriveMixer(48000)
for (let j = 0; j < 5; j++) {
  crowd.update(
    Array.from({ length: 5 }, (_, i) =>
      packet(3 + (i % 3), { id: 5 * j + i, speed: 6, turn: 3.3, pan: -0.7 }),
    ),
  )
  rms(crowd, 0.09)
  assert(crowd.sources.length <= 8)
}
crowd.update('reset')
assert.deepEqual(rms(crowd, 0.02), [0, 0])
console.log('Mechanical audio, stereo, bridge, crew, start/stop, silence and source limits OK')
