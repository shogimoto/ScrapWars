import { DriveAudio } from './drive-audio.js'
let drives, effects
export let driveOnly = false
export function toggleDriveOnly() {
  cutVoice()
  driveOnly = !driveOnly
  if (effects) effects.gain.setTargetAtTime(driveOnly ? 0 : 1, audio.currentTime, 0.012)
  drives?.volume(driveOnly)
}
export function updateDrives(game, view, selection, bridges, screen) {
  if (enabled) drives?.update(game, view, selection, bridges, screen)
}
export function pauseDrives() {
  drives?.pause()
}
export function resetDrives() {
  drives?.reset()
}
let audio,
  master,
  noise,
  enabled = true,
  last = 0,
  beat = 0
export function wake() {
  if (!enabled) return
  if (!audio) {
    audio = new AudioContext()
    master = audio.createGain()
    master.gain.value = 0.28
    master.connect(audio.destination)
    effects = audio.createGain()
    effects.gain.value = driveOnly ? 0 : 1
    effects.connect(master)
    drives = new DriveAudio(audio, master)
    drives.volume(driveOnly)
  }
  if (audio.state === 'suspended') audio.resume()
  return audio
}
export function toggle() {
  cutVoice()
  enabled = !enabled
  wake()
  if (!enabled) pauseDrives()
  if (master) {
    master.gain.cancelScheduledValues(audio.currentTime)
    master.gain.setTargetAtTime(enabled ? 0.28 : 0, audio.currentTime, 0.009)
  }
  return enabled
}
function tone(hz, end, len, vol, shape, delay = 0) {
  if (!audio || !enabled || driveOnly) return
  const g = audio.createGain(),
    t = audio.currentTime + delay
  g.gain.setValueAtTime(0.001, t)
  g.gain.linearRampToValueAtTime(vol, t + 0.006)
  g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  let v, f
  if (shape === 'noise') {
    if (!noise) {
      noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate)
      let d = noise.getChannelData(0)
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    }
    v = audio.createBufferSource()
    v.buffer = noise
    const filter = audio.createBiquadFilter()
    filter.type = 'lowpass'
    v.connect(filter)
    filter.connect(g)
    f = filter.frequency
  } else {
    v = audio.createOscillator()
    v.type = shape
    v.connect(g)
    f = v.frequency
  }
  f.setValueAtTime(hz, t)
  f.exponentialRampToValueAtTime(end, t + len)
  g.connect(effects)
  v.start(t)
  v.stop(t + len)
}
export function sound(k) {
  if (!audio || !enabled || driveOnly) return
  if (k === 'crash') {
    tone(1370, 88, 0.71, 0.99, 'noise')
    tone(580, 67, 0.86, 0.81, 'noise', 0.085)
    tone(4210, 520, 0.37, 0.31, 'noise', 0.16)
  } else if (k === 'crunch') {
    tone(2350, 190, 0.31, 0.52, 'noise')
  } else if (k === 'kick') {
    tone(153, 64, 0.114, 0.24, 'triangle')
    tone(1352, 865, 0.17, 0.098, 'sine')
    tone(2050, 650, 0.11, 0.21, 'noise')
  } else if (k === 'ping') {
    tone(966, 534, 0.25, 0.19, 'triangle')
    tone(1410, 1120, 0.36, 0.076, 'sine')
    tone(304, 120, 0.25, 0.21, 'sine', 0.045)
  } else if (k === 'snore') {
    tone(115, 81, 0.57, 0.061, 'sawtooth')
    tone(340, 122, 0.62, 0.22, 'noise')
    tone(490, 900, 0.29, 0.055, 'sine', 0.61)
  } else if (k === 'tab') {
    tone(2320, 1730, 0.15, 0.115, 'sine')
    tone(6450, 1400, 0.31, 0.16, 'noise', 0.04)
  } else if (k === 'gulp') {
    tone(193, 511, 0.135, 0.23, 'sine')
    tone(320, 125, 0.161, 0.21, 'sine', 0.068)
  } else if (k === 'hic') {
    tone(195, 600, 0.128, 0.145, 'triangle')
    tone(423, 156, 0.21, 0.115, 'triangle', 0.084)
  } else if (k === 'driverLost') {
    tone(1960, 331, 0.21, 0.25, 'triangle')
    tone(580, 80, 0.44, 0.14, 'square', 0.09)
    tone(3450, 490, 0.28, 0.29, 'noise', 0.12)
  } else if (k === 'heavy') {
    tone(1630, 90, 0.29, 0.72, 'noise')
    tone(290, 43, 0.36, 0.78, 'noise', 0.015)
  } else if (k === 'pingHit') {
    tone(6700, 880, 0.084, 0.16, 'noise')
  } else if (k === 'eruption') {
    tone(163, 53, 1.76, 0.86, 'noise')
    tone(362, 75, 1.22, 0.55, 'noise', 0.13)
    tone(1204, 180, 1.35, 0.22, 'noise', 0.26)
    tone(156, 40, 1.7, 0.67, 'noise', 0.66)
  } else if (k === 'wurf') {
    tone(981, 250, 0.33, 0.2, 'noise', 0.095)
    tone(3523, 2014, 0.092, 0.13, 'noise')
  } else if (k === 'burst') {
    tone(3100, 125, 0.31, 0.52, 'noise')
    tone(411, 48, 0.58, 0.68, 'noise', 0.035)
    tone(3740, 270, 0.19, 0.14, 'noise', 0.14)
  } else if (k === 'splash') {
    tone(540, 3700, 0.13, 0.41, 'noise')
    tone(2110, 480, 0.46, 0.28, 'noise', 0.08)
  } else if (k === 'boom') {
    tone(2400, 90, 0.63, 0.94, 'noise')
    tone(110, 25, 0.52, 0.52, 'sine')
  } else if (k === 'shot') {
    if (audio.currentTime < last) return
    last = audio.currentTime + 0.073
    tone(205, 46, 0.14, 0.33, 'triangle')
    tone(3400, 200, 0.15, 0.37, 'noise')
  } else if (k === 'order') {
    tone(510, 590, 0.09, 0.26, 'square')
    tone(815, 943, 0.18, 0.23, 'triangle', 0.064)
  } else if (k === 'select') tone(450, 335, 0.071, 0.23, 'square')
  else if (k === 'capture' || k === 'win' || k === 'lost' || k === 'lose') {
    let notes =
      k === 'win'
        ? [330, 494, 660, 830, 988, 1320]
        : k === 'capture'
          ? [523, 659, 784]
          : k === 'lost'
            ? [330, 195]
            : [392, 349, 311, 262, 156]
    notes.forEach((v, i) => tone(v, v, 0.36, 0.33, 'triangle', i * 0.123))
  } else if (k === 'spawn') {
    tone(90, 440, 0.22, 0.33, 'sawtooth')
    tone(510, 510, 0.2, 0.24, 'triangle', 0.14)
  }
}
// Quiet syncopated bass loop, with an extra percussive layer during combat.
export function music(time, fight) {
  if (driveOnly || !enabled || !audio || (time < beat && beat - time < 1)) return
  beat = time + 0.17
  const i = Math.floor(time / 0.17) % 16,
    hz = [55, 0, 55, 110, 0, 0, 82, 0, 55, 0, 65, 0, 0, 73, 82, 0][i]
  if (hz) tone(hz, hz * 0.98, 0.24, 0.14, 'triangle')
  if (i === 0 || i === 8 || i === 7) tone(120, 35, 0.18, 0.11, 'sine')
  if (i % 8 === 4) tone(2100, 450, 0.16, 0.06, 'noise')
  if (fight && i % 2 === 0) tone(8500, 3200, 0.05, 0.04, 'noise')
}

// Radio clips are bundled locally. Keep speech separate so we can duck the effects bus.
let source = null,
  voiceToken = 0
export let voicesOn = true
export function cutVoice() {
  voiceToken++
  if (source) {
    source.onended = null
    source.stop()
    source.disconnect()
    source = null
  }
  if (master && enabled) master.gain.setTargetAtTime(0.28, audio.currentTime, 0.065)
}
export function toggleSpeech() {
  voicesOn = !voicesOn
  if (!voicesOn) cutVoice()
}
let silentDecoder
export async function voice(data, onStart) {
  cutVoice()
  const audible = !!(audio && enabled && voicesOn && !driveOnly)
  const token = voiceToken
  try {
    const bytes = Uint8Array.from(atob(data), (v) => v.charCodeAt(0))
    // Decode the same clip silently for the visual track when voices are muted.
    const decoder = audible ? audio : (silentDecoder ??= new OfflineAudioContext(1, 1, 24000))
    const buffer = await decoder.decodeAudioData(bytes.buffer)
    if (token !== voiceToken) return
    if (!audible) {
      const start = performance.now()
      onStart?.(buffer, () => (performance.now() - start) / 1000)
      return
    }
    const player = audio.createBufferSource(),
      gain = audio.createGain()
    source = player
    player.buffer = buffer
    gain.gain.value = 0.78
    player.connect(gain)
    gain.connect(audio.destination)
    master.gain.setTargetAtTime(0.12, audio.currentTime, 0.025)
    tone(1550, 1870, 0.056, 0.25, 'sine')
    player.onended = () => {
      if (token === voiceToken) {
        source = null
        if (enabled) master.gain.setTargetAtTime(0.28, audio.currentTime, 0.1)
      }
    }
    const start = audio.currentTime + 0.06
    player.start(start)
    onStart?.(buffer, () => audio.currentTime - start)
  } catch (err) {
    console.warn('Sprachclip konnte nicht abgespielt werden', err)
  }
}

export const audioEnabled = () => enabled
