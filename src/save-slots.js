import { readSave } from './saves.js'

export const manualSlots = ['m1', 'm2', 'm3'],
  autoSlots = ['a1', 'a2', 'a3']
const prefix = 'scrap-wars.save.'
const slotKey = (id) => {
  if (![...manualSlots, ...autoSlots].includes(id)) throw Error('Unbekannter Speicherplatz.')
  return prefix + id
}
const storageError = () => Error('Browser-Speicher nicht verfügbar oder voll. Bitte als Datei sichern.')
export function createSlots(storage) {
  let enabled = true
  try {
    enabled = storage().getItem(prefix + 'automatic') !== 'off'
  } catch {
    enabled = false
  }
  function toggle() {
    try {
      storage().setItem(prefix + 'automatic', enabled ? 'off' : 'on')
    } catch {
      throw storageError()
    }
    enabled = !enabled
  }
  function get(id) {
    const key = slotKey(id)
    try {
      return storage().getItem(key)
    } catch {
      throw storageError()
    }
  }
  function put(id, raw) {
    const key = slotKey(id)
    readSave(raw)
    // A single atomic write. Never clear a good slot to make room.
    try {
      storage().setItem(key, raw)
    } catch {
      throw storageError()
    }
  }
  function inspect(id) {
    const raw = get(id)
    if (raw === null) return { id }
    try {
      const { map, time, level, stamp, owned, state } = readSave(raw)
      return { id, map, time, level, stamp, owned, lesson: state.lesson }
    } catch (e) {
      return { id, error: e.message }
    }
  }
  function automatic() {
    return autoSlots.map(inspect).sort((a, b) => (b.stamp ?? -1) - (a.stamp ?? -1))
  }
  let due = 60,
    last = -1
  function reset(time = 0) {
    last = time
    due = time + 60
  }
  function backup(time, make, force = false) {
    if (!enabled || time <= last + 0.00001 || time <= 0 || (!force && time + 0.00001 < due)) return false
    const entries = automatic()
    const target = entries.find((x) => !x.map) ?? entries.at(-1)
    put(target.id, make())
    reset(time)
    return true
  }
  return {
    get,
    put,
    inspect,
    automatic,
    backup,
    reset,
    toggle,
    get enabled() {
      return enabled
    },
  }
}
