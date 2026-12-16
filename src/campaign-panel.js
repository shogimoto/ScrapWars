import { missions, creek } from './campaign.js'
import { mission } from './maps.js'
import { game, sectors, bridges, bases } from './sim.js'

const progressKey = 'scrap-wars.campaign.rust.1'
function readProgress() {
  try {
    return Number(localStorage.getItem(progressKey)) & 15
  } catch {
    return 0
  }
}
let completed = readProgress()
export function markComplete() {
  completed |= readProgress() | (1 << (mission.no - 1))
  try {
    localStorage.setItem(progressKey, String(completed))
  } catch {}
}
const cleared = (m) => !!(completed & (1 << (m.no - 1)))
export const suggested = () => missions.find((m) => !cleared(m)) ?? missions[0]
const number = (n) => String(n).padStart(2, '0')
const size = (m) => 2 * m.w + ' × ' + 2 * m.h + ' m'
const check = '<svg viewBox="0 0 24 24"><path d="m5 12 5 5L20 6" stroke-width="3"/></svg>'
export const pennant = '<svg viewBox="0 0 24 24"><path d="M5 22V3h8l2 3h6l-3 5 3 5h-8l-2-3H5" /></svg>'
// The same world coordinates feed the selectable relief maps and the game.
export function preview(m) {
  const u = m.w / 65
  const road = (track, scale, color) =>
    '<polyline points="' +
    track.map((p) => p.join(',')).join(' ') +
    '" fill="none" stroke="' +
    color +
    '" stroke-width="' +
    scale +
    '" stroke-linejoin="round"/>'
  let drawing = ''
  let seed = m.no
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < 110; i++) {
    const x = (random() * 2 - 1) * m.w,
      z = (random() * 2 - 1) * m.h
    drawing +=
      '<ellipse cx="' +
      x.toFixed(1) +
      '" cy="' +
      z.toFixed(1) +
      '" rx="' +
      (random() * u * 2).toFixed(2) +
      '" ry="' +
      0.62 * u +
      '" fill="' +
      (i % 2 ? '#67220e25' : '#ffeba451') +
      '"/>'
  }
  for (const [x, z, r, h, a] of m.dunes)
    drawing +=
      '<ellipse transform="translate(' +
      x +
      ' ' +
      z +
      ') rotate(' +
      a * 57 +
      ')" rx="' +
      r +
      '" ry="' +
      h +
      '" fill="#ffda817a"/>'
  for (const [i, t] of m.tracks.entries()) {
    drawing += road(t, 2 * m.widths[i] + 1.5 * u, '#9b532c89') + road(t, 2 * m.widths[i], '#ffe19f')
  }
  if (m.bridges.length) {
    const path = Array.from({ length: 64 }, (_, i) => {
      const z = ((i / 31.5) * 2 - 1) * m.h
      return [creek(z).toFixed(2), z.toFixed(2)]
    })
    drawing += road(path, 10, '#8b4b34') + road(path, 8, '#59d6bd') + road(path, 6.3, '#148b90')
    for (const [, z] of m.bridges)
      drawing +=
        '<g transform="translate(' +
        creek(z) +
        ' ' +
        z +
        ')"><path d="M-6 -3H6V3H-6Z" fill="#40404a"/><path d="M-6 0H6" stroke="#fbb750" stroke-width="3" stroke-dasharray="2 1"/></g>'
  }
  for (const [x, z, r] of m.hills)
    drawing +=
      '<g transform="translate(' +
      x +
      ' ' +
      z +
      ') scale(' +
      r +
      ')"><path d="m-1 0 .4-.7 1.2-.15 .54.87-.22 1.06-1.42.2Z" fill="#843d2b"/><path d="m-1 0 .35-.93 1.1-.2 .53.6-.42.86-1.1.1Z" fill="#b85b35"/><path d="M-1 0l.35-.93 1.1-.2.38.43-1.17.13Z" fill="#f3a05f"/></g>'
  for (const [x, z, k, fx, fz, owner] of m.sites) {
    const fill = owner === 1 ? '#ff8b23' : owner === 2 ? '#33e0d1' : '#fff2bb'
    if (k)
      drawing +=
        '<rect x="' +
        (fx - 3.8) +
        '" y="' +
        (fz - 3.4) +
        '" width="7.6" height="6.8" fill="#3c3540" stroke="#69391f" stroke-width="1"/>'
    drawing +=
      '<g transform="translate(' +
      x +
      ' ' +
      z +
      ') scale(' +
      u +
      ')"><path d="M0 -5 5 0 0 5 -5 0Z" fill="#3b241b77" transform="translate(0 1.4)"/><path d="M0 -5 5 0 0 5 -5 0Z" stroke="#252528" stroke-width="1.4" fill="' +
      fill +
      '"/></g>'
  }
  return (
    '<svg class="routeMap" viewBox="' +
    [-m.w, -m.h, m.w * 2, m.h * 2].join(' ') +
    '" preserveAspectRatio="xMidYMid slice" aria-hidden="true" stroke="none">' +
    drawing +
    '</svg>'
  )
}
export function courseMenu(selected, leaving) {
  return `<div class="panel dialog course" role="dialog" aria-modal="true" aria-labelledby="courseTitle">
    <div class="kicker">SCRAP WARS &nbsp; / &nbsp; RUST VALLEY</div>
    <header><h2 id="courseTitle">Einsteigerkampagne</h2><strong>${missions.filter(cleared).length} / 4 geschafft</strong></header>
    <div class="stages">${missions
      .map(
        (m) => `<button data-cmd="pick-${m.id}" aria-pressed="${selected === m}">
      <span class="terrainPic">${preview(m)}<b>${number(m.no)}</b>${cleared(m) ? '<i>' + check + '</i>' : ''}</span>
      <span class="stageName">${m.name}</span><small>${size(m)}</small>
      <span class="learn">${m.lesson}</span>
    </button>`,
      )
      .join('')}</div>
    <div class="missionBrief">${pennant}<p id="courseIntro" aria-live="polite"></p></div>
    ${leaving ? '<p class="courseWarn">Der Start einer Mission beendet die laufende Partie.</p>' : ''}
    <div class="row"><button data-cmd="course-back">Zurück</button><button data-cmd="maps">Freie Karten</button><button class="cta" data-cmd="course-start"></button></div>
  </div>`
}
export function updateChoice(modal, choice) {
  for (const b of modal.querySelectorAll('.stages button'))
    b.setAttribute('aria-pressed', String(b.dataset.cmd === 'pick-' + choice.id))
  modal.querySelector('#courseIntro').textContent = choice.intro
  modal.querySelector('[data-cmd=course-start]').textContent = choice.name + ' starten'
}
export function resultPanel(time) {
  const won = game.winner === 1
  const next = missions[mission.no]
  const title = !won ? 'Neuer Versuch?' : completed === 15 ? 'Kampagne geschafft!' : 'Mission geschafft!'
  return `<div class="panel dialog debrief" role="dialog" aria-modal="true">
    <div class="kicker">MISSION ${number(mission.no)} &nbsp; / &nbsp; ${mission.name.toUpperCase()} &nbsp; · &nbsp; ${time}</div>
    <h2>${title}</h2><p>${won ? mission.summary : 'Dein Hauptquartier ist gefallen. Schick deine Walzen gemeinsam mit Brutus los und nutze die Werkstatt.'}</p>
    <div class="badges">${missions.map((m) => '<span class="' + (cleared(m) ? 'clear' : '') + '">' + (cleared(m) ? check : number(m.no) + ' · ') + m.name + '</span>').join('')}</div>
    ${won && next ? '<p>Als Nächstes &nbsp; <b>' + next.name + '</b><br>' + next.intro + '</p>' : ''}
    <div class="row"><button data-cmd="course">Kampagne</button><button data-cmd="archive">Spielstände</button>${won ? '<button data-cmd="reset">Wiederholen</button>' : ''}</div>
    <button class="cta nextCourse" data-cmd="${won ? (next ? 'next-course' : 'maps') : 'reset'}">${won ? (next ? 'Weiter nach ' + next.name : 'Freie Karte wählen') : 'Noch einmal versuchen'}</button>
  </div>`
}

// The prompt follows actual game state. A player can explore, select something
// else or complete a later objective early without breaking a scripted sequence.
export function currentTask(selection, focus, remain) {
  const phase = game.lesson
  const own = (t) => game.units.find((u) => u.team === 1 && u.t === t)
  const mobile = selection.some((u) => u.t < 3)
  const progress = (obj, txt) => [
    obj,
    'Fahne wird gehisst',
    txt + ' <b>' + Math.floor(obj.cap * 100) + ' %</b>',
  ]

  function prompt() {
    if (mission.no === 1) {
      const f = sectors[phase]
      if (!mobile)
        return [
          own(0),
          'Wähle Bolt',
          'Klicke mit der <b>linken Maustaste</b> auf den orangefarbenen Roboter. Der helle Ring zeigt deine Auswahl.',
        ]
      if (f.by === 1 && f.cap > 0) return progress(f, 'Bolt bleibt im Kreis, bis die Fahne orange ist.')
      if (phase === 0)
        return [
          f,
          'Hol die erste Fahne',
          'Klicke mit der <b>rechten Maustaste</b> auf die markierte Fahne. Bolt läuft los und nimmt sie ein.',
        ]
      return [
        f,
        'Hol dir die Fabrik',
        '<b>Rechtsklick</b> auf die Fahne neben der Fabrik. Jeder eigene Sektor beschleunigt deine Produktion.',
      ]
    }
    if (mission.no === 2) {
      const f = sectors[1],
        b = sectors[0].build,
        car = game.units.find((u) => u.t === 3)
      if (!phase) {
        if (b.prod === 1)
          return [
            b,
            'Zip wird gebaut',
            'Noch <b>' +
              remain(b) +
              ' s</b>. Zip ist schneller als Bolt. Er kommt am Tor der Roboterfabrik heraus.',
          ]
        if (focus !== b)
          return [
            b,
            'Wähle das Werk',
            '<b>Linksklick</b> auf deine orange Roboterfabrik. Hier legst du fest, wer am Tor erscheint.',
          ]
        return [
          b,
          'Produziere Zip',
          'Klicke unten links auf <b>Zip</b>. Die Fabrik baut dann laufend schnelle Späher.',
          'prod1',
        ]
      }
      if (!car.team && !car.reservedFor) {
        if (!mobile)
          return [
            own(1) || own(0),
            'Wähle einen Piloten',
            'Wähle <b>Zip</b> am Werk per Linksklick. Jeder Roboter kann ein freies Fahrzeug übernehmen.',
          ]
        return [
          car,
          'Steig in den Flitzer',
          '<b>Rechtsklick</b> auf den grauen Flitzer. Auch im Vorbeilaufen steigen freie Roboter automatisch ein.',
        ]
      }
      if (car.reservedFor)
        return [
          f,
          f.team === 1 ? 'Zurück zum Flitzer' : 'Der Pilot steigt aus',
          f.team === 1
            ? 'Die Fabrik gehört dir. Warte kurz, bis der Pilot wieder am Steuer sitzt.'
            : 'Der Pilot holt die Fahne zu Fuß und kehrt von selbst zum reservierten Fahrzeug zurück.',
        ]
      if (!selection.includes(car))
        return [
          car,
          'Wähle den Flitzer',
          'Klicke den orangefarbenen <b>Flitzer</b> mit der linken Maustaste an.',
        ]
      return [
        f,
        'Fahr zur Fahrzeugfabrik',
        '<b>Rechtsklick</b> auf die Fahne im Osten. Der Pilot steigt zum Erobern selbst aus.',
      ]
    }
    if (mission.no === 3) {
      const bridge = bridges[0],
        f = sectors[3]
      if (!mobile)
        return [
          own(2) || own(0) || sectors[0].build,
          'Sammle den Trupp',
          'Drücke <b>E</b> für alle Einheiten. Du kannst auch mit gedrückter linker Maustaste einen Rahmen ziehen.',
          'all',
        ]
      if (!phase)
        return [
          game.crates[0],
          'Nachschub für Brutus',
          '<b>Rechtsklick</b> auf die gelbe Kiste. Ein Roboter nimmt drei Granaten mit und wirft sie im Gefecht selbst.',
        ]
      if (!bridge.hp)
        return [
          bridge,
          'Repariere die Brücke',
          bridge.repair
            ? 'Die Roboter reparieren bereits. <b>' +
              Math.min(100, Math.floor((bridge.repair / 7) * 100)) +
              ' %</b> erledigt. Gemeinsam geht es schneller.'
            : 'Drücke <b>E</b> für alle. Gib per <b>Rechtsklick</b> auf die kaputte Brücke den Reparaturauftrag.',
        ]
      if (f.by === 1 && f.cap > 0) return progress(f, 'Halte die Radarstation.')
      return [
        f,
        'Sichere das Radar',
        'Drücke <b>E</b>, dann <b>Rechtsklick</b> auf die türkise Fahne. Dein Trupp wehrt Gegner selbst ab. Radar zeigt alle Gegner auf der Karte.',
      ]
    }
    const b = sectors[1].build,
      f = sectors[6]
    if (phase < 2) {
      if (b.expansion)
        return [
          b,
          'Das Werk wächst',
          'Noch <b>' +
            remain(b) +
            ' s</b>. Beim Ausbau ruht die Produktion. Stufe 3 schaltet die Walze frei.',
        ]
      if (b.prod === 4)
        return [
          b,
          'Die Walze rollt bald',
          'Noch <b>' +
            remain(b) +
            ' s</b>. Die Walze ist ein mittlerer Panzer. Anders als Roboter braucht sie eine Brücke.',
        ]
      if (focus !== b)
        return [
          b,
          'Wähle die Fahrzeugfabrik',
          'Klicke mit der <b>linken Maustaste</b> auf die Fahrzeugfabrik südlich deines Trupps.',
        ]
      if (!phase)
        return [
          b,
          'Bau das Werk aus',
          'Klicke unten links auf <b>Ausbau ★3</b>. Mit jeder Stufe produziert die Fabrik schneller.',
          'upgrade',
        ]
      return [
        b,
        'Produziere eine Walze',
        'Wähle unten links die <b>Walze</b>. Die Fabrik liefert sie mit einem Piloten aus.',
        'prod4',
      ]
    }
    if (phase === 2) {
      if (f.by === 1 && f.cap > 0) return progress(f, 'Sichere die Werkstatt.')
      return [
        f,
        'Hol dir die Werkstatt',
        'Drücke <b>E</b>, dann <b>Rechtsklick</b> auf die Fahne hinter der südlichen Brücke. Die Werkstatt repariert Fahrzeuge im grünen Kreis.',
      ]
    }
    return [
      bases[1],
      'Zerstöre die Basis',
      '<b>E</b> sammelt Verstärkung. Zerstöre das türkise Hauptquartier per <b>Rechtsklick</b>. Mit <b>G</b> siehst du die ganze Karte.',
    ]
  }
  const [target, title, body, button] = prompt()
  return { target, title, body, button }
}
export function taskPanel(task) {
  return `<header><button data-cmd="course" data-tip="Einsteigerkampagne · F4">${pennant} Mission ${number(mission.no)} / 04</button><span>Schritt ${game.lesson + 1} / ${mission.goals.length}</span></header>
    <div class="rungs">${mission.goals.map((goal, i) => '<i class="' + (i < game.lesson ? 'done' : i === game.lesson ? 'now' : '') + '" title="' + goal + '"></i>').join('')}</div>
    <h3>${task.title}</h3><p>${task.body}</p>`
}
