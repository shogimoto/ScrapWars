# Scrap Wars · Versionsgeschichte

**Aktueller Stand 0.30** · Die Einträge fassen die Änderungen der jeweiligen Spielversion zusammen. Die früheste erhaltene Versionsanleitung gehört zu 0.2. Die aktuelle Bedienung steht in `Liesmich.md`, weitere Ideen in [ROADMAP.md](ROADMAP.md).

## 0.30 · Sofortige Flaggeneinnahme

- Im Pausenmenü (**Esc** oder **P**) ist **Sofortige Flaggeneinnahme** standardmäßig an. Der Schalter gilt für beide Teams auf allen Karten und lässt sich während einer Partie ändern.
- Ein Roboter zu Fuß übernimmt die Flagge beim Betreten des inneren Kreises. Solange beide Teams im Kreis stehen, bleibt der Besitz unverändert. Piloten müssen erst aussteigen und kehren nach der Einnahme zum Fahrzeug zurück.
- Mit **Aus** braucht ein einzelner Roboter wie bisher 4,5 Sekunden. Mehrere Roboter erobern schneller.
- Der Browser merkt sich die Auswahl für neue Partien. Spielstände speichern die Regel der jeweiligen Partie. Ältere Spielstände behalten ihre Eroberungszeit und den bisherigen Fortschritt.

## 0.29 · Zufallsschlacht mit Kartengenerator

- **N** öffnet die Zufallsschlacht. Wähle Wüste, Schnee oder Dschungel, drei Kartengrößen und eine Karte ohne Fluss oder mit zwei oder drei Brücken.
- Der Generator verteilt Hauptquartiere, Sektoren, Fabriken, Spezialgebäude, Nachschub, Fahrzeuge, Geschütze und Deckung. Die zweite Seite erhält die gleichen Startbedingungen. Eine Vorschau zeigt den Verlauf der Wege und die Standorte der Fahnen.
- **Neu würfeln** erzeugt eine weitere Karte. Mit dem kopierbaren Kartencode kannst du das Gelände erneut spielen oder weitergeben. Die KI-Stärke lässt sich separat wählen.
- Beide Grafikmodi, Neustart, manuelle Speicherplätze, automatische Sicherungen und Dateiexport unterstützen die generierten Karten. Spielstände der bisherigen Karten behalten ihr Format.

## 0.28 · Missionsbriefings

- Jede der vier Missionen beginnt mit einem eigenen gesprochenen Dialog. Bolt, Zip und Brutus teilen sich 20 neue deutsche Sprechzeilen. Die Stimmen sind offline im Spiel enthalten.
- Zwei animierte 3D-Porträts zeigen beide Gesprächspartner gleichzeitig. Die Stimme bewegt die Leuchtanzeige am Mund. Der andere Roboter schüttelt den Kopf, nickt oder grinst. Untertitel, Karte und Auftrag bleiben sichtbar.
- **Leertaste** pausiert den Dialog, **R** beginnt ihn erneut und **M** schaltet ihn stumm. **Esc** führt direkt aufs Spielfeld. Über das Pausenmenü lässt sich das Briefing später wiederholen.
- Die Spieluhr bleibt während des Briefings stehen. Beim Laden geht es direkt mit dem gespeicherten Lernschritt weiter. Die vier freien Karten behalten ihren bisherigen Einstieg.

## 0.27 · Einsteigerkampagne im Rust Valley

- **F4** öffnet die Kampagne mit vier neuen Karten. Staubnest beginnt mit einem einzelnen Bolt. Schrottkurve führt Zip und den Flitzer ein. In Rostfurt lernt der Trupp von Brutus, eine Brücke zu reparieren. Kupferpass endet mit einem Gefecht um das Hauptquartier.
- Die Karten wachsen von 68 × 48 auf 208 × 146 Meter. Jede hat ein eigenes Wegenetz, eine eigene Startaufstellung und eine Vorschau aus den Kartendaten.
- Die Anleitung folgt deinen Aktionen. Ein gelber Pfeil markiert das Ziel, die benötigte Schaltfläche leuchtet auf. Mit **Z** springst du zum Ziel.
- Nach dem Sieg kannst du direkt in die nächste Mission wechseln. Die Übersicht markiert geschaffte Missionen. **F8** und automatische Sicherungen erhalten den Lernschritt. Die Spielstände der freien Karten aus 0.26 bleiben lesbar.
- Die Kampagne nutzt beide Grafikmodi. Die vier freien Karten, die bisherigen Übungen und die vier Blender-Projekte bleiben erhalten.

## 0.26 · Spielstände und automatische Sicherungen

- **F8**, das Diskettensymbol oder **Esc → Spielstände** öffnen die Übersicht. Jeder belegte Platz zeigt Karte, Spielzeit, Speicherdatum, KI-Stufe und eigene Sektoren. Vor dem Ersetzen eines manuellen Spielstands fragt das Spiel nach.
- Drei manuelle Plätze und drei getrennte automatische Sicherungen stehen im Browser bereit. Die Automatik sichert alle 60 Spielsekunden und beim Verlassen einer laufenden Partie. Sie ist abschaltbar.
- **Als Datei sichern** exportiert die aktuelle Partie als JSON. **Datei laden** funktioniert auch in einem anderen Browser. Die Prüfung von Formatversion, Prüfsumme und Spielzustand erfolgt vor dem Laden.
- Das Spiel wechselt bei Bedarf auf die gespeicherte Karte und bleibt bis **Fortsetzen** pausiert. Auch angefangene Ausbauten, reservierte Fahrzeuge, Folgeaufträge, beschädigtes Gelände und laufende Vulkanausbrüche werden übernommen.
- Die Simulation speichert den Zustand ihres eigenen Zufallsgenerators. Ein neuer Test vergleicht den weiteren Spielverlauf auf allen vier Karten mit einem ununterbrochenen Durchlauf.

## 0.25 · Dynamische Funkporträts und Gesten

- Bolt, Zip und Brutus haben eigene animierte 3D-Porträts. Die Stimme bewegt die Leuchtanzeige am Visier, den Kopf und die Antenne. Die Mimik reagiert unter anderem auf Gefahr, eine Eroberung und den Dialog mit einem Kameraden.
- **F1 → Funk** öffnet vor dem ersten Auftrag die Funkprobe. Mit **V** lassen sich die Stimmen und Gesten nacheinander ausprobieren. Bei besetzten Fahrzeugen und Geschützen melden sich die tatsächlichen Piloten.
- Bei einer Gebäudeauswahl erscheint die laufende Übertragung in einem eigenen Fenster. Stummschalten erhält Untertitel und Mimik. Die Zeitlupe lässt die Sprachgeschwindigkeit unverändert.
- Neu produzierte Roboter strecken sich, greifen nach Nachschub und jubeln nach einer Eroberung. Diese Gesten funktionieren für beide Teams und in beiden Grafikmodi.
- Die drei Porträts werden direkt im Browser animiert. Die vier Blender-Projekte und die 89 deutschen Sprachclips aus 0.24 bleiben erhalten.

## 0.24 · Blender-Modelle und Depot

### Neu

- Alle vier Blender-Projekte enthalten die dritte Szene **03 Depot**. Dort lassen sich die neuen Bauteile getrennt von der Startaufstellung bearbeiten.
- Insgesamt kamen **37 verschiedene Modelle und Bauteilvarianten** hinzu. 28 davon nutzen alle Karten. Frostwerk ergänzt eine Schneeflocke, das Smaragddelta fünf Pflanzenmodelle und Feuerschlund drei Modelle für Vulkaneffekte.
- Fabriken zeigen ihre Stufe mit einer von fünf Sterntafeln. Beim Ausbau bewegen sich Plattform und Schweißkopf am Gerüst. Die Höhe der Plattform folgt dem Fortschritt.
- Nachschubkisten und Granaten haben eigene Modelle. Am Rucksack eines Roboters lässt sich ablesen, ob er noch eine, zwei oder drei Granaten trägt.
- Ein zerstörtes Hauptquartier hinterlässt eine Ruine mit Trümmern und einem zerbrochenen Stern.
- Im Smaragddelta stehen 1.117 Pflanzen an den für beide Grafikmodi festgelegten Positionen. Hinzu kommen eigene Formen für Schnee, Lava, Asche, Funken, Staub, Splitter und weitere Effekte.

### Darstellung und Korrekturen

- Anfangs unbesetzte Fahrzeuge haben im Blender-Modus geschlossene Luken.
- Der gelbe Ring um eine Kiste liegt auch bei Software-Rendering auf dem Boden. Beim Fabrikausbau verdeckt das Gebäude die dahinterliegende Schiene.
- Beim Wechsel mit **F2** übernehmen die Modelle den aktuellen Zustand von Ausbau, Vorräten, Ruinen und laufenden Effekten. Die Spielregeln bleiben unverändert.

### Projektdateien

`blender/details.py` erzeugt die Depotmodelle. `details.js` verbindet sie mit der laufenden Partie. `blender-test.mjs` prüft die erweiterten Exporte. Das Projektpaket enthält jetzt auch [AGENTS.md](AGENTS.md), [ROADMAP.md](ROADMAP.md) und diese Versionsgeschichte.

## 0.23 · Pisten und Fahrspuren

Prozedurale Texturen folgen dem Verlauf der Wege. Sand und Kies, aufgeschobener Schnee, feuchte Lehmpisten und glühende Basaltränder unterscheiden die vier Karten. Die Spuren sind Teil der Fahrbahn. Bewegungstempo und Wegfindung blieben unverändert.

## 0.22 · Fabrikstufen und Spezialgebäude

Fünf Ausbaustufen schalten Einheiten und Startvorräte frei und beschleunigen die Produktion. Eine Eroberung erhält fertige Stufen. Werkstätten reparieren Fahrzeuge, Radarstationen erweitern die Übersicht auf Mini- und Gesamtkarte. Die Übung **Werke** führt die Funktionen zusammen.

## 0.21 · Feuerschlund und Nachschub

Die vierte Karte bringt zwei Lavaflüsse, vier Vulkane und angekündigte Ausbrüche. Auf allen Karten stehen je zehn einmalig nutzbare Granatenkisten. Roboter sammeln Vorräte selbstständig ein und behalten sie beim Ein- und Aussteigen.

## 0.20 · Smaragddelta

Die Dschungelkarte ergänzt Sümpfe, zerstörbare Palmen und Kapokbäume. Stehende Bäume versperren den Weg und bieten Deckung. Nach dem Fällen sind die Stümpfe befahrbar. Vier Brücken verbinden die Ufer mit dem Gebiet in der Mitte.

## 0.19 · Frostwerk und Kartenauswahl

Frostwerk erweitert das Spiel um eine Schneelandschaft mit drei Brücken. Über **K** lässt sich zwischen Frostwerk und Rust Valley wählen. Beide Karten haben eigene Blender-Projekte.

## 0.18 · Fuhrpark und stationäre Geschütze

Blitz, Flicker und Komet erweitern den Fuhrpark. Wächter und Bollwerk sind stationäre Stellungen, die Roboter besetzen können. Flicker übernimmt mobile Reparaturen. Die Übung **Fuhrpark** stellt die neuen Rollen vor.

## 0.17 · Geschosse und Explosionen

Die Simulation berechnet Flugbahnen, Kollisionen und Druckwellen. Veränderungen am Gelände während des Fluges wirken sich auf den Aufprall aus. Die Übung **Physik** und die Zeitlupe mit **F3** machen den Ablauf sichtbar.

## 0.16 · Hervorschauen und Zurückziehen

Roboter schauen vorsichtig um eine freie Kante, prüfen die Sicht und ducken sich anschließend wieder. Geht das Ziel verloren oder wird die Lücke besetzt, brechen sie das Manöver ab.

## 0.15 · Deckung und Ablösung

Roboter suchen unter Beschuss Schutz hinter Felsen und Barrikaden. Kameraden geben Deckung und können einander ablösen. Eigene Befehle unterbrechen die Deckungssuche.

## 0.14 · Truppverhalten

Roboter und besetzte Fahrzeuge reagieren selbstständig auf Gegner in der Nähe. Gemeinsame Befehle bilden Trupps. Die Einheiten stimmen Marschtempo, Zielwahl und Unterstützung aufeinander ab.

## 0.13 · Zerstörbares Gelände

Felsen und einzelne Barrikadenteile können einstürzen und Durchgänge freigeben. Fahrzeuge räumen kleine Hindernisse aus dem Weg. Der Untergrund beeinflusst Reisezeit und Wegwahl.

## 0.12 · Fahrzeugton

Ein physikalisches Audiomodell erzeugt Motor-, Rad- und Kettengeräusche ohne Oszillatoren oder abgespielte Motoraufnahmen. Die Einstellung **Nur Fahrzeuge** macht den Antrieb separat hörbar.

## 0.11 · Optionale Blender-Grafik

Rust Valley erhält ein bearbeitbares Blender-Projekt. **F2** wechselt während der Partie zwischen klassischer Darstellung und Blender-Modellen.

## 0.10 · Federung

Fahrzeugaufbauten bewegen sich beim Anfahren, Bremsen, Lenken und nach Treffern. Flitzer, Walze und Koloss federn unterschiedlich nach.

## 0.9 · Automatische Fahrzeugübernahme

Das Spiel entscheidet bei direkten Treffern automatisch, ob Fahrer oder Fahrzeug betroffen sind. Der separate Befehl über **T** entfiel. Beide Teams können frei gewordene Fahrzeuge mit dem vorhandenen Schaden übernehmen.

## 0.8 · Fahrer und Fahrzeug getrennt

Fahrer erhielten eigene Lebenspunkte. Fiel der Fahrer aus, konnte das Fahrzeug erhalten bleiben und neu besetzt werden. Der damalige Spezialbefehl wurde in 0.9 abgelöst.

## 0.7 · Piloten erobern Flaggen

Piloten parken in der Nähe einer Flagge, steigen aus und kehren nach der Eroberung zum reservierten Fahrzeug zurück. Anschließend setzen sie ihre Fahrt fort.

## 0.6 · Automatisch einsteigen

Freie Roboter übernehmen nahe unbesetzte Fahrzeuge und können ihren bisherigen Weg darin fortsetzen. Die Auswahl folgt dem Piloten.

## 0.5 · Automatisch Flaggen erobern

Ein freier Roboter kann beim Vorbeimarsch eine nahe Flagge erobern und anschließend zum ursprünglichen Ziel zurückkehren.

## 0.4 · Mehr Platz in Rust Valley

Rust Valley wuchs auf 240 × 168 Spieleinheiten. Größere Abstände, Zoom zum Mauszeiger und die Gesamtkarte über **G** erleichtern die Übersicht.

## 0.3 · Pausenanimationen

Untätige Roboter setzen sich hin, trinken Motoröl, necken einander und spielen mit einem Zahnrad Fußball. **B** zeigt die Animationen vor dem ersten Befehl in Nahansicht.

## 0.2 · Stimmen und Luken

Die frühe Offline-Version dokumentiert das Gefecht in Rust Valley mit Sektoren, Fabriken und zwei Hauptquartieren. Bolt, Zip und Brutus kommentieren das Geschehen auf Deutsch. Piloten schauen aus den Luken und reagieren auf **V**.
