import { parseCode } from './generator.js'
import { game, count } from './sim.js'
import { saveGame, readSave, maxBytes, mapId } from './saves.js'
import { createSlots, manualSlots, autoSlots } from './save-slots.js'

const two = (x) => String(x).padStart(2, '0')
export const elapsed = (time) => {
  // Avoid displaying 00:59 after 1200 steps of 0.05 seconds.
  const seconds = Math.floor(time + 1e-6)
  return two(Math.floor(seconds / 60)) + ':' + two(seconds % 60)
}
const date = (n) =>
  new Date(n).toLocaleString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
const levels = ['Locker', 'Normal', 'Hart']
const icons = {
  save: '<path d="M4 3h13l4 4v14H3V3z"/><path d="M7 3v6h9V3M7 21v-8h10v8"/>',
  load: '<path d="M4 17v4h16v-4M12 3v13m-5-5 5 5 5-5"/>',
  file: '<path d="M4 17v4h16v-4M12 16V3m-5 5 5-5 5 5"/>',
  clock: '<path d="M4 11a8.3 8.3 0 1 1 2 7M4 5v6h6M12 8v5l3 2"/>',
  back: '<path d="M20 12H4m7-7-7 7 7 7"/>',
}
const icon = (k) => '<svg aria-hidden="true" viewBox="0 0 24 24">' + icons[k] + '</svg>'

export function createArchive({ modal, locations, capture, load, back, active, showArchive }) {
  const slots = createSlots(() => localStorage)
  const sectorLabel = (n) => n + (n === 1 ? ' Sektor' : ' Sektoren')
  const name = (map) => (parseCode(map) ? map.toUpperCase() : locations.find((m) => m.id === map).name)
  const snapshot = () => saveGame(capture())
  let pending = null,
    shown = new Map(),
    session = 0,
    lastError = '',
    retry = 0
  const file = document.createElement('input')
  file.type = 'file'
  file.accept = '.json,application/json'
  file.hidden = true
  document.body.append(file)
  const toast = document.createElement('div')
  toast.id = 'saved'
  toast.setAttribute('role', 'status')
  document.querySelector('#hud').append(toast)
  let timer
  function notify(message, error = false) {
    clearTimeout(timer)
    toast.textContent = message
    toast.className = error ? 'problem' : 'visible'
    timer = setTimeout(() => (toast.className = ''), error ? 6500 : 2250)
  }
  function backup(force = false) {
    if (!game.time || game.winner || (!force && game.time < retry)) return
    try {
      if (slots.backup(game.time, snapshot, force)) {
        lastError = ''
        if (!force) notify('Automatisch gesichert · ' + elapsed(game.time))
      }
    } catch (e) {
      lastError = e.message
      retry = game.time + 30
      if (!force) notify(lastError, true)
      return lastError
    }
  }
  function reset(time) {
    slots.reset(time)
    retry = 0
    toast.className = ''
    pending = null
    ++session
  }

  function row(item, isAuto, available) {
    const { id, map, stamp, level, time, owned, error } = item
    const filled = !!map || !!error,
      serial = id.slice(1)
    const buttons = []
    if (map)
      buttons.push(
        '<button data-cmd="read-' +
          id +
          '" class="pull" aria-label="' +
          name(map) +
          ' ' +
          elapsed(time) +
          ' laden">Laden</button>',
      )
    if (!isAuto && !game.winner)
      buttons.push(
        '<button data-cmd="write-' +
          id +
          '" aria-label="Platz ' +
          serial +
          ' ' +
          (filled ? 'ersetzen' : 'speichern') +
          '" ' +
          (available ? '' : 'disabled') +
          '>' +
          (filled ? 'Ersetzen' : 'Speichern') +
          '</button>',
      )
    const image = map
      ? '<div class="photo ' +
        ({ w: 'rust', d: 'delta', s: 'frostwerk' }[parseCode(map)?.biome] ?? map) +
        '"><em>' +
        elapsed(time) +
        '</em></div>'
      : '<div class="placeholder">' + (isAuto ? icon('clock') : '0' + serial) + '</div>'
    const title = map
      ? name(map)
      : error
        ? 'Nicht lesbar'
        : !available
          ? 'Nicht verfügbar'
          : isAuto
            ? 'Noch keine Sicherung'
            : 'Freier Speicherplatz'
    const note = map
      ? date(stamp)
      : error
        ? 'Datei oder Version prüfen'
        : isAuto
          ? 'Automatische Sicherung'
          : 'Platz ' + serial
    return (
      '<div class="slot ' +
      (map ? 'full' : 'vacant') +
      '" data-slot="' +
      id +
      '">' +
      image +
      '<div class="summary"><strong>' +
      title +
      '</strong><small>' +
      note +
      '</small>' +
      (map
        ? '<small>' +
          (item.lesson != null ? 'Schritt ' + (item.lesson + 1) : 'KI ' + levels[level]) +
          ' · ' +
          sectorLabel(owned) +
          '</small>'
        : '') +
      '</div><div class="slotButtons">' +
      buttons.join('') +
      '</div></div>'
    )
  }
  function open(message = '', error = false) {
    ++session
    pending = null
    let manual,
      autos,
      available = true
    try {
      manual = manualSlots.map(slots.inspect)
      autos = slots.automatic()
    } catch (e) {
      manual = manualSlots.map((id) => ({ id }))
      autos = autoSlots.map((id) => ({ id }))
      available = false
      message ||= e.message
      error = true
    }
    shown = new Map([...manual, ...autos].map((item) => [item.id, item]))
    modal.innerHTML = `<div class="dialog panel archive" role="dialog" aria-modal="true" aria-labelledby="archive-title">
    <div class="kicker">SCRAP WARS 0.29 &nbsp; / &nbsp; ${name(mapId).toUpperCase()} &nbsp; · &nbsp; ${elapsed(game.time)} &nbsp; · &nbsp; ${sectorLabel(count(1)).toUpperCase()}</div>
    <header><h2 id="archive-title">Spielstände</h2>
      <button data-cmd="auto-switch" aria-pressed="${slots.enabled && available}" ${available ? '' : 'disabled'}><i></i> Automatik ${slots.enabled && available ? 'an' : 'aus'}</button>
    </header>
    <div class="slotGrid">
      <section><h3>${icon('save')}Manuell</h3>${manual.map((m) => row(m, false, available)).join('')}</section>
      <section><h3>${icon('clock')}Automatisch</h3>${autos.map((m) => row(m, true, available)).join('')}</section>
    </div>
    <div id="saveMessage" role="status"></div>
    <footer><button data-cmd="save-back">${icon('back')}Zurück</button>
    <button data-cmd="import">${icon('file')}Datei laden</button>
    ${!game.winner ? '<button data-cmd="export" class="cta">' + icon('load') + 'Als Datei sichern</button>' : ''}</footer>
    </div>`
    status(
      message ||
        lastError ||
        (slots.enabled
          ? 'Alle 60 Spielsekunden und beim Verlassen. Die drei neuesten Sicherungen bleiben in diesem Browser.'
          : 'Automatik aus. Manuelle Spielstände bleiben in diesem Browser gespeichert.'),
      error || (!message && !!lastError),
    )
  }
  function status(text, error = false) {
    const line = modal.querySelector('#saveMessage')
    if (!line) return
    line.classList.toggle('bad', error)
    line.textContent = text
  }
  function confirm(title, description, label, run) {
    pending = run
    modal.innerHTML = `<div class="panel dialog"><div class="kicker">SCRAP WARS 0.29 &nbsp; / &nbsp; SPIELSTÄNDE</div>
      <h2>${title}</h2><p></p><div class="row"><button data-cmd="save-cancel">Abbrechen</button><button class="cta" data-cmd="save-yes">${label}</button></div></div>`
    modal.querySelector('p').textContent = description
  }
  // If a write fails, let the player go back and export the match first.
  function leave(run, label) {
    const issue = backup(true)
    if (!issue) return run()
    if (!active()) showArchive()
    confirm(
      'Sicherung fehlgeschlagen',
      issue + ' Ungesicherter Fortschritt geht beim Wechsel verloren.',
      label,
      run,
    )
  }
  function request(raw) {
    const info = readSave(raw)
    const start = () => leave(() => load(raw, info), 'Trotzdem laden')
    const label = name(info.map) + ' · ' + elapsed(info.time) + ' · ' + date(info.stamp)
    if (game.time > 0 && !game.winner) {
      confirm(
        'Partie laden?',
        label +
          '. ' +
          (slots.enabled
            ? 'Vor dem Wechsel wird der aktuelle Fortschritt automatisch gesichert.'
            : 'Die Automatik ist aus. Ungesicherter Fortschritt geht verloren.'),
        'Laden',
        start,
      )
    } else start()
  }
  let reading = false
  file.addEventListener('change', async () => {
    const choice = file.files?.[0]
    if (!choice || !active() || reading) return
    file.value = ''
    const token = session
    try {
      if (choice.size > maxBytes) throw Error('Datei zu groß. Bitte einen Spielstand bis 2 MB auswählen.')
      reading = true
      const data = await choice.text()
      if (token === session && active()) request(data)
    } catch (e) {
      if (token === session && active()) open(e.message, true)
    } finally {
      reading = false
    }
  })
  function write(id, original) {
    if (game.winner) return
    if (slots.get(id) !== original)
      throw Error('Dieser Speicherplatz wurde inzwischen geändert. Bitte erneut auswählen.')
    slots.put(id, snapshot())
    lastError = ''
    open('Partie auf Platz ' + id.slice(1) + ' gespeichert · ' + name(mapId) + ' · ' + elapsed(game.time))
  }
  function handle(a) {
    if (!active()) return false
    try {
      if (a === 'save-back' || a === 'save-cancel') {
        if (pending) open()
        else back()
      } else if (a === 'save-yes' && pending) pending()
      else if (a === 'auto-switch') {
        slots.toggle()
        lastError = ''
        if (slots.enabled) slots.reset(game.time)
        open()
      } else if (a === 'import') file.click()
      else if (a === 'export' && !game.winner) {
        const url = URL.createObjectURL(new Blob([snapshot()], { type: 'application/json' }))
        const link = document.createElement('a')
        link.href = url
        link.download = 'Scrap-Wars-' + mapId + '-' + elapsed(game.time).replace(':', '-') + '.json'
        document.body.append(link)
        link.click()
        link.remove()
        setTimeout(() => URL.revokeObjectURL(url), 30000)
        status('Spielstand als Datei exportiert. Zum Fortsetzen „Datei laden“ wählen.')
      } else if (/^(read|write)-[am][123]$/.test(a)) {
        const id = a.split('-')[1],
          entry = shown.get(id),
          raw = slots.get(id)
        if (a.startsWith('read-')) request(raw)
        else if (id[0] === 'm') {
          if (raw === null) write(id, raw)
          else
            confirm(
              'Platz ' + id.slice(1) + ' ersetzen?',
              (entry.map ? name(entry.map) + ' · ' + elapsed(entry.time) : 'Der bisherige Spielstand') +
                ' wird durch die aktuelle Partie ersetzt.',
              'Ersetzen',
              () => write(id, raw),
            )
        }
      }
    } catch (e) {
      open(e.message, true)
    }
    return true
  }
  return { open, handle, backup, reset, leave }
}
