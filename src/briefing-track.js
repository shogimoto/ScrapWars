import { amplitude, radioPose, voiceCurve } from './radio-motion.js'

// Listener beats are keyed to the other robot's lines. Anticipation, a double
// take or a slow shake of the head give the punchline room to land.
const reactions = {
  kurs1: ['suspect', 'doubt', 'nod', 'laugh'],
  kurs2: ['doubt', 'suspect', 'shake', 'nod', 'shock', 'laugh'],
  kurs3: ['shock', 'nod', 'shock', 'nod', 'shake', 'suspect'],
  kurs4: ['nod', 'doubt', 'nod', 'shake'],
}
const clamp = (x) => Math.min(1, Math.max(0, x))
const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
export function prepareTrack(id, track, buffer) {
  const rate = buffer?.sampleRate
  const samples = buffer?.getChannelData(0)
  return track.cues.map((cue, i) => ({
    ...cue,
    reaction: reactions[id][i],
    curve: samples
      ? voiceCurve(samples.subarray(Math.round(cue.start * rate), Math.round(cue.end * rate)), rate)
      : null,
  }))
}
export function lineAt(cues, time) {
  // Hold captions during the answer gap and switch just before speech.
  return Math.max(
    0,
    cues.findLastIndex((c) => time >= c.start - 0.08),
  )
}
export function briefingPose(t, side, cue, time) {
  const age = time - cue.start,
    duration = cue.end - cue.start
  const pulse = cue.curve
    ? amplitude(cue.curve, age)
    : 0.46 + 0.22 * Math.sin(age * 19) + 0.17 * Math.sin(age * 34)
  const speaking = cue.t === t
  const pose = radioPose(t, speaking ? cue.event : '', age, duration, speaking ? pulse : 0)
  // The standard close-up has a slight rightward bias.
  const facing = side === 0 ? 1 : -1
  if (speaking) {
    pose.yaw += facing * 0.16 - 0.045
    return pose
  }
  const elapsed = age - Math.max(0.09, duration * 0.49 - 0.13)
  const react = ease(elapsed / 0.24) * ease((duration + 0.18 - age) / 0.23)
  const phase = elapsed * (t === 2 ? 6.6 : t === 1 ? 10 : 8)
  const look = {
    ...pose,
    active: 0.83,
    yaw: facing * 0.34 - 0.09,
    pitch: 0.012,
    roll: facing * 0.055,
    reach: 0,
  }
  if (react <= 0) return look
  const expression = (eyes) => {
    if (react > 0.32) look.eyes = eyes
  }
  switch (cue.reaction) {
    case 'nod':
      look.pitch += react * 0.14 * Math.sin(phase)
      break
    case 'shake':
      expression('resolve')
      look.yaw += react * (0.31 * Math.sin(phase) - 0.18 * facing)
      look.pitch += 0.14 * react
      break
    case 'laugh':
      expression('grin')
      look.roll -= 0.17 * facing * react
      look.rise += react * 0.11 * Math.abs(Math.sin(phase))
      look.pitch -= 0.18 * react
      break
    case 'shock':
      expression('shock')
      look.rise += 0.14 * react
      look.yaw -= 0.27 * react * facing
      look.pitch -= 0.17 * react * Math.sin(phase * 0.6)
      break
    case 'suspect':
      expression('ask')
      look.roll += react * 0.2 * facing
      look.pitch -= 0.1 * react
      break
    case 'doubt':
      expression('ask')
      look.wink = 0.72 * react
      look.yaw -= 0.15 * react * facing
      look.roll -= 0.23 * react * facing
      break
  }
  return look
}
