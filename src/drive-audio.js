import { gear } from './fleet.js'
import { surfaces } from './terrain.js'
import { DriveMixer } from './drive-model.js'

const clamp = (x, min, max) => Math.min(max, Math.max(min, x))
const maxSources = 5

// Capture distance from the simulation odometer. Screen position only
// affects stereo placement, never engine speed or the timing of the links.
export class DriveField {
  constructor() {
    this.previous = new WeakMap()
    this.time = -1
    this.active = new Set()
  }
  read(game, view, selection, bridges, screen, w, h) {
    const time = game.time
    if (time === this.time) return
    const dt = time - this.time
    this.time = time
    const candidates = []
    for (const u of game.units) {
      if (u.t < 3 || u.fixed) continue
      const old = this.previous.get(u)
      const prev = old?.pilot && u.pilot === old.pilot
      // Rendered heading eases towards simulation heading. Retain the
      // remaining angle so a sharp turn occupies several simulation ticks.
      const delta = prev ? u.yaw - old.heading : 0
      const arc = delta > Math.PI ? delta - 2 * Math.PI : delta < -Math.PI ? delta + 2 * Math.PI : delta
      const turn = prev ? clamp((arc * (1 - Math.exp(-dt * 9))) / dt, -3.3, 3.3) : 0
      const heading = prev ? old.heading + turn * dt : u.yaw
      this.previous.set(u, {
        heading:
          heading > Math.PI ? heading - 2 * Math.PI : heading < -Math.PI ? heading + 2 * Math.PI : heading,
        walk: u.walk,
        pilot: u.pilot,
      })
      if (!u.pilot || !u.team || u.hp <= 0) continue
      const speed = prev ? clamp((u.walk - old.walk) / dt, 0, 12) : 0
      const p = screen(u, 1)
      const x = (2 * p.x) / w - 1,
        y = (2 * p.y) / h - 1
      const edge = clamp((1.28 - Math.max(Math.abs(x), Math.abs(y))) / 0.44, 0, 1)
      if (!edge) continue
      const dist = Math.hypot(u.x - view.x, u.z - view.z, view.width * 0.26)
      const gain = Math.min(
        1.05,
        (edge * (selection.includes(u) ? 1.21 : 1)) / Math.sqrt(1 + (dist / 36) ** 2),
      )
      const weight = gain * (0.72 + speed * 0.08 + Math.abs(turn) * 0.05) * (this.active.has(u.id) ? 1.19 : 1)
      const bridge = bridges.some((b) => b.hp > 0 && Math.abs(u.x - b.x) < 5 && Math.abs(u.z - b.z) < 3)
      candidates.push({
        id: u.id,
        t: gear(u.t),
        start: !prev,
        speed,
        turn,
        bridge: u.surface ? u.surface === 'bridge' : bridge,
        resistance: surfaces[u.surface]?.drag ?? 0,
        gain,
        pan: clamp(x * 0.69, -0.74, 0.74),
        weight,
      })
    }
    const near = candidates.sort((a, b) => b.weight - a.weight).slice(0, maxSources)
    if (!near.length && !this.active.size) return
    this.active = new Set(near.map((s) => s.id))
    return near
  }
}

export class DriveAudio {
  constructor(ctx, master) {
    this.ctx = ctx
    this.bus = ctx.createGain()
    this.bus.connect(master)
    this.field = new DriveField()
    this.packet = []
    this.connect()
  }
  volume(solo) {
    this.bus.gain.setTargetAtTime(solo ? 2.45 : 1.26, this.ctx.currentTime, 0.018)
  }
  async connect() {
    // Both paths render identical pressure and contact equations. No
    // external module request is needed, even for the file:// download.
    if (this.ctx.audioWorklet && typeof __DRIVE_WORKLET__ !== 'undefined') {
      let url
      try {
        url = URL.createObjectURL(new Blob([__DRIVE_WORKLET__], { type: 'text/javascript' }))
        await this.ctx.audioWorklet.addModule(url)
        const node = new AudioWorkletNode(this.ctx, 'scrap-drive', {
          numberOfInputs: 0,
          numberOfOutputs: 1,
          outputChannelCount: [2],
        })
        node.onprocessorerror = () => {
          node.disconnect()
          this.fallback()
        }
        node.connect(this.bus)
        this.send = (data) => node.port.postMessage(data)
        this.send(this.paused ? null : this.packet)
        return
      } catch {
        // Some embedded browsers disallow Blob URLs in audio worklets.
      } finally {
        if (url) URL.revokeObjectURL(url)
      }
    }
    this.fallback()
  }
  fallback() {
    const node = this.ctx.createScriptProcessor(2048, 0, 2)
    const mixer = new DriveMixer(this.ctx.sampleRate)
    this.send = (data) => mixer.update(data)
    this.send(this.paused ? null : this.packet)
    node.onaudioprocess = ({ outputBuffer: b }) => mixer.process(b.getChannelData(0), b.getChannelData(1))
    node.connect(this.bus)
    this.legacy = node
  }
  update(game, view, selection, bridges, screen) {
    const list = this.field.read(game, view, selection, bridges, screen, innerWidth, innerHeight)
    if (list === undefined && !this.paused) return
    if (list) this.packet = list
    this.paused = false
    this.send?.(this.packet)
  }
  pause() {
    this.paused = true
    this.send?.(null)
  }
  reset() {
    this.paused = false
    this.field = new DriveField()
    this.packet = []
    this.send?.('reset')
  }
}
