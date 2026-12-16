import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { react, fieldReaction, radioPose, amplitude, voiceCurve } from './radio-motion.js'
const clips = JSON.parse(readFileSync(new URL('./voices.json', import.meta.url)))
const events = [
  'select',
  'move',
  'idle',
  'stop',
  'enter',
  'peek',
  'drive',
  'exit',
  'capture',
  'danger',
  'attack',
  'spawn',
  'ask',
  'answer',
  'takeover',
]
for (const rate of [22050, 24000, 44100, 48000]) {
  const pcm = new Float32Array(rate)
  pcm.fill(0.12, Math.floor(rate * 0.2), Math.floor(rate * 0.4))
  pcm.fill(-0.24, Math.floor(rate * 0.6), Math.floor(rate * 0.8))
  const track = voiceCurve(pcm, rate)
  for (const time of [-2, 0, 0.5, 0.98, 1.3]) assert.equal(amplitude(track, time), 0)
  assert.ok(amplitude(track, 0.3) > 0 && amplitude(track, 0.3) < amplitude(track, 0.7))
  assert.equal(amplitude(track, 0.7), 1)
  assert.equal(amplitude(voiceCurve(new Float32Array(rate), rate), 0.35), 0)
}
let count = 0
for (const [t, lines] of clips.entries()) {
  assert.deepEqual(Object.keys(lines).sort(), [...events].sort())
  for (const [event, choices] of Object.entries(lines)) {
    assert(choices.length)
    for (const [text, duration, data] of choices) {
      assert(text.length > 0 && duration > 0 && data.length > 64)
      count++
      for (let j = -1; j <= 81; j++) {
        const age = (duration * j) / 80
        const pose = radioPose(t, event, age, duration, 0.9)
        for (const v of Object.values(pose)) if (typeof v === 'number') assert(Number.isFinite(v))
        assert(pose.active >= 0 && pose.active <= 1 && pose.wink >= 0 && pose.wink <= 1)
        if (age <= 0 || age >= duration) {
          for (const k of ['active', 'level', 'rise', 'swing', 'reach', 'roll', 'yaw', 'pitch', 'wink'])
            assert.equal(Math.abs(pose[k]), 0)
          assert.equal(pose.eyes, 'normal')
        }
      }
    }
  }
}
assert.equal(count, 89)
const idle = (t) => radioPose(t, 'idle', 0.68, 1, 1)
assert.ok(idle(0).tap && idle(0).wink > 0)
assert.ok(idle(1).open && idle(1).eyes === 'grin')
assert.ok(!idle(2).open && !idle(2).tap)
for (const t of [0, 1, 2]) {
  const pose = (event) => radioPose(t, event, 0.34, 2, 1)
  assert.ok(pose('danger').hit && pose('danger').rise < 0)
  assert.ok(pose('takeover').cheer && pose('capture').cheer)
  assert.equal(pose('attack').eyes, 'resolve')
  assert.equal(pose('select').eyes, 'ask')
}
console.log('Radio OK:', count, 'clips,', events.length, 'events per role, poses, envelope and silence')

const bot = { t: 1, hp: 40 }
for (const event of ['spawn', 'pickup', 'capture']) {
  react(bot, event, 0)
  assert.ok(fieldReaction(bot, 0.3).arm > 0)
  if (event === 'pickup') assert.equal(fieldReaction(bot, 0.3).down, 1)
  assert.equal(fieldReaction(bot, 1.15), null)
  react(bot, event, 2)
  bot.cover = {}
  assert.equal(fieldReaction(bot, 2.1), null)
  delete bot.cover
  assert.equal(fieldReaction(bot, 2.2), null)
}
assert.deepEqual(bot, { t: 1, hp: 40 })
console.log('Reactions OK: assembly, supply, capture, cover and no change to simulation')
