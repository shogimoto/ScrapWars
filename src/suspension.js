import { gear } from './fleet.js'
import { surfaces } from './terrain.js'
// Local axes: +Z points forward. The wheels stay on the ground while the
// sprung mass moves about a pivot just above the axles.
const profiles = [
  // spring frequency (rad/s), damping ratio, road phase per metre, travel, roll, pitch
  { w: 20, damping: 0.37, phase: 1.78, lift: 0.118, roll: 0.108, pitch: 0.092 },
  { w: 15, damping: 0.4, phase: 2.08, lift: 0.091, roll: 0.092, pitch: 0.082 },
  { w: 11, damping: 0.43, phase: 2.22, lift: 0.08, roll: 0.08, pitch: 0.078 },
]
const limit = (x, bound) => Math.max(-bound, Math.min(bound, x))
export function suspension(u) {
  return {
    profile: profiles[gear(u.t) - 3],
    seed: u.id * 2.39996,
    travel: u.walk,
    speed: 0,
    roughness: 1,
    lift: 0,
    pitch: 0,
    roll: 0,
    vy: u.pilot ? -1.6 : 0,
    vp: 0,
    vr: 0,
  }
}

// A short impulse gets absorbed by the same springs as the road. Capping the
// velocity keeps several simultaneous impacts from flipping a vehicle over.
export function jolt(s, forward, sideways) {
  const w = s.profile.w
  s.vp = limit(s.vp + forward * w, w * 0.36)
  s.vr = limit(s.vr + sideways * w, w * 0.36)
  s.vy = Math.max(s.vy - w * 0.092, -w * 0.32)
}

export function bounce(s, u, time, dt, turnRate) {
  if (!u.pilot || dt <= 0) return
  const p = s.profile
  // Multiple small steps let both slow and fast renderers resolve a rebound.
  const steps = Math.ceil(dt * 120)
  const h = dt / steps,
    k = p.w * p.w,
    drag = 2 * p.damping * p.w
  const follow = 1 - Math.exp(-h * p.w),
    road = 1 - Math.exp(-h * 32)
  for (let i = 0; i < steps; i++) {
    const dv = ((u.move ? 1 : 0) - s.speed) * follow
    s.speed += dv
    s.travel += (u.walk - s.travel) * road
    // Acceleration raises the nose. Braking loads the front springs.
    s.vp -= dv * p.w * 0.32
    s.vy -= Math.abs(dv) * p.w * 0.16
    s.roughness += ((surfaces[u.surface]?.bumps ?? 1) - s.roughness) * road
    const a = s.travel * p.phase + s.seed
    const engine = (time - dt + h * (i + 1)) * (p.w * 0.88) + s.seed
    const idle = 1 - s.speed * 0.85
    // Uneven strides of the left and right sides prevent a synchronized convoy.
    const lift =
      p.lift * s.roughness * s.speed * (Math.sin(a) + 0.27 * Math.sin(1.71 * a)) +
      0.024 * idle * Math.sin(engine)
    const pitch =
      p.pitch * s.roughness * s.speed * (Math.cos(a - 0.33) + 0.29 * Math.sin(a * 0.62)) +
      0.013 * idle * Math.cos(engine)
    const roll =
      p.roll *
        s.roughness *
        s.speed *
        (Math.sin(0.79 * a) + 0.24 * Math.sin(1.49 * a) + limit(turnRate / 4, 1)) +
      0.025 * idle * Math.sin(engine * 0.71)
    s.vy += (k * (lift - s.lift) - drag * s.vy) * h
    s.vp += (k * (pitch - s.pitch) - drag * s.vp) * h
    s.vr += (k * (roll - s.roll) - drag * s.vr) * h
    s.lift = limit(s.lift + s.vy * h, 0.2)
    s.pitch = limit(s.pitch + s.vp * h, 0.21)
    s.roll = limit(s.roll + s.vr * h, 0.215)
  }
}
