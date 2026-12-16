# Scrap Wars · Hinweise für die Entwicklung

**Stand 0.30** · Diese Hinweise gelten für das Spiel, seine Tests und die Blender-Projekte. Die Steuerung und die Spielregeln stehen in `Liesmich.md`. [CHANGELOG.md](CHANGELOG.md) dokumentiert veröffentlichte Änderungen. [ROADMAP.md](ROADMAP.md) enthält Vorschläge. Der aktuelle Auftrag bestimmt, welcher davon umgesetzt wird.

## Einstieg

Scrap Wars ist ein deutschsprachiges 3D-Echtzeitstrategiespiel für einen Spieler. Orange und Türkis erobern Sektoren, beschleunigen damit ihre Produktion und verteidigen ihr Hauptquartier. Der erste Befehl startet die Spieluhr. Im freien Gefecht gewinnt, wer das gegnerische Hauptquartier zerstört. In der Kampagne gelten die Ziele der jeweiligen Mission.

Erhalte die gut lesbare Schrägansicht, die kräftigen Teamfarben und den frechen Ton der Roboter. Nutze eigene Modelle, Namen und Texte. Die vier festen Gefechtskarten sind **Rust Valley**, **Frostwerk**, **Smaragddelta** und **Feuerschlund**. Im ausgelieferten Spiel sind beide Grafikmodi, alle Karten, Schriften und Töne offline verfügbar.

Zur Orientierung gibt es drei Robotertypen, sechs Fahrzeugtypen und zwei stationäre Geschütztypen. Fabriken haben fünf Stufen. Werkstätten reparieren Fahrzeuge. Radarstationen erweitern die Sicht auf Mini- und Gesamtkarte. Bei einer Eroberung bleiben fertige Fabrikstufen erhalten, ein laufender Ausbau endet.

## Arbeitsverzeichnis und Build

Arbeite in dem Ordner, der `build.mjs`, `package-lock.json` und `sim.js` enthält. Im entpackten Projekt ist das `src/`. In der flachen Arbeitskopie liegen diese Dateien neben dieser Anleitung. Alle Befehle unten laufen aus diesem Quellordner.

Für einen frischen Build mit Node.js ab Version 22 und npm genügen diese Befehle.

```sh
npm ci
node build.mjs
```

Der Build schreibt **`../output/Scrap-Wars.html`**. Im entpackten ZIP bleibt die mitgelieferte `Scrap-Wars.html` im Hauptordner beim Bauen unverändert. Öffne zum Testen die neu erzeugte Datei in einem aktuellen Desktop-Browser mit WebGL 2. Der Blender-Modus verwendet zusätzlich `DecompressionStream` für Gzip. Zum Spielen und zum normalen Build genügen die exportierten Modelldaten.

## Wo Änderungen hingehören

| Bereich | Einstieg und Zuständigkeit |
| --- | --- |
| Spielablauf | `sim.js` verwaltet Welt, Befehle, Wegfindung, KI und Neustart. `fleet.js` enthält die gemeinsamen Typnummern und Werte. |
| Trupps | `tactics.js` koordiniert Ziele und Tempo. `cover.js` und `peek.js` steuern Deckung und Hervorschauen. |
| Produktion und Vorräte | `industry.js` betreut Ausbau, Freischaltungen, Werkstatt und Radar. `supplies.js` verwaltet Kisten, Vorräte und Ausbrüche. |
| Kampagne | `campaign.js` beschreibt die vier Karten. `advanceLesson` in `sim.js` wertet echte Spielergebnisse aus. `campaign-panel.js` zeichnet die Vorschau, formuliert die Schritte und speichert abgeschlossene Missionen. |
| Zufallsschlacht | `generator.js` erzeugt das Gelände aus dem Kartencode. `generator-panel.js` zeigt Vorschau und Einstellungen. `maps.js` bindet das Ergebnis vor dem Aufbau der Simulation ein. |
| Karten | `maps.js` wählt das Layout. `delta.js` beschreibt das Smaragddelta, `caldera.js` den Feuerschlund. `terrain.js` bestimmt Befahrbarkeit und Tempo. `road-texture.js` zeichnet die Pisten. |
| Flug und Effekte | `flight.js` berechnet die Spielphysik. `flight-fx.js`, `ground-fx.js` und `caldera-fx.js` zeichnen die dazugehörigen Effekte. |
| Darstellung | `art.js` verwaltet Szene, Kamera und Animation. `blender-view.js` lädt Geometrie und Teamfarben. `details.js` bindet die Depotmodelle an den Spielzustand. `idle.js` und `suspension.js` steuern Pausen und Federung. |
| Eingabe und Oberfläche | `main.js` enthält Spielschleife, Auswahl, Befehle und Anzeigen. `game.html` ist die Vorlage. `drill.js` richtet die Übungen ein. |
| Spielstände | `saves.js` schreibt und prüft Format 1. `save-slots.js` trennt drei manuelle Plätze und drei automatische Sicherungen. `save-menu.js` betreut Menü, Dateiexport und Import. `main.js` pausiert das Spiel und stellt die Ansicht wieder her. |
| Missionsbriefing | `briefings.json` enthält pro Mission einen vertonten Dialog und Sprechzeiten. `briefing-track.js` berechnet die Mimik beider Rollen. `briefing.js` steuert die beiden Porträts, Untertitel und Wiedergabe. |
| Funkporträts | `portraits.js` baut die drei 3D-Figuren für die Oberfläche. `radio-panel.js` zeigt Sprecher und Untertitel. `radio-motion.js` berechnet Sprachpegel, Mimik und Gesten auf der Karte. |
| Audio | `sound.js` mischt Ton und Sprache. `chatter.js` und `voices.json` liefern die Kommentare. `drive-model.js`, `drive-audio.js` und `drive-processor.js` bilden den Fahrzeugton. |

## Bestehendes Spielverhalten erhalten

- Halte Spielregeln von Darstellung und Bildrate getrennt. `main.js` ruft `step(0.05)` in festen Zeitschritten auf. Die Karte liegt in der X/Z-Ebene. Die Höhe liegt auf Y.
- Prüfe Änderungen an automatischen Aktionen für beide Teams. Eine nahe Flagge hat bei einem freien Roboter Vorrang vor einem leeren Fahrzeug. Nach der Eroberung kehrt ein ausgestiegener Pilot zu seinem reservierten Fahrzeug zurück. Auswahl, Gruppe und Folgeaufträge sollen ihm folgen.
- Die Soforteinnahme (`game.instantCapture`) ist standardmäßig aktiv. Nur Roboter im inneren Kreis zählen, Piloten erst nach dem Aussteigen. Stehen beide Teams im Kreis, bleibt der Besitz unverändert. Speichere die Regel pro Partie. In älteren Spielständen ohne das Feld gilt der Zeitmodus.
- Beachte direkte Befehle, Halten mit **X**, manuelles Aussteigen mit **R** und die Warteschlange mit **Shift**. Die Fahrzeugübernahme läuft seit 0.9 automatisch. Es gibt keinen gesonderten T-Befehl mehr.
- Ein Wechsel mit **F2** erhält Partie, Kamera, Auswahl, Schäden und laufende Animationen. Prüfe bei Änderungen der Typnummern in `fleet.js` auch Produktion, Oberfläche, Simulation und beide Grafiksätze.
- Stimme, Untertitel und Funkporträt folgen demselben Sprecher. Nutze bei besetzten Fahrzeugen den Typ aus `u.pilot.t`. Die dekodierte Stimme liefert die Zeit für die Mimik, auch während **F3**. Bei abgeschalteten Stimmen läuft die Analyse lautlos. Beende die Anzeige beim Verlust des Sprechers, bei Pause und Neustart.
- Motoren, Räder und Ketten erzeugen ihren Klang durch das physikalische Modell. Halte diesen Signalweg frei von Oszillatoren und abgespielten Aufnahmen. Sprache, Musik und übrige Effekte haben eigene Signalwege.
- Bearbeite die Quellen und baue die HTML-Datei neu. Erhalte eingebettete Ressourcen und Lizenztexte. Die fertige Datei soll ohne Nachladen funktionieren.

## Zufallsschlacht

- **N** öffnet den Generator. `?karte=zufall` zeigt ihn direkt nach dem Laden an. Ein Code wie `?karte=z1-wm3-482915` lädt die fertige Karte. Die Form `z1` bezeichnet die erste Generatorversion. Danach folgen Landschaft, Größe, Anzahl der Brücken und eine sechsstellige Zahl. Die KI-Stärke wird separat gespeichert.
- Ein Code muss bei Vorschau, Spielstart und Import die gleichen Gebäude, Hindernisse und Wege liefern. Benutze dafür nur den eigenen Zufallsstrom in `generator.js`. Die Simulation führt ihren eigenen Zustand. Behalte für ältere Kennungen den bisherigen Generator, wenn ein neuer Algorithmus die Reihenfolge oder die Lage der gespeicherten Objekte ändern würde.
- Die westliche Hälfte wird im Spiel um 180 Grad gedreht. Die Flusskurve verläuft punktsymmetrisch. Gib Wege als Stützpunkte an und nutze in der Vorschau dieselbe Spline-Funktion wie in `terrain.js`. Halte beide Fabrikausgänge und die Übergänge frei. Prüfe bei zusätzlichen Objekten `generatedShape` und die Tabellen in `saves.js`.
- Beide Grafikmodi behalten den generierten Boden. Im Blender-Modus werden die Objektmodelle aus dem passenden Biom verwendet. Bei Änderungen der Felsen die Radien und Varianten mit den drei Blender-Exporten abgleichen.
- `node generator-test.mjs` prüft alle 27 Kombinationen mit echter Wegfindung, Spielfortschritt und Spielständen. Der Test liest jede Datei auch von einer anderen Karte aus.

## Einsteigerkampagne

- Die Kennungen `kurs1` bis `kurs4` stehen für Staubnest, Schrottkurve, Rostfurt und Kupferpass. Jede Mission definiert ihre eigenen Grenzen, Sektoren, Wege und Startpositionen. Die Reihenfolge der Sektoren ist wichtig für Ziele und Spielstände.
- Die ersten drei Karten haben keine Hauptquartiere. Halte die Lernschritte auch dann erreichbar, wenn der Spieler etwas früher ausprobiert oder Einheiten abwählt. Die letzte Karte endet mit der Zerstörung eines Hauptquartiers.
- Die Karten verwenden das prozedurale Rust-Valley-Gelände und im Blender-Modus die exportierten Objektmodelle aus `Rust-Valley.blend`. Die Landschaft der freien Karte bleibt ausgeblendet. Prüfe Nachschubkisten und Ausbaugerüste in beiden Ansichten.
- `game.lesson` gehört zum Spielstand. Die vier Häkchen für abgeschlossene Missionen liegen unabhängig davon im lokalen Speicher. Prüfe mit `node campaign-test.mjs` die Übergänge, Ladepausen und Neustarts.
- Beim Start und Neustart spielt die Mission ihr Briefing ab. Der Aufruf aus dem Pausenmenü darf keine Mission zurücksetzen. Beim Laden auch nach einem Kartenwechsel das Briefing überspringen. Das Briefing friert die Spielzeit ein und gehört nicht in den Spielstand.
- Die Zeitleiste folgt der Audioausgabe. Die Zeiten in `briefings.json` sind Sekunden ab Beginn der jeweiligen MP3. Die Hüllkurve bezieht sich auf den Anfang der einzelnen Sprechzeile. Prüfe bei Textänderungen auch die Aufnahme, die Reihenfolge der Zuhörerreaktionen und `node briefing-test.mjs`.

## Spielstände erhalten

- Das Format verwendet feste Verweise auf Sektoren, Gebäude, Spezialgebäude, Brücken, Geländeobjekte und Vulkane. Erhalte deren Reihenfolge und prüfe bei Kartenänderungen die Tabellen in `saves.js`. Ergänze für neue veränderliche Eigenschaften die Feldlisten und die Prüfung. Für inkompatible Änderungen braucht das Dateiformat eine neue Version oder eine Migration.
- `simulationClock` und `restoreClock` in `sim.js` verwalten die nächsten Kennungen, KI-Zeitpunkte und den Zustand des Zufallsgenerators. Lass die Spielregeln beim Speichern unverändert. `readSave` prüft die Datei vor der Übernahme. Beim Kartenwechsel reicht die Seite die Daten einmal über den Browserverlauf weiter.
- Die Automatik läuft nach der Spieluhr. Sie darf nur die drei automatischen Plätze ersetzen. Prüfe mit `node save-test.mjs` den weiteren Verlauf nach dem Laden, die Pilotenrückkehr, die Rotation und das Verhalten bei Speicherfehlern.

## Blender bearbeiten und exportieren

Die Projekte liegen unter `blender/`. Szene 01 zeigt die Karte, **02 Modellwerkstatt** die Grundmodelle und **03 Depot** die Ergänzungen aus 0.24. Die folgende Zuordnung gilt für Blender 4.3.2.

| Kartenkennung | Projekt | Export | Skript zur vollständigen Neuerzeugung |
| --- | --- | --- | --- |
| `rust` | `Rust-Valley.blend` | `assets.json` | `make-blender.sh` |
| `frostwerk` | `Frostwerk.blend` | `winter-assets.json` | `make-winter.sh` |
| `delta` | `Smaragddelta.blend` | `delta-assets.json` | `make-delta.sh` |
| `vulkan` | `Feuerschlund.blend` | `vulkan-assets.json` | `make-vulkan.sh` |

### Vorhandenes Modell bearbeiten

Ändere die Geometrie im Edit Mode, erhalte Objektursprünge und Materialzuordnungen und speichere das Projekt. Der Export liest lokale Mesh-Daten. Eine Verschiebung im Object Mode versetzt keine Einheit im Spiel. So exportierst du beispielsweise Rust Valley und prüfst das Ergebnis.

```sh
blender -b blender/Rust-Valley.blend --python-exit-code 1 --python blender/export.py
node blender-test.mjs
node build.mjs
```

### Karte neu erzeugen

**Die vier Shellskripte überschreiben jeweils Layout, Blender-Projekt und Export.** Sichere manuelle Änderungen vorher. Ändere für dauerhafte Anpassungen die Bauanweisungen in `blender/layout.mjs`, `blender/studio.py` oder `blender/details.py`. Starte das passende Skript mit Bash, etwa `bash make-delta.sh`. Prüfe bei gemeinsamen Modellen die Exporte aller vier Karten. Halte neue Modellschlüssel in Erzeugung, Browser und `blender-test.mjs` konsistent.

## Tests und Übergabe

Führe bei der Entwicklung gezielt die betroffenen Tests aus. Bei einem Fehler mit der Pilotenrückkehr helfen etwa `node pilot-test.mjs` und `node vehicle-test.mjs`. Ergänze für korrigierte Fehler möglichst einen Test, der das bisherige Fehlverhalten reproduziert.

Für die vollständige Prüfung von 0.30 erfasst die Schleife alle 26 Testdateien. Sie beendet den Lauf beim ersten Fehler.

```sh
(
  set -e
  for test_file in ./*-test.mjs
  do
    echo "$test_file"
    node "$test_file"
  done
  node build.mjs
)
```

Prüfe sichtbare Änderungen zusätzlich im Browser. Hänge die Abfragen an den Namen der neu gebauten HTML-Datei an.

| Einstieg | Beobachtung |
| --- | --- |
| `?karte=kurs1` | **Esc → Sofortige Flaggeneinnahme** ist beim ersten Aufruf an. Ausschalten und Bolt zur Fahne schicken. Während der Balken läuft, einschalten und fortsetzen. Die Fahne wechselt sofort, das Ziel springt zur Fabrik. |
| `?karte=zufall` | Mehrmals würfeln. Code kopieren, Einstellungen ändern, Code wieder eingeben. Die Vorschau muss übereinstimmen. Mit **Enter** starten. |
| `?karte=z1-dg2-482915` | Im Dschungel **G** und **F2** prüfen. Nach dem ersten Befehl über **F8** speichern. Mit **N** zu Schnee wechseln. Die Dschungelpartie laden und Code, Zeit und KI prüfen. |
| `?karte=kurs1` | Falls erforderlich **Briefing anhören** drücken. Pause, Wiederholung, Sprecherwechsel und Uhr prüfen. **Mission starten**, Bolt anklicken, beide Fahnen per Rechtsklick erobern und über das Ergebnis nach Schrottkurve wechseln. |
| `?karte=kurs2&stimmen=aus` | Trotz ausgeschalteter Stimmen bewegen sich beide Köpfe und die Untertitel wechseln. Mit **Esc** überspringen. |
| `?karte=kurs3&grafik=blender` | Nach **Mission starten** ist der Nachschub sichtbar. Während der Brückenreparatur speichern. Nach dem Laden und **Fortsetzen** setzt der Trupp die Arbeit ohne neues Briefing fort. |
| `?start=werke&grafik=classic` | **Enter** startet den Ausbau. Mit **F8** speichern und als Datei sichern. Die Karte wechseln, die automatische Sicherung prüfen und den Ausbau aus der Datei in der Blender-Ansicht fortsetzen. |
| `?start=funk&grafik=blender` | Dreimal **V** mit einer Pause pro Spruch. Bolt, Zip und Brutus zeigen unterschiedliche Gesten. Die Uhr bleibt stehen. |
| `?start=werke&grafik=blender` | **Enter** startet den Ausbau. Zweimal **F2** drücken. Das Gerüst folgt weiter dem Baufortschritt. |
| `?karte=delta&grafik=blender` | Nach einem Grafikwechsel stehen die Sumpfpflanzen an denselben Stellen. Eine eingesammelte Kiste bleibt verschwunden. |
| `?karte=vulkan&grafik=blender` | Nach dem ersten Befehl erscheinen die Ausbruchswarnungen. Ein Neustart stellt Kisten und Gelände wieder her. |
| `?karte=frostwerk&grafik=classic` | Auf **Blender** umschalten, heranzoomen und Schneefall sowie Übergänge an den Brücken prüfen. |

Die Gefechtsübungen mit `?start=` verwenden Rust Valley. Die Funkprobe funktioniert auf allen vier Karten. Über **K** wechselst du die Karte. Halte bei Fehlern Karte, Grafikmodus, Befehl und beobachtetes Ergebnis fest.

Bei einer Veröffentlichung gehören die aktuelle HTML-Datei, `Liesmich.md`, diese drei Projektdokumente und der vollständige Quellordner samt Blender-Dateien ins ZIP. Prüfe den Build aus dem entpackten Paket. Vermerke Änderungen am Spiel in [CHANGELOG.md](CHANGELOG.md), aktualisiere die Anleitung bei geänderter Bedienung und prüfe die offenen Punkte in [ROADMAP.md](ROADMAP.md).
