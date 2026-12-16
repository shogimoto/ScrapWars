import { detailShape } from './details.js'
import * as T from 'three'
import { game, bridges, riverEnd } from './sim.js'
import { volcanic } from './maps.js'
import { cones, vents, lavaX } from './caldera.js'

// A pair of continuous ribbons. UV.y is signed distance downstream.
// The shader advects several layers of noise under cracked, cooling crust.
function flow(group, side, software) {
  const vertices = [],
    uv = [],
    indices = []
  for (let j = riverEnd; j <= 168; j += 0.5) {
    const z = j * side,
      x = lavaX(z, side),
      n = vertices.length / 3
    for (const s of [-1, 1]) {
      vertices.push(x + 3.19 * s, -0.62, z)
      uv.push(s, j)
    }
    if (n) indices.push(n - 2, n - 1, n, n, n - 1, n + 1)
  }
  // Follow the individual facets of the two lava falls on each rim.
  // Keep the strips attached to the cone even when the camera rotates.
  if (side === 1)
    for (const [points, faces, tint] of cones()) {
      if (!['ff4608', 'ff9210'].includes(tint)) continue
      const n = vertices.length / 3
      for (const [x, y, z] of points) {
        vertices.push(x, y + 0.045, z)
        uv.push(2 + 0.21 * Math.hypot(x, z) + 0.3 * x + 0.12 * z, 70 - 1.6 * y)
      }
      for (const f of faces) indices.push(...f.map((i) => n + i))
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  const uniforms = { clock: { value: 0 }, bridge: { value: new T.Vector2() } }
  const mesh = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms,
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
 uniform float clock; uniform vec2 bridge; varying vec2 v;
 float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float noise(vec2 p){
 vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
 return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);}
 void main(){
 if(abs(v.y)<bridge.x||abs(v.y-36.)<bridge.y||v.y< -12.9)discard;
 vec2 p=vec2(3.2*v.x,v.y*.72-clock*.98);
 p+=vec2(noise(p*.54+clock*.12),noise(p*.67))*.72;
 float a=noise(p*1.14)*.55+.28*noise(p*2.7)+.17*noise(p*6.6-clock*.18);
 float k=abs(v.x)>1.01?.66:abs(v.x);
 float b=clamp(a*1.65-.13-.38*k*k+.17*sin(p.y+3.*p.x),0.,1.);
 vec3 c=mix(vec3(.66,.09,.04),vec3(1.,.24,.015),smoothstep(.0,.44,b));
 c=mix(c,vec3(1.,.77,.035),smoothstep(.34,.89,b));
 c=mix(c,vec3(1.,.98,.61),smoothstep(.89,1.,b));
 float crust=smoothstep(.71,.775,noise(p*1.25)*.63+.32*noise(p*2.6)+k*k*.23);
 c=mix(c,vec3(.25,.105,.118)+a*.13,crust);
 gl_FragColor=vec4(c,1.);
 }`,
    }),
  )
  group.add(mesh)
  const spans = bridges.filter((b) => b.s === side).sort((a, b) => Math.abs(a.z) - Math.abs(b.z))
  return (time) => {
    uniforms.clock.value = time
    if (software) uniforms.bridge.value.set(...spans.map((b) => (b.hp ? 2.85 : 0)))
  }
}
export function createEffects(group, software) {
  const streams = volcanic ? [-1, 1].map((s) => flow(group, s, software)) : []
  const data = new T.Object3D(),
    color = new T.Color()
  const cube = new T.BoxGeometry(),
    stone = new T.IcosahedronGeometry(1, 0)
  const pool = (geo, mat, n) => {
    const mesh = new T.InstancedMesh(geo, mat, n)
    mesh.frustumCulled = false
    group.add(mesh)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    return mesh
  }
  const lit = new T.MeshStandardMaterial({ roughness: 0.82, flatShading: true })
  const bright = new T.MeshBasicMaterial()
  const blocks = pool(cube, lit, 180),
    ash = pool(stone, lit, 160),
    fire = pool(stone, bright, 640)
  detailShape(fire, 'cinder')
  const dome = volcanic ? detailShape(pool(stone, bright, 12), 'lava-dome') : null
  if (volcanic) detailShape(ash, 'ash')
  const bands = pool(new T.TorusGeometry(1, 0.052, 5, 32), bright, 60)
  detailShape(bands, 'supply-ring')
  const write = (m, x, y, z, w, h, d, c, ax = 0, ay = 0, az = 0) => {
    if (m.count >= m.instanceMatrix.count) return
    data.position.set(x, y, z)
    data.scale.set(w, h, d)
    data.rotation.set(ax, ay, az)
    data.updateMatrix()
    m.setColorAt(m.count, color.setHex(c))
    m.setMatrixAt(m.count++, data.matrix)
  }
  function crate(p, detailed) {
    const { x, z } = p
    if (!detailed) {
      const part = (dx, y, dz, w, h, d, c) => write(blocks, x + dx, y, z + dz, w, h, d, c, 0, 0)
      part(0, 0.15, 0, 2.77, 0.3, 1.93, 0x231e2a)
      part(0, 0.73, 0, 2.57, 1.08, 1.76, 0x3f5844)
      part(0, 1.26, 0, 2.86, 0.24, 1.98, 0x1d3031)
      part(0, 1.46, 0, 2.78, 0.23, 1.92, 0x769652)
      for (let s of [-1, 1]) {
        part(s * 1.21, 0.86, 0, 0.26, 1.42, 1.97, 0x28272f)
        part(s * 0.79, 0.94, 0, 0.23, 1.49, 2.03, 0xffbb1d)
        part(s * 0.78, 0.79, 1.019, 0.31, 0.33, 0.09, 0xffe491)
        part(s * 0.78, 0.79, -1.019, 0.31, 0.33, 0.09, 0xffe491)
      }
      part(0, 1.61, 0, 1.22, 0.13, 1.51, 0x181d26)
      write(fire, x, 1.74, z, 0.44, 0.17, 0.45, 0xffe01b)
      write(fire, x, 0.68, z + 0.92, 0.39, 0.39, 0.11, 0xffcc18)
    }
    if (!detailed) write(bands, x, 0.075, z, 1.93, 1.93, 1.93, 0xffd337, Math.PI / 2)
  }
  function chimney(v, t, detailed) {
    const { x, z, h, r } = v
    const age = t - v.eruptedAt
    const surge = Math.max(0, Math.min(1, age * 4, (3 - age) * 0.72))
    write(detailed ? dome : fire, x, h * 0.91, z, r * 0.32, 0.56 + 0.2 * Math.sin(5 * t), r * 0.32, 0xffb61b)
    write(detailed ? dome : fire, x, h * 0.95, z, r * 0.245, 0.55 + surge, r * 0.245, 0xffec6c)
    for (let i = 0; i < 17; i++) {
      let f = (i * 0.1234 + t * 0.23) % 1
      const w = (0.32 + Math.sin(f * Math.PI) * 1.02) * (1 + surge * 0.66)
      write(
        ash,
        x + f * f * 4.85 + 1.48 * Math.sin(i * 3.4),
        h + f * (9.6 + surge * 4),
        z + Math.cos(i * 8) * 1.04,
        w,
        w * 1.26,
        w,
        f < 0.18 ? 0x9a4632 : [0x493844, 0x66505b, 0x4b434e, 0x79606a][i % 4],
        i + t * 0.5,
        i,
      )
    }
    for (let i = 0; i < 92; i++) {
      const a = i * 13.711,
        f = (t * (0.53 + (i % 11) * 0.03) + i * 0.2837) % 1
      const height = (1.61 + 2.55 * Math.cos(i * 2) ** 2) * (1 + surge * 2.37)
      const size = (0.059 + (i % 6) * 0.036) * (1 + surge * 0.92) * (1 - f * 0.63)
      const d = 0.45 + f * (2.5 + surge * 7 + Math.sin(i) * 1.4)
      write(
        fire,
        x + Math.sin(a) * d,
        h * 0.96 + 4 * f * (1 - f) * height - f * f * d * 0.99,
        z + Math.cos(a) * d,
        size,
        size * 1.64,
        size,
        [0xff4002, 0xff8222, 0xfff58a, 0xffb006][i % 4],
        i + t,
        a,
      )
    }
  }
  return (detailed = false) => {
    const t = game.time
    if (dome) dome.count = 0
    for (const m of [blocks, fire, ash, bands]) m.count = 0
    for (const draw of streams) draw(t)
    if (volcanic) {
      for (const v of vents) chimney(v, t, detailed)
      for (const s of [1, -1])
        for (let i = 0; i < 76; i++) {
          const q = (t * 0.68 + i * 0.363) % 1,
            z = (i * 1.24 - 11) * s
          const x = lavaX(z, s) + Math.sin(i * 28) * 2.8
          const size = 0.094 * (1 - q)
          if (Math.abs(z) < 3 || Math.abs(z * s - 36) < 3) continue
          write(fire, x, -0.32 + q * 2.63, z + q * s, size, size * 2, size, 0xffc33e)
        }
    }
    for (const p of game.crates) if (p.stock) crate(p, detailed)
    for (const p of game.lobs) {
      if (t < p.at) continue
      const magma = p.kind === 'magma',
        r = magma ? 0.78 : 0.38
      for (let j = detailed ? 1 : 0; j < 10; j++) {
        const f = p.progress - 0.018 * j
        if (f < 0) break
        const y = j ? p.startY * (1 - f) + 0.32 * f + 4 * p.high * f * (1 - f) : p.y
        const size = r * (j ? 0.54 : 1) * (1 - j * 0.098)
        write(
          fire,
          p.from.x + (p.to.x - p.from.x) * f,
          y,
          p.from.z + (p.to.z - p.from.z) * f,
          size,
          size,
          size,
          magma ? (j ? (j % 2 ? 0xff7c04 : 0xff3603) : 0xffe748) : j ? 0xffd536 : 0x182338,
          t * 8,
        )
      }
      if (!magma) write(bands, p.x, p.y, p.z, 0.44, 0.44, 0.44, 0xffef49, 0, t * 6)
    }
    if (dome?.count) {
      dome.instanceMatrix.needsUpdate = true
      dome.instanceColor.needsUpdate = true
    }
    for (const m of [blocks, ash, fire, bands]) {
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
  }
}
