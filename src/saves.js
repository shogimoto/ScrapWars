// Save format 1. Each live map owns its landmarks. Load only their mutable
// fields, retaining the object identities held by navigation and rendering.
import {
  game,
  types,
  simulationClock,
  restoreClock,
  sectors,
  buildings,
  facilities,
  bridges,
  scenery,
} from './sim.js'
import { vents } from './caldera.js'
import { missions, missionShape, findMission } from './campaign.js'
import { parseCode, generate, generatedShape } from './generator.js'
import { generated, mission, frost, jungle, volcanic, drills } from './maps.js'
import { surfaces } from './terrain.js'

export const mapId = generated
  ? generated.id
  : mission
    ? mission.id
    : volcanic
      ? 'vulkan'
      : jungle
        ? 'delta'
        : frost
          ? 'frostwerk'
          : 'rust'
export const version = 1,
  maxBytes = 2000000
// Stable order of map anchors in this format. Validate other maps before navigation.
const layout = {
  ...Object.fromEntries(missions.map((m) => [m.id, missionShape(m)])),
  rust: [13, 9, 4, 2, 156, 4],
  frostwerk: [14, 10, 4, 3, 306, 4],
  delta: [15, 11, 4, 4, 264, 4],
  vulkan: [15, 11, 4, 4, 92, 4],
}
// A generated map's code is its identity, including the generator version.
const shapes = new Map()
function shapeFor(id) {
  if (Object.hasOwn(layout, id)) return layout[id]
  if (!parseCode(id)) return null
  if (!shapes.has(id)) {
    if (shapes.size >= 12) shapes.delete(shapes.keys().next().value)
    shapes.set(id, generatedShape(id === generated?.id ? generated : generate(id)))
  }
  return shapes.get(id)
}
const tables = [sectors, buildings, facilities, bridges, scenery, vents]
const fixed = tables.flat()
const fixedIds = new Map(fixed.map((x, i) => [x, -i - 1]))
const mutable = [
  ['team', 'by', 'cap'],
  ['team', 'level', 'progress', 'expansion', 'prod', 'rally', 'resumeType', 'site', 'hp', 'cd'],
  ['cycle', 'target'],
  ['hp', 'repair'],
  ['hp', 'stage', 'fall'],
  ['eruptedAt'],
]
const gameKeys = [
  ...(mission ? ['lesson'] : []),
  'time',
  'level',
  'instantCapture',
  'units',
  'crates',
  'projectiles',
  'waves',
  'lobs',
  'nextEruption',
  'eruptions',
  'nextUpgrade',
]
const ephemeral = new Set(['rest', 'radioPose', 'talkStart', 'talkEnd', 'lookAngle', 'lookTime', 'lookEnd'])
const fields = (obj, keys) => Object.fromEntries(keys.map((k) => [k, obj[k] ?? null]))
const valid = (ok) => {
  if (!ok) throw new Error('Der Spielstand ist beschädigt oder unvollständig.')
}
const between = (n, a, b) => Number.isFinite(n) && n >= a && n <= b
const integer = (n, a, b) => Number.isInteger(n) && between(n, a, b)
const point = (p) => p && between(p.x, -500, 500) && between(p.z, -500, 500)
const list = (v, size = 10000) => Array.isArray(v) && v.length <= size
const record = (o) => o && typeof o === 'object' && !Array.isArray(o)

function snapshot(ui) {
  const eligible = (u) => u.team === 1 && game.units.includes(u)
  return {
    ...fields(game, gameKeys),
    timers: simulationClock(),
    mapState: tables.map((table, i) => table.map((v) => fields(v, mutable[i]))),
    ui: {
      view: fields(ui.view, ['x', 'z', 'yaw', 'pitch', 'width']),
      selection: ui.selection.filter(eligible),
      groups: Object.fromEntries(Object.entries(ui.groups).map(([k, group]) => [k, group.filter(eligible)])),
      focus: ui.focus ?? null,
      playing: ui.playing,
      slow: ui.slow,
      frameTime: ui.frameTime,
      acc: ui.acc,
      drill: ui.drill || false,
      radio: !!ui.radio,
    },
  }
}

// Flatten cycles and shared references (squad, vehicle reservations, cover
// partners, orders and ongoing effects). Negative indices refer to landmarks.
function flatten(state) {
  const nodes = [],
    ids = new Map(fixedIds)
  function ref(value) {
    if (value == null) return null
    if (typeof value !== 'object') {
      valid(typeof value === 'string' || typeof value === 'boolean' || Number.isFinite(value))
      return value
    }
    if (!ids.has(value)) {
      ids.set(value, nodes.length)
      nodes.push(value)
    }
    return [ids.get(value)]
  }
  ref(state)
  for (let i = 0; i < nodes.length; i++) {
    const v = nodes[i]
    if (Array.isArray(v)) nodes[i] = v.map(ref)
    else if (v instanceof Set) nodes[i] = { $set: [...v].map(ref) }
    else if (v instanceof WeakSet) nodes[i] = { $weak: state.units.filter((u) => v.has(u)).map(ref) }
    else {
      const o = {}
      for (const [k, item] of Object.entries(v)) if (item !== undefined && !ephemeral.has(k)) o[k] = ref(item)
      nodes[i] = o
    }
  }
  return nodes
}

function inflate(nodes, anchors) {
  valid(list(nodes, 48000) && nodes.length > 0)
  const values = nodes.map((node) => {
    if (Array.isArray(node)) return []
    valid(record(node))
    if (Object.hasOwn(node, '$set')) return new Set()
    if (Object.hasOwn(node, '$weak')) return new WeakSet()
    return {}
  })
  function ref(v) {
    if (Array.isArray(v)) {
      valid(v.length === 1 && integer(v[0], -anchors.length, values.length - 1))
      return v[0] < 0 ? anchors[-v[0] - 1] : values[v[0]]
    }
    valid(
      v == null ||
        typeof v === 'boolean' ||
        between(v, -1e12, 1e12) ||
        (typeof v === 'string' && v.length <= 100 && !/[<>&"']/.test(v)),
    )
    return v
  }
  for (const [i, node] of nodes.entries()) {
    const out = values[i]
    if (Array.isArray(out)) {
      for (const v of node) out.push(ref(v))
    } else if (out instanceof Set || out instanceof WeakSet) {
      const members = node.$weak ?? node.$set
      valid(list(members) && Object.keys(node).length === 1)
      for (const v of members) {
        const part = ref(v)
        valid(record(part) || (part === null && out instanceof Set))
        out.add(part)
      }
    } else {
      for (const [k, v] of Object.entries(node)) {
        valid(/^[a-zA-Z0-9_]{1,48}$/.test(k) && !(k in Object.prototype) && k !== 'prototype')
        out[k] = ref(v)
      }
    }
  }
  return values[0]
}
// Accidental edits and partial writes must be detected before touching a match.
function checksum(value) {
  const text = JSON.stringify(value)
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193)
  return (h >>> 0).toString(16).padStart(8, '0')
}
function validate(s, map, anchors) {
  const shape = shapeFor(map),
    course = findMission(map)
  if (course) valid(integer(s.lesson, 0, course.goals.length - 1))
  const { ui, timers, mapState } = s
  valid(record(ui) && record(timers) && list(mapState) && mapState.length === shape.length)
  valid(integer(s.level, 0, 2) && between(s.time, 0, 1e9) && between(s.nextUpgrade, 0, 1e9))
  // Saves through 0.29 always used timed capture, including any progress already made.
  if (!Object.hasOwn(s, 'instantCapture')) s.instantCapture = false
  valid(typeof s.instantCapture === 'boolean')
  valid(integer(s.eruptions, 0, 1e9) && between(s.nextEruption, 0, 1e9))
  valid(integer(timers.uid, 0, 1e9) && integer(timers.randomState, 0, 4294967295))
  for (const k of ['brain', 'nextNearbyScan', 'nextSurvey', 'wave']) valid(Number.isFinite(timers[k]))
  for (const [i, rows] of mapState.entries()) {
    valid(list(rows) && rows.length === shape[i])
    for (const row of rows) valid(record(row) && mutable[i].every((k) => Object.hasOwn(row, k)))
  }
  for (const a of mapState[0]) valid(integer(a.team, 0, 2) && integer(a.by, 0, 2) && between(a.cap, 0, 1))
  for (const b of mapState[1]) {
    valid(
      integer(b.team, 0, 2) && integer(b.level, 0, 5) && between(b.progress, 0, 1) && integer(b.prod, 0, 10),
    )
    valid(
      b.expansion === null ||
        (between(b.expansion.total, 1, 1000) &&
          between(b.expansion.done, 0, b.expansion.total) &&
          b.level > 0 &&
          b.level < 5),
    )
    valid((!b.rally || point(b.rally)) && (!b.site || point(b.site)) && Number.isFinite(b.cd))
    valid(b.hp === null || between(b.hp, 0, 4100))
  }
  for (const f of mapState[2]) valid(Number.isFinite(f.cycle))
  for (const b of mapState[3]) valid(between(b.hp, 0, 210) && between(b.repair, 0, 8))
  for (const p of mapState[4])
    valid(
      between(p.hp, 0, 1e5) &&
        integer(p.stage, 0, 3) &&
        (!p.fall || (Number.isFinite(p.fall.at) && Number.isFinite(p.fall.angle))),
    )
  for (const v of mapState[5]) valid(Number.isFinite(v.eruptedAt))
  valid(list(s.units, 600) && list(s.crates) && s.crates.length === (course ? course.cases.length : 10))
  const units = new Set(s.units),
    ids = new Set()
  for (const u of s.units) {
    valid(point(u) && u.kind === 'unit' && integer(u.id, 1, timers.uid) && !ids.has(u.id))
    ids.add(u.id)
    valid(integer(u.t, 0, 10) && integer(u.team, 0, 2) && u.max === types[u.t][0] && between(u.hp, 1, u.max))
    valid(
      Object.hasOwn(surfaces, u.surface) &&
        Number.isFinite(u.yaw) &&
        Number.isFinite(u.cd) &&
        between(u.r, 0.1, 10),
    )
    valid(integer(u.grenades, 0, 3) && list(u.path) && u.path.every(point) && list(u.queue))
    valid(
      u.pilot
        ? u.t >= 3 && u.team !== 0 && integer(u.pilot.t, 0, 2) && between(u.pilot.hp, 1, types[u.pilot.t][0])
        : u.t < 3 || u.team === 0,
    )
    if (u.parked) valid(units.has(u.parked) && u.parked.reservedFor === u)
    if (u.reservedFor) valid(units.has(u.reservedFor) && u.reservedFor.parked === u)
    if (u.stayEmptyFor) valid(u.stayEmptyFor instanceof WeakSet)
    if (u.cover)
      valid(point(u.cover.goal) && list(u.cover.path) && u.cover.path.every(point) && point(u.cover.threat))
    for (const o of u.order ? [u.order, ...u.queue] : u.queue)
      valid(point(o?.p) && point(o.target) && typeof o.kind === 'string')
  }
  for (const c of s.crates) valid(point(c) && c.kind === 'crate' && integer(c.stock, 0, 3))
  valid(list(s.projectiles) && list(s.lobs) && list(s.waves))
  for (const p of s.projectiles)
    valid(
      point(p) &&
        point(p.source) &&
        point(p.target) &&
        ['y', 'vx', 'vy', 'vz', 'age'].every((k) => Number.isFinite(p[k])),
    )
  for (const p of s.lobs)
    valid(
      point(p.from) &&
        point(p.to) &&
        point(p.source) &&
        between(p.duration, 0.01, 60) &&
        Number.isFinite(p.at),
    )
  for (const w of s.waves)
    valid(
      point(w) &&
        w.seen instanceof Set &&
        list(w.cover) &&
        w.cover.every(point) &&
        between(w.radius, 0.01, 100),
    )
  const v = ui.view,
    friendly = (u) => units.has(u) && u.team === 1
  valid(
    point(v) &&
      Object.keys(v).length === 5 &&
      between(v.width, 1, 500) &&
      between(v.pitch, 0.1, 1.58) &&
      Number.isFinite(v.yaw),
  )
  valid(list(ui.selection, 600) && ui.selection.every(friendly) && record(ui.groups))
  for (const [key, g] of Object.entries(ui.groups))
    valid(/^[1-9]$/.test(key) && list(g, 600) && g.every(friendly))
  valid(!ui.focus || anchors.slice(shape[0], shape[0] + shape[1] + shape[2]).includes(ui.focus))
  valid(
    (ui.drill === false || (map === 'rust' && drills.includes(ui.drill))) &&
      typeof ui.radio === 'boolean' &&
      typeof ui.playing === 'boolean' &&
      typeof ui.slow === 'boolean',
  )
  valid(between(ui.frameTime, 0, 1e9) && between(ui.acc, 0, 0.26))
}

export function saveGame(ui, stamp = Date.now()) {
  valid(!game.winner)
  const payload = { map: mapId, stamp, nodes: flatten(snapshot(ui)) }
  const raw = JSON.stringify({ game: 'Scrap Wars', version, checksum: checksum(payload), payload })
  if (raw.length > maxBytes) throw new Error('Dieser Spielstand ist zu groß.')
  readSave(raw)
  return raw
}

export function readSave(raw) {
  try {
    valid(typeof raw === 'string' && raw.length > 0 && raw.length <= maxBytes)
    const file = JSON.parse(raw)
    valid(file?.game === 'Scrap Wars')
    if (file.version !== version) throw new Error('Diese Spielstand-Version wird nicht unterstützt.')
    const { map, stamp, nodes } = file.payload
    valid(
      typeof map === 'string' &&
        (Object.hasOwn(layout, map) || parseCode(map)) &&
        integer(stamp, 0, 8640000000000000) &&
        file.checksum === checksum(file.payload),
    )
    // Foreign maps are checked with stand-ins, then rebound to their actual
    // landmarks at startup. Never write to the current world while parsing.
    const anchors =
      map === mapId
        ? fixed
        : Array.from({ length: shapeFor(map).reduce((a, b) => a + b) }, () => ({ x: 0, z: 0 }))
    const state = inflate(nodes, anchors)
    validate(state, map, anchors)
    const owned = state.mapState[0].filter((s) => s.team === 1).length
    return { map, stamp, state, owned, time: state.time, level: state.level }
  } catch (e) {
    if (e.message === 'Diese Spielstand-Version wird nicht unterstützt.') throw e
    throw new Error('Der Spielstand ist beschädigt oder unvollständig.')
  }
}

export function restoreGame(raw) {
  const { map, state } = readSave(raw)
  valid(map === mapId)
  for (const [i, items] of tables.entries()) {
    for (const [j, obj] of items.entries()) {
      const row = state.mapState[i][j]
      for (const key of mutable[i]) obj[key] = row[key]
    }
  }
  for (const key of gameKeys) game[key] = state[key]
  game.winner = 0
  game.events = []
  restoreClock(state.timers)
  return state.ui
}
