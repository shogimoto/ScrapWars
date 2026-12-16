// The same pose drives both the field rig and the close-up. All values are
// visual offsets, never simulation state. Time is in seconds of the voice clip.
const clamp = (x) => Math.max(0, Math.min(1, x))
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
const windowed = (x, start, end, fade) => smooth((x - start) / fade) * smooth((end - x) / fade)

export function voiceCurve(samples, rate) {
  // RMS over one 25 ms period, normalised per voice, with a noise floor.
  const hop = Math.max(1, Math.round(rate / 40))
  const levels = new Float32Array(Math.ceil(samples.length / hop))
  let peak = 0.02
  for (let i = 0; i < levels.length; i++) {
    const start = i * hop,
      end = Math.min(samples.length, start + hop)
    let energy = 0
    for (let j = start; j < end; j++) energy += samples[j] * samples[j]
    levels[i] = Math.sqrt(energy / (end - start))
    peak = Math.max(peak, levels[i])
  }
  for (let i = 0; i < levels.length; i++) levels[i] = Math.sqrt(clamp((levels[i] / peak - 0.018) * 1.48))
  return { levels, hz: rate / hop }
}
export function amplitude(curve, age) {
  if (!curve || age < 0) return 0
  const p = age * curve.hz,
    i = Math.floor(p)
  if (i >= curve.levels.length) return 0
  const at = (k) => curve.levels[k] || 0
  const average = (k) => 0.22 * at(k - 1) + 0.56 * at(k) + 0.22 * at(k + 1)
  return average(i) + (average(i + 1) - average(i)) * (p - i)
}
export function radioPose(t, event, age, duration, level) {
  const zip = t === 1,
    heavy = t === 2
  const a = windowed(age, 0, duration, 0.16)
  const hit = event === 'danger',
    cheer = event === 'capture' || event === 'takeover'
  const gruff = event === 'attack' || event === 'stop',
    curious = event === 'ask' || event === 'select'
  const joking = event === 'idle' || event === 'answer' || event === 'peek'
  const pop = windowed(age, 0, 0.62, 0.18)
  const beat = Math.sin(age * (zip ? 14 : heavy ? 6 : 9))
  const late = windowed(age, duration * 0.57, duration, 0.15)
  const speak = level * a
  // The head leads the gesture. An aerial and a heavier chassis lag behind.
  let pitch = -0.07 * pop + 0.14 * speak,
    yaw = 0,
    roll = 0,
    rise = 0,
    reach = 0,
    swing = 0
  let eyes = 'normal',
    wink = 0
  if (hit) {
    eyes = 'shock'
    pitch += 0.19 * pop
    rise = -0.21 * pop
    yaw = 0.42 * Math.sin(13 * age) * Math.exp(-age * 1.6)
    roll = 0.15 * beat
    reach = 0.64 * pop
  } else if (cheer) {
    eyes = 'grin'
    reach = 0.93
    rise = 0.14 * Math.abs(beat)
    swing = 0.25 * beat
    pitch -= 0.14
    roll = 0.105 * beat
  } else if (gruff) {
    eyes = 'resolve'
    yaw = -0.16
    pitch += 0.14
    reach = 0.5 * pop
  } else if (curious) {
    eyes = 'ask'
    roll = (zip ? 0.23 : heavy ? -0.14 : 0.19) * Math.sin(Math.min(age * 4, 2.1))
    yaw = 0.2 * pop
    reach = heavy ? 0.4 : 0.85
  } else if (joking) {
    if (t === 0) {
      // Bolt taps the receiver and closes one eye on the punchline.
      reach = 0.83 + 0.06 * Math.sin(age * 12)
      roll = 0.17 + 0.06 * beat
      yaw = -0.2
      wink = windowed(age, duration * 0.63, duration * 0.63 + 0.34, 0.073)
    } else if (zip) {
      eyes = 'grin'
      reach = 0.93
      rise = 0.13 * Math.abs(beat)
      swing = 0.39 * beat
      roll = -0.14 * beat
      yaw = 0.23 * Math.sin(age * 6)
    } else {
      // Brutus draws back his elbow, then thumps his chest twice.
      const thud = Math.pow(Math.max(0, Math.sin(age * 8 - 1)), 4)
      swing = 0.69 * thud
      reach = 0.52 + 0.08 * beat
      pitch -= 0.17
      roll = -0.16 + 0.1 * thud
      rise = -0.075 * thud
      eyes = late > 0.2 ? 'grin' : 'resolve'
    }
  } else {
    yaw = 0.28 * Math.sin(age * 5.2)
    roll = -0.09 * beat
    reach = 0.48 * pop
  }
  return {
    active: a,
    level: speak,
    eyes: a > 0.25 ? eyes : 'normal',
    wink: wink * a,
    pitch: pitch * a,
    yaw: yaw * a,
    roll: roll * a,
    rise: rise * a,
    reach: reach * a,
    swing: swing * a,
    tap: !!((t === 0 && joking) || (curious && !heavy)),
    open: zip && joking,
    hit: hit && a > 0.1,
    cheer: cheer && a > 0.1,
  }
}

// Short nonverbal reactions also run when the channel is busy or muted.
// Keeping these marks outside simulation objects preserves orders and pathing.
const reactions = new WeakMap()
export function react(unit, event, now) {
  if (unit.t < 3 && unit.hp > 0) reactions.set(unit, { event, start: now })
}
export function fieldReaction(unit, time) {
  const cue = reactions.get(unit)
  if (!cue) return null
  const age = time - cue.start
  if (
    age < 0 ||
    age >= 1.12 ||
    unit.cover ||
    unit.protects ||
    unit.contact ||
    unit.rest ||
    time < unit.alertUntil
  ) {
    reactions.delete(unit)
    return null
  }
  if (cue.event === 'pickup') {
    const bend = windowed(age, 0, 0.62, 0.235),
      pack = windowed(age, 0.31, 1.08, 0.24)
    return {
      down: bend,
      arm: 0.48 * bend + 1.23 * pack,
      elbow: -0.58 * bend + 1.04 * pack,
      turn: -0.35 * pack,
      tilt: 0.44 * bend - 0.24 * pack,
    }
  }
  if (cue.event === 'spawn') {
    const stretch = windowed(age, 0, 1.12, 0.34)
    return {
      down: 0,
      arm: 1.55 * stretch,
      elbow: -0.48 * stretch,
      turn: 0.24 * stretch,
      tilt: -0.45 * stretch,
    }
  }
  const up = windowed(age, 0, 1.12, 0.23)
  return {
    down: 0,
    arm: up * (2.48 - 0.42 * Math.cos(age * 14)),
    elbow: -0.45 * up,
    turn: 0.23 * up,
    tilt: -0.27 * up,
  }
}
