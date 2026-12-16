import * as T from 'three'
import { game, buildings } from './sim.js'
import { jungle, volcanic } from './maps.js'

// Keep the simulation-owned effect buffers, colours and material settings.
// Only the instanced source mesh changes. No effect is restarted on F2.
const effects = new Map()
export function detailShape(batch, key) {
  effects.set(batch, { classic: batch.geometry, key })
  batch.name = 'FX / ' + key
  return batch
}

export function detailLibrary({ world, get, wetlands }, moving, software) {
  const swaps = []
  for (const [batch, { classic, key }] of effects) swaps.push({ batch, classic, model: get(key).geometry })
  const animated = new T.Group()
  animated.name = 'Blender / Depot'
  animated.visible = false
  const obj = new T.Object3D()
  function mesh(key, parent, x = 0, y = 0, z = 0) {
    const src = get(key)
    const o = new T.Mesh(src.geometry, src.material)
    o.name = key
    o.position.set(x, y, z)
    o.castShadow = src.castShadow
    o.receiveShadow = true
    parent.add(o)
    return o
  }
  function batch(key, count, parent) {
    const src = get(key)
    const b = new T.InstancedMesh(src.geometry, src.material, count)
    b.name = key
    b.receiveShadow = true
    b.frustumCulled = false
    b.count = 0
    if (parent === animated) b.instanceMatrix.setUsage(T.DynamicDrawUsage)
    parent.add(b)
    return b
  }

  // The same anchor points used to arrange the linked copies in Blender.
  // High instance counts cost only one submission per species.
  if (jungle) {
    const groups = new Map()
    for (const [key, x, z, size, a] of wetlands) {
      if (!groups.has(key)) groups.set(key, batch(key, wetlands.filter((p) => p[0] === key).length, world))
      const b = groups.get(key)
      obj.position.set(x, 0.033, z)
      obj.rotation.y = a
      obj.scale.setScalar(size)
      obj.updateMatrix()
      b.setMatrixAt(b.count++, obj.matrix)
    }
  }

  // Keep the marker and chest in the same depth pass, including when the
  // software renderer caches static geometry behind the moving units.
  const marker = new T.MeshBasicMaterial({ color: 0xffd337 })
  const cases = game.crates.map((p) => {
    const chest = mesh('supply-case', world, p.x, 0, p.z)
    const ring = mesh('supply-ring', chest, 0, 0.075, 0)
    ring.rotation.x = -Math.PI / 2
    ring.scale.setScalar(1.93)
    ring.material = marker
    return chest
  })
  const ruins = buildings
    .filter((b) => b.kind === 'hq')
    .map((b) => [b, mesh('hq-ruin' + b.team, world, b.x, 0, b.z)])
  const lamps = new T.MeshBasicMaterial({ vertexColors: true })
  // During an upgrade, restore the cached factory's depth before drawing
  // the moving lift. Otherwise its rear rail can appear through the roof.
  const depth = software ? new T.MeshBasicMaterial({ colorWrite: false }) : null
  const sites = buildings
    .filter((b) => b.kind !== 'hq')
    .map((b) => {
      const rank = mesh('rank-' + b.level, world, b.x, 3.81, b.z + 2.28)
      const frame = mesh('gantry', world, b.x, 0, b.z)
      const carriage = mesh('carriage', animated, b.x, 0, b.z)
      const welder = mesh('welder', animated, b.x, 0, b.z)
      const light = mesh('beacons', animated, b.x, 0, b.z)
      light.material = lamps
      const mask = software ? mesh(b.kind + 1, animated, b.x, 0, b.z) : null
      if (mask) {
        mask.material = depth
        mask.renderOrder = -10
        mask.castShadow = mask.receiveShadow = false
      }
      return { b, rank, frame, carriage, welder, light, mask }
    })
  const orbs = batch('pulse-orb', 128, animated)
  const rocks = volcanic ? batch('magma', 12, animated) : null
  if (rocks) rocks.material = new T.MeshBasicMaterial({ vertexColors: true })
  // Resolve every key before enabling the graphics pack, even if a given
  // building or unit has never reached that state in the current game.
  for (let n = 1; n <= 5; n++) get('rank-' + n)
  for (let n = 1; n <= 3; n++) get('cargo-' + n)
  moving.add(animated)
  function set(enabled) {
    for (const { batch, classic, model } of swaps) batch.geometry = enabled ? model : classic
    animated.visible = enabled
  }
  function update() {
    // Restart replaces the crate array. Re-read stock instead of retaining
    // references to the original ten cases.
    for (let i = 0; i < cases.length; i++) {
      const box = game.crates[i]
      cases[i].visible = !!box?.stock
      if (box) cases[i].position.set(box.x, 0, box.z)
    }
    for (const [b, o] of ruins) o.visible = !b.hp
    const t = game.time
    lamps.color.setHex(Math.sin(t * 7) > 0 ? 0xffffef : 0x912515)
    for (const { b, rank, frame, carriage, welder, light, mask } of sites) {
      rank.geometry = get('rank-' + b.level).geometry
      frame.visible = carriage.visible = welder.visible = light.visible = !!b.expansion
      if (mask) mask.visible = frame.visible
      if (!b.expansion) continue
      const f = b.expansion.done / b.expansion.total
      carriage.position.y = welder.position.y = 1.2 + 4.4 * f
      welder.position.x = b.x + 3.45 * Math.sin(t * 2.8)
    }
    orbs.count = 0
    if (rocks) rocks.count = 0
    for (const p of game.lobs) {
      if (t < p.at || !Number.isFinite(p.y)) continue
      const lava = p.kind === 'magma',
        m = lava ? rocks : orbs
      if (!m || m.count === m.instanceMatrix.count) continue
      obj.position.set(p.x, p.y, p.z)
      obj.rotation.set(p.progress * 9, p.progress * 6, 1.3 + p.progress * 4)
      obj.scale.setScalar(lava ? 0.81 : 0.4)
      obj.updateMatrix()
      m.setMatrixAt(m.count++, obj.matrix)
    }
    if (orbs.count) orbs.instanceMatrix.needsUpdate = true
    if (rocks?.count) rocks.instanceMatrix.needsUpdate = true
  }
  // Attach to the animated spine, so a moving or crouching robot carries
  // exactly the stock that it has left. The model stays with its parent rig.
  function cargo(r, count) {
    if (!animated.visible || !count) {
      if (r.cargo) r.cargo.visible = false
      return
    }
    const key = 'cargo-' + Math.min(3, count)
    if (!r.cargo) r.cargo = mesh(key, r.trunk, 0, 0.024, -0.718)
    r.cargo.geometry = get(key).geometry
    r.cargo.visible = true
  }
  return { set, update, cargo }
}
