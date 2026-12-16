# Scrap Wars 0.30

Ein deutschsprachiges 3D-Echtzeitstrategiespiel für einen Spieler. Erobere Fahnen mit deinem Robotertrupp, übernimm verlassene Fahrzeuge und bring die Fabriken im Tal unter deine Kontrolle.

## Sofort spielen

1. [Scrap-Wars.html herunterladen](https://raw.githubusercontent.com/shogimoto/ScrapWars/main/Scrap-Wars.html) und lokal speichern.
2. Die Datei in einem aktuellen Desktop-Browser mit WebGL 2 öffnen. Alle Karten, Modelle, Stimmen und Schriften sind eingebettet. Nach dem Download läuft das Spiel offline.
3. Mit **F4** die vierteilige Einsteigerkampagne starten oder mit **N** eine Zufallsschlacht erstellen. Linksklick wählt Einheiten aus, Rechtsklick gibt Befehle. Der erste Befehl startet die Uhr.

**Neu in 0.30** · Ein Roboter zu Fuß erobert die Flagge sofort, sobald er den inneren Kreis betritt. Solange dort beide Teams vertreten sind, bleibt die Flagge umkämpft. Über **Esc → Sofortige Flaggeneinnahme** kannst du für beide Teams auf die bisherige Eroberungszeit umschalten.

![Kartengenerator mit Vorschau einer Wüstenkarte](Scrap-Wars-Kartengenerator.jpg)

| Taste | Funktion |
| --- | --- |
| **N** | Zufallsschlacht mit Kartenvorschau und Kartencode |
| **K** | Karte wählen |
| **F4** | Einsteigerkampagne |
| **F2** | Zwischen klassischer Grafik und Blender-Modellen wechseln |
| **G** | Gesamtkarte öffnen und schließen |
| **F8** | Speichern, laden und Spielstände als Dateien übertragen |
| **Esc** | Pause und Einstellungen |

Für eine große Dschungelkarte mit zwei Brücken gib im Generator `Z1-DG2-482915` ein. Mit demselben Kartencode kannst du das Gelände erneut spielen. Um eine laufende Partie auf einen anderen Rechner mitzunehmen, exportiere den Spielstand über **F8**.

## Aus dem Quellcode bauen

Benötigt werden Node.js ab Version 22 und npm. Im Stammverzeichnis des Projekts ausführen.

```sh
cd src
npm ci
node build.mjs
```

Der Build erzeugt `output/Scrap-Wars.html` im Projektordner. Die mitgelieferte Version im Stammverzeichnis bleibt erhalten. Die vier [Blender-Projekte](src/blender/) und ihre exportierten Modelldaten sind enthalten. Blender brauchst du nur zum Bearbeiten und erneuten Exportieren der Modelle.

## Tests

Nach der Installation im Verzeichnis `src/` in einer POSIX-Shell ausführen.

```sh
for test_file in ./*-test.mjs
do
  node "$test_file" || exit 1
done
```

## Weitere Informationen

- [Spielanleitung und Steuerung](Liesmich.md)
- [Entwicklung, Tests und Blender-Export](AGENTS.md)
- [Versionsgeschichte](CHANGELOG.md)
- [Roadmap](ROADMAP.md)
