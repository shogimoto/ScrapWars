import { createGenerator } from './generator-panel.js'
import { createBriefing } from './briefing.js'
import { missions, findMission } from './campaign.js'
import {
  markComplete,
  suggested,
  courseMenu,
  updateChoice,
  resultPanel,
  currentTask,
  taskPanel,
  pennant,
} from './campaign-panel.js'
import { createArchive, elapsed } from './save-menu.js'
import { restoreGame, mapId as currentMap } from './saves.js'
import {
  upgrade,
  maxTier,
  cancelUpgrade,
  upgradeTime,
  tier,
  levelBonus,
  starterStock,
  isFactory,
  facilityNames,
  serviceRange,
  needsService,
  unlocked,
  catalogue,
  outputTime,
} from './industry.js'
import { facilities, industry } from './sim.js'
import { vents } from './caldera.js'
import {
  generated,
  mission,
  volcanic,
  title as mapTitle,
  jungle,
  frost,
  drills,
  cameraStart,
  channels,
} from './maps.js'
import { armedPost, roof, descriptions, serviceRadius, postRadius } from './fleet.js'
import { validSite, placePost } from './sim.js'
import { flashAt, explodeAt, clearFlightEffects } from './flight-fx.js'
import { worksEncounter, encounter, shelterEncounter, physicsEncounter, fleetEncounter } from './drill.js'
import { roles, temperaments, sight, hostile } from './tactics.js'
import { fracture, clearGroundEffects } from './ground-fx.js'
import { surfaces, pace, inside } from './terrain.js'
import { updateBreaks, breakTogether, clearBreaks } from './idle.js'
import {
  W,
  H,
  spacing,
  captureRadius,
  autoRadius,
  exposed,
  riverEnd,
  game,
  init,
  step,
  order,
  stop,
  eject,
  change,
  flags,
  sectors,
  buildings,
  bases,
  bridges,
  types,
  names,
  zones,
  count,
  bonus,
  river,
  rocks,
  blockers,
  surfaceAt,
  clamp,
  pos,
  dist,
} from './sim.js'
import {
  view,
  orient,
  resize,
  draw,
  screen,
  ground,
  color,
  vehicleReaction,
  robotFlashOrigin,
  blenderMode,
  setBlenderMode,
} from './art.js'
import { react } from './radio-motion.js'
import { say, hush, updateSpeech, peek, banter, loseSpeaker } from './chatter.js'
import {
  updateDrives,
  pauseDrives,
  resetDrives,
  driveOnly,
  toggleDriveOnly,
  wake,
  toggle,
  audioEnabled,
  sound,
  music,
  voicesOn,
  toggleSpeech,
} from './sound.js'
const $ = (q) => document.querySelector(q),
  battle = $('#battle'),
  layer = $('#layer'),
  c = layer.getContext('2d'),
  mini = $('#minimap'),
  map = mini.getContext('2d'),
  modal = $('#modal'),
  tip = $('#tip'),
  pi = Math.PI,
  tau = pi * 2
const icons = {
  dice: '<g transform="rotate(-12 12 12)"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 8h.1m7.9 0h.1M12 12h.1M8 16h.1m7.9 0h.1" stroke-width="3"/></g>',
  archive: '<path d="M4 3h13l4 4v14H3V3z"/><path d="M7 3v6h9V3M7 21v-8h10v8"/>',
  workshop:
    '<path d="M4 20a2 2 0 0 1 0-3l7-7A6.5 6.5 0 0 1 19 2l-4 4 3 3 4-4a6.5 6.5 0 0 1-8 8l-7 7a2 2 0 0 1-3 0Z"/>',
  radar:
    '<circle cx="12" cy="12" r="9"/><path d="M11 7a5 5 0 1 0 6 6M12 12l7-7"/><path d="M12 12h.2" stroke-width="4"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  up: '<path d="M5 11l7-7 7 7M5 19l7-7 7 7"/>',
  rank: '<path fill="currentColor" stroke="none" d="M12 1l3.1 7 7.7.7-5.8 5 1.8 7.5L12 17.3 5.2 21.2 7 13.7 1.2 8.7 8.9 8z"/>',
  shield: '<path d="M12 2 3.5 5.5V12q0 6 8.5 10 8.5-4 8.5-10V5.5L12 2Z"/><path d="m8 12 3 3 5-6"/>',
  cube: '<path d="M12 2 2.8 7v10l9.2 5 9.2-5V7L12 2Zm0 10L2.8 7M12 12l9.2-5M12 12v10"/><path d="m7.4 4.5 9.2 5"/>',
  overview: '<path d="M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17"/>',
  pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1116 0Z"/><circle cx="12" cy="10" r="2"/>',
  flag: '<path d="M5 22V3m0 1c6-5 8 4 16 0v11c-8 4-10-5-16 0"/>',
  power: '<path d="M14 1 4 14h7l-1 9L20 9h-7z"/>',
  pause: '<path stroke-width="5" stroke-linecap="butt" d="M8 4v16M16 4v16"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 116 0c0 2-3 2-3 4m0 3.5v.1"/>',
  audio: '<path fill="currentColor" d="M3 9h4l5-4v14l-5-4H3z"/><path d="M16 8q4 4 0 8m3-11q7 7 0 14"/>',
  mute: '<path d="M2 9h4l5-4v14l-5-4H2zm14 0 6 6m0-6-6 6"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  minus: '<path d="M5 12h14"/>',
  home: '<path d="M2 10 12 3l10 7m-17 0v11h14V10M10 21v-7h4v7"/>',
  hp: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
  all: '<rect x="7" y="6" width="10" height="9" rx="2"/><path d="M4 8H2v6h2m16-6h2v6h-2M5 21v-2l4-1h6l4 1v2M12 6V3m-2 7v1m4-1v1"/>',
  stop: '<path d="M8 3h8l5 5v8l-5 5H8l-5-5V8z"/><path fill="currentColor" d="M9 9h6v6H9z"/>',
  push: '<circle cx="12" cy="12" r="8"/><path d="M12 1v6m0 10v6M1 12h6m10 0h6"/><circle cx="12" cy="12" r="1"/>',
  driver:
    '<path d="M2 8V3h5m10 0h5v5M2 16v5h5m10 0h5v-5M12 5v3"/><rect x="5.5" y="8" width="13" height="9.5" rx="3"/><path d="M10 12v1.5m4-1.5v1.5"/>',
  leave: '<path d="M12 3H4v18h8m-2-9h12m-5-5 5 5-5 5"/>',
  focus: '<path d="M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5"/><circle cx="12" cy="12" r="4"/>',
  mouse:
    '<rect x="5" y="1" width="14" height="22" rx="7"/><path d="M5 10h14M12 1v9"/><path fill="currentColor" d="M12 2q7 0 7 8h-7z"/>',
  bot: '<path d="M3 21V10l7-4v5l7-5v7h2V3h3v18zM7 16h1m4 0h1m4 0h1"/>',
  car: '<path d="m3 13 3-7h12l3 7v6H3zm0 0h18m-14 3h1m8 0h1M5 19v2m14-2v2"/>',
  hq: '<path d="M4 3h16v13l-8 6-8-6z"/><path fill="currentColor" d="m12 7 1 3 3 .3-2.5 2 .8 3-2.3-1.6-2.3 1.6.8-3-2.5-2 3-.3z"/>',
  play: '<path fill="currentColor" d="m6 3 14 9-14 9z"/>',
  reset: '<path d="M4 11a8 8 0 118 9M4 4v7h7"/>',
}
const svg = (i) => '<svg aria-hidden="true" viewBox="0 0 24 24">' + icons[i] + '</svg>'
document.querySelectorAll('i[data-i]').forEach((n) => (n.outerHTML = svg(n.dataset.i)))
$('[data-cmd=audio]').innerHTML = svg('audio')
document.querySelectorAll('[data-tip]').forEach((b) => b.setAttribute('aria-label', b.dataset.tip))
const args = new URLSearchParams(location.search)
let radioPreview = false
if (['0', '1', '2'].includes(args.get('ki'))) game.level = Number(args.get('ki'))
if (args.get('ton') === 'aus') {
  toggle()
  $('[data-cmd=audio]').innerHTML = svg('mute')
}
if (args.get('stimmen') === 'aus') toggleSpeech()
if (args.get('motor') === 'solo') toggleDriveOnly()
document.title = 'Scrap Wars 0.30 · ' + mapTitle
document.body.dataset.map = currentMap
if (generated) document.body.dataset.biome = generated.biome
$('.mapname span').textContent = mapTitle
$('#blocks').innerHTML = '<i></i>'.repeat(sectors.length)
let selection = [],
  focus = null,
  groups = {},
  playing = false,
  paused = false,
  mode = '',
  hover = null,
  drag = null,
  pointer = { x: -100, y: -100 },
  ui = 1,
  keys = {},
  frameTime = 0,
  fx = [],
  pings = [],
  lastEvent = null,
  msgUntil = 0,
  cardKey = '',
  scoreKey = '',
  war = 0,
  mapDrag = false,
  ending = false,
  helpFromPause = false,
  menu = '',
  lastClick = 0,
  lastType = -1
const friendly = () => game.units.filter((u) => u.team === 1)
let closeView = null
function standardWidth() {
  if (generated && W < 100) return clamp((innerWidth / innerHeight) * 53, 76, 94)
  if (mission) return Math.max(mission.camera[3], (innerWidth / innerHeight) * mission.camera[3] * 0.54)
  return clamp((innerWidth / innerHeight) * 61.5, 91, 132)
}
function mapView() {
  const pitch = 1.14
  return {
    x: 0,
    z: 0,
    pitch,
    yaw: 0,
    width: Math.max(W * 2.08, ((H * 2 * Math.sin(pitch) * innerWidth) / innerHeight) * 1.28),
  }
}
// Include the projected corners when bounding panning at a wide zoom or low pitch.
function constrainView() {
  const c = Math.abs(Math.cos(view.yaw)),
    s = Math.abs(Math.sin(view.yaw))
  const depth = innerHeight / innerWidth / Math.sin(view.pitch)
  const rx = (c + s * depth) / 2,
    rz = (s + c * depth) / 2
  view.width = Math.min(view.width, (W + 65) / rx, (H + 65) / rz)
  const maxX = Math.max(0, W - rx * view.width * 0.64)
  const maxZ = Math.max(0, H - rz * view.width * 0.64)
  view.x = clamp(view.x, -maxX, maxX)
  view.z = clamp(view.z, -maxZ, maxZ)
}
function closeMap(target) {
  if (!closeView) return
  Object.assign(view, closeView)
  closeView = null
  document.body.classList.remove('overview')
  constrainView()
  if (target) jump(target)
  else orient()
}
function toggleMap() {
  if (closeView) {
    closeMap()
    return
  }
  leaveShow()
  drag = null
  mode = ''
  closeView = { ...view }
  document.body.classList.add('overview')
  Object.assign(view, mapView())
  orient()
}
function fit() {
  ui = Math.max(0.6, Math.min(innerWidth / 1480, innerHeight / 802, 1.02))
  if (closeView) Object.assign(view, mapView())
  else if (!playing && dist(view, cameraStart) < 1) view.width = standardWidth()
  if (!closeView) constrainView()
  document.documentElement.style.setProperty('--ui', ui)
  let d = Math.min(devicePixelRatio, 2)
  layer.width = innerWidth * d
  layer.height = innerHeight * d
  layer.style.width = innerWidth + 'px'
  layer.style.height = innerHeight + 'px'
  c.setTransform(d, 0, 0, d, 0, 0)
  resize()
}
window.onresize = fit
fit()
const briefing = createBriefing(modal, svg)
function unpause() {
  $('#hud').inert = false
  briefing.close()
  paused = false
  menu = ''
  modal.hidden = true
  modal.innerHTML = ''
  tip.style.display = 'none'
}
let drillReady = false,
  nextContact = 0,
  nextIdle = 0,
  nextDanger = 0,
  voiceIndex = 0
let slow = false
function speed(enabled) {
  slow = enabled
  const b = $('#speed')
  b.textContent = slow ? '½×' : '1×'
  b.classList.toggle('active', slow)
  b.setAttribute('aria-pressed', String(slow))
  b.dataset.tip = slow ? 'Normaltempo · F3' : 'Zeitlupe · F3'
}
const capturePreference = 'scrap-wars.instantCapture'
let preferredCapture = game.instantCapture
try {
  preferredCapture = localStorage.getItem(capturePreference) !== 'false'
} catch {}
function reset(showBriefing = true) {
  archive.reset(0)
  lastStage = -1
  radioPreview = false
  speed(false)
  acc = 0
  for (const key of Object.keys(jumpIndex)) jumpIndex[key] = 0
  drillReady = false
  nextContact = 0
  resetDrives()
  clearGroundEffects()
  clearFlightEffects()
  closeMap()
  clearBreaks(frameTime)
  beforeShow = null
  document.body.classList.remove('showtime')
  hush()
  voiceIndex = 0
  nextIdle = frameTime + 9
  nextDanger = frameTime + 2
  game.instantCapture = preferredCapture
  init()
  unpause()
  playing = ending = false
  mode = ''
  groups = {}
  focus = null
  selection = mission?.no === 1 || mission?.no === 2 ? [] : friendly()
  lastEvent = null
  fx = []
  pings = []
  war = msgUntil = 0
  cardKey = scoreKey = ''
  Object.assign(view, {
    ...cameraStart,
    pitch: 1.01,
    width: standardWidth(),
  })

  orient()
  sync()
  if (mission && showBriefing) {
    draw(frameTime, selection, focus, 0)
    overlay()
    minimap()
    dialog('briefing')
  }
}
const btn = (a, t, label = '', key = '', extra = '') =>
  '<button data-cmd="' +
  a +
  '" data-tip="' +
  t +
  '" aria-label="' +
  t +
  '" ' +
  extra +
  '>' +
  (label || svg(a)) +
  (key ? '<kbd>' + key + '</kbd>' : '') +
  '</button>'
const factoryNames = { ...facilityNames, bot: 'Roboterfabrik', car: 'Fahrzeugfabrik', hq: 'Hauptquartier' }
const allSites = [...buildings, ...facilities]
const seconds = (b, base) => Math.ceil(base / (1 + bonus(b.team) / 100))
const remain = (b) =>
  seconds(b, b.expansion ? b.expansion.total - b.expansion.done : (1 - b.progress) * outputTime(b))
const nextPerk = (b) =>
  b.kind === 'bot' && b.level >= 3
    ? b.level === 3
      ? '1 Granate pro Roboter'
      : '3 Granaten pro Roboter'
    : catalogue(b)
        .filter((t) => tier[t] === b.level + 1)
        .map((t) => names[t])
        .join(' + ')
const siteHint = (b) =>
  b.kind === 'workshop'
    ? 'Automatische Reparatur für Fahrzeuge und Fahrer'
    : b.kind === 'radar'
      ? 'Zeigt alle Gegner auf beiden Kartenansichten'
      : isFactory(b)
        ? 'Stufe ' +
          b.level +
          '/' +
          maxTier(b) +
          ' · +' +
          levelBonus(b) +
          ' % Produktion' +
          (starterStock(b) ? ' · Granaten pro Roboter ' + starterStock(b) : '')
        : ''
const stars = (b) =>
  '<div class="ranks" aria-label="Stufe ' +
  b.level +
  ' von ' +
  maxTier(b) +
  '">' +
  Array.from(
    { length: maxTier(b) },
    (_, i) =>
      '<i class="' +
      (i < b.level ? 'filled' : b.expansion && i === b.level ? 'next' : '') +
      '">' +
      svg('rank') +
      '</i>',
  ).join('') +
  '</div>'
function renderSite(b, head) {
  const special = b.special,
    plant = isFactory(b)
  let actions = ''
  if (plant) {
    for (const i of catalogue(b)) {
      const locked = !unlocked(b, i)
      const sub = locked ? svg('lock') + ' Stufe ' + tier[i] : seconds(b, outputTime(b, i)) + ' s'
      const hint =
        names[i] +
        ' · ' +
        descriptions[i] +
        (locked ? ' · Ab Stufe ' + tier[i] : b.expansion ? ' · Ausbau läuft' : '')
      actions += btn(
        'prod' + i,
        hint,
        names[i] + '<small>' + sub + '</small>',
        '',
        'class="prod ' +
          (b.prod === i ? 'active ' : '') +
          (locked ? 'locked' : '') +
          '"' +
          (locked || b.expansion ? ' aria-disabled="true"' : ''),
      )
    }
  } else if (special) {
    actions = btn('overview', 'Gesamtkarte öffnen', svg('overview') + ' Karte', 'G')
    if (b.kind === 'workshop')
      actions += btn(
        'fetch',
        'Nächstes beschädigtes Fahrzeug zur Werkstatt schicken',
        svg('workshop') + ' Fahrzeug rufen',
      )
    else actions += btn('radarNext', 'Nächsten Feindkontakt zeigen', svg('radar') + ' Gegner orten')
  } else
    actions =
      btn('focus', 'Auf Gebäude zentrieren') + btn('all', 'Alle Einheiten auswählen', 'Alle Einheiten')
  const advance = !plant
    ? ''
    : mission && b.level >= maxTier(b)
      ? '<div class="maxlvl">Höchste Stufe in dieser Mission</div>'
      : b.level === 5
        ? '<div class="maxlvl">' + svg('rank') + ' Höchststufe · +40 % Produktion</div>'
        : b.expansion
          ? btn(
              'cancelUpgrade',
              'Ausbaufortschritt verwerfen und Produktion fortsetzen',
              'Ausbau abbrechen',
              '',
              'class="grow cancel"',
            )
          : btn(
              'upgrade',
              'Der Ausbau pausiert die Produktion. Danach wird der aktuelle Bau fortgesetzt.',
              svg('up') +
                '<b>Ausbau ' +
                '★' +
                (b.level + 1) +
                '</b><span>' +
                nextPerk(b) +
                '</span><b>' +
                seconds(b, upgradeTime(b)) +
                ' s</b>',
              '',
              'class="grow"',
            )
  return (
    (plant ? '<div class="works-title">' + head + stars(b) + '</div>' : head) +
    '<div class="sub"></div>' +
    (plant ? '<div class="construction"><i></i></div>' : '') +
    '<div id="actions">' +
    actions +
    '</div>' +
    advance
  )
}
function refreshSite(b) {
  let txt
  if (b.special) {
    const v = b.target?.pilot ? b.target : null
    txt =
      b.kind === 'radar'
        ? game.units.filter((u) => u.team === 2).length + ' Gegner auf beiden Kartenansichten'
        : v
          ? names[v.t] + ' · ' + v.hp + ' / ' + v.max + ' LP · Fahrer ' + v.pilot.hp + ' LP'
          : 'Repariert Fahrzeuge und Fahrer im grünen Kreis'
  } else {
    txt =
      mission && !b.expansion && b.progress === 1
        ? 'Trupp voll · Produktion wartet'
        : b.expansion
          ? 'Ausbau auf Stufe ' + (b.level + 1) + ' · ' + remain(b) + ' s · ' + names[b.prod] + ' pausiert'
          : (b.kind === 'hq' ? b.hp + ' LP · ' : '') +
            names[b.prod] +
            ' in ' +
            remain(b) +
            ' s' +
            (armedPost(b.prod)
              ? !validSite(b, b.site)
                ? ' · Platz belegt'
                : ' · Standort markiert'
              : b.rally
                ? ' · Sammelpunkt'
                : '') +
            (isFactory(b)
              ? ' · +' + levelBonus(b) + ' %' + (starterStock(b) ? ' · ' + starterStock(b) + '× Granate' : '')
              : '')
    if (isFactory(b))
      $('.construction i').style.width =
        100 * (b.expansion ? b.expansion.done / b.expansion.total : b.progress) + '%'
  }
  if ($('.sub').textContent !== txt) $('.sub').textContent = txt
}
const jumpIndex = { factory: 0, workshop: 0, radar: 0, enemy: 0 }
function cycleSite(kind) {
  const choices =
    kind === 'factory'
      ? buildings.filter((b) => b.team === 1 && isFactory(b))
      : facilities.filter((b) => b.kind === kind)
  if (!choices.length) return radio('Erobere eine Fabrik über ihre Flagge.', 'Funk')
  const b = choices[jumpIndex[kind]++ % choices.length]
  leaveShow()
  jump(b)
  mode = ''
  if (b.team === 1) {
    selection = []
    focus = b
  } else {
    focus = null
    if (!selection.length) selection = friendly().filter((u) => u.t < 3 && !u.parked && !u.order && !u.hold)
    radio(
      selection.length
        ? 'Rechtsklick auf das Gebäude oder seine Flagge zum Erobern.'
        : 'Wähle zuerst einen Trupp aus.',
      factoryNames[kind],
      2.7,
    )
  }
  sync()
}
function siteCounts() {
  for (const kind of ['factory', 'workshop', 'radar']) {
    const n = (kind === 'factory' ? buildings : facilities).filter(
      (b) => b.team === 1 && (kind === 'factory' ? isFactory(b) : b.kind === kind),
    ).length
    const node = $('[data-cmd=to-' + kind + '] b')
    if (node.textContent !== String(n)) {
      node.textContent = String(n)
      node.parentNode.classList.toggle('owned', !!n)
    }
  }
}
const fmt = (n) => String(n).padStart(2, '0')
function vehicleUnderAttack(bot) {
  const o = bot.order
  return o?.kind === 'attack' && o.target.pilot && o.target.hp && o.target.team !== bot.team
}
function hasContact(u) {
  return hostile(u, u.contact) && u.order?.kind !== 'attack'
}
function actionText(u) {
  if (u.fixed) return u.order || u.contact ? 'verteidigt die Stellung' : 'hält die Stellung'
  if (u.repairTarget) return 'repariert ' + names[u.repairTarget.t]
  if (u.cover?.peek) {
    const phase = u.cover.peek.phase
    if (phase === 'back') return 'duckt sich wieder'
    if (phase === 'fire') return 'feuert'
    return 'schaut hervor'
  }
  if (u.cover?.downUntil) return 'ist wieder in Deckung'
  if (u.cover) return u.cover.arrived ? 'ist in Deckung' : 'sucht Deckung'
  if (u.protects) return 'sichert ' + (u.protects.t === u.t ? 'den Trupp' : names[u.protects.t])
  if (u.hold) return hasContact(u) ? 'verteidigt die Stellung' : 'hält Position'
  if (u.response === 'return') return 'kehrt zum Posten zurück'
  if (!hasContact(u)) return ''
  if (u.response === 'withdraw') return u.move ? 'geht auf Abstand' : 'hält Abstand'
  if (u.order && u.order.kind !== 'push') return u.move ? 'feuert im Vorbeigehen' : 'wehrt Gegner ab'
  if (u.assist?.hp && u.assist.team === u.team)
    return u.t === u.assist.t ? 'hilft einem Kameraden' : 'unterstützt ' + names[u.assist.t]
  if (u.move) return 'rückt vor'
  return u.t === u.contact.t ? 'wehrt einen Angriff ab' : 'greift ' + names[u.contact.t] + ' an'
}
function sync() {
  const a = count(1),
    b = count(2),
    stamp = elapsed(game.time)
  if (stamp !== $('#clock').textContent) $('#clock').textContent = stamp
  if (scoreKey !== a + ' ' + b) {
    scoreKey = a + ' ' + b
    for (let t of [1, 2]) {
      $('#fc' + t).textContent = fmt(count(t))
      $('#p' + t).textContent = '+' + bonus(t) + '%'
    }
    Array.from($('#blocks').children).forEach(
      (el, i) =>
        (el.style.background = i < a ? 'var(--orange)' : i >= sectors.length - b ? 'var(--teal)' : '#696a66'),
    )
  }
  selection = selection.filter((u) => u.hp && u.team === 1)
  if (!selection.length) mode = ''
  if (focus && focus.team !== 1) focus = null
  const n = selection.length,
    kind = focus?.kind,
    t = selection[0]?.t,
    mix = selection.some((u) => u.t !== t),
    ride = selection.some((u) => u.t >= 3),
    fixedOnly = n && selection.every((u) => u.fixed)
  const ammo = selection.reduce((s, u) => s + (u.pilot?.grenades || u.grenades || 0), 0)
  siteCounts()
  let key = [
    focus?.sec?.id,
    focus?.level,
    !!focus?.expansion,
    ammo,
    kind,
    t,
    mix,
    n,
    ride,
    mode,
    focus?.prod,
    focus ? bonus(1) : null,
  ].join(',')
  if (key !== cardKey) {
    cardKey = key
    $('#card').classList.toggle('depot', !!(isFactory(focus) || focus?.special))
    $('#card').classList.toggle('vehiclePlant', kind === 'car')
    $('#card').classList.toggle('utility', !!focus?.special)
    $('#card').hidden = !focus && !n
    $('#portrait').style.background = kind || t >= 3 ? 'linear-gradient(125deg,#ffc94f,#e66e1d)' : ''
    $('#portrait').innerHTML =
      (kind || t >= 3
        ? svg(kind || (fixedOnly ? 'shield' : t === 7 ? 'plus' : t === 8 ? 'power' : 'car'))
        : '') + (kind ? '' : btn('talk', 'Funkspruch anfordern · V', svg('audio') + ' V', '', 'class="talk"'))
    let title = kind ? factoryNames[kind] : mix ? 'Einsatztrupp' : names[t] + (n > 1 && t < 3 ? '-Trupp' : '')
    let head =
      '<div class="heading">' +
      title +
      (!kind ? '<span class="tag">× ' + n + '</span>' : '') +
      (ammo ? '<span class="ammo">' + ammo + ' ' + (ammo === 1 ? 'Granate' : 'Granaten') + '</span>' : '') +
      '</div>'
    if (kind) {
      $('#details').innerHTML = renderSite(focus, head)
      if (kind === 'hq') $('#actions button:last-child').style.flex = 2
    } else if (n) {
      $('#details').innerHTML =
        head +
        '<div class="stat">' +
        svg('hp') +
        '<div class="meter"><div></div></div><span></span></div>' +
        (ride && n === 1
          ? '<div id="crewStat" class="stat">' +
            svg('driver') +
            '<b></b><div class="meter"><div></div></div><span></span></div>'
          : '') +
        '<div id="actions">' +
        (fixedOnly
          ? ''
          : btn(
              'push',
              'Angriffsmarsch · Ziel anklicken',
              '',
              'F',
              mode === 'push' ? 'class="active"' : '',
            )) +
        btn('stop', 'Position halten und nahe Gegner abwehren', '', 'X') +
        btn('focus', 'Auf Auswahl zentrieren', '', 'C') +
        btn('all', 'Alle eigenen Einheiten auswählen', '', 'E') +
        (ride ? btn('leave', fixedOnly ? 'Geschütz verlassen' : 'Aus Fahrzeug aussteigen', '', 'R') : '') +
        '</div>'
    }
  }
  if (focus) {
    refreshSite(focus)
  } else if (n) {
    let hp = selection.reduce((s, u) => s + u.hp, 0),
      max = selection.reduce((s, u) => s + u.max, 0),
      txt = hp + ' / ' + max
    if ($('.stat span').textContent !== txt) {
      $('.stat span').textContent = txt
      $('.meter div').style.width = (100 * hp) / max + '%'
    }
    if (n === 1 && selection[0].pilot) {
      const crew = selection[0].pilot,
        maxPilot = types[crew.t][0]
      const value = crew.hp + ' / ' + maxPilot
      if ($('#crewStat span').textContent !== value) {
        $('#crewStat b').textContent = names[crew.t]
        $('#crewStat span').textContent = value
        $('#crewStat .meter div').style.width = (100 * crew.hp) / maxPilot + '%'
      }
    }
  }
  const enemyCar = selection.find(vehicleUnderAttack)?.order.target
  const runner =
    selection.find((u) => u.parked) || selection.find((u) => u.order?.auto && u.order.target.team !== u.team)
  const boarding = runner?.order.kind === 'enter'
  let autoText =
    n === 1 && selection[0].fixed
      ? '<b>Festes Geschütz</b> · ' + types[t][2].toLocaleString('de-DE') + ' m · R zum Aussteigen'
      : ''
  if (runner) {
    autoText = '<b>' + names[runner.t] + '</b> '
    if (runner.parked) {
      autoText += boarding
        ? 'kehrt ' + (runner.parked.t === 4 ? 'zur ' : 'zum ') + names[runner.parked.t] + ' zurück'
        : 'sichert die Flagge und steigt danach wieder ein'
    } else if (boarding) {
      autoText +=
        'übernimmt ' +
        (runner.order.target.t === 4 ? 'die ' : runner.order.target.t === 10 ? 'das ' : 'den ') +
        names[runner.order.target.t] +
        (runner.queue.length ? ' und fährt weiter' : '')
    } else autoText += 'sichert die Flagge' + (runner.queue.length ? ' und läuft dann weiter' : '')
  }
  const fighting = selection.filter(hasContact)
  const hiding =
    selection.find((u) => u.cover?.peek) ||
    selection.find((u) => u.cover) ||
    selection.find((u) => u.protects)?.protects
  const reacting =
    hiding ||
    fighting.find((u) => u.response === 'withdraw') ||
    fighting.find((u) => u.assist) ||
    fighting[0] ||
    selection.find((u) => u.response === 'return')
  if (!autoText && reacting) {
    autoText = '<b>' + names[reacting.t] + '</b> ' + actionText(reacting)
    if (hiding?.cover?.partner)
      autoText +=
        ' · ' + names[hiding.cover.partner.t] + (hiding.cover.arrived ? ' sichert' : ' gibt Deckung')
    else if (!hiding && fighting.length > 1) autoText += ' · ' + fighting.length + ' im Gefecht'
  }
  if (n === 1 && selection[0].t === 7) {
    const target = selection[0].repairTarget
    autoText = target
      ? '<b>Flicker</b> repariert ' + names[target.t] + ' · ' + target.hp + ' / ' + target.max + ' LP'
      : '<b>Werkstattwagen</b> · Repariert Verbündete bis 7,5 m'
  }
  const advancing = selection.find((v) => v.move)
  const clearing = selection.find((v) => v.order?.target.solid && v.order.target.hp)?.order.target
  if (!autoText && clearing)
    autoText =
      '<b>' +
      obstacleName(clearing) +
      '</b> · ' +
      clearing.hp +
      ' / ' +
      clearing.max +
      ' LP · Shift + Rechtsklick für das nächste Ziel'
  if (!autoText && advancing)
    autoText =
      '<b>' +
      names[advancing.t] +
      '</b> · ' +
      surfaces[advancing.surface].name +
      ' · ' +
      Math.round(pace(advancing.surface, advancing.t) * 100) +
      ' % Tempo'
  if (!autoText && selection.length) {
    if (selection.every((u) => u.hold)) autoText = '<b>Position halten</b> · Abwehr aktiv'
    else if (selection.length === 1 && !selection[0].order) {
      const u = selection[0]
      autoText = '<b>' + roles[u.t] + '</b> · ' + temperaments[u.temper] + ' · Wache'
    } else if (selection.length > 1 && selection.every((u) => !u.order))
      autoText = '<b>Trupp auf Wache</b> · Greift nahe Gegner selbst an'
  }
  if (selection.some((u) => u.order?.kind === 'loot'))
    autoText = '<b>Nachschub</b> · Roboter holt die Granaten'
  if (selection.some((u) => u.order?.kind === 'service'))
    autoText = '<b>Werkstatt</b> · Fahrzeug zur Reparatur'
  if (selection.some((u) => u.order?.waitBridge))
    autoText = '<b>Fahrzeuge warten</b> · Mit Robotern eine Brücke reparieren'
  let text = closeView
    ? '<b>G</b> zurück &nbsp; · &nbsp; Linksklick zentriert &nbsp; · &nbsp; Rechtsklick gibt Befehl'
    : beforeShow
      ? 'Pausenkino · <b>B</b> zurück'
      : mode
        ? '<b>Angriffsmarsch</b> · Ziel wählen'
        : focus
          ? focus.special
            ? '<b>G</b> zeigt die Gesamtkarte'
            : focus.expansion
              ? '<b>Ausbau</b> · Produktion pausiert'
              : armedPost(focus.prod)
                ? '<b>Rechtsklick</b> versetzt den Bauplatz im Kreis'
                : 'Rechtsklick setzt einen Sammelpunkt'
          : !playing
            ? n
              ? volcanic
                ? '<b>Rechtsklick</b> auf die gelbe Kiste für 3 Granaten'
                : '<b>Rechtsklick</b> auf Flagge, Kiste oder Fahrzeug'
              : 'Einheiten mit Linksklick auswählen'
            : !n
              ? 'Einheiten anklicken oder Rahmen ziehen'
              : enemyCar && !hiding
                ? '<b>' +
                  names[enemyCar.t] +
                  ' ' +
                  enemyCar.hp +
                  ' LP</b> · Fahrer ' +
                  names[enemyCar.pilot.t] +
                  ' ' +
                  enemyCar.pilot.hp +
                  ' LP' +
                  (exposed(enemyCar) ? ' · Luke offen ×2' : '')
                : autoText
  const fleet = drillReady === 'fuhrpark'
  const physics = drillReady === 'physik'
  const showDrill = drillReady && !playing && !closeView && !mode && !beforeShow
  const shelterDrill = drillReady === 'deckung' || drillReady === 'fels'
  if (showDrill && drillReady !== 'werke')
    text =
      btn(
        'drill',
        fleet
          ? 'Fuhrpark ausprobieren'
          : physics
            ? 'Physik ausprobieren'
            : shelterDrill
              ? 'Deckung ausprobieren'
              : 'Automatische Abwehr ausprobieren',
        svg('play') +
          (fleet
            ? 'Fuhrpark testen'
            : physics
              ? 'Durchbruch starten'
              : shelterDrill
                ? 'Deckung testen'
                : 'Truppgefecht starten'),
        'Enter',
        'class="cta"',
      ) +
      (shelterDrill
        ? btn(
            drillReady === 'fels' ? 'deckung' : 'fels',
            'Schauplatz wechseln',
            svg('reset') + (drillReady === 'fels' ? 'Zur Barrikade' : 'Zum Felsen'),
            '',
            'class="switchCover"',
          )
        : fleet
          ? btn(
              'depot',
              'Fahrzeugfabrik ansehen',
              svg('car') + (focus ? 'Zum Trupp' : 'Zur Fabrik'),
              '',
              'class="switchCover"',
            )
          : physics
            ? 'Koloss und Walze greifen an.'
            : 'Dein Trupp reagiert von selbst.')
  if (drillReady === 'werke') {
    if (showDrill)
      text = btn('drill', 'Werkstatt und Radar testen', svg('play') + ' Werke testen', 'Enter', 'class="cta"')
    else if (playing && !closeView && !mode && !beforeShow && game.time < 10) {
      text =
        game.time < 4.6
          ? 'Die <b>Werkstatt</b> repariert die Walze.'
          : '<b>Radar aktiv</b> · G zeigt die Gegner'
    }
  }
  if (playing) radioPreview = false
  const tune = radioPreview && !playing && !closeView && !beforeShow && !drillReady && !focus && n && !mode
  document.body.classList.toggle('tuning', !!tune)
  if (tune) text = btn('talk', 'Funkspruch anfordern', svg('audio') + ' Funkprobe', 'V', 'class="cta"')
  updateTask()
  if (mission && !closeView && !mode && !beforeShow && !playing)
    text =
      mission.no === 1
        ? 'Linksklick zum Auswählen · Rechtsklick für Befehle'
        : 'Mit <b>Z</b> zum Ziel · Mit <b>G</b> zur Gesamtkarte'
  if ($('#guide').dataset.txt !== text) {
    $('#guide').dataset.txt = text
    $('#guide').innerHTML =
      showDrill || tune
        ? text
        : text
          ? svg(
              !closeView && !mode && hiding
                ? 'shield'
                : !closeView && !mode && enemyCar
                  ? 'driver'
                  : runner && !mode && !closeView
                    ? boarding
                      ? 'car'
                      : 'flag'
                    : reacting && !mode && !closeView
                      ? 'push'
                      : 'mouse',
            ) + text
          : ''
  }
  if (frameTime > msgUntil && $('#radio').firstChild) $('#radio').replaceChildren()
}
function radio(text, name = 'Bolt', sec = 3) {
  $('#radio').innerHTML = '<span><b>' + name + '</b> &nbsp; ' + text + '</span>'
  msgUntil = frameTime + sec
}
function jump(p) {
  if (!p) return
  closeMap()
  view.x = clamp(p.x, -W, W)
  view.z = clamp(p.z, -H, H)
  constrainView()
  orient()
}
function zoom(f, x = innerWidth / 2, y = innerHeight / 2) {
  let before = ground(x, y)
  if (closeView) {
    if (f < 1) closeMap(before)
    return
  }
  view.width = clamp(view.width * f, 15.6, Math.max(2.15 * W, (2.1 * H * innerWidth) / innerHeight))
  let after = ground(x, y)
  jump(pos(view.x + before.x - after.x, view.z + before.z - after.z))
}
function choose(list, add = false, quiet = false) {
  mode = ''
  focus = null
  selection = add ? [...new Set([...selection, ...list])] : list.filter((u) => u.team === 1 && u.hp)
  if (selection.length && !quiet) {
    let u = selection.find((v) => v.pilot) || selection[0]
    if (u.pilot) peek(u, frameTime)
    say(u, 'select', frameTime)
  }
  sound('select')
  sync()
}
function midpoint(list) {
  return pos(list.reduce((s, u) => s + u.x, 0) / list.length, list.reduce((s, u) => s + u.z, 0) / list.length)
}
let beforeShow = null
function leaveShow() {
  if (!beforeShow) return
  Object.assign(view, beforeShow)
  beforeShow = null
  document.body.classList.remove('showtime')
  orient()
}
function command(p, append = false) {
  if (!p || paused || game.winner) return
  if (closeView && (Math.abs(p.x) > W || Math.abs(p.z) > H)) return
  if (focus?.special) {
    jump(focus.sec)
    return
  }
  if (focus && armedPost(focus.prod)) {
    if (!placePost(focus, p)) {
      radio('Wähle freien Boden im Kreis.', 'Bauplatz', 2.2)
      return
    }
    radio('Bauplatz versetzt.', 'Fabrik', 1.7)
  } else if (focus) {
    focus.rally = p.kind === 'flag' ? p : pos(clamp(p.x, -W, W), clamp(p.z, -H, H))
    radio('Sammelpunkt gesetzt.', 'Funk')
  } else {
    if (!selection.length) {
      radio('Wähle zuerst deine Einheiten aus.', 'Funk')
      return
    }
    if (p.kind === 'workshop' && p.team === 1) {
      if (!industry.send(p, selection, append))
        return radio('Wähle ein besetztes Fahrzeug aus.', 'Werkstatt', 2.2)
      playing = true
      mode = ''
      leaveShow()
      sound('order')
      radio('Fahrzeuge unterwegs zur Reparatur.', 'Werkstatt', 2.3)
      pings.push({ ...pos(p.x, p.z), time: frameTime, attack: false })
      sync()
      return
    }
    if (p.sec && p.kind !== 'hq') p = p.sec
    if (p.kind === 'crate' && !selection.some((u) => u.t < 3 && !u.grenades)) {
      radio(
        selection.some((u) => u.t < 3)
          ? 'Schon ausgerüstet. Wähle einen Roboter ohne Granaten.'
          : 'Nur Roboter zu Fuß können die Kiste holen.',
        'Nachschub',
        2.45,
      )
      return
    }
    if (!p.kind && surfaceAt(p.x, p.z) === 'lava') {
      radio('Lava ist unpassierbar. Wähle ein Ziel am anderen Ufer.', 'Gelände', 2.6)
      return
    }
    if (selection.every((u) => u.fixed)) {
      if (!(p.team === 2 || p.solid || (p.kind === 'bridge' && p.hp))) {
        radio('Geschütze bleiben stehen. R lässt die Besatzung aussteigen.', 'Stellung', 2.3)
        return
      }
      if (
        !selection.some(
          (u) =>
            dist(u, p) <= types[u.t][2] + (p.solid ? p.r : p.kind === 'hq' || p.kind === 'bridge' ? 4 : 0),
        )
      ) {
        radio('Ziel außer Reichweite.', 'Stellung', 1.9)
        return
      }
    }
    if (p.reservedFor && (append || !selection.includes(p.reservedFor))) {
      radio(names[p.t] + ' wartet auf ' + names[p.reservedFor.t] + '.', 'Funk')
      return
    }
    if (p.kind === 'crate') radio('Ein Roboter holt die Kiste.', 'Nachschub', 1.6)
    else if (p.kind === 'unit' && !p.team) {
      if (!selection.some((u) => u.t < 3)) radio('Zum Einsteigen brauchst du einen Roboter.', 'Funk')
    } else if (p.solid) {
      radio(obstacleName(p) + (p.kind === 'tree' ? ' wird gefällt.' : ' wird geräumt.'), 'Gelände', 1.8)
    } else if (p.kind === 'bridge')
      radio(p.hp ? 'Brücke wird angegriffen.' : 'Roboter reparieren die Brücke.', 'Funk')
    else {
      const unit = selection[Math.floor(Math.random() * selection.length)]
      say(unit, p.team === 2 || mode ? 'attack' : unit.pilot ? 'drive' : 'move', frameTime)
    }
    if (!p.kind && surfaceAt(p.x, p.z) === 'swamp')
      radio('Sumpf · Roboter 60 % · Räder 32 % · Ketten 72 %', 'Gelände', 2.4)
    if (!p.kind && surfaceAt(p.x, p.z) === 'water' && selection.some((u) => u.t >= 3))
      radio('Fahrzeuge bleiben am Ufer. Roboter können durchwaten.', 'Gelände', 2.4)
    order(selection, p, append, mode)
  }
  mode = ''
  leaveShow()
  playing = true
  sound('order')
  pings.push({
    ...pos(p.x, p.z),
    time: frameTime,
    attack: p.solid || p.team === 2 || (p.kind === 'bridge' && p.hp),
  })
  sync()
}
const viewPreference = 'scrap-wars.graphics'
const graphicsButton = $('#graphics')
let changingGraphics = false
function reflectGraphics() {
  graphicsButton.classList.toggle('active', blenderMode)
  graphicsButton.setAttribute('aria-pressed', String(blenderMode))
  graphicsButton.setAttribute('aria-busy', String(changingGraphics))
  graphicsButton.disabled = changingGraphics
  graphicsButton.querySelector('span').textContent = changingGraphics ? 'Lädt …' : 'Blender'
  for (const button of modal.querySelectorAll('[data-cmd^="style-"]')) {
    const checked = (button.dataset.cmd === 'style-blender') === blenderMode
    button.classList.toggle('active', checked)
    button.setAttribute('aria-pressed', String(checked))
    button.disabled = changingGraphics
  }
  const note = $('#graphicsNote')
  if (note)
    note.textContent = changingGraphics
      ? 'Modelle werden geladen …'
      : 'Mit F2 auch während der Partie umschalten.'
}
async function setGraphics(enabled, save = true) {
  if (changingGraphics || enabled === blenderMode) return
  changingGraphics = true
  reflectGraphics()
  try {
    await setBlenderMode(enabled)
    if (paused) draw(frameTime, beforeShow ? [] : selection, focus, 0)
    if (save) {
      try {
        localStorage.setItem(viewPreference, enabled ? 'blender' : 'classic')
      } catch {}
      // An explicit choice in the menu supersedes a shared preview link.
      try {
        const link = new URL(location.href)
        if (link.searchParams.has('grafik')) {
          link.searchParams.delete('grafik')
          history.replaceState(history.state, '', link)
        }
      } catch {}
    }
    document.body.dataset.graphics = enabled ? 'blender' : 'classic'
    if (save && !paused && frameTime > msgUntil)
      radio(enabled ? 'Blender-Grafik aktiv' : 'Klassische Grafik aktiv', 'Grafik', 1.8)
  } catch (error) {
    console.error('Grafikwechsel fehlgeschlagen', error)
    radio('Blender-Grafik konnte nicht geladen werden.', 'Grafik', 5)
  } finally {
    changingGraphics = false
    reflectGraphics()
  }
}
const locations = [
  {
    id: 'rust',
    name: 'Rust Valley',
    stats: '13 Sektoren · 7 Fabriken · 2 Brücken',
    brief:
      'Zwei Flüsse schützen die Fahrzeugfabrik im Zentrum. Wer die Brücken umgeht, kann von Norden oder Süden angreifen.',
  },
  {
    id: 'frostwerk',
    name: 'Frostwerk',
    stats: '14 Sektoren · 8 Fabriken · 3 Brücken',
    brief:
      'Drei Brücken verbinden die Ufer des Eisflusses. Sichere die Fahrzeugfabriken an den Flanken. Kettenfahrzeuge kommen im Tiefschnee besser voran als Radfahrzeuge.',
  },
  {
    id: 'delta',
    name: 'Smaragddelta',
    stats: '15 Sektoren · 9 Fabriken · 4 Brücken',
    brief:
      'Zwei Flussarme schützen die mittlere Fahrzeugfabrik. Bäume bieten Deckung. Per Rechtsklick kannst du sie fällen. Im Sumpf sinkt das Tempo von Radfahrzeugen auf 32 Prozent.',
  },
  {
    id: 'vulkan',
    name: 'Feuerschlund',
    stats: '15 Sektoren · 9 Fabriken · 4 Brücken',
    brief:
      'Zwei Lavaflüsse versperren den Weg. Überquere sie auf Brücken oder umgehe die Krater. Verlasse die roten Kreise vor dem Einschlag. Gelbe Kisten enthalten je drei Granaten.',
  },
]
let pendingMap = currentMap,
  mapsFrom = 'resume'
function selectMap(id) {
  const card = locations.find((m) => m.id === id)
  if (!card) return
  pendingMap = id
  for (const entry of modal.querySelectorAll('.theatres button'))
    entry.setAttribute('aria-pressed', String(entry.dataset.cmd === 'map-' + id))
  $('#brief').textContent = card.brief
  const label = card.name + ' starten',
    start = $('[data-cmd=launch]')
  start.innerHTML = svg('play') + label
  start.setAttribute('aria-label', label)
  start.dataset.tip = label
}
function mapURL(id, drill = '') {
  const url = new URL(location.href)
  const q = url.searchParams
  if (id !== 'rust') q.set('karte', id)
  else q.delete('karte')
  if (drill) q.set('start', drill)
  else q.delete('start')
  q.set('grafik', blenderMode ? 'blender' : 'classic')
  q.set('ki', String(game.level))
  for (const [key, value] of [
    ['ton', !audioEnabled() && 'aus'],
    ['stimmen', !voicesOn && 'aus'],
    ['motor', driveOnly && 'solo'],
  ]) {
    if (value) q.set(key, value)
    else q.delete(key)
  }
  return url
}
function loadMap(id, drill = '') {
  location.assign(mapURL(id, drill).href)
}
let hint = null,
  lastStage = -1,
  lastTask = ''
function updateTask() {
  $('#generatorLink').hidden = !!(mission || playing || drillReady || radioPreview || game.winner)
  if (!mission) {
    $('#firstSteps').hidden = !!(playing || drillReady || radioPreview || game.winner)
    return
  }
  $('#firstSteps').hidden = true
  $('#lesson').hidden = !!game.winner
  if (game.winner) {
    hint = null
    return
  }
  hint = currentTask(selection, focus, remain)
  const content = taskPanel(hint)
  if (content !== lastTask) {
    $('#taskBody').innerHTML = content
    lastTask = content
  }
  const action = hint.button && $('#card [data-cmd="' + hint.button + '"]')
  const old = $('#card button.nudge')
  if (old !== action) {
    old?.classList.remove('nudge')
    action?.classList.add('nudge')
  }
  if (game.lesson !== lastStage) {
    if (lastStage >= 0 && !closeView && !beforeShow) {
      sound('ping')
      const s = screen(hint.target)
      if (
        s.x < innerWidth * 0.22 ||
        s.x > innerWidth * 0.83 ||
        s.y < innerHeight * 0.21 ||
        s.y > innerHeight * 0.73
      )
        jump(hint.target)
    }
    lastStage = game.lesson
  }
}
let marker = null
function drawTarget() {
  marker = null
  if (!hint || !hint.target) return
  const p = hint.target
  const rise =
    p.kind === 'flag'
      ? 5
      : p.kind === 'unit'
        ? p.t >= 3
          ? 3.5
          : 3.2
        : p.kind === 'bridge'
          ? 0.1
          : p.kind === 'crate'
            ? 1.5
            : 6.5
  const s = screen(p, closeView ? 0 : rise)
  const t = frameTime * 4
  const size = closeView ? 0.84 : Math.max(0.78, ui)
  const x = s.x,
    y = s.y - (closeView ? 14 : 22 + Math.sin(t) * 3) * size
  c.save()
  const r = p.kind === 'unit' ? p.r + 1 : p.kind === 'bridge' || p.sec ? 5.7 : p.kind === 'flag' ? 3.45 : 2.28
  if (!closeView) {
    c.globalAlpha = 0.6
    worldRing(p, r + 0.25 * Math.sin(t), '#241e1a', 5)
    c.globalAlpha = 1
    worldRing(p, r + 0.25 * Math.sin(t), '#ffe96b', 2.5)
  }
  marker = { x, y: y - 9 * size, target: p }
  c.translate(x, y)
  c.scale(size, size)
  c.lineJoin = 'round'
  poly(
    c,
    [
      [-14, -18],
      [0, -11],
      [14, -18],
      [14, -7],
      [0, 2],
      [-14, -7],
    ],
    '#ffda3b',
    '#261c16',
    3,
  )
  c.restore()
}
let courseBack = 'resume',
  choice = suggested()
function startCourse(m) {
  archive.leave(() => (m === mission ? reset() : loadMap(m.id)), 'Trotzdem starten')
}

let generatorBack = 'resume'
const generator = createGenerator(modal, (id, level) => {
  archive.leave(() => {
    if (id === currentMap) {
      game.level = level
      const url = mapURL(id)
      try {
        history.replaceState(null, '', url)
      } catch {}
      return reset()
    }
    const url = mapURL(id)
    url.searchParams.set('ki', level)
    location.assign(url.href)
  }, 'Trotzdem starten')
})
function dialog(type) {
  briefing.close()
  $('#hud').inert = type === 'generator'
  pauseDrives()
  hush()
  menu = type
  paused = true
  keys = {}
  drag = null
  hover = null
  tip.style.display = 'none'
  modal.hidden = false
  if (type === 'generator') return generator.open(currentMap, game.level, playing && !game.winner)
  if (type === 'briefing') return briefing.open(mission, playing)
  let text = '',
    title = '',
    buttons = ''
  const resume = btn('resume', 'Fortsetzen', svg('play') + 'Fortsetzen', '', 'class="cta"'),
    restart = btn('reset', 'Neue Partie', svg('reset') + 'Neustart')
  if (type === 'course') {
    modal.innerHTML = courseMenu(choice, playing && !game.winner)
    updateChoice(modal, choice)
    return
  }
  if (type === 'end' && mission) {
    modal.innerHTML = resultPanel($('#clock').textContent)
    return
  }
  if (type === 'archive') return archive.open()
  if (type === 'loaded') {
    title = 'Partie geladen'
    text =
      '<p><b>' +
      mapTitle +
      '</b> · ' +
      $('#clock').textContent +
      (mission
        ? ' · Mission ' + mission.no + ' · Schritt ' + (game.lesson + 1)
        : ' · KI ' + ['Locker', 'Normal', 'Hart'][game.level]) +
      '</p><p>Die Partie ist pausiert. Mit Fortsetzen spielst du weiter.</p>'
    buttons = resume
  } else if (type === 'maps') {
    title = 'Karte wählen'
    text =
      '<div class="theatres">' +
      locations
        .map((m) =>
          btn(
            'map-' + m.id,
            m.name + ' auswählen',
            '<span class="photo ' +
              m.id +
              '"></span>' +
              (m.id === currentMap ? '<span class="current">AKTUELL</span>' : '') +
              '<span class="check"><svg viewBox="0 0 24 24"><path d="m5 12 5 5L20 6" stroke-width="3"/></svg></span><strong>' +
              m.name +
              '</strong><span class="summary">' +
              m.stats.replaceAll(' Brücken', '&nbsp;Brücken').replaceAll(' Fabriken', '&nbsp;Fabriken') +
              '</span>',
          ),
        )
        .join('') +
      '</div><p id="brief" aria-live="polite"></p>' +
      (playing && !game.winner ? '<p><b>Eine neue Partie beendet das laufende Gefecht.</b></p>' : '')
    buttons =
      btn('maps-back', 'Zurück', 'Zurück') +
      btn('generator', 'Zufallsschlacht · N', svg('dice') + 'Zufallsschlacht', '', 'class="gen-map-link"') +
      btn('course', 'Einsteigerkampagne · F4', 'Einsteigerkampagne') +
      btn('launch', 'Partie starten', 'Starten', '', 'class="cta"')
  } else if (type === 'help') {
    title = 'Feldhandbuch'
    text =
      (mission
        ? '<p><b>' + mission.name + '</b> · ' + mission.intro + '</p>'
        : '<p>Du spielst <b>Orange</b>. Zerstöre das türkise Hauptquartier im ' +
          (generated ? 'Osten' : jungle ? 'Südosten' : frost ? 'Nordosten' : 'Osten') +
          '. Dein erster Befehl startet die Partie.</p>') +
      '<div class="help">' +
      [
        ['Linksklick / Ziehen', 'Einheit oder Gruppe wählen'],
        ['Rechtsklick', 'Laufen, angreifen, einsteigen'],
        ['Shift + Rechtsklick', 'Befehle verketten'],
        ['Doppelklick', 'Gleichen Typ im Bild wählen'],
        ['F2 / F3', 'Grafik wechseln / Zeitlupe'],
        ['Alt halten', 'Gelände und Tempo ansehen'],
        ['B', 'Pausenanimationen ansehen'],
        ['V / Lautsprechertaste', 'Funkporträt oder Lukengruß'],
        ['F / X / R', 'Angriffsmarsch, Halt, Ausstieg'],
        ['E / C / H', 'Alle wählen, zentrieren, Basis'],
        ['Strg + 1–9 / 1–9', 'Gruppe speichern / abrufen'],
        ['WASD / Mausrad / G', 'Bewegen, zoomen, Gesamtkarte'],
        ['Mitteltaste ziehen / Q, Y', 'Kamera drehen'],
        ['K / Leertaste / Esc', 'Kartenwahl / Meldung / Pause'],
        ['N', 'Zufallsschlacht mit Kartengenerator'],
        ['F8', 'Spielstände speichern und laden'],
        ['F4 / Z', 'Kampagne / Missionsziel zeigen'],
      ]
        .map(([a, b]) => '<b>' + a + '</b><span>' + b + '</span>')
        .join('') +
      '</div><p><b>Trupp</b> · Roboter ducken sich hinter Hindernisse. Das gelbe Auge zeigt, wenn sie hervorschauen. <b>X</b> hält die Stellung.</p><p><b>Rechtsklick</b> räumt Felsen und Barrikaden oder zerstört und repariert Brücken. Nur Roboter können waten.</p><p><b>Geschosse</b> können ihr Ziel verfehlen. Schwere Treffer erzeugen Druckwellen. Felsen und Barrikaden schirmen sie ab.</p><p>Roboter besetzen freie Fahrzeuge und <b>Geschütze</b>. Ein direkter Treffer kann den Fahrer erwischen. Die Fahrzeugfabrik baut auch Geschütze. Rechtsklick versetzt ihren Bauplatz.</p>'
    if (jungle)
      text = text
        .replace('Roboter ducken sich hinter Hindernisse.', 'Auch Bäume geben Deckung.')
        .replace('räumt Felsen und Barrikaden', 'fällt Bäume, räumt Hindernisse')
        .replace('Nur Roboter können waten.', 'Im Sumpf sind Ketten schneller als Räder.')
        .replace('Felsen und Barrikaden schirmen sie ab.', 'Deckung schwächt sie ab.')
    text = text
      .replace(
        '<b>Geschosse</b> können ihr Ziel verfehlen. Schwere Treffer erzeugen Druckwellen.',
        '<b>Granaten</b> · Rechtsklick auf eine gelbe Kiste. Roboter sammeln drei Granaten ein und werfen sie im Gefecht selbstständig.',
      )
      .replace('Felsen und Barrikaden schirmen sie ab.', 'Deckung schwächt die Druckwelle ab.')
      .replace('Deckung schwächt sie ab.', 'Deckung schwächt die Druckwelle ab.')
    if (volcanic)
      text = text.replace(
        'Nur Roboter können waten.',
        'Lava ist unpassierbar. Rote Kreise warnen vor Einschlägen.',
      )
    text +=
      '<p><b>I</b> wählt eigene Fabriken. Sterne zeigen die Stufe. Beim Ausbau pausiert die Produktion. Erobere <b>Radarstationen</b> für die Feindanzeige auf der Karte. Ein Rechtsklick auf die eigene <b>Werkstatt</b> schickt Fahrzeuge zur Reparatur.</p>'
    if (!mission && currentMap !== 'rust' && !playing) text += '<p>Die Übungen starten in Rust Valley.</p>'
    buttons =
      (!mission && !playing && !drillReady
        ? btn('prepare', 'Truppgefecht ausprobieren', svg('push') + 'Trupp') +
          btn('deckung', 'Deckung ausprobieren', svg('shield') + 'Deckung') +
          btn('physik', 'Geschosse und Druckwellen ausprobieren', svg('power') + 'Physik') +
          btn('fuhrpark', 'Neue Fahrzeuge und Geschütze ausprobieren', svg('car') + 'Fuhrpark') +
          btn('werke', 'Fabrik, Werkstatt und Radar testen', svg('bot') + 'Werke') +
          btn('funk', 'Funkporträts ausprobieren', svg('audio') + 'Funk')
        : '') + btn(helpFromPause ? 'pause' : 'resume', 'Zurück', 'Verstanden', '', 'class="cta"')
  } else if (type === 'end') {
    title = game.winner === 1 ? 'Sieg!' : 'Niederlage'
    text =
      '<p>' +
      (game.winner === 1
        ? 'Ihr Hauptquartier ist Schrott. Und der gehört jetzt uns!'
        : 'Unser Hauptquartier ist hin. Hat jemand den Kassenbon?') +
      '</p><p>Spielzeit &nbsp; <b>' +
      $('#clock').textContent +
      '</b> &nbsp; · &nbsp; Sektoren &nbsp; <b>' +
      count(1) +
      ' / ' +
      sectors.length +
      '</b></p>'
    if (generated)
      text += btn(
        'generator',
        'Zufallsschlacht',
        svg('dice') + 'Neue Zufallsschlacht',
        '',
        'class="mapLink gen-map-link"',
      )
    buttons =
      btn('archive', 'Spielstände laden', 'Spielstände') +
      btn('maps', 'Karte wählen', svg('pin') + 'Karten') +
      restart
  } else if (type === 'confirm') {
    title = 'Partie neu starten?'
    text = '<p>Die laufende Partie endet. Manuelle Spielstände bleiben erhalten.</p>'
    buttons = btn('pause', 'Zurück', 'Zurück') + restart
  } else {
    title = 'Pause'
    text =
      btn(
        'maps',
        'Karte wählen',
        '<span>' + svg('pin') + mapTitle + '</span><b>Karte wechseln</b>',
        '',
        'class="mapLink"',
      ) +
      btn(
        'course',
        'Einsteigerkampagne · F4',
        '<span>' + pennant + 'Einsteigerkampagne</span><b>F4</b>',
        '',
        'class="mapLink courseLink"',
      ) +
      (!mission
        ? btn(
            'generator',
            'Zufallsschlacht · N',
            '<span>' + svg('dice') + 'Zufallsschlacht</span><b>N</b>',
            '',
            'class="mapLink gen-map-link"',
          )
        : '') +
      (mission
        ? btn(
            'brief-again',
            'Missionsbriefing wiederholen',
            '<span>' + svg('play') + 'Briefing</span><b>Noch einmal hören</b>',
            '',
            'class="mapLink"',
          )
        : '') +
      btn(
        'archive',
        'Spielstände speichern und laden · F8',
        '<span>' + svg('archive') + 'Spielstände</span><b>Speichern &amp; Laden · F8</b>',
        '',
        'class="mapLink archiveLink"',
      ) +
      '<p>Grafik</p><div class="row graphicOptions">' +
      btn('style-classic', 'Klassische Grafik', 'Klassisch') +
      btn('style-blender', 'Modelle aus Blender', svg('cube') + 'Blender') +
      '</div><div id="graphicsNote" role="status"></div>' +
      (mission
        ? ''
        : '<p>Gegnerische KI</p><div class="row">' +
          ['Locker', 'Normal', 'Hart']
            .map((l, i) => btn('level' + i, l, l, '', game.level === i ? 'class="active"' : ''))
            .join('') +
          '</div>')
    text +=
      btn(
        'instantCapture',
        'Sofortige Flaggeneinnahme',
        svg('flag') + 'Sofortige Flaggeneinnahme<b>' + (game.instantCapture ? 'An' : 'Aus') + '</b><i></i>',
        '',
        'class="captureToggle" role="switch" aria-checked="' + game.instantCapture + '"',
      ) +
      '<div class="row">' +
      btn(
        'voice',
        'Sprachausgabe umschalten',
        svg(voicesOn && !driveOnly ? 'audio' : 'mute') +
          (voicesOn && !driveOnly ? 'Roboterstimmen an' : 'Roboterstimmen aus'),
        '',
        driveOnly ? 'disabled' : '',
      ) +
      btn(
        'driveOnly',
        'Nur Fahrzeuggeräusche hören',
        'Nur Fahrzeuge',
        '',
        'aria-pressed="' + driveOnly + '"' + (driveOnly ? ' class="active"' : ''),
      ) +
      '</div>'
    if (location.protocol.startsWith('http') && location.pathname === '/')
      text +=
        '<div class="downloads"><a href="./Scrap-Wars.html" download>Offline-Spiel laden</a><a href="./Scrap-Wars.zip" download>Spiel mit Quellcode (ZIP)</a></div>'
    buttons = btn('help', 'Steuerung', 'Hilfe') + btn('confirm', 'Neustart', 'Neustart') + resume
  }
  modal.innerHTML =
    '<div class="dialog panel"><div class="kicker">SCRAP WARS 0.30 &nbsp; / &nbsp; ' +
    mapTitle.toUpperCase() +
    '</div><h2>' +
    title +
    '</h2>' +
    text +
    '<div class="row">' +
    buttons +
    '</div></div>'
  if (type === 'maps') selectMap(pendingMap)
  if (type === 'pause') reflectGraphics()
}
function act(a) {
  wake()
  tip.style.display = 'none'
  if (archive.handle(a)) return
  if (a === 'generator') {
    generatorBack = menu === 'maps' ? 'maps' : game.winner ? 'end' : paused ? 'pause' : 'resume'
    return dialog('generator')
  }
  if (menu === 'generator') {
    if (a === 'gen-back') return generatorBack === 'resume' ? unpause() : dialog(generatorBack)
    return generator.handle(a)
  }
  if (a === 'brief-again' && mission) return dialog('briefing')
  if (menu === 'briefing' && a.startsWith('brief-')) {
    if (a === 'brief-done') return unpause()
    return briefing.handle(a)
  }
  if (a === 'course') {
    courseBack = game.winner ? 'end' : menu === 'maps' ? 'maps' : paused ? 'pause' : 'resume'
    choice = mission && !game.winner ? mission : suggested()
    return dialog('course')
  }
  if (a === 'course-back') return courseBack === 'resume' ? unpause() : dialog(courseBack)
  if (a.startsWith('pick-') && menu === 'course') {
    choice = findMission(a.slice(5))
    return updateChoice(modal, choice)
  }
  if (a === 'course-start') return startCourse(choice)
  if (a === 'next-course') return startCourse(missions[mission.no])
  if (a === 'locate' && hint && !paused) {
    leaveShow()
    jump(hint.target)
    return
  }
  if (a === 'archive') {
    archiveBack = game.winner ? 'end' : paused ? 'pause' : 'resume'
    return dialog('archive')
  }
  if (a === 'maps') {
    mapsFrom = game.winner
      ? 'end'
      : menu === 'pause'
        ? 'pause'
        : menu === 'course'
          ? courseBack === 'maps'
            ? 'resume'
            : 'course'
          : 'resume'
    pendingMap = mission || volcanic ? 'rust' : 'vulkan'
    return dialog('maps')
  }
  if (a === 'maps-back') return mapsFrom === 'resume' ? unpause() : dialog(mapsFrom)
  if (a.startsWith('map-')) return selectMap(a.slice(4))
  if (a === 'launch') {
    if (pendingMap === currentMap) return archive.leave(reset, 'Trotzdem neu starten')
    return archive.leave(() => loadMap(pendingMap), 'Trotzdem wechseln')
  }
  if (currentMap !== 'rust' && !playing && (a === 'prepare' || drills.includes(a)))
    return loadMap('rust', a === 'prepare' ? 'trupp' : a)
  if (a === 'speed') {
    speed(!slow)
    return
  }
  if (a === 'graphics' || a === 'style-classic' || a === 'style-blender') {
    setGraphics(a === 'graphics' ? !blenderMode : a === 'style-blender')
    return
  }
  if (a === 'audio') {
    $('[data-cmd=audio]').innerHTML = svg(toggle() ? 'audio' : 'mute')
    sound('select')
    return
  }
  if (a === 'instantCapture') {
    preferredCapture = game.instantCapture = !game.instantCapture
    const button = $('.captureToggle')
    button.setAttribute('aria-checked', String(game.instantCapture))
    button.querySelector('b').textContent = game.instantCapture ? 'An' : 'Aus'
    try {
      localStorage.setItem(capturePreference, String(preferredCapture))
    } catch {}
    return
  }
  if (a === 'driveOnly') {
    toggleDriveOnly()
    dialog('pause')
    return
  }
  if (a === 'voice') {
    toggleSpeech()
    dialog('pause')
    return
  }
  if (a === 'funk' && !playing) {
    reset()
    tuneIn()
    return
  }
  if ((a === 'deckung' || a === 'fels' || a === 'physik' || a === 'werke' || a === 'fuhrpark') && !playing) {
    reset()
    prepareDrill(a)
    return
  }
  if (a === 'prepare' && !playing && !drillReady) {
    reset()
    prepareDrill()
    return
  }
  if (a === 'reset') return archive.leave(reset, 'Trotzdem neu starten')
  if (a === 'resume') {
    unpause()
    return
  }
  if (a === 'help') {
    helpFromPause = menu === 'pause'
    dialog('help')
    return
  }
  if (a === 'pause' || a === 'confirm') {
    dialog(a)
    return
  }
  if (a.startsWith('level')) {
    game.level = +a[5]
    dialog('pause')
    return
  }
  if (paused) return
  if (a === 'depot' && drillReady === 'fuhrpark' && !playing) {
    const depot = sectors[12].build
    if (focus === depot) {
      focus = null
      selection = friendly().filter((u) => dist(u, pos(0, 17)) < 22)
      Object.assign(view, fleetView())
    } else {
      selection = []
      focus = depot
      Object.assign(view, {
        x: depot.x,
        z: depot.z + 1,
        yaw: 0,
        pitch: 1.04,
        width: Math.max(52, (35 * innerWidth) / innerHeight),
      })
    }
    orient()
    sync()
    return
  }
  if (a === 'drill' && drillReady && !playing) {
    if (drillReady === 'werke') {
      focus = sectors[2].build
      selection = []
      upgrade(focus)
    }
    leaveShow()
    closeMap()
    playing = true
    mode = ''
    sound('order')
    sync()
    return
  }
  if (a === 'overview') {
    toggleMap()
    return
  }
  if (a === 'break') {
    closeMap()
    if (beforeShow) {
      leaveShow()
      return
    }
    const bots = selection.filter((u) => u.t < 3)
    if (!playing && bots.length) {
      hush()
      for (const bot of bots) bot.lookEnd = 0
    }
    if (!breakTogether(bots, frameTime)) {
      radio('Wähle untätige Roboter außerhalb des Gefechts.', 'Funk')
      return
    }
    if (!playing) {
      beforeShow = { ...view }
      document.body.classList.add('showtime')
      tip.style.display = 'none'
      const p = midpoint(bots)
      view.yaw = 0.33
      view.pitch = 0.72
      view.width = Math.max(15.6, (innerWidth / innerHeight) * 9.65)
      jump(pos(p.x - 0.38, p.z - 1.11))
    }
    return
  }
  if (a === 'talk' && selection.length) {
    const present = selection.filter((u) => visible(screen(u)))
    const squad = present.length ? present : selection
    const pilots = squad.filter((u) => u.pilot)
    const group = pilots.length ? pilots : squad
    const roles = [...new Set(group.map((u) => u.pilot?.t ?? u.t))].sort()
    const t = roles[voiceIndex % roles.length]
    const speaker = group.find((u) => (u.pilot?.t ?? u.t) === t)
    if (say(speaker, speaker.pilot ? 'peek' : 'idle', frameTime, 3)) voiceIndex++
    return
  }
  if (a === 'home') leaveShow()
  if (a === 'home') jump(bases[0] ?? cameraStart)
  if (a === 'zoomin' || a === 'zoomout') zoom(a === 'zoomin' ? 0.8 : 1.25)
  if (a === 'all') choose(friendly())
  if (a === 'focus') jump(focus || (selection.length && midpoint(selection)))
  if (a === 'push' && selection.length) {
    if (selection.every((u) => u.fixed)) {
      radio('Diese Stellung ist ortsfest.', 'Funk')
      return
    }
    leaveShow()
    closeMap()
    mode = mode === a ? '' : a
  }
  if (a === 'stop') {
    mode = ''
    if (selection.length) playing = true
    selection.forEach(stop)
    if (selection.length) say(selection[0], 'stop', frameTime)
  }
  if (a === 'leave' && selection.length) {
    const canExit = selection.some((u) => u.pilot)
    choose(
      selection.map((u) => eject(u) || u),
      false,
      true,
    )
    if (canExit) playing = true
  }
  if (a.startsWith('to-')) return cycleSite(a.slice(3))
  if (a === 'fetch' && focus?.team === 1 && focus.kind === 'workshop') {
    const car = game.units
      .filter((u) => u.team === 1 && needsService(u) && !u.parked && dist(focus, u) > serviceRange)
      .sort((a, b) => dist(focus, a) - dist(focus, b))[0]
    if (!car) return radio('Kein beschädigtes Fahrzeug außerhalb der Werkstatt.', 'Werkstatt', 2.4)
    if (industry.send(focus, [car])) {
      radio(names[car.t] + ' ist unterwegs.', 'Werkstatt')
      playing = true
    }
  }
  if (a === 'radarNext' && industry.radar(1)) {
    const enemies = game.units.filter((u) => u.team === 2)
    if (enemies.length) jump(enemies[jumpIndex.enemy++ % enemies.length])
    else radio('Keine Kontakte.', 'Radar')
  }
  if (a === 'upgrade' && focus?.team === 1 && upgrade(focus)) {
    playing = true
    radio('Produktion pausiert bis Stufe ' + (focus.level + 1) + '.', factoryNames[focus.kind], 2.7)
  }
  if (a === 'cancelUpgrade' && focus?.team === 1 && cancelUpgrade(focus))
    radio('Produktion läuft weiter.', 'Fabrik', 1.8)
  if (a.startsWith('prod') && focus) {
    const t = Number(a.slice(4))
    if (!unlocked(focus, t)) return radio(names[t] + ' gibt es ab Stufe ' + tier[t] + '.', 'Fabrik', 2)
    if (focus.expansion) return radio('Ausbau läuft.', 'Fabrik', 2)
    change(focus, t)
    if (armedPost(focus.prod))
      radio('Einmaliger Bau. Danach läuft die Fahrzeugproduktion weiter.', 'Fabrik', 3.3)
    playing = true
  }
  sound('select')
  sync()
}
document.addEventListener('click', (e) => {
  let b = e.target.closest('button')
  if (b) {
    act(b.dataset.cmd)
    if (e.detail || !paused) b.blur()
  }
})
function showTip(x, y, text) {
  tip.textContent = text
  tip.style.display = 'block'
  tip.style.left = clamp(x, 6, innerWidth - tip.offsetWidth - 6) + 'px'
  tip.style.top = clamp(y, 6, innerHeight - tip.offsetHeight - 6) + 'px'
}
document.addEventListener('pointermove', (e) => {
  let button = e.target.closest('[data-tip]')
  if (button && !paused) {
    let b = button.getBoundingClientRect()
    showTip(b.left, b.top > 80 ? b.top - 44 : b.bottom + 10, button.dataset.tip)
  } else if (e.target !== battle) tip.style.display = 'none'
})
function handle(e) {
  let k = e.key.toLowerCase()
  if (menu === 'pause' && k === ' ' && e.target.closest?.('button')) return
  if (menu === 'generator') {
    if (k === 'escape') {
      e.preventDefault()
      return act('gen-back')
    }
    if (k === 'enter' && !e.target.closest?.('button')) {
      e.preventDefault()
      if (!e.repeat) act('gen-start')
      return
    }
    if (e.target.closest?.('input')) return
    if (k === ' ' && !e.target.closest?.('button')) {
      e.preventDefault()
      if (!e.repeat) act('gen-dice')
    }
    return
  }
  if (
    (k === 'f4' && !e.altKey) ||
    k === 'f8' ||
    k === 'f3' ||
    k === 'f2' ||
    k === 'f1' ||
    k === ' ' ||
    (e.ctrlKey && /^[1-9]$/.test(k))
  )
    e.preventDefault()
  if (e.repeat) return
  wake()
  if (k === 'n' && !e.ctrlKey && !e.metaKey && (!menu || menu === 'maps' || menu === 'pause'))
    return act('generator')
  if (menu === 'archive') {
    if (k === 'escape' || k === 'f8' || k === 'p') act('save-back')
    return
  }
  if (k === 'f4' && !e.altKey) return act(menu === 'course' ? 'course-back' : 'course')
  if (menu === 'course') {
    if (k === 'escape' || k === 'p') return act('course-back')
    if (k === 'enter' && !e.target?.closest?.('button')) return act('course-start')
    if (/^[1-4]$/.test(k)) return act('pick-kurs' + k)
    return
  }
  if (k === 'f8') return act('archive')
  if (menu === 'briefing') {
    if (k === 'escape') return act('brief-done')
    if (k === 'enter' && !e.target?.closest?.('button'))
      return act(briefing.waiting() ? 'brief-play' : 'brief-done')
    if (k === ' ' || k === 'p') return act('brief-play')
    if (k === 'r') return act('brief-rewind')
    if (k === 'm') return act('brief-mute')
    return
  }
  if (k === 'f3') return act('speed')
  if (k === 'f2') return act('graphics')
  if (k === 'escape' || k === 'p') {
    if (menu === 'maps') return act('maps-back')
    if (menu === 'end' || game.winner) return
    if (mode && !paused) {
      mode = ''
      sync()
      return
    }
    if (closeView && !paused) {
      closeMap()
      return
    }
    if (beforeShow && !paused) {
      leaveShow()
      return
    }
    if (paused) unpause()
    else dialog('pause')
    return
  }
  if (paused || game.winner) return
  if (k === 'enter' && drillReady && !playing) return act('drill')
  keys[k] = true
  if (k === ' ') jump(lastEvent)
  if (/^[1-9]$/.test(k)) {
    if (e.ctrlKey) groups[k] = selection.slice()
    else if (groups[k]) choose(groups[k].filter((u) => game.units.includes(u)))
  }
  let a = {
    z: 'locate',
    i: 'to-factory',
    g: 'overview',
    b: 'break',
    v: 'talk',
    f: 'push',
    x: 'stop',
    e: 'all',
    c: 'focus',
    r: 'leave',
    h: 'home',
    m: 'audio',
    f1: 'help',
    k: 'maps',
    '+': 'zoomin',
    '-': 'zoomout',
  }[k]
  if (a) act(a)
}
window.onkeydown = handle
window.onkeyup = (e) => {
  keys[e.key.toLowerCase()] = false
}
window.onblur = () => {
  keys = {}
  drag = null
  mapDrag = false
  if (playing && !paused && !game.winner) dialog('pause')
}
window.oncontextmenu = (e) => e.preventDefault()
battle.onwheel = (e) => {
  e.preventDefault()
  if (!paused) zoom(Math.exp(clamp(e.deltaY, -180, 180) * 0.0016), e.clientX, e.clientY)
}
function visible(p) {
  return p.x >= 0 && p.x <= innerWidth && p.y >= 0 && p.y <= innerHeight
}
const obstacleName = (p) =>
  p.kind === 'tree'
    ? p.mesh === 'palm'
      ? 'Palme'
      : 'Kapokbaum'
    : p.kind === 'rock'
      ? jungle
        ? 'Moosfelsen'
        : frost
          ? 'Schiefer'
          : volcanic
            ? 'Basalt'
            : 'Sandstein'
      : 'Schrottbarrikade'
const obstacleHeight = (p) => p.height * (1 - (p.kind === 'tree' ? 0.065 : 0.28) * p.stage)
function pickObstacle(p, x, y) {
  for (const a of blockers) {
    if (!a.hp) continue
    if (inside(a, p.x, p.z, 0.12)) return a
    const h = obstacleHeight(a)
    if (a.kind === 'tree') {
      const crown = screen(a, h * 0.8),
        radius = (a.scale * 2.52 * innerWidth) / view.width
      if (Math.hypot((x - crown.x) / radius, (y - crown.y) / (radius * 0.91)) < 1) return a
    }
    if (a.kind === 'wall') {
      const top = ground(x, y + (h * Math.cos(view.pitch) * innerWidth) / view.width)
      if (inside(a, top.x, top.z, 0.15)) return a
    } else {
      const k = innerWidth / view.width,
        s = screen(a, h * 0.59)
      if (
        Math.hypot(
          (s.x - x) / (a.r * k),
          (s.y - y) / (a.r * k * Math.sin(view.pitch) + h * 0.46 * k * Math.cos(view.pitch)),
        ) < 0.91
      )
        return a
    }
  }
  return null
}
function pick(x, y) {
  if (marker && hint?.target === marker.target && Math.hypot(marker.x - x, marker.y - y) < 17)
    return marker.target
  let p = ground(x, y),
    u0 = null,
    best = 1e5,
    K = innerWidth / view.width
  if (closeView) {
    const target = [
      ...bases,
      ...flags,
      ...allSites,
      ...game.units.filter((u) => industry.contact(1, u)),
      ...bridges,
      ...game.crates.filter((b) => b.stock),
    ]
      .map((o) => ({ o, d: dist(o, p) * K }))
      .filter(({ o, d }) => d < (o.kind === 'unit' ? 7 : o.kind === 'hq' ? 15 : 11))
      .sort((a, b) => a.d - b.d)[0]
    return target?.o || pickObstacle(p, x, y)
  }
  for (let u of game.units) {
    let s = screen(u, u.surface === 'water' ? -0.41 : 1.05),
      d = Math.hypot(s.x - x, s.y - y)
    if (u.pilot || u.fixed) {
      const top = screen(u, roof[u.t] + (u.peekHeight || 0) * 2)
      d = Math.hypot(s.x - x, clamp(y, top.y, s.y) - y)
    }
    if (
      (d < Math.max(12, (u.r + 0.51) * K) ||
        (!u.team && Math.hypot(s.x - x, s.y - 1.75 * K * Math.cos(view.pitch) - 8 - y) < 13)) &&
      d < best
    ) {
      best = d
      u0 = u
    }
  }
  if (u0) return u0
  for (const box of game.crates)
    if (box.stock) {
      const base = screen(box, 0.45),
        top = screen(box, 2.4)
      if (
        Math.abs(x - base.x) < Math.max(14, K * 1.72) &&
        y > top.y - Math.max(13, K * 1.11) &&
        y < base.y + Math.max(12, K)
      )
        return box
    }
  for (let f of flags) {
    let s = screen(f, 3)
    if (
      dist(f, p) < 2.4 ||
      (Math.abs(x - s.x - K * 0.8) < Math.max(12, K * 1.6) && Math.abs(s.y - y) < Math.max(12, K * 1.72))
    )
      return f
  }
  for (let b of allSites) {
    let h = b.kind === 'hq',
      s = screen(b, h ? 2.9 : 2),
      l = labelPos(b),
      L = labelSize()
    if (
      (Math.abs(x - l.x) < (h ? 22 : b.special ? 49 : b.team ? 40 : 32) * L && Math.abs(y - l.y) < 18 * L) ||
      (Math.abs(s.x - x) < K * (h ? 5.4 : 4.2) && Math.abs(s.y - y) < K * (h ? 5.1 : 3.64))
    )
      return b
  }
  for (let b of bridges) if (Math.abs(b.x - p.x) < 5.4 && Math.abs(b.z - p.z) < 3.9) return b
  return pickObstacle(p, x, y)
}
function clickAt(x, y, shift) {
  if (closeView) {
    const p = ground(x, y)
    closeMap(Math.abs(p.x) <= W && Math.abs(p.z) <= H ? p : null)
    return
  }
  if (beforeShow) {
    leaveShow()
    return
  }
  const u = pick(x, y)
  if (!mode && u?.reservedFor?.team === 1) {
    choose([u.reservedFor], shift)
    return
  }
  if (mode) {
    command(u || ground(x, y), shift)
    return
  }
  if (u?.kind === 'unit' && u.team === 1) {
    if (performance.now() - lastClick < 340 && lastType === u.t)
      choose(
        friendly().filter((v) => v.t === u.t && visible(screen(v))),
        shift,
      )
    else if (shift && selection.includes(u)) choose(selection.filter((v) => v !== u))
    else choose([u], shift)
    lastClick = performance.now()
    lastType = u.t
  } else if (u?.sec && u.team === 1) {
    selection = []
    focus = u
    sound('select')
    sync()
  } else if (u?.kind === 'flag' && u.team === 1 && (u.build || u.facility)) {
    selection = []
    focus = u.build || u.facility
    sound('select')
    sync()
  } else if (
    u &&
    selection.length &&
    (u.special ||
      u.solid ||
      u.kind === 'crate' ||
      u.kind === 'flag' ||
      u.team === 2 ||
      (u.kind === 'unit' && !u.team))
  )
    command(u, shift)
  else choose([])
}
battle.onpointerdown = (e) => {
  if (paused || game.winner) return
  wake()
  let x = e.clientX,
    y = e.clientY
  if (closeView && e.button === 1) return
  if (e.button === 2) {
    command(pick(x, y) || ground(x, y), e.shiftKey)
    return
  }
  drag = {
    x,
    y,
    px: x,
    py: y,
    yaw: view.yaw,
    pitch: view.pitch,
    button: e.button,
    touch: e.pointerType === 'touch',
  }
  battle.setPointerCapture(e.pointerId)
}
battle.onpointermove = (e) => {
  const x = e.clientX,
    y = e.clientY
  pointer = { x, y }
  if (drag) {
    drag.px = x
    drag.py = y
    if (drag.button === 1) {
      view.yaw = drag.yaw + (x - drag.x) * 0.006
      view.pitch = clamp(drag.pitch + (y - drag.y) * 0.005, 0.56, 1.34)
      constrainView()
      orient()
    }
  }
}
battle.onpointerleave = () => {
  pointer = { x: -100, y: -100 }
  hover = null
}
battle.onpointerup = (e) => {
  if (!drag || paused) return
  let { x, y, button, touch } = drag
  drag = null
  if (button !== 0) return
  let X = e.clientX,
    Y = e.clientY
  if (Math.hypot(x - X, y - Y) < 6) {
    if (!closeView && touch && selection.length && !pick(X, Y)) command(ground(X, Y))
    else clickAt(X, Y, e.shiftKey)
  } else
    choose(
      friendly().filter((u) => {
        const p = screen(u, 1)
        return (p.x - X) * (p.x - x) <= 0 && (p.y - Y) * (p.y - y) <= 0
      }),
      e.shiftKey,
    )
}
battle.onpointercancel = () => (drag = null)
function mapPos(e) {
  let r = mini.getBoundingClientRect()
  return pos((((e.clientX - r.left) / r.width) * 2 - 1) * W, (((e.clientY - r.top) / r.height) * 2 - 1) * H)
}
mini.onpointerdown = (e) => {
  if (paused) return
  wake()
  let p = mapPos(e)
  if (e.button === 2) {
    command([...bases, ...flags].find((f) => dist(p, f) < 5 * spacing) || p, e.shiftKey)
    return
  }
  mapDrag = true
  mini.setPointerCapture(e.pointerId)
  jump(p)
}
mini.onpointermove = (e) => {
  if (mapDrag) jump(mapPos(e))
}
mini.onpointerup = mini.onpointercancel = () => (mapDrag = false)
function poly(ctx, points, fill, stroke, width = 1, close = true) {
  ctx.beginPath()
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  if (close) ctx.closePath()
  if (fill) {
    ctx.fillStyle = fill
    ctx.fill()
  }
  if (stroke) {
    ctx.lineWidth = width
    ctx.strokeStyle = stroke
    ctx.stroke()
  }
}
function dot(ctx, x, y, r, fill, stroke, w = 1) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, tau)
  if (fill) {
    ctx.fillStyle = fill
    ctx.fill()
  }
  if (stroke) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = w
    ctx.stroke()
  }
}
function star(ctx, x, y, r, col) {
  poly(
    ctx,
    Array.from({ length: 10 }, (_, i) => {
      let a = (i * pi) / 5,
        r1 = i % 2 ? r * 0.48 : r
      return [x + Math.sin(a) * r1, y - Math.cos(a) * r1]
    }),
    col,
  )
}
// The waterlogged ground never moves. Cache its footprint for the radar.
const marshLayer = jungle ? document.createElement('canvas') : null
if (marshLayer) {
  marshLayer.width = W * 2
  marshLayer.height = H * 2
  const swamp = marshLayer.getContext('2d')
  swamp.fillStyle = '#175649ac'
  for (let z = -H; z < H; z++)
    for (let x = -W; x < W; x++) if (surfaceAt(x, z) === 'swamp') swamp.fillRect(x + W, z + H, 1, 1)
}
function minimap() {
  map.setTransform(mini.width / (2 * W), 0, 0, mini.height / (2 * H), mini.width / 2, mini.height / 2)
  map.fillStyle = '#be8958'
  map.fillRect(-W, -H, 2 * W, 2 * H)
  zones.forEach((zone, i) => {
    let t = sectors[i].team
    poly(
      map,
      zone.map((p) => [p.x, p.z]),
      [volcanic ? '#90757f' : jungle ? '#a1bb65' : frost ? '#b8cfe1' : '#c79a65', '#ee772b', '#329d9d'][t],
      volcanic ? '#58414b' : jungle ? '#496037' : frost ? '#516e8b' : '#60462f',
      0.48 * spacing,
    )
  })
  if (marshLayer) {
    map.drawImage(marshLayer, -W, -H)
    for (const tree of blockers)
      if (tree.kind === 'tree' && tree.hp) dot(map, tree.x, tree.z, tree.r * 1.72, '#28552bd9')
  }
  for (let r of rocks)
    dot(
      map,
      r.x,
      r.z,
      r.r,
      r.hp
        ? volcanic
          ? '#352330ca'
          : jungle
            ? '#47412acc'
            : frost
              ? '#405775cb'
              : '#723b2dc4'
        : '#965a384f',
    )
  for (const p of blockers)
    if (p.kind === 'wall' && p.hp) {
      map.fillStyle = '#372f30'
      if (p.angle) map.fillRect(p.x - 0.92, p.z - 2, 1.84, 4)
      else map.fillRect(p.x - 2, p.z - 0.92, 4, 1.84)
    }
  for (let sign of channels) {
    const pts = []
    for (let i = Math.max(-H, riverEnd); i <= H; i++) pts.push([river(i * sign, sign), i * sign])
    poly(map, pts, null, volcanic ? '#661f29' : jungle ? '#37472d' : frost ? '#e7faff' : '#795a47', 8, false)
    poly(
      map,
      pts,
      null,
      volcanic ? '#ff8b16' : jungle ? '#58c8de' : frost ? '#196298' : '#55b6b5',
      6.5,
      false,
    )
  }
  if (volcanic)
    for (const v of vents) {
      dot(map, v.x, v.z, v.r, '#412b3a')
      dot(map, v.x, v.z, v.r * 0.46, '#ffb61b', '#ef4112', 2)
    }
  for (const box of game.crates)
    if (box.stock) {
      map.fillStyle = '#21202a'
      map.fillRect(box.x - 2.2, box.z - 2.2, 4.4, 4.4)
      map.fillStyle = '#ffe14a'
      map.fillRect(box.x - 1.6, box.z - 1.6, 3.2, 3.2)
    }
  for (const b of bridges) {
    map.fillStyle = b.hp ? '#393c3e' : '#ac3723'
    map.fillRect(b.x - 5, b.z - 2.2, 10, 4.4)
  }
  for (let a of flags) {
    let x = a.x,
      z = a.z
    poly(
      map,
      [
        [x, z - 2.65 * spacing],
        [x + 2.6 * spacing, z],
        [x, z + 2.65 * spacing],
        [x - 2.6 * spacing, z],
      ],
      a.team ? color[a.team] : '#ffeac4',
      '#352a23',
      0.78 * spacing,
    )
  }
  for (let f of buildings) {
    let h = f.kind === 'hq',
      x = f.x,
      z = f.z
    if (h) {
      dot(map, x, z, 5.4 * spacing, '#1d2428')
      star(map, x, z, 4.45 * spacing, color[f.team])
      continue
    }
    map.fillStyle = '#382e27'
    map.fillRect(x - 2.35 * spacing, z - 2.35 * spacing, 4.7 * spacing, 4.7 * spacing)
    map.fillStyle = f.team ? color[f.team] : '#f9eacc'
    map.fillRect(x - 1.42 * spacing, z - 1.42 * spacing, 2.84 * spacing, 2.84 * spacing)
  }
  for (const b of facilities) siteSymbol(map, b.x, b.z, b, 4.35)
  for (let u of game.units)
    if (industry.contact(1, u))
      dot(
        map,
        u.x,
        u.z,
        u.team ? 1.81 : 2.24,
        u.reservedFor ? color[u.reservedFor.team] : u.team ? color[u.team] : '#645849',
        selection.includes(u) ? '#fffbe9' : '#252328',
        0.55,
      )
  const rect = [
    [0, 0],
    [innerWidth, 0],
    [innerWidth, innerHeight],
    [0, innerHeight],
  ].map((p) => {
    let v = ground(...p)
    return [v.x, v.z]
  })
  poly(map, rect, '#fffae31a', '#ffffff', 0.86 * spacing)
  if (hint?.target) {
    const p = hint.target
    map.beginPath()
    map.arc(p.x, p.z, Math.max(4, W * 0.066), 0, tau)
    map.strokeStyle = '#352715'
    map.lineWidth = W * 0.031
    map.stroke()
    map.strokeStyle = '#ffe452'
    map.lineWidth = W * 0.017
    map.stroke()
  }
}
function labelSize() {
  return ui * clamp(innerWidth / view.width / (14 * ui), 0.71, 1)
}
function labelPos(b) {
  let h = b.kind === 'hq',
    s = screen(b, h ? 7.2 : b.kind === 'radar' ? 9.6 : b.special ? 6.6 : 5.45)
  return { x: s.x, y: s.y - (h ? 26 : 19) * labelSize() }
}
function bar(x, y, w, h, frac, tone) {
  c.fillStyle = '#161a1c'
  c.fillRect(x - w / 2 - 1.5, y - 1.5, w + 3, h + 3)
  c.fillStyle = tone
  c.fillRect(x - w / 2, y, w * frac, h)
}
function siteSymbol(ctx, x, y, b, r) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(r, r)
  const tint = b.kind === 'radar' ? '#9ae8ff' : '#8cffc0'
  dot(ctx, 0, 0, 1, '#13232a', b.team ? color[b.team] : tint, 0.18)
  if (b.kind === 'workshop') {
    ctx.fillStyle = tint
    ctx.fillRect(-0.67, -0.23, 1.34, 0.46)
    ctx.fillRect(-0.23, -0.67, 0.46, 1.34)
  } else {
    ctx.strokeStyle = tint
    ctx.lineWidth = 0.14
    ctx.beginPath()
    ctx.arc(0, 0, 0.62, 0, tau)
    ctx.moveTo(0, 0)
    ctx.lineTo(0.57, -0.56)
    ctx.stroke()
    dot(ctx, 0, 0, 0.19, tint)
  }
  ctx.restore()
}
function marks(x, y, b, gap) {
  for (let i = 0; i < 5; i++) {
    const t = i < b.level ? '#ffc645' : i === b.level && b.expansion ? '#86fccd' : '#58616c'
    star(c, x + (i - 2) * gap, y, gap * 0.49, t)
  }
}
function label(b) {
  let t = b.team,
    h = b.kind === 'hq',
    p = labelPos(b),
    clr = t ? color[t] : '#ffebbf'
  if (!visible(p) || (h && !b.hp)) return
  c.save()
  c.translate(Math.round(p.x), Math.round(p.y))
  c.scale(labelSize(), labelSize())
  c.lineJoin = 'round'
  if (b.special) {
    const tint = b.kind === 'radar' ? '#a2e8ff' : '#92fac5'
    c.fillStyle = '#111b24'
    c.beginPath()
    c.roundRect(-47, -14, 94, 27, 6)
    c.fill()
    c.strokeStyle = t ? clr : tint
    c.lineWidth = 1.6
    c.stroke()
    siteSymbol(c, -32, 0, b, 9)
    c.fillStyle = tint
    c.font = '800 16px barlow-condensed'
    c.textAlign = 'center'
    c.fillText(b.kind === 'radar' ? 'RADAR' : 'WERKSTATT', 11, 5)
  } else if (h) {
    poly(
      c,
      [
        [-19, -19],
        [19, -19],
        [19, 6],
        [0, 20],
        [-19, 6],
      ],
      clr,
      '#171a1d',
      3,
    )
    star(c, 0, -2, 13, '#fff5dc')
    if (b.hp < b.max || hover === b) bar(0, -29, 72, 5, b.hp / b.max, clr)
  } else {
    let w = t ? 37 : 29
    c.fillStyle = '#1b2024'
    c.beginPath()
    c.roundRect(-w, -26, 2 * w, 40, 5)
    c.fill()
    c.strokeStyle = '#111416'
    c.lineWidth = 2
    c.stroke()
    poly(
      c,
      [
        [-5, 13],
        [5, 13],
        [0, 19],
      ],
      '#121619',
    )
    c.save()
    marks(0, -18, b, 10.7)
    c.translate(t ? -20 : 0, t ? -1 : 0)
    if (b.kind === 'car') {
      poly(
        c,
        [
          [-11, 1],
          [-7, -6],
          [5, -6],
          [10, 1],
          [10, 5],
          [-11, 5],
        ],
        clr,
      )
      for (let x of [-7, 6]) dot(c, x, 5, 3, clr, '#1b2024', 1.6)
      poly(
        c,
        [
          [-7, 0],
          [-5, -4],
          [4, -4],
          [6, 0],
        ],
        '#1b2024',
      )
    } else {
      poly(
        c,
        [
          [-10, 7],
          [-10, -2],
          [-3, -6],
          [-3, -2],
          [3, -6],
          [3, 0],
          [5, 0],
          [5, -8],
          [9, -8],
          [10, 7],
        ],
        clr,
      )
      c.fillStyle = '#181c20'
      for (let i = -7; i < 8; i += 5) c.fillRect(i, 2, 2.7, 2.5)
    }
    c.restore()
    if (t) {
      c.fillStyle = '#fff4d8'
      c.font = '800 18px barlow-condensed'
      c.textAlign = 'center'
      if (b.expansion) c.fillStyle = '#8cfdc5'
      c.fillText((b.expansion ? '↑' : '') + fmt(remain(b)) + 's', 10, 5)
      c.fillStyle = '#484a47'
      c.fillRect(-w + 2, 10, 2 * w - 4, 3)
      c.fillStyle = b.expansion ? '#8cfdc5' : clr
      c.fillRect(
        -w + 2,
        10,
        (2 * w - 4) * (b.expansion ? b.expansion.done / b.expansion.total : b.progress),
        3,
      )
    }
  }
  c.restore()
}
const project = (p, h = 0) => {
  let s = screen(p, h)
  return [s.x, s.y]
}
function worldRing(p, r, clr, width = 2, lift = 0.1) {
  let a = screen(p, lift),
    size = (innerWidth / view.width) * r
  c.beginPath()
  c.ellipse(a.x, a.y, size, size * Math.sin(view.pitch), 0, 0, tau)
  c.strokeStyle = clr
  c.lineWidth = width
  c.stroke()
}
function routeLine(u, points) {
  c.setLineDash([6, 5])
  poly(c, [project(u, 0.3), ...points.map((p) => project(p, 0.3))], null, '#fff8cdba', 1.7, false)
  c.setLineDash([])
  for (let p of points) dot(c, ...project(p, 0.3), 3, '#ffad38', '#251a12', 1)
}
function updateHover() {
  if (pointer.x < 0 || drag || paused) {
    hover = null
    if (drag) tip.style.display = 'none'
    return
  }
  hover = pick(pointer.x, pointer.y)
  let u = hover
  battle.style.cursor = mode ? 'crosshair' : u ? 'pointer' : selection.length ? 'crosshair' : 'default'
  if (keys.alt && !closeView) {
    const p = ground(pointer.x, pointer.y)
    const type = surfaceAt(p.x, p.z),
      s = surfaces[type]
    const speeds = s.pace.map(
      (n, k) => ['Roboter', 'Räder', 'Ketten'][k] + ' ' + (n ? Math.round(n * 100) + ' %' : 'gesperrt'),
    )
    showTip(
      pointer.x + 16,
      pointer.y + 17,
      u?.solid ? obstacleName(u) + ' · Versperrt den Weg' : s.name + ' · ' + speeds.join(' · '),
    )
    return
  }
  if (!u && volcanic && !closeView) {
    const p = ground(pointer.x, pointer.y)
    if (surfaceAt(p.x, p.z) === 'lava')
      return showTip(
        pointer.x + 16,
        pointer.y + 17,
        'Lava · Unpassierbar. Nutze eine Brücke oder umgehe den Krater.',
      )
    if (vents.some((v) => dist(v, p) < v.r))
      return showTip(
        pointer.x + 16,
        pointer.y + 17,
        'Aktiver Vulkan · Rote Kreise vor dem Einschlag verlassen.',
      )
  }
  if (!u) {
    tip.style.display = 'none'
    return
  }
  let t = u.team,
    txt = t === 1 ? 'Eigene Einheit' : t === 2 ? 'Gegner' : 'Neutral'
  if (u.kind === 'unit') {
    txt = names[u.t] + ' · ' + (t ? (t === 2 ? 'Gegner · ' : '') + u.hp + ' LP' : 'Unbesetzt')
    if (u.fixed) txt += ' · Stationär · ' + types[u.t][2].toLocaleString('de-DE') + ' m'
    if (u.t >= 6 && !u.fixed) txt += ' · ' + descriptions[u.t]
    if (u.pilot) {
      txt += ' · Fahrer ' + names[u.pilot.t] + ' ' + u.pilot.hp + ' / ' + types[u.pilot.t][0] + ' LP'
      if (exposed(u)) txt += ' · Luke offen ×2'
      if (t === 2 && !closeView && !exposed(u)) txt += ' · Fahrertreffer möglich'
    } else if (u.reservedFor) {
      txt = names[u.t] + ' · Reserviert für ' + names[u.reservedFor.t]
    } else if (u.abandonedBy && !closeView) {
      txt += ' · ' + u.hp + ' LP · Rechtsklick zum Übernehmen'
    } else if (!t && !closeView) {
      txt += selection.some((bot) => u.stayEmptyFor?.has(bot))
        ? ' · Per Rechtsklick wieder einsteigen'
        : ' · Im gestrichelten Kreis steigt ein freier Roboter automatisch ein.'
    }
    if (t === 1 && u.order?.returning) txt += ' · Kehrt zum Fahrzeug zurück'
    else if (t === 1 && u.order?.auto) txt += u.order.kind === 'enter' ? ' · Steigt ein' : ' · Sichert Flagge'
    if (t === 1) {
      txt += ' · ' + roles[u.t] + ' · ' + temperaments[u.temper]
      const action = actionText(u)
      if (action) txt += ' · ' + names[u.t] + ' ' + action
      else if (!u.order) txt += ' · Wache'
    }
    const n = u.grenades || u.pilot?.grenades
    if (n) txt += ' · ' + n + (n === 1 ? ' Granate' : ' Granaten') + (u.pilot ? ' beim Fahrer' : '')
  } else if (u.kind === 'crate')
    txt = 'Granatenkiste · 3 Granaten · Rechtsklick zum Einsammeln. Roboter werfen automatisch.'
  else if (u.solid)
    txt =
      obstacleName(u) +
      ' · ' +
      u.hp +
      ' / ' +
      u.max +
      (u.kind === 'tree' ? ' LP · Rechtsklick zum Fällen' : ' LP · Rechtsklick zum Räumen')
  else if (u.kind === 'bridge')
    txt = u.hp ? 'Brücke · Rechtsklick zum Angreifen' : 'Brücke · Mit Robotern reparieren'
  else if (u.kind === 'flag')
    txt =
      (t === 1 ? 'Eigener Sektor' : t === 2 ? 'Feindlicher Sektor' : 'Neutraler Sektor') +
      (u.build
        ? ' · ' + factoryNames[u.build.kind] + ' · Stufe ' + u.build.level
        : u.facility
          ? ' · ' + factoryNames[u.facility.kind]
          : '') +
      (t !== 1 && !closeView ? ' · Im gestrichelten Kreis sichern auch Piloten die Flagge automatisch.' : '')
  else
    txt =
      factoryNames[u.kind] +
      ' · ' +
      (t === 1 ? (closeView ? 'Eigene Anlage' : 'Auswählen') : t === 2 ? 'Gegner' : 'Flagge erobern')
  if (siteHint(u)) txt += ' · ' + siteHint(u)
  if (u.kind === 'workshop' && t === 1) txt += ' · Rechtsklick mit Fahrzeug'
  showTip(pointer.x + 16, pointer.y + 17, txt)
}
function drawOverview() {
  const p = screen(pos(-W, -H)),
    q = screen(pos(W, H))
  c.fillStyle = '#14191fed'
  c.beginPath()
  c.rect(0, 0, innerWidth, innerHeight)
  c.rect(p.x, p.y, q.x - p.x, q.y - p.y)
  c.fill('evenodd')
  zones.forEach((zone, i) => {
    const t = sectors[i].team
    poly(
      c,
      zone.map((v) => project(v)),
      [jungle ? '#c3ffc00b' : frost ? '#ccedff0f' : '#f5cb8110', '#fa620a60', '#00d1d54a'][t],
      '#39292494',
      1.45,
    )
  })
  for (const b of facilities) {
    const a = screen(b),
      p = screen(b.sec)
    poly(
      c,
      [
        [a.x, a.y],
        [p.x, p.y],
      ],
      null,
      '#fff2c898',
      1.8,
      false,
    )
    siteSymbol(c, a.x, a.y, b, 12 * ui)
  }
  for (const b of buildings) {
    let a = screen(b),
      size = 10 * ui
    if (b.kind === 'hq') {
      dot(c, a.x, a.y, size * 1.65, '#191e22')
      star(c, a.x, a.y, size * 1.38, color[b.team])
    } else {
      c.fillStyle = '#202326'
      c.fillRect(a.x - size, a.y - size, size * 2, size * 2)
      c.fillStyle = b.team ? color[b.team] : '#fff1d2'
      c.font = '800 ' + Math.round(15 * ui) + 'px barlow-condensed'
      c.textAlign = 'center'
      c.fillText(b.kind === 'bot' ? 'R' : 'F', a.x, a.y + 5 * ui)
      c.fillStyle = '#151c25'
      c.fillRect(a.x - 19 * ui, a.y - 19 * ui, 38 * ui, 10 * ui)
      marks(a.x, a.y - 14 * ui, b, 7 * ui)
    }
  }
  for (const f of flags) {
    const { x, y } = screen(f),
      s = 8 * ui
    poly(
      c,
      [
        [x, y - s],
        [x + s, y],
        [x, y + s],
        [x - s, y],
      ],
      f.team ? color[f.team] : '#ffebbf',
      '#1e2021',
      2,
    )
  }
}
function protectionMarker(u, x, y) {
  c.save()
  c.translate(x, y)
  const k = Math.max(0.74, ui)
  c.scale(k, k)
  c.fillStyle = '#18232b'
  c.strokeStyle = u.protects ? '#ffe199' : u.cover.peek ? '#ffcd48' : u.cover.arrived ? '#a2f375' : '#ffaf3d'
  c.lineWidth = 2.15
  c.lineJoin = 'round'
  c.lineCap = 'round'
  c.beginPath()
  c.moveTo(-10, -8)
  c.lineTo(0, -11)
  c.lineTo(10, -8)
  c.lineTo(10, 1)
  c.quadraticCurveTo(10, 7, 0, 12)
  c.quadraticCurveTo(-10, 7, -10, 1)
  c.closePath()
  c.fill()
  c.stroke()
  c.beginPath()
  if (u.protects) {
    for (const dy of [-3, 2]) {
      c.moveTo(-5, dy + 2)
      c.lineTo(0, dy - 1)
      c.lineTo(5, dy + 2)
    }
  } else if (u.cover.peek) {
    c.moveTo(-6, 0)
    c.quadraticCurveTo(0, -8, 6, 0)
    c.quadraticCurveTo(0, 8, -6, 0)
    c.moveTo(1.25, 0)
    c.arc(0, 0, 1.25, 0, Math.PI * 2)
  } else if (u.cover.arrived) {
    c.moveTo(-5, 0)
    c.lineTo(-1, 4)
    c.lineTo(5, -4)
  } else {
    c.moveTo(0, -5)
    c.lineTo(0, 1)
    c.moveTo(0, 5)
    c.lineTo(0, 5.25)
  }
  c.stroke()
  c.restore()
}
function overlay() {
  c.clearRect(0, 0, innerWidth, innerHeight)
  if (closeView) drawOverview()
  c.save()
  for (const p of game.lobs)
    if (p.kind === 'magma') {
      const a = screen(p.to, 0.2)
      worldRing(p.to, p.radius, '#ed260d', 3)
      c.fillStyle = '#fe21032b'
      c.fill()
      c.setLineDash([6, 5])
      worldRing(p.to, p.radius, '#ffcf76', 1.35)
      c.setLineDash([])
      worldRing(p.to, p.radius * (1 - p.progress), '#ffed91', 2)
      if (!closeView) {
        dot(c, a.x, a.y, 11 * ui, '#a81d11', '#ffd368', 1.3)
        c.textAlign = 'center'
        c.fillStyle = '#fff4c4'
        c.font = '800 ' + Math.round(17 * ui) + 'px barlow-condensed'
        c.fillText('!', a.x, a.y + 6 * ui)
      }
    }
  for (const box of game.crates)
    if (box.stock) {
      const { x, y } = screen(box, closeView ? 0 : 2.55),
        r = (closeView ? 6 : 9) * ui
      const a = y - (closeView ? 0 : 9 * ui)
      c.translate(x, a)
      c.rotate(Math.PI / 4)
      c.fillStyle = '#1b1b23'
      c.fillRect(-r, -r, r * 2, r * 2)
      c.strokeStyle = '#ffdc50'
      c.lineWidth = 1.6
      c.strokeRect(-r, -r, 2 * r, 2 * r)
      c.rotate(-Math.PI / 4)
      c.fillStyle = '#ffdb42'
      if (closeView) c.fillRect(-3 * ui, -3 * ui, 6 * ui, 6 * ui)
      else
        for (const i of [-1, 0, 1])
          c.fillRect((4 * i - 1.35) * ui, (-4 + Math.abs(i)) * ui, 2.7 * ui, (8 - Math.abs(i) * 2) * ui)
      c.translate(-x, -a)
    }
  c.restore()
  for (const b of facilities) {
    if (
      !closeView &&
      b.kind === 'workshop' &&
      (hover === b ||
        hover === b.sec ||
        focus === b ||
        b.target ||
        (b.team === 1 && selection.some(needsService)))
    ) {
      c.setLineDash([6, 5])
      worldRing(b, serviceRange, '#8effc6da', 1.7)
      c.setLineDash([])
    }
    if (!closeView && b.kind === 'radar' && b.team) {
      const frac = (game.time * 0.53) % 1
      c.save()
      c.globalAlpha = 0.73 * (1 - frac)
      worldRing(b, 4 + 12 * frac, '#8deaff', 2)
      c.restore()
    }
  }
  if (focus && armedPost(focus.prod)) {
    c.save()
    c.setLineDash([6, 5])
    worldRing(focus, postRadius, '#ffe4a8ee', 2)
    if (focus.site) {
      const col = validSite(focus, focus.site) ? '#a9fb83' : '#ff5a37'
      worldRing(focus.site, types[focus.prod][2], col + '88', 1.25)
      c.setLineDash([])
      worldRing(focus.site, 2.1, col, 3)
      const [x, y] = project(focus.site, 0.3)
      dot(c, x, y, 6, col, '#19212b', 2)
    }
    if (!closeView && pointer.x >= 0) {
      const p = ground(pointer.x, pointer.y)
      if (dist(p, focus) <= postRadius) worldRing(p, 2, validSite(focus, p) ? '#b4ffa9' : '#ff5b35', 2)
    }
    c.restore()
  } else if (focus?.rally) routeLine(focus, [focus.rally])
  if (!closeView && selection.length === 1 && (selection[0].fixed || selection[0].t === 7)) {
    const u = selection[0]
    c.setLineDash([7, 6])
    worldRing(u, u.fixed ? types[u.t][2] : serviceRadius, u.fixed ? '#ffd790de' : '#8effc6dc', 2)
    c.setLineDash([])
  }
  if (!closeView)
    for (const u of [
      ...game.units,
      ...facilities.filter((b) => b.target).map((b) => ({ ...b, repairTarget: b.target })),
    ])
      if (u.repairTarget && u.repairTarget.hp && u.team && u.repairTarget.team === u.team) {
        const a = project(u, u.special ? 4.6 : 2.84),
          b = project(u.repairTarget, 2.7),
          scale = u.special ? clamp(75 / view.width, 0.8, 1.65) : clamp(35 / view.width, 0.54, 1.35)
        c.save()
        c.setLineDash([5, 6])
        c.lineDashOffset = -frameTime * 24
        poly(c, [a, b], null, '#74ffb4db', 2, false)
        c.setLineDash([])
        for (let i = 0; i < 3; i++) {
          const f = (frameTime * 0.87 + i / 3) % 1,
            x = a[0] + (b[0] - a[0]) * f,
            y = a[1] + (b[1] - a[1]) * f - Math.sin(Math.PI * f) * 10 * scale
          dot(c, x, y, 7 * scale, '#123b37', '#5af49a', 1)
          c.fillStyle = '#85ffbe'
          c.fillRect(x - 4 * scale, y - 1.3 * scale, 8 * scale, 2.6 * scale)
          c.fillRect(x - 1.3 * scale, y - 4 * scale, 2.6 * scale, 8 * scale)
        }
        c.restore()
      }
  let first = selection.find((u) => u.order)
  if (first && !first.cover) routeLine(first, [...first.path, ...first.queue.map((o) => o.p)])
  for (const u of selection)
    if (u.order?.auto) {
      if (u !== first && u.path.length) routeLine(u, u.path)
      if (!closeView) worldRing(u.order.target, 2.45, '#fff0a5cc', 1.8)
    }
  if (hover) {
    const sec = hover.sec || (hover.kind === 'flag' && hover)
    if (sec) {
      poly(
        c,
        zones[sec.id].map((p) => project(p, 0.1)),
        sec.team === 1 ? '#ff8b281e' : sec.team === 2 ? '#00fffb20' : '#fffad41e',
        sec.team ? color[sec.team] : '#ffeabe',
        2,
      )
      const site = sec.build || sec.facility
      if (site && site.kind !== 'hq') {
        c.setLineDash([6, 5])
        poly(c, [project(sec, 0.5), project(site, 1.8)], null, '#fff5b8', 2, false)
        c.setLineDash([])
      }
    }
    let u = hover
    if (
      !closeView &&
      ((u.kind === 'flag' && u.team !== 1) || (u.kind === 'unit' && !u.team && !u.reservedFor))
    ) {
      c.setLineDash([6, 6])
      worldRing(u, autoRadius, '#fff3b7c9', 1.7)
      c.setLineDash([])
    }
    worldRing(
      u,
      u.kind === 'crate'
        ? 2.65
        : u.kind === 'flag'
          ? captureRadius
          : u.solid
            ? u.r + 0.25
            : u.kind === 'unit'
              ? u.r + 0.49
              : 4.99,
      u.solid ? '#ffcd55' : u.team === 2 ? '#ff3e1f' : '#fff7bd',
      2.2,
      u.kind === 'bridge' ? 0.33 : 0.1,
    )
  }
  if (!closeView)
    for (const u of selection) {
      if (u.cover && !u.cover.arrived) {
        c.setLineDash([4, 5])
        poly(c, [project(u, 0.25), ...u.cover.path.map((p) => project(p, 0.25))], null, '#ffec92', 2, false)
        c.setLineDash([])
        worldRing(u.cover.goal, 0.7, '#ffec92', 2)
      }
    }
  const targets = new Set(selection.filter(vehicleUnderAttack).map((bot) => bot.order.target))
  const automatic = new Set(selection.filter(hasContact).map((u) => u.contact))
  for (const u of selection)
    if (['aim', 'fire'].includes(u.cover?.peek?.phase) && hostile(u, u.cover.threat))
      automatic.add(u.cover.threat)
  if (!closeView && hover?.kind === 'unit' && hover.team === 1 && !keys.alt) {
    c.setLineDash([6, 6])
    worldRing(hover, hover.hold ? types[hover.t][2] : sight(hover), '#fff3b7be', 1.45)
    c.setLineDash([])
    if (hover.squad) {
      for (const a of game.units)
        if (a !== hover && a.team === 1 && a.squad === hover.squad && dist(a, hover) < 13)
          worldRing(a, a.r + 0.48, '#ffe390cc', 1.5)
    }
  }
  for (let u of game.units) {
    let selected = selection.includes(u),
      s = screen(
        u,
        u.t < 3 ? [3.08, 2.77, 3.54][u.t] : roof[u.t] + (u.t === 8 ? 1.26 : 1) + (u.peekHeight || 0) * 2.1,
      )
    if (!visible(s)) continue
    if (closeView) {
      if (!industry.contact(1, u)) continue
      const p = screen(u)
      dot(
        c,
        p.x,
        p.y,
        u.t >= 3 ? 4.7 : 3.35,
        u.reservedFor ? color[u.reservedFor.team] : u.team ? color[u.team] : '#ffe2ae',
        selected ? 'white' : '#1c1c20',
        selected ? 1.6 : 1,
      )
      continue
    }
    const marked = automatic.has(u)
    const underAttack = targets.has(u) || marked
    const showPilot =
      u.pilot &&
      (underAttack || u === hover || (view.width < 163 && (selected || u.pilot.hp < types[u.pilot.t][0])))
    if (marked && !targets.has(u)) {
      const foot = screen(u, 0.14),
        radius = clamp((innerWidth / view.width) * (u.r + 0.87), 11, 71)
      c.save()
      c.translate(foot.x, foot.y)
      c.scale(1, Math.sin(view.pitch))
      c.beginPath()
      for (let j = 0; j < 4; j++) {
        const a = (j * pi) / 2
        c.moveTo(radius * Math.cos(a - 0.43), radius * Math.sin(a - 0.43))
        c.arc(0, 0, radius, a - 0.43, a + 0.43)
      }
      c.lineCap = 'round'
      c.strokeStyle = '#4b1919b7'
      c.lineWidth = 5
      c.stroke()
      c.strokeStyle = '#ff602d'
      c.lineWidth = 2.7
      c.stroke()
      c.restore()
    } else if (underAttack) {
      c.setLineDash([9, 5])
      worldRing(u, u.r + 1.05, '#ffe584', 2.4)
      c.setLineDash([])
    }
    if (u.talkEnd > frameTime) {
      const size = ui * 10
      const x = s.x,
        y = s.y - size - (showPilot ? 18 : 11)
      c.fillStyle = '#192124'
      c.beginPath()
      c.roundRect(x - size * 1.52, y - size, size * 3.04, size * 2, 4)
      c.fill()
      c.fillStyle = '#ffae3c'
      for (let j = -2; j <= 2; j++) {
        let h = size * (0.26 + (u.radioPose?.level ?? 0) * (1.22 - 0.28 * Math.abs(j)))
        c.fillRect(x + (j - 0.22) * size * 0.48, y - h * 0.5, size * 0.27, h)
      }
    }
    if (u.team && (showPilot || u === hover || ((selected || u.hp < u.max) && view.width < 163))) {
      let w = clamp((1.48 * innerWidth) / view.width, showPilot ? 25 : 14, 39)
      if (u.grenades && u.team === 1 && !(u.talkEnd > frameTime)) {
        const y = s.y - 11
        for (let i = 0; i < u.grenades; i++)
          dot(c, s.x + 6 * (i - (u.grenades - 1) / 2), y, 2.52, '#ffe24b', '#28202c', 1.25)
      }
      if (showPilot) bar(s.x, s.y - 10.5, w, 3.8, u.pilot.hp / types[u.pilot.t][0], '#ffbf3b')
      if (u.team === 1 && (u.cover || u.protects))
        protectionMarker(u, s.x - w * 0.5 - 13, s.y - (showPilot ? 9 : 5))
      bar(
        s.x,
        s.y - 4,
        w,
        3.3,
        u.hp / u.max,
        u.team === 2 ? '#38e9ee' : u.hp / u.max < 0.28 ? '#ff6c30' : '#baff65',
      )
    } else if (u.reservedFor) {
      const r = Math.max(9, 11 * ui)
      c.save()
      c.beginPath()
      c.roundRect(s.x - r, s.y - 2 * r, 2 * r, 2 * r, 4)
      c.fillStyle = '#192124'
      c.fill()
      c.strokeStyle = color[u.reservedFor.team]
      c.lineWidth = 1.6
      c.stroke()
      c.font = '800 ' + Math.round(r * 1.52) + 'px barlow-condensed'
      c.textAlign = 'center'
      c.fillStyle = '#fff3d4'
      c.fillText('P', s.x, s.y - r * 0.5)
      c.restore()
    } else if (!u.team) {
      let x = s.x,
        y = s.y - 8,
        r = 10 * ui
      poly(
        c,
        [
          [x, y - r],
          [x + r, y],
          [x, y + r],
          [x - r, y],
        ],
        '#fff0d2',
        '#292728',
        2,
      )
      c.fillStyle = '#292728'
      c.fillRect(x - r * 0.5, y - 1, r, 2)
      c.fillRect(x - 1, y - r * 0.5, 2, r)
    }
  }
  if (!closeView) for (let b of allSites) label(b)
  for (const f of flags) {
    if (!f.cap) continue
    const meter = screen(f, closeView ? 10 : 5.9)
    if (!closeView) {
      // Keep the progress meter on the side of the mast opposite the pilot.
      const pilot = game.units.find((u) => u.parked && u.order?.target === f)
      const base = screen(f)
      if (pilot && screen(pilot).y <= base.y)
        meter.y = base.y + (2.6 * Math.sin(view.pitch) * innerWidth) / view.width + 5
    }
    bar(meter.x, meter.y, closeView ? 28 : 62, closeView ? 4 : 7, f.cap, color[f.by])
  }
  if (!closeView)
    for (const p of blockers) {
      if (!p.hp || (p !== hover && p.hp === p.max && !selection.some((u) => u.order?.target === p))) continue
      const h = obstacleHeight(p) + 1.2
      bar(...project(p, h), 48, 5, p.hp / p.max, p.hp * 3 > p.max ? '#ffc458' : '#ff6234')
    }
  for (let b of bridges)
    if (b.hp < b.max)
      bar(...project(b, 1.9), 63, 6, b.hp ? b.hp / b.max : (b.repair || 0) / 7, b.hp ? '#fc8' : '#87ffaa')
  for (let p of pings) {
    let f = (frameTime - p.time) / 0.75
    c.globalAlpha = clamp(1 - f, 0, 1)
    worldRing(p, 0.36 + f * 2.7, p.attack ? '#ff5240' : '#fff', 3)
  }
  c.globalAlpha = 1
  pings = pings.filter((p) => frameTime - p.time < 0.75)
  for (let p of fx) {
    let f = clamp((frameTime - p.time) / p.life, 0, 1)
    c.globalAlpha = 1 - f
    if (p.type === 'shot') {
      if (p.shooter && !p.origin) p.origin = robotFlashOrigin(p.shooter)
      let a = p.origin ? project(p.origin, p.origin.y) : project(p, p.y),
        b = project(p.to, 1.2)
      if (f < 1) {
        const radius = clamp((innerWidth / view.width) * (p.heavy ? 0.59 : 0.31), 5, 27) * (1 - 0.9 * f)
        c.save()
        c.translate(...a)
        c.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]))
        c.shadowBlur = 14
        c.shadowColor = '#ffad25'
        c.beginPath()
        for (let i = 0; i < 16; i++) {
          const r = radius * (i === 0 ? 1.55 : i % 2 ? 0.28 : i % 4 ? 0.6 : 1)
          c.lineTo(Math.cos((i * Math.PI) / 8) * r, Math.sin((i * Math.PI) / 8) * r)
        }
        c.closePath()
        c.fillStyle = '#ffcb48'
        c.fill()
        dot(c, 0, 0, radius * 0.37, '#ffffe9')
        c.restore()
      }
    } else if (p.type === 'driverLost') {
      const s = screen(p, p.height)
      const radius = clamp((1.7 * innerWidth) / view.width, 24, 65)
      for (let i = 0; i < 10; i++) {
        const a = (tau * i) / 10,
          d = radius * (0.21 + f * 1.1) * (1 + 0.19 * (i % 3))
        const x = s.x + Math.cos(a) * d,
          y = s.y + Math.sin(a) * d * 0.67 + radius * (f * f - 1.6 * f)
        poly(
          c,
          [
            [x, y],
            [x + Math.cos(a) * 7, y + Math.sin(a) * 7],
          ],
          null,
          i % 2 ? '#fffbd7' : '#ffc33c',
          3,
          false,
        )
      }
      c.save()
      c.translate(s.x + radius * f * 0.76, s.y - radius * (1.9 * Math.sin(f * pi) + 0.48))
      c.rotate(f * 5.7)
      c.scale(radius / 37, radius / 37)
      c.strokeStyle = '#1d2226'
      c.lineWidth = 2.5
      c.fillStyle = color[p.team]
      c.beginPath()
      c.roundRect(-12, -9, 24, 18, 4)
      c.fill()
      c.stroke()
      c.fillStyle = '#192124'
      c.fillRect(-10, -5, 20, 10)
      for (const x of [-5, 5])
        for (const dir of [-1, 1])
          poly(
            c,
            [
              [x - 2, -2 * dir],
              [x + 2, 2 * dir],
            ],
            null,
            '#ffec96',
            1.8,
            false,
          )
      c.restore()
    }
  }
  fx = fx.filter((p) => frameTime - p.time < p.life)
  c.globalAlpha = 1
  drawTarget()
  if (drag && drag.button === 0) {
    c.strokeStyle = '#fffdd9'
    c.fillStyle = '#ffb53042'
    c.lineWidth = 1.6
    c.fillRect(drag.x, drag.y, drag.px - drag.x, drag.py - drag.y)
    c.strokeRect(drag.x, drag.y, drag.px - drag.x, drag.py - drag.y)
  }
}
function events() {
  for (let { type, obj: u, info: v, detail } of game.events) {
    let local = visible(screen(u))
    if (type === 'upgraded' && u.team === 1) {
      lastEvent = u
      sound('ping')
      radio(
        'Stufe ' + u.level + ' erreicht. ' + names[u.prod] + ' wird weitergebaut.',
        factoryNames[u.kind],
        3,
      )
      continue
    }
    if (type === 'repaired' && u.team === 1) {
      sound('ping')
      radio(names[v.t] + ' und Besatzung wieder fit.', 'Werkstatt', 2.4)
      continue
    }
    if (type === 'spawn' || type === 'pickup') react(u, type, frameTime)
    if (type === 'capture') {
      for (const bot of game.units) {
        if (bot.t < 3 && bot.team === u.team && dist(bot, u) < 5) react(bot, type, frameTime)
      }
    }
    if (type === 'pickup') {
      if (u.team === 1) {
        radio(names[u.t] + ' hat 3 Granaten und wirft sie im Gefecht automatisch.', 'Nachschub', 2.6)
        sound('ping')
      }
      continue
    }
    if (type === 'toss') {
      u.alertUntil = frameTime + 1.6
      if (local) sound('wurf')
      continue
    }
    if (type === 'eruption') {
      if (local) {
        sound('eruption')
        radio('Vulkanausbruch! Raus aus den roten Kreisen!', 'Alarm', 2.65)
      }
      continue
    }
    if (type === 'collapse' || type === 'chip') {
      if (local) {
        fracture(u, v, type === 'collapse')
        if (type === 'collapse') {
          sound(u.solid ? 'crash' : 'crunch')
          if (u.kind === 'tree' && v.team === 1)
            radio(obstacleName(u) + ' gefällt. Weg frei!', 'Gelände', 1.8)
          else if (u.solid && v.team === 1) radio('Durchgang frei. Geröll bremst.', 'Gelände', 2.4)
        }
      }
      continue
    }
    if (type === 'contact' && u.team === 1 && hasContact(u) && game.time >= nextContact) {
      lastEvent = v
      nextContact = game.time + 9
      if (local) say(u, 'attack', frameTime)
      else if (frameTime > msgUntil)
        radio(names[u.t] + ' meldet Feindkontakt. Leertaste zum Anzeigen.', 'Funk', 3)
    }
    if (type === 'shot') {
      vehicleReaction(u)
      if (u.team) u.alertUntil = frameTime + 2.1
      if (local) {
        sound(detail.heavy ? 'heavy' : 'shot')
        war = frameTime + 3
        fx.push({
          ...detail.origin,
          type,
          time: frameTime,
          life: 0.115,
          shooter: detail.fromCover ? u : null,
          heavy: detail.heavy,
          to: pos(v.x, v.z),
        })
      }
    }
    if (type === 'impact' && local && !u.radius) {
      flashAt(u, detail.water)
      sound(detail.water ? 'splash' : 'pingHit')
    }
    if (type === 'blast' && local) {
      explodeAt(u)
      sound(u.kind === 'water' ? 'splash' : u.kind === 'wreck' ? 'boom' : 'burst')
    }
    if (type === 'damage') {
      vehicleReaction(detail.origin, v)
      if (v.team && (!detail?.driver || (v.pilot && v.team === detail.team))) v.alertUntil = frameTime + 2.1
      if (
        v.kind === 'unit' &&
        v.team === 1 &&
        v.hp > 0 &&
        v.hp < v.max * 0.7 &&
        visible(screen(v)) &&
        frameTime > nextDanger
      ) {
        say(v, 'danger', frameTime)
        nextDanger = frameTime + 14
      }
      if (v.kind === 'hq' && v.team === 1 && frameTime > msgUntil) {
        radio('Unsere Basis wird angegriffen!', 'Alarm', 4)
        lastEvent = v
      }
    }
    if (type === 'driverLost') {
      if (v.team === 1) {
        loseSpeaker(u)
        selection = selection.filter((a) => a !== u)
        for (const id in groups) groups[id] = groups[id].filter((a) => a !== u)
      }
      lastEvent = v
      radio((v.team === 1 ? 'Fahrer verloren! ' : 'Fahrer ausgeschaltet! ') + names[u.t] + ' frei.', 'Funk')
      if (local) {
        sound('driverLost')
        fx.push({ ...v, type, time: frameTime, life: 0.76, height: roof[u.t] })
      }
    }
    if (type === 'capture' && (u.team === 1 || v === 1)) {
      lastEvent = u
      sound(u.team === 1 ? 'capture' : 'lost')
      radio(
        (u.build
          ? factoryNames[u.build.kind] + ' · Stufe ' + u.build.level
          : u.facility
            ? factoryNames[u.facility.kind]
            : 'Sektor') + (u.team === 1 ? ' erobert!' : ' verloren!'),
        'Funk',
        3,
      )
      if (u.team === 1) {
        const bot = game.units.find((b) => b.t < 3 && b.team === 1 && dist(b, u) < 5)
        if (bot) say(bot, 'capture', frameTime, 1)
      }
      if (u.facility?.kind === 'radar')
        radio(
          u.team === 1
            ? 'Alle Gegner auf der Karte sichtbar.'
            : industry.radar(1)
              ? 'Eine Station bleibt aktiv.'
              : 'Nur noch lokale Kontakte sichtbar.',
          'Radar',
          3.3,
        )
      if (u.build) u.build.rally = null
    }
    if ((type === 'enter' && v.team === 1) || (type === 'exit' && u.team === 1)) {
      loseSpeaker(v)
      if (selection.includes(v)) selection = selection.map((a) => (a === v ? u : a))
      for (let id in groups) groups[id] = groups[id].map((a) => (a === v ? u : a))
    }
    if (type === 'enter' && u.team === 1) {
      peek(u, frameTime)
      if (detail?.takeover) {
        lastEvent = u
        radio(names[u.t] + ' übernommen!', 'Funk')
      }
      say(u, detail?.takeover ? 'takeover' : 'enter', frameTime, 2)
    }
    if (type === 'enter' && detail?.takeover && u.team === 2) {
      lastEvent = u
      radio('Gegner übernimmt ' + names[u.t] + '!', 'Funk')
    }
    if (type === 'exit' && u.team === 1 && local) say(u, 'exit', frameTime)
    if (type === 'spawn' && u.team === 1) {
      if (local && u.t < 3 && Math.random() < 0.42) say(u, 'spawn', frameTime)
      if (local && u.t < 3) sound('spawn')
      if (frameTime > msgUntil) {
        radio(names[u.t] + ' einsatzbereit.', 'Fabrik', 2)
        lastEvent = u
      }
    }
  }
  game.events.length = 0
}
// The map is chosen before the simulation modules are constructed. A single
// validated handoff in this tab's history lets an offline file switch maps too.
// No game data is exposed in the URL or sent to the server.
let archiveBack = 'resume'
const incoming = history.state?.scrapTransfer
const archive = createArchive({
  modal,
  locations: [...locations, ...missions],
  capture: () => ({
    view: beforeShow || closeView || view,
    selection,
    groups,
    focus,
    playing,
    slow,
    frameTime,
    acc,
    drill: drillReady,
    radio: radioPreview,
  }),
  active: () => menu === 'archive',
  showArchive: () => act('archive'),
  back: () => (archiveBack === 'resume' ? unpause() : dialog(archiveBack)),
  load: (raw, info) => {
    if (info.map === currentMap) return continueFrom(raw)
    const url = mapURL(info.map)
    const ticket = { scrapTransfer: { map: info.map, raw, graphics: blenderMode ? 'blender' : 'classic' } }
    try {
      history.replaceState(ticket, '', url)
    } catch {
      // Some local file origins allow state but restrict query string changes.
      history.replaceState(ticket, '')
    }
    location.reload()
  },
})
function continueFrom(raw) {
  const ui = restoreGame(raw)
  lastStage = -1
  closeMap()
  clearBreaks(ui.frameTime)
  clearGroundEffects()
  clearFlightEffects()
  resetDrives()
  hush()
  beforeShow = null
  document.body.classList.remove('showtime')
  selection = ui.selection
  groups = ui.groups
  focus = ui.focus
  frameTime = ui.frameTime
  acc = ui.acc
  playing = ui.playing
  ending = false
  drillReady = ui.drill
  radioPreview = ui.radio
  speed(ui.slow)
  mode = cardKey = scoreKey = ''
  keys = {}
  mapDrag = false
  drag = hover = lastEvent = null
  voiceIndex = nextContact = msgUntil = war = 0
  nextIdle = frameTime + 9
  nextDanger = frameTime + 2
  for (const key of Object.keys(jumpIndex)) jumpIndex[key] = 0
  fx = []
  pings = []
  $('#radio').replaceChildren()
  Object.assign(view, ui.view)
  constrainView()
  orient()
  archive.reset(game.time)
  sync()
  updateSpeech(frameTime, selection[0])
  draw(frameTime, selection, focus, 0)
  overlay()
  minimap()
  dialog('loaded')
  then = performance.now()
}
function saveOnLeave() {
  if (playing && !game.winner) archive.backup(true)
}
window.addEventListener('pagehide', saveOnLeave)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    briefing.pause()
    saveOnLeave()
  }
})

let then = performance.now(),
  acc = 0,
  endAt = 0
function loop(now) {
  let dt = clamp((now - then) / 1000, 0, 0.25)
  then = now
  if (menu === 'briefing') briefing.tick(now)
  if (!paused) {
    const cameraDt = dt
    if (slow) dt *= 0.5
    frameTime += dt
    let dx = +!!keys.d - !!keys.a,
      dz = +!!keys.s - !!keys.w,
      sp = cameraDt * view.width * 0.56
    if (closeView && (dx || dz || keys.q || keys.y)) closeMap()
    view.yaw += (+!!keys.q - !!keys.y) * cameraDt * 1.46
    if (dx || dz || keys.q || keys.y)
      jump(
        ground(
          innerWidth / 2 + (dx * sp * innerWidth) / view.width,
          innerHeight / 2 + (dz * sp * innerWidth) / view.width,
        ),
      )
    if (playing && !game.winner) {
      acc += dt
      while (acc >= 0.05) {
        step(0.05)
        acc -= 0.05
      }
      events()
      archive.backup()
      updateDrives(game, view, selection, bridges, screen)
      music(game.time, war > frameTime)
    }
    if (game.winner && !ending) {
      pauseDrives()
      ending = true
      endAt = frameTime + 1.25
      sound(game.winner === 1 ? 'win' : 'lose')
      if (mission && game.winner === 1) markComplete()
      jump(bases[2 - game.winner])
    }
    sync()
    if (!beforeShow) updateHover()
    updateSpeech(frameTime, selection[0], closeView || beforeShow)
    if (playing && !ending && game.time >= 8 && frameTime > nextIdle) {
      const available = game.units.filter(
        (u) =>
          u.team === 1 &&
          !u.move &&
          !u.contact &&
          !u.cover &&
          !(frameTime < u.alertUntil) &&
          visible(screen(u)),
      )
      const u =
        available.find((u) => u.pilot && u.peekHeight > 0.5) ||
        available[Math.floor(Math.random() * available.length)]
      if (u && !banter(available, frameTime)) say(u, u.pilot ? 'peek' : 'idle', frameTime)
      nextIdle = frameTime + 14 + Math.random() * 10
    }
    if (playing && beforeShow) leaveShow()
    updateBreaks(frameTime)
    draw(frameTime, beforeShow ? [] : selection, focus, dt, clamp(acc / 0.05, 0, 1))
    if (beforeShow) c.clearRect(0, 0, innerWidth, innerHeight)
    else overlay()
    minimap()
    if (ending && frameTime > endAt) dialog('end')
  }
  requestAnimationFrame(loop)
}
const drillType = new URLSearchParams(location.search).get('start')
reset(!incoming && drillType !== 'funk')
if (incoming) {
  history.replaceState(null, '')
  try {
    continueFrom(incoming.raw)
  } catch (err) {
    dialog('archive')
    archive.open(err.message, true)
  }
} else if (drills.includes(drillType)) prepareDrill(drillType)
else if (drillType === 'funk') tuneIn()
else if (args.get('karte') === 'zufall') {
  draw(frameTime, selection, focus, 0)
  overlay()
  minimap()
  dialog('generator')
}
function tuneIn() {
  radioPreview = true
  const center = midpoint(selection)
  Object.assign(view, {
    x: center.x - 2.86,
    z: center.z - 0.81,
    pitch: 0.76,
    yaw: 0.16,
    width: Math.max(21, (innerWidth / innerHeight) * 11.4),
  })
  orient()
  sync()
}
function fleetView() {
  return { x: 1.75, z: 17.2, yaw: -0.1, pitch: 0.965, width: Math.max(38, (24.3 * innerWidth) / innerHeight) }
}
function prepareDrill(type = 'trupp') {
  if (type === 'werke') {
    drillReady = type
    selection = []
    focus = worksEncounter()
    mode = ''
    Object.assign(view, {
      x: -47,
      z: 17,
      yaw: 0.19,
      pitch: 0.83,
      width: Math.max(46, (innerWidth / innerHeight) * 31.5),
    })
    orient()
    sync()
    return
  }
  focus = null
  mode = ''
  const rock = type === 'fels'
  selection =
    type === 'fuhrpark'
      ? fleetEncounter()
      : type === 'physik'
        ? physicsEncounter()
        : type === 'trupp'
          ? encounter()
          : shelterEncounter(rock)
  drillReady = type
  Object.assign(
    view,
    type === 'fuhrpark'
      ? fleetView()
      : type === 'physik'
        ? { x: -38, z: -9, yaw: -0.21, pitch: 0.83, width: Math.max(26, (16.9 * innerWidth) / innerHeight) }
        : type !== 'trupp'
          ? {
              x: rock ? -40 : -36.1,
              z: rock ? -49.1 : -15,
              yaw: rock ? -0.45 : -0.26,
              pitch: rock ? 1.03 : 0.84,
              width: Math.max(22, (16 * innerWidth) / innerHeight),
            }
          : {
              x: 0,
              z: 16.5,
              yaw: 0.13,
              pitch: 0.8,
              width: Math.max(38, (23 * innerWidth) / innerHeight),
            },
  )
  orient()
  sync()
}
document.body.dataset.graphics = 'classic'
reflectGraphics()
let chosen = incoming?.graphics ?? new URLSearchParams(location.search).get('grafik')
if (!chosen)
  try {
    chosen = localStorage.getItem(viewPreference)
  } catch {}
if (chosen === 'blender') setGraphics(true, false)
requestAnimationFrame(loop)
