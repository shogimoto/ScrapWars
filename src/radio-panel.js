import { makeCamera } from './portraits.js'
import { amplitude } from './radio-motion.js'
import { names } from './fleet.js'

const card = document.querySelector('#card'),
  slot = document.querySelector('#portrait'),
  caption = document.querySelector('#caption'),
  detached = document.querySelector('#inbox')
const feed = document.createElement('div')
feed.className = 'feed'
feed.innerHTML = '<canvas aria-hidden="true"></canvas><i aria-hidden="true"></i>'
const canvas = feed.firstChild
const bar = document.createElement('canvas')
bar.width = 168
bar.height = 42
bar.setAttribute('aria-hidden', 'true')
const g = bar.getContext('2d')
const colours = ['#ffb239', '#56f2fd', '#ffd35d']
let film,
  last = -10,
  lastT,
  lastMode
function insert(host, item) {
  if (item.parentNode !== host) host.prepend(item)
}
export function closeChannel() {
  card.classList.remove('incoming')
  detached.hidden = true
  caption.replaceChildren()
  caption.removeAttribute('data-event')
  caption.removeAttribute('data-speaker')
  if (caption.parentNode !== detached) detached.append(caption)
  last = -10
}
export function showChannel(t, name, text, event) {
  caption.dataset.event = event
  caption.dataset.speaker = names[t]
  caption.style.setProperty('--tone', event === 'danger' ? '#ff7858' : colours[t])
  const header = document.createElement('b'),
    sentence = document.createElement('span')
  header.textContent = name
  header.append(bar)
  sentence.textContent = text
  caption.replaceChildren(header, sentence)
}
function wave(call) {
  const tone = call.event === 'danger' ? '#ff7858' : colours[call.t]
  g.clearRect(0, 0, 168, 42)
  for (let i = 0; i < 24; i++) {
    const a = amplitude(call.curve, call.offset - (23 - i) * 0.022)
    const h = 4 + 35 * a
    g.fillStyle = a > 0.12 ? tone : '#859398'
    g.fillRect(i * 7, (42 - h) / 2, 4, h)
  }
}
export function paintChannel(clock, selected, call, hidden) {
  const attached = !!(call && selected)
  card.classList.toggle('incoming', attached)
  detached.hidden = !call || attached
  if (call) insert(attached ? card : detached, caption)
  const t = call?.t ?? selected?.pilot?.t ?? selected?.t
  if (!(t >= 0 && t < 3)) {
    feed.remove()
    return
  }
  const mode = call ? (attached ? 'call' : 'remote') : 'idle'
  insert(mode === 'remote' ? detached : slot, feed)
  if (hidden) return
  if (clock - last < (call ? 1 / 45 : 1 / 18) && lastT === t && lastMode === mode) return
  last = clock
  lastT = t
  lastMode = mode
  const role = names[t]
  if (feed.dataset.role !== role) feed.dataset.role = role
  feed.dataset.mood = call?.pose.hit ? 'alarm' : call?.pose.cheer ? 'win' : call ? 'live' : ''
  if (call) wave(call)
  if (film === undefined) {
    try {
      film = makeCamera(canvas)
    } catch (e) {
      // A context-limited browser can still show the bundled still and the subtitles.
      console.warn('Funkporträt im Ersatzmodus', e)
      film = null
      feed.classList.add('still')
    }
  }
  film?.(t, clock, call?.pose, attached ? 0.56 : 1, call ? 0 : selected.id)
}
