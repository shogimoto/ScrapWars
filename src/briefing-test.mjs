import assert from 'node:assert/strict'
import { missions } from './campaign.js'
import { briefingPose, lineAt, prepareTrack } from './briefing-track.js'
import tracks from './briefings.json' with { type: 'json' }

assert.deepEqual(
  Object.keys(tracks),
  missions.map((m) => m.id),
)
assert.equal(new Set(Object.values(tracks).map((t) => t.data)).size, 4)
const roles = new Set()
let count = 0
for (const { id, name } of missions) {
  const track = tracks[id]
  const raw = Buffer.from(track.data, 'base64')
  assert.equal(raw.subarray(0, 3).toString(), 'ID3')
  assert.ok(Math.abs(raw.byteLength / 10000 - track.seconds) < 0.2, '80 kbit/s')
  assert.ok(track.seconds >= 8 && track.seconds <= 22)
  const cast = [...new Set(track.cues.map((c) => c.t))]
  assert.equal(cast.length, 2)
  const samples = new Float32Array(Math.ceil(track.seconds * 8000))
  // A known segment of each speaker's clip contains a signal. The other
  // half, the other robot's meter, and the answer gap must remain silent.
  for (const cue of track.cues) {
    samples.fill(0.4, Math.round(cue.start * 8000), Math.round((cue.start + cue.end) * 4000))
  }
  const cues = prepareTrack(id, track, {
    sampleRate: 8000,
    getChannelData() {
      return samples
    },
  })
  const fallback = prepareTrack(id, track, null)
  assert.equal(lineAt(cues, 0), 0)
  assert.equal(lineAt(cues, track.seconds), cues.length - 1)
  for (const [i, c] of cues.entries()) {
    assert([0, 1, 2].includes(c.t))
    roles.add(c.t)
    assert.notEqual(c.t, cues[i - 1]?.t)
    assert(c.start > (cues[i - 1]?.end ?? 0) && c.end > c.start + 0.6 && c.end <= track.seconds)
    assert(c.text.length > 3 && c.text.length < 100)
    assert(c.reaction)
    assert.equal(lineAt(cues, c.start), i)
    assert.equal(lineAt(cues, c.end + 0.04), i)
    const side = cast.indexOf(c.t),
      other = cast[1 - side]
    const early = c.start + (c.end - c.start) * 0.32
    const late = c.start + (c.end - c.start) * 0.78
    assert(briefingPose(c.t, side, c, early).level > 0.45)
    assert.equal(briefingPose(c.t, side, c, late).level, 0)
    assert.equal(briefingPose(other, 1 - side, c, early).level, 0)
    assert.equal(briefingPose(c.t, side, c, c.end + 0.12).level, 0)
    assert.notDeepEqual(briefingPose(other, 1 - side, c, early), briefingPose(other, 1 - side, c, late))
    assert(briefingPose(c.t, side, fallback[i], early).level > 0)
    count++
  }
  console.log(name, cues.length, 'Sprechzeilen', track.seconds.toFixed(2), 's')
}
assert.equal(roles.size, 3)
assert.equal(count, 20)
console.log('Vier Briefings mit synchronen Sprecherwechseln und Zuhörerreaktionen geprüft.')
