import clips from './voices.json'
import { names } from './sim.js'
import { voice, cutVoice } from './sound.js'

import { amplitude, voiceCurve, radioPose } from './radio-motion.js'
import { showChannel, closeChannel, paintChannel } from './radio-panel.js'

let transmission
const now = () => performance.now() / 1000
function endLine() {
  if (speaker) {
    speaker.talkEnd = 0
    speaker.radioPose = null
  }
  speaker = transmission = null
  closeChannel()
}
let busy = 0,
  next = 0,
  until = 0,
  pending = null,
  speaker = null,
  manual = -10
const queues = new Map()
function line(t, event) {
  const options = clips[t][event]
  const key = t + event
  let q = queues.get(key)
  if (!q || !q.length) {
    q = options.slice()
    for (let i = q.length - 1; i > 0; i--) {
      let j = Math.floor(Math.random() * (i + 1))
      ;[q[i], q[j]] = [q[j], q[i]]
    }
    if (q.length > 1 && q.at(-1) === queues.get(key + '-last')) q.unshift(q.pop())
    queues.set(key, q)
  }
  const clip = q.pop()
  queues.set(key + '-last', clip)
  return clip
}
export function hush() {
  cutVoice()
  endLine()
  busy = until = next = 0
  pending = null
  manual = -10
}
export function peek(u, time) {
  if (!u.pilot || time < u.alertUntil) return
  u.peekStart = time
  u.peekUntil = time + 4.4
}
export function loseSpeaker(car) {
  if (pending?.u === car) pending = null
  if (speaker !== car) return
  cutVoice()
  endLine()
  busy = until = 0
}
export function say(u, event, time, priority = 0) {
  if (!u || !u.hp || u.team !== 1) return
  const t = u.pilot?.t ?? u.t
  if (t > 2) return
  const clock = now()
  if (priority === 3) {
    if (clock - manual < 0.5) return
    manual = clock
    pending = null
  } else if (clock < busy) {
    if (priority > 0 && (!pending || priority >= pending.priority)) pending = { u, event, priority }
    return
  } else if (!priority && clock < next) return
  endLine()
  const [text, duration, data] = line(t, event)
  if (u.pilot && ['enter', 'takeover', 'peek', 'select'].includes(event)) peek(u, time)
  speaker = u
  u.talkStart = time
  u.talkEnd = time + duration + 0.08
  busy = clock + duration + 0.46
  next = busy + 3.45
  until = Math.max(clock + 2.55, busy)
  const name = names[t] + (u.pilot ? ' · ' + names[u.t] : '')
  const call = (transmission = { t, event, duration, crew: u.pilot, age: () => now() - clock })
  showChannel(t, name, text, event)
  voice(data, (buffer, age) => {
    if (transmission !== call) return
    call.curve = voiceCurve(buffer.getChannelData(0), buffer.sampleRate)
    call.age = age
    call.duration = buffer.duration
    busy = now() + buffer.duration + 0.44
    next = busy + 3.45
    until = Math.max(until, busy)
  })
  return true
}
export function updateSpeech(time, selected, hidden = false) {
  const clock = now()
  if (speaker && (!speaker.hp || speaker.team !== 1 || speaker.pilot !== transmission.crew))
    loseSpeaker(speaker)
  if (clock > until && speaker) endLine()
  if (pending && clock >= busy) {
    const p = pending
    pending = null
    if (!p.partner || (waiting(p.u, time) && waiting(p.partner, time))) say(p.u, p.event, time, p.priority)
  }
  const call = transmission
  if (call) {
    const age = call.age()
    const level = amplitude(call.curve, age)
    const pose = radioPose(call.t, call.event, age, call.duration, level)
    speaker.radioPose = pose
    speaker.talkEnd = age < call.duration ? time + Math.max(0.05, call.duration - age) : 0
    call.pose = pose
    call.offset = age
  }
  paintChannel(clock, selected, call, hidden)
}

// Pair only robots within speaking distance, then give orders and combat precedence.
let pairIndex = 0
function waiting(u, time) {
  return u.hp > 0 && u.team === 1 && !u.move && !u.order && !(time < u.alertUntil)
}
export function banter(units, time) {
  if (now() < next || pending) return false
  for (let k = 0; k < 3; k++) {
    const t = (pairIndex + k) % 3
    for (const a of units) {
      if (a.t !== t || !waiting(a, time)) continue
      const b = units.find(
        (b) => b.t === (t + 1) % 3 && waiting(b, time) && Math.hypot(a.x - b.x, a.z - b.z) < 9,
      )
      if (!b) continue
      say(a, 'ask', time)
      pending = { u: b, partner: a, event: 'answer', priority: 0.5 }
      pairIndex = (t + 1) % 3
      for (const [u, v] of [
        [a, b],
        [b, a],
      ]) {
        u.lookAngle = Math.atan2(v.x - u.x, v.z - u.z)
        u.lookTime = time
        u.lookEnd = time + (busy - now()) + clips[b.t].answer[0][1] + 0.28
      }
      return true
    }
  }
  return false
}
