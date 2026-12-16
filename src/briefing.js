import tracks from './briefings.json' with { type: 'json' }
import { briefingPose, lineAt, prepareTrack } from './briefing-track.js'
import { makeCamera } from './portraits.js'
import { wake, audioEnabled, voicesOn, driveOnly } from './sound.js'
import { preview, pennant } from './campaign-panel.js'

const names = ['Bolt', 'Zip', 'Brutus']
const inks = ['#ffaf48', '#53ece3', '#ff795f']
const objectives = {
  kurs1: 'Erobere beide Fahnen.',
  kurs2: 'Besetze den Flitzer und hol die Fahrzeugfabrik.',
  kurs3: 'Repariere die Brücke und sichere das Radar.',
  kurs4: 'Sichere die Werkstatt und besiege die Garnison.',
}
const radio =
  '<svg viewBox="0 0 24 24"><circle cx="12" cy="10" r="2" fill="currentColor"/><path d="M7.8 5.8a6 6 0 0 0 0 8.4m8.4-8.4a6 6 0 0 1 0 8.4M5 3a10 10 0 0 0 0 14M19 3a10 10 0 0 1 0 14M8 22l4-10 4 10M10 19h4"/></svg>'
const forward = '<svg viewBox="0 0 24 24"><path d="m5 5 7 7-7 7m9-14 7 7-7 7" stroke-width="3"/></svg>'
const bars = '<i></i>'.repeat(11)
const digits = (n) => String(n).padStart(2, '0')
const clock = (t) => Math.floor(t / 60) + ':' + digits(Math.floor(t % 60))

function markup(m, cast, cues, svg, resuming) {
  return `<section class="briefing panel" role="dialog" aria-modal="true" aria-labelledby="brief-name" data-state="loading">
  <header>
    <div><div class="brief-band">${radio} Missionsbriefing <i></i> ${digits(m.no)} / 04</div>
    <h2 id="brief-name">${m.name}</h2></div>
    <div class="brief-target"><b>${pennant} Auftrag</b><div>${objectives[m.id]}</div></div>
    <div class="terrainPic">${preview(m)}</div>
  </header>
  <div class="brief-monitors">
    ${cast
      .map(
        (t) => `<div class="brief-feed" style="--ink-signal:${inks[t]}">
      <div class="brief-frame"></div>
      <div class="brief-name">${names[t]}</div>
      <div class="brief-wave" aria-hidden="true">${bars}</div>
    </div>`,
      )
      .join('')}
  </div>
  <div class="brief-sub" aria-live="polite" aria-atomic="true"><b></b><span></span></div>
  <div class="brief-track" aria-hidden="true">${cues.map((cue, i) => `<div style="flex:${(cues[i + 1]?.start ?? tracks[m.id].seconds) - (i ? cue.start : 0)}"><i style="background:${inks[cue.t]}"></i></div>`).join('')}</div>
  <footer>
    <button data-cmd="brief-play" disabled>${svg('play')} Funkaufbau</button>
    <button data-cmd="brief-rewind" title="Von vorn (R)" aria-label="Von vorn">${svg('reset')}</button>
    <button data-cmd="brief-mute" aria-label="Briefing stummschalten"></button>
    <span class="brief-time"></span>
    <button data-cmd="brief-done" class="cta">${resuming ? 'Fortsetzen' : 'Mission starten'} ${forward}</button>
  </footer>
  </section>`
}

// The two cameras are retained across replays and restarts, independent of
// the HUD's camera. Only the current briefing can start a decoded track.
export function createBriefing(modal, svg) {
  let current = null,
    muted = false
  const cameras = []
  const decoded = new Map()
  function camera(i) {
    if (!cameras[i]) {
      const canvas = document.createElement('canvas')
      const film = makeCamera(canvas, 540, 1.43)
      cameras[i] = { canvas, film }
    }
    return cameras[i]
  }
  async function decode(data) {
    const decoder = new OfflineAudioContext(1, 1, 22050)
    const raw = Uint8Array.from(atob(data), (v) => v.charCodeAt(0))
    return decoder.decodeAudioData(raw.buffer)
  }
  function stop(s) {
    if (!s?.source) return
    s.source.stop()
    s.source.disconnect()
    s.gain.disconnect()
    s.source = null
    s.gain = null
  }
  function close() {
    if (!current) return
    stop(current)
    document.querySelector('#hud').inert = false
    current = null
  }
  function state(s, value) {
    if (value !== s.state && (value === 'ended' || value === 'ready')) s.idleStart = performance.now()
    s.state = value
    s.root.dataset.state = value
    const button = s.play
    button.disabled = value === 'loading'
    button.classList.toggle('cta', value === 'ready')
    const label = {
      loading: 'Funkaufbau',
      ready: 'Briefing anhören',
      playing: 'Pause',
      paused: 'Weiter',
      ended: 'Noch einmal',
    }[value]
    button.title = label + ' (Leertaste)'
    button.innerHTML = svg(value === 'playing' ? 'pause' : value === 'ended' ? 'reset' : 'play') + label
    s.done.classList.toggle('cta', value !== 'ready')
    s.done.title = value === 'ended' ? 'Zum Spielfeld (Esc)' : 'Briefing überspringen (Esc)'
    s.root.querySelector('[data-cmd=brief-rewind]').disabled = value === 'loading'
    s.mute.disabled = !s.audio
    s.mute.innerHTML = svg(muted || !s.audio ? 'mute' : 'audio')
    s.mute.title = !s.audio
      ? 'Nur Untertitel'
      : muted
        ? 'Briefing hörbar machen (M)'
        : 'Briefing stummschalten (M)'
    s.mute.setAttribute('aria-label', s.mute.title)
    s.mute.setAttribute('aria-pressed', String(muted || !s.audio))
    s.lastDraw = -Infinity
  }
  function open(m, resuming) {
    close()
    const track = tracks[m.id]
    document.querySelector('#hud').inert = true
    const cast = [...new Set(track.cues.map((c) => c.t))]
    modal.innerHTML = markup(m, cast, track.cues, svg, resuming)
    const root = modal.querySelector('.briefing')
    const feeds = [...root.querySelectorAll('.brief-feed')].map((el, i) => {
      const cam = camera(i)
      el.prepend(cam.canvas)
      return { ...cam, el, t: cast[i], bars: [...el.querySelectorAll('.brief-wave i')] }
    })
    let audio
    if (audioEnabled() && voicesOn && !driveOnly) {
      try {
        audio = wake()
      } catch {}
    }
    const s = (current = {
      root,
      feeds,
      audio,
      cues: prepareTrack(m.id, track, null),
      sub: root.querySelector('.brief-sub'),
      play: root.querySelector('[data-cmd=brief-play]'),
      done: root.querySelector('[data-cmd=brief-done]'),
      mute: root.querySelector('[data-cmd=brief-mute]'),
      segments: [...root.querySelectorAll('.brief-track i')],
      timer: root.querySelector('.brief-time'),
      offset: 0,
      duration: track.seconds,
      line: -1,
    })
    state(s, 'loading')
    paint(s, 0)
    // Keep an undecodable track playable as a silent, timed conversation.
    if (!decoded.has(m.id))
      decoded.set(
        m.id,
        decode(track.data).catch(() => null),
      )
    decoded.get(m.id).then((buffer) => {
      if (current !== s) return
      if (buffer) {
        s.buffer = buffer
        s.cues = prepareTrack(m.id, track, buffer)
        s.duration = buffer.duration
      } else s.audio = null
      if (document.hidden) state(s, 'paused')
      else if (s.audio && s.audio.state !== 'running') state(s, 'ready')
      else play(s)
    })
  }
  function play(s) {
    stop(s)
    if (s.offset >= s.duration) s.offset = 0
    if (s.audio && s.audio.state !== 'running') {
      // Autoplay may require an explicit gesture. Keep the first exchange
      // intact until the browser has actually resumed its audio clock.
      state(s, 'ready')
      s.requested = performance.now()
      s.audio.resume().catch(() => {
        if (current === s) s.requested = -Infinity
      })
      return
    }
    s.requested = null
    if (s.audio) {
      const ctx = s.audio
      s.source = ctx.createBufferSource()
      s.source.buffer = s.buffer
      s.gain = ctx.createGain()
      s.gain.gain.value = muted ? 0 : 0.78
      s.source.connect(s.gain).connect(ctx.destination)
      s.start = ctx.currentTime + 0.065
      s.source.start(s.start, s.offset)
    } else s.start = performance.now() / 1000
    state(s, 'playing')
  }
  function position(s) {
    if (s.state !== 'playing') return s.offset
    const now = s.audio ? s.audio.currentTime : performance.now() / 1000
    return Math.min(s.duration, s.offset + Math.max(0, now - s.start))
  }
  function pause() {
    const s = current
    if (!s) return
    s.requested = null
    if (s.state !== 'playing') return
    s.offset = position(s)
    stop(s)
    state(s, 'paused')
    paint(s, s.offset)
  }
  function handle(cmd) {
    const s = current
    if (!s || s.state === 'loading') return
    if (cmd === 'brief-play') {
      if (s.state === 'playing') pause()
      else play(s)
    }
    if (cmd === 'brief-rewind') {
      s.offset = 0
      play(s)
    }
    if (cmd === 'brief-mute' && s.audio) {
      muted = !muted
      if (s.gain) s.gain.gain.setTargetAtTime(muted ? 0 : 0.78, s.audio.currentTime, 0.009)
      state(s, s.state)
      if (s.state === 'ready') play(s)
    }
  }
  function paint(s, time) {
    const idx = lineAt(s.cues, time)
    const cue = s.cues[idx]
    if (s.line !== idx) {
      s.line = idx
      s.sub.style.setProperty('--ink-signal', inks[cue.t])
      s.sub.firstElementChild.textContent = names[cue.t]
      s.sub.lastElementChild.textContent = cue.text
      for (const f of s.feeds) f.el.classList.toggle('on-air', f.t === cue.t)
    }
    const counter = clock(time) + ' / ' + clock(s.duration)
    if (s.timer.textContent !== counter) s.timer.textContent = counter
    s.segments.forEach((bar, i) => {
      const start = i ? s.cues[i].start : 0
      const end = s.cues[i + 1]?.start ?? s.duration
      bar.style.transform = 'scaleX(' + Math.min(1, Math.max(0, (time - start) / (end - start))) + ')'
    })
    const clockTime =
      s.state === 'ready' || s.state === 'ended' ? time + (performance.now() - s.idleStart) / 1000 : time
    for (const [side, f] of s.feeds.entries()) {
      const pose = briefingPose(f.t, side, cue, time)
      f.film(f.t, clockTime, pose, 1.46, side * 3 + f.t)
      f.bars.forEach((bar, i) => {
        const h = 3 + pose.level * (24 - Math.abs(5 - i) * 2) * (0.73 + 0.27 * Math.sin(time * 28 + i * 1.8))
        bar.style.transform = 'scaleY(' + h / 26 + ')'
      })
    }
  }
  function tick(now) {
    const s = current
    if (!s || document.hidden) return
    if (s.state === 'ready' && s.requested != null) {
      if (now - s.requested > 1400 && s.audio.state !== 'running') s.audio = null
      if (!s.audio || s.audio.state === 'running') play(s)
    }
    if (s.state === 'paused' || s.state === 'loading' || now - s.lastDraw < 1000 / 32) return
    const time = position(s)
    if (time >= s.duration && s.state === 'playing') {
      s.offset = s.duration
      stop(s)
      state(s, 'ended')
    }
    paint(s, time)
    s.lastDraw = now
  }
  return { open, close, pause, handle, tick, waiting: () => current?.state === 'ready' }
}
