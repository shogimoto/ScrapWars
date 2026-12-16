// Scrap Wars • mechanical audio model, in SI units unless otherwise noted.
// Cylinder volumes are fractions of swept volume. Absolute pressure is in bar.
// This module has no browser dependencies. The same integrator runs in the
// AudioWorklet, in the compatibility path and in the offline sound checks.
const chassis = [
  // swept volume per cylinder [litres], inertia [kg m²], lengths [metres]
  {
    n: 4,
    litres: 0.42,
    compression: 9.6,
    inertia: 0.125,
    idle: 930,
    redline: 4360,
    header: 0.76,
    tail: 1.04,
    width: 1.96,
    top: 8.736,
    pitch: 0.093,
    mass: 0.39,
    steel: 0.68,
  },
  {
    n: 6,
    litres: 1.19,
    compression: 14,
    inertia: 1.03,
    idle: 685,
    redline: 2480,
    header: 1.08,
    tail: 1.46,
    width: 2.33,
    top: 5.488,
    pitch: 0.19,
    mass: 6.7,
    steel: 1,
  },
  {
    n: 8,
    litres: 2.05,
    compression: 16,
    inertia: 3.58,
    idle: 525,
    redline: 1680,
    header: 1.45,
    tail: 1.91,
    width: 2.77,
    top: 3.752,
    pitch: 0.257,
    mass: 14,
    steel: 1.28,
  },
]
const clamp = (v, l, h) => Math.max(l, Math.min(v, h))
const unit = (x) => clamp(x, 0, 1)
const rad = Math.PI * 2
const rpm = 60 / rad
function random(seed) {
  let x = seed | 0 || 1
  return () => {
    x ^= x << 13
    x ^= x >>> 17
    x ^= x << 5
    return (x >>> 0) / 2147483648 - 1
  }
}

// Lossy travelling waves. Distance and propagation speed determine flight
// time. A reflection can only return energy already in the material.
class Path {
  constructor(rate, length, speed, lossHz, reflection = 0) {
    this.cells = new Float32Array(Math.max(2, Math.round((rate * length) / speed)))
    this.i = 0
    this.end = 0
    this.k = 1 - Math.exp((-rad * lossHz) / rate)
    this.reflection = reflection
  }
  send(input) {
    const i = this.i
    this.end += this.k * (this.cells[i] - this.end)
    this.cells[i] = input + this.reflection * this.end
    this.i = i + 1 === this.cells.length ? 0 : i + 1
    return this.end
  }
}

// Approximate the piston stroke with a smooth cubic between dead centres,
// including the extra displacement from the connecting rod near TDC.
function volume(a, clearance) {
  let x = a % 1
  x = 2 * Math.min(x, 1 - x)
  const travel = x * x * (3 - 2 * x)
  return clearance + travel * (1 + 0.29 * (1 - travel))
}

export class Engine {
  constructor(rate, model, seed, cold) {
    const p = (this.p = chassis[model - 3])
    this.rand = random(71537 * seed + 143)
    this.idle = (p.idle / rpm) * (1 + 0.028 * this.rand())
    this.shaft = cold ? 0 : this.idle
    this.starting = cold
    this.starterTooth = 0
    this.loadChange = 0
    this.resistance = 0
    this.blockDecay = 0.5 ** (48000 / rate)
    this.turbulence = 0
    this.jetSpread = 0
    this.portNoise = 0
    this.surge = 0
    this.drum = 0
    this.drumK = 1 - Math.exp((-rad * (model === 3 ? 218 : 148)) / rate)
    this.casingK = 1 - Math.exp((-rad * 3800) / rate)
    this.airK = 1 - Math.exp((-rad * 630) / rate)
    this.eddyK = 1 - Math.exp((-rad * 135) / rate)
    this.eddy = 0
    this.clearance = 1 / (p.compression - 1)
    this.maxTorque = (7.6 * 100 * p.litres * p.n) / (2 * rad)
    this.heat = (7.6 * 0.32) / (this.clearance * (1 - p.compression ** -0.32))
    this.step = Math.max(1, Math.floor(rate / 9400))
    this.dt = this.step / rate
    this.skip = 0
    this.phase = this.rand() + 1
    this.cylinders = Array.from({ length: p.n }, (_, i) => {
      // Four-stroke cycle takes two turns. Unequal banks and injector
      // tolerances give each firing its own timing and release of heat.
      const offset = (2 * i) / p.n + (i % 2 ? (model === 5 ? 0.033 : 0.003) : 0)
      const a = (this.phase + offset) % 2
      const v = volume(a, this.clearance)
      const pressure = !cold && a > 1.5 ? ((1 + this.clearance) / v) ** 1.32 : 1
      return { offset, a, v, pressure, fuel: 0, delivery: 1 + 0.065 * this.rand() }
    })
    this.throttle = 0
    this.gear = 1
    this.shift = 0
    this.road = 0
    this.flow = 0
    this.flowStep = 0
    this.click = 0
    this.block = new Path(rate, 0.93 * p.steel, 635, 3700, 0.67)
    // Header, expansion box and tailpipe. Outgoing and returning pressure
    // waves see different temperatures and an area change at the junction.
    this.h1 = new Path(rate, p.header, 508, 3850)
    this.h2 = new Path(rate, p.header, 508, 2660)
    this.t1 = new Path(rate, p.tail, 395, 1920)
    this.t2 = new Path(rate, p.tail, 395, 1460)
    this.plenum = 0
    this.boxK = 1 - Math.exp((-rad * 610) / rate)
    this.highPass = 1 - Math.exp((-rad * 31) / rate)
    this.dc = 0
    this.casePressure = 0
    this.caseK = 1 - Math.exp((-rad * 1100) / rate)
  }
  advance(speed, turn, run) {
    const p = this.p,
      h = this.dt,
      w = this.shaft
    const drive = unit(speed / p.top)
    const corner = unit(Math.abs(turn) * 0.48)
    // Clutch take-up and gear changes. The governor requests fuel, it
    // never sets the speed of the crankshaft directly.
    this.road += clamp(drive - this.road, -3.3 * h, h * (p.n === 4 ? 1.13 : 0.79))
    const v = this.road
    if (this.shift <= 0) {
      if ((this.gear === 1 && v > 0.51) || (this.gear === 2 && v > 0.85)) {
        this.gear++
        this.shift = 0.145
        this.click += 0.34
      } else if ((this.gear === 3 && v < 0.64) || (this.gear === 2 && v < 0.31)) {
        this.gear--
        this.shift = 0.065
      }
    }
    this.shift = Math.max(0, this.shift - h)
    const slip = unit((drive - v) * 1.5)
    const ratio = this.gear === 1 ? 1.79 : this.gear === 2 ? 1.085 : 0.746
    // Slowly varying rolling resistance from the contact patches. A
    // mechanical governor corrects the resulting speed error gradually.
    this.loadChange += (this.resistance - this.loadChange) * h * 8
    const rev = unit(Math.max(0.26 * slip, v * ratio) + corner * 0.095 - 0.095 * v * this.loadChange)
    const target = this.idle + (p.redline / rpm - this.idle) * rev
    const load = run
      ? (0.26 * v + 0.16 * slip + 0.15 * corner + 0.136 * v * this.loadChange) * (this.shift > 0 ? 0.23 : 1)
      : 0
    const drag = 0.13 + (0.033 * w) / this.idle + 0.024 * (w / this.idle) ** 2
    const demand = run && this.shift <= 0 ? unit(drag + load + (1.93 * (target - w)) / this.idle) : 0
    this.throttle += (demand - this.throttle) * h * 36
    const starter = run ? unit((0.69 - w / this.idle) * 3) * (0.61 + 1.28 * unit(1 - (4 * w) / this.idle)) : 0
    if (starter > 0) {
      this.starterTooth -= ((w * h) / rad) * 67
      if (this.starterTooth < 0) {
        this.starterTooth += 1
        this.click += starter * (0.42 + 0.2 * this.rand())
      }
    } else if (this.starting && run) {
      this.click += 0.79
      this.starting = false
    }
    const da = (w * h) / rad
    this.phase = (this.phase + da) % 2
    let work = 0,
      blowdown = 0,
      mechanical = 0
    for (let i = 0; i < p.n; i++) {
      const c = this.cylinders[i]
      const a = (this.phase + c.offset) % 2
      const v1 = volume(a, this.clearance)
      const dv = v1 - c.v
      // Adiabatic compression and expansion, second-order in dV/V.
      const z = dv / c.v
      let pressure = c.pressure * (1 + z * (-1.32 + 1.5312 * z))
      if (a < c.a && run && w > 0.28 * this.idle) {
        c.fuel = this.heat * this.throttle * c.delivery * (1 + this.rand() * (0.225 - 0.079 * v))
      }
      if (a < 0.055 && c.fuel > 0) {
        const heat = Math.min(1, da * 82) * c.fuel
        pressure += (heat * this.clearance) / v1
        c.fuel -= heat
        mechanical += heat * 0.086
      } else c.fuel = 0
      if (a > 0.375 && a < 1) {
        // Cylinder empties through a finite valve opening into the header.
        const lift = unit((a - 0.375) * 28) * unit((1 - a) * 36)
        const flux = (pressure - 1) * lift * unit((h * 1960) / v1)
        pressure -= flux
        blowdown += flux * v1
        if (c.a <= 0.375) mechanical += 0.19 + 0.04 * this.rand()
      } else if (a >= 1 && a < 1.5) {
        pressure += (1 - pressure) * unit((h * 2410) / v1)
        if (c.a < 1) mechanical += 0.09
      }
      pressure += (1 - pressure) * h * unit(1 - (3 * w) / this.idle) * 28
      pressure = clamp(pressure, 0.18, 155)
      work += ((pressure + c.pressure) * 0.5 - 1) * dv
      c.a = a
      c.v = v1
      c.pressure = pressure
    }
    // p dV converted from bar.litre to J, divided by the shaft angle.
    const torque = da > 0 ? (work * p.litres * 100) / (da * rad) : 0
    const resistance =
      drag + load * unit((w / this.idle - 0.4) * 2.5) + (run ? Math.max(0, w - target) * 0.006 : 0.54)
    this.shaft = clamp(
      w + (h * (torque + this.maxTorque * (starter - resistance))) / p.inertia,
      0,
      (p.redline * 1.12) / rpm,
    )
    const flow = blowdown / (h * 1950)
    this.flowStep = (flow - this.flow) / this.step
    this.click += mechanical * (0.87 + 0.28 * this.rand())
  }
  sample(speed, turn, run) {
    if (this.skip-- === 0) {
      this.advance(speed, turn, run)
      this.skip = this.step - 1
    }
    this.flow += this.flowStep
    // Turbulence is proportional to the instantaneous flow. In the
    // absence of combustion and motion the network decays to silence.
    this.eddy += this.eddyK * (this.rand() - this.eddy)
    this.turbulence += this.airK * (this.rand() - this.turbulence)
    this.jetSpread += this.airK * (Math.abs(this.flow) - this.jetSpread)
    const jet = this.flow * (1 + 0.25 * this.rand() + 0.88 * this.turbulence)
    this.portNoise += this.casingK * (this.jetSpread * this.rand() - this.portNoise)
    const header = this.h1.send(jet + 0.39 * this.h2.end)
    const junction = (2 * (header + 1.74 * this.t2.end)) / 2.74
    this.h2.send(junction - header)
    this.plenum += this.boxK * (junction - this.t2.end - this.plenum)
    const mouth = this.t1.send(this.plenum)
    this.t2.send(-0.54 * mouth)
    const metal = this.block.send(this.click)
    this.casePressure += this.caseK * (this.click + metal - this.casePressure)
    this.click *= this.blockDecay
    // Block vibration and muffler volume radiate a much darker version
    // of the exhaust stroke than the metal valve and the free exhaust jet.
    this.drum += this.drumK * (this.flow + 0.52 * mouth - this.drum)
    this.surge += this.eddyK * (this.drum - this.surge)
    const pressure =
      0.18 * mouth +
      0.085 * header +
      0.021 * jet +
      0.083 * this.casePressure +
      0.47 * this.drum +
      0.53 * this.surge +
      0.47 * this.portNoise +
      0.79 * this.eddy * this.jetSpread
    this.dc += this.highPass * (pressure - this.dc)
    return pressure - this.dc
  }
}

// One independent contact path per side. A shoe is loaded at the sprocket,
// runs through its pin clearance and finally lands on a supporting surface.
// Energy travels through pin, shoe and hull with different transit times.
export class RunningGear {
  constructor(rate, model, seed) {
    this.p = chassis[model - 3]
    this.tracks = model !== 3
    this.rand = random(9137 * seed + 53)
    this.dt = 1 / rate
    this.pitch = this.p.pitch
    this.tooth = (1 + this.rand()) * 0.5 * this.pitch
    this.pinGap = 0
    this.pinForce = 0
    this.stone = 0
    this.peg = 0.06
    this.roughness = 0
    // Length of a loose patch of road in metres. A load shared with
    // the crankshaft changes only as the vehicle crosses the terrain.
    this.patch = 0
    this.drag = 0
    this.shoeDecay = 0.79 ** (48000 / rate)
    this.roadDecay = 0.84 ** (48000 / rate)
    this.gritDecay = 0.54 ** (48000 / rate)
    this.bed = 0
    this.bedK = 1 - Math.exp((-rad * 138) / rate)
    this.scatter = 0
    this.strike = 0
    this.clack = 0
    this.slack = 0
    this.slackSpeed = 0
    this.rattle = 0
    this.rattleK = 1 - Math.exp((-rad * 73) / rate)
    this.landing = 0
    this.landingForce = 0
    this.bridgeJoint = 0
    this.shoe = new Path(rate, 1.12 * this.p.steel, 842, 3100, this.tracks ? 0.82 : 0.13)
    this.pin = new Path(rate, 0.34 * this.p.steel, 785, 5200, this.tracks ? 0.72 : 0.1)
    this.plate = new Path(rate, 2.77 * this.p.steel, 771, 1460, 0.74)
    this.contact = 0
    this.grit = 0
    this.sandK = 1 - Math.exp((-rad * (this.tracks ? 2780 : 1570)) / rate)
    this.envelope = 0
    this.rubberK = 1 - Math.exp((-rad * (this.tracks ? 4900 : 475)) / rate)
    this.teeth = 0
    this.dc = 0
    this.dcK = 1 - Math.exp((-rad * 115) / rate)
  }
  sample(v, bridge, slip) {
    const speed = Math.abs(v),
      dx = speed * this.dt
    const load = unit(speed / this.p.top)
    let metal = 0,
      road = 0
    if (speed > 0.015) {
      this.patch -= dx
      if (this.patch <= 0) {
        this.patch += 0.43 + 0.31 * this.rand()
        this.drag = this.rand() * 0.94
      }
      this.tooth -= dx
      if (this.tooth <= 0) {
        this.teeth++
        this.tooth += this.pitch * (1 + this.rand() * (this.tracks ? 0.024 : 0.085))
        // Inelastic momentum transfer m * delta-v. Soil absorbs some of
        // the impact and each shoe settles at a slightly different angle.
        const impulse = this.p.mass * speed * (0.057 + 0.026 * this.rand()) * (1 + 0.43 * slip)
        if (this.tracks) {
          this.pinGap = 0.021 + 0.015 * this.rand()
          this.pinForce = impulse * (0.46 + 0.33 * this.rand())
          metal = impulse * 0.65
          this.landing = 0.074 + 0.03 * this.rand()
          this.landingForce = impulse * (0.44 + 0.36 * this.rand() + 0.43 * bridge)
        } else road = 0.66 * impulse
      }
      if (this.pinGap > 0) {
        this.pinGap -= dx
        if (this.pinGap <= 0) metal -= this.pinForce
      }
      if (this.landing > 0) {
        this.landing -= dx
        if (this.landing <= 0) road += this.landingForce
      }
      // Return rollers shake the loose upper run. A pin crosses the
      // clearance under tension, loses energy on impact and rebounds.
      if (this.tracks) {
        this.peg -= dx
        if (this.peg <= 0) {
          this.peg += 0.11 + 0.073 * this.rand()
          this.slackSpeed += speed * (0.4 + 0.22 * this.rand())
        }
        this.slackSpeed -= this.dt * (84 + 10 * slip)
        this.slack += this.dt * this.slackSpeed
        if (this.slack < 0 || this.slack > 0.012) {
          if (Math.abs(this.slackSpeed) > 0.17) {
            metal += this.slackSpeed * 0.076
            this.rattle += Math.abs(this.slackSpeed) * 0.27
          }
          this.slack = clamp(this.slack, 0, 0.012)
          this.slackSpeed *= -0.38
        }
      }
      // Individual microcontacts with gravel. Their density is per metre.
      this.stone -= dx
      if (this.stone <= 0) {
        this.stone += 0.0018 + 0.00163 * this.rand()
        this.roughness = this.rand() * (0.65 + 0.35 * this.rand()) * load
        this.grit += this.rand() * (0.52 + 0.48 * this.rand()) * load * (1 - 0.64 * bridge) * (0.5 + slip)
      }
      this.bridgeJoint -= dx
      if (this.bridgeJoint <= 0) {
        this.bridgeJoint += 0.86
        road += bridge * load * (1.4 + 0.34 * this.rand())
      }
    }
    this.rattle += this.rattleK * (0 - this.rattle)
    this.scatter += this.rattleK * (Math.abs(metal) * 90 - this.scatter)
    this.strike = this.strike * this.shoeDecay + metal + 0.11 * this.scatter * this.rand()
    this.clack = this.clack * this.roadDecay + road + 0.096 * this.rattle * this.rand()
    this.bed += this.bedK * ((speed > 0.015 ? this.roughness : 0) - this.bed)
    metal = 0.55 * this.strike
    road = 0.48 * this.clack
    const tick = this.pin.send(0.64 * metal)
    const ring = this.shoe.send(metal + 0.44 * tick + 0.44 * road)
    const chassis = this.plate.send(road + 0.29 * metal + 0.1 * ring)
    this.grit *= this.gritDecay
    this.contact += this.sandK * (this.grit - this.contact)
    const dry = 0.4 * metal + 0.42 * tick + 0.39 * ring + 0.53 * chassis + 0.49 * road
    this.envelope += this.rubberK * (dry - this.envelope)
    const y =
      this.envelope * (this.tracks ? 0.7 : 2.8) +
      this.contact * (this.tracks ? 0.38 : 0.47) +
      0.169 * this.bed
    this.dc += this.dcK * (y - this.dc)
    return y - this.dc
  }
}

class Vehicle {
  constructor(rate, s) {
    this.id = s.id
    this.engine = new Engine(rate, s.t, s.id, s.start)
    this.p = this.engine.p
    this.left = new RunningGear(rate, s.t, 2 * s.id)
    this.right = new RunningGear(rate, s.t, 2 * s.id + 1)
    this.wheeled = s.t === 3
    this.speed = s.start ? 0 : s.speed
    this.turn = 0
    this.pan = s.pan
    this.gain = 0
    this.bridge = +s.bridge
    this.steering = 1 - Math.exp(-1 / (0.045 * rate))
    this.attack = 1 - Math.exp(-1 / (0.027 * rate))
    this.end = 0
    this.airL = 0
    this.airR = 0
    this.engine.click = s.start ? 2.45 : 0
    this.s = s
  }
  render(l, r, rate, scale) {
    const s = this.s
    const k = 1 - Math.exp((-rad * (2100 + 9100 * unit(s.gain))) / rate)
    const target = this.end ? 0 : s.gain * scale
    const idleCut = this.end ? 0 : s.speed
    const yaw = this.end ? 0 : s.turn
    const drive = !this.end
    const tyre = this.wheeled
    const halfWidth = 0.5 * this.p.width
    for (let i = 0; i < l.length; i++) {
      this.gain += this.attack * (target - this.gain)
      this.pan += this.attack * (s.pan - this.pan)
      this.speed += this.steering * (idleCut - this.speed)
      this.turn += this.steering * (yaw - this.turn)
      this.bridge += this.steering * (+s.bridge - this.bridge)
      const steer = this.turn * halfWidth
      const diff = tyre ? clamp(steer, -this.speed * 0.69, this.speed * 0.69) : steer
      const slip = unit(Math.abs(diff) / this.p.top)
      // A hard bridge has less rolling resistance than sand. Lateral
      // scrubbing adds load when the tracks run at different speeds.
      this.engine.resistance =
        0.5 * (this.left.drag + this.right.drag) * (1 - this.bridge * 0.79) -
        0.24 * this.bridge +
        0.38 * slip +
        (s.resistance ?? 0)
      const motor = this.engine.sample(this.speed, tyre ? this.turn * unit(this.speed) : this.turn, drive)
      const a = this.left.sample(this.speed + diff, this.bridge, slip)
      const b = this.right.sample(this.speed - diff, this.bridge, slip)
      const center = motor * 1.28
      const x = center + 1.6 * a + 0.72 * b
      const y = center + 1.6 * b + 0.72 * a
      this.airL += k * (x - this.airL)
      this.airR += k * (y - this.airR)
      l[i] += this.gain * this.airL * (1 - this.pan)
      r[i] += this.gain * this.airR * (1 + this.pan)
    }
  }
}

export class DriveMixer {
  constructor(rate) {
    this.rate = rate
    this.sources = []
    this.fade = 0
    this.muted = false
    this.scale = 1
  }
  update(list) {
    if (list === null) {
      this.muted = true
      return
    }
    if (list === 'reset') {
      this.sources.length = 0
      this.fade = 0
      return
    }
    this.muted = false
    for (const src of this.sources) {
      const current = list.find((s) => s.id === src.id)
      if (current) {
        src.s = current
        src.end = 0
      } else if (!src.end) {
        src.end = Math.round(this.rate * 0.21)
      }
    }
    for (const s of list) {
      if (!this.sources.some((v) => v.id === s.id)) this.sources.push(new Vehicle(this.rate, s))
    }
    // A rapid camera jump can retire many vehicles at once. Bound both
    // active sources and fading tails on the render thread.
    if (this.sources.length > 8) {
      this.sources.sort((a, b) => Number(!!a.end) - Number(!!b.end) || b.gain - a.gain)
      this.sources.length = 8
    }
    this.scale =
      1 /
      Math.sqrt(
        Math.max(
          1,
          list.reduce((a, s) => a + s.gain * s.gain, 0),
        ),
      )
  }
  process(l, r) {
    l.fill(0)
    r.fill(0)
    if ((this.muted && this.fade === 0) || !this.sources.length) return
    for (let j = this.sources.length - 1; j >= 0; j--) {
      const v = this.sources[j]
      v.render(l, r, this.rate, this.scale)
      if (v.end && (v.end -= l.length) <= 0) this.sources.splice(j, 1)
    }
    // Smooth saturation leaves transient headroom for the rest of the mix.
    for (let i = 0; i < l.length; i++) {
      if (this.muted || this.fade < 1) this.fade = unit(this.fade + ((this.muted ? -1 : 1) * 160) / this.rate)
      l[i] = (this.fade * l[i]) / (1 + 0.76 * Math.abs(l[i]))
      r[i] = (this.fade * r[i]) / (1 + 0.76 * Math.abs(r[i]))
    }
  }
}
