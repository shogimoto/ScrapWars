# Scrap Wars · Roadmap ab 0.30

**Stand der Planung** · Version 0.30 ist spielbar. Die folgenden Punkte sind Vorschläge in empfohlener Reihenfolge. Für die nächste Version sind Umfang und Termin noch offen.

## Ausgangslage

Das Spiel läuft offline als einzelne HTML-Datei. Die vier festen Gefechtskarten, die generierten Zufallsschlachten und die vier Missionen der Einsteigerkampagne lassen sich klassisch und mit Blender-Modellen spielen. Die sofortige Flaggeneinnahme ist voreingestellt. Im Pausenmenü lässt sich die bisherige Eroberungszeit aktivieren. Die 26 mitgelieferten Testdateien prüfen unter anderem Spielregeln, Kartendaten und exportierte Geometrie. Der Generator kombiniert drei Landschaften, drei Größen und drei Flussvarianten. Kartencodes erlauben Wiederholungen und den Austausch von Schlachtfeldern. Jede Mission beginnt mit einem vertonten Dialog, zwei animierten 3D-Porträts und Untertiteln. Die Funkprobe zeigt die drei animierten Porträts und die dazugehörigen Gesten. Die Partie bleibt beim Grafikwechsel erhalten. Seit 0.26 lassen sich Partien über **F8** auf allen vier Karten speichern und fortsetzen. Drei automatische Sicherungen ergänzen die drei manuellen Speicherplätze. Der Dateiexport ermöglicht den Wechsel zwischen Browsern.

Die bisherige Entwicklung steht in [CHANGELOG.md](CHANGELOG.md). [AGENTS.md](AGENTS.md) beschreibt Quellcode, Build und Tests.

## 1 · Grafikwechsel im Browser automatisch prüfen

**Empfohlener nächster Schritt.** Die Prüfung der Modelldaten erkennt, ob ein Bauteil im Export enthalten ist. Ob es beim Spielen im richtigen Moment erscheint, zeigt sich im Browser. Die für 0.24 bis 0.30 durchgeführten Browserprüfungen könnten als wiederholbare Tests mit dem Quellcode ausgeliefert werden.

Zuerst die Übung **Werke** abdecken. Während eines laufenden Ausbaus zweimal **F2** drücken und prüfen, ob der Ausbau weiterläuft. Anschließend die übrigen Karten aufnehmen.

| Szene | Woran der Test Erfolg erkennt |
| --- | --- |
| Einsteigerkampagne · Rostfurt | Die Kiste bleibt bei F2 sichtbar, bis ein Roboter sie einsammelt. Nach einem Spielstandwechsel stimmt der angezeigte Schritt. |
| Spielstände · alle Karten | Einen Spielstand laden, die Grafik wechseln und den laufenden Auftrag beenden. Vor dem Fortsetzen bleibt die Uhr stehen. |
| Zufallsschlacht · Dschungel | Auf `Z1-DG2-482915` bleiben Fahnen, Brücken, Bäume und Wege beim Grafikwechsel an Ort und Stelle. |
| Kampagne · Rostfurt | Nach dem Laden während der Reparatur erscheint direkt die Ladepause. Über das Pausenmenü lässt sich das Briefing ohne Zeitverlust wiederholen. |
| Funkprobe · alle Karten | Nach **F2** bleibt der aktuelle Sprecher sichtbar. **V** wechselt zum nächsten Robotertyp. |
| Rust Valley · Werke | Nach dem Wechsel bleibt die Fabrik ausgewählt. Der Ausbau endet mit der richtigen Sternzahl. |
| Frostwerk · Brücke | Eine zerstörte Brücke bleibt nach dem Wechsel zerstört und lässt sich anschließend reparieren. |
| Smaragddelta · Nachschub | Eine geleerte Kiste bleibt verschwunden. Nach Rückkehr zur Blender-Ansicht stimmt der Rucksack mit dem Vorrat überein. |
| Feuerschlund · Ausbruch | Während des Grafikwechsels läuft die Warnung weiter. Ein Neustart entfernt die laufenden Effekte. |

**Abgeschlossen, wenn** die Tests aus einem entpackten Paket gegen die neu gebaute HTML-Datei laufen, Fehler mit Karte und Grafikmodus melden und das Spiel selbst weiterhin offline funktioniert.

## 2 · Automatische Entscheidungen verständlicher machen

Ein Roboter kann auf dem Weg zum Ziel eine Flagge holen, ein Fahrzeug übernehmen oder einem Kameraden helfen. Die vorhandenen Symbole zeigen Teile dieses Ablaufs. Eine kurze Statuszeile für die ausgewählte Einheit könnte zusätzlich den nächsten Schritt nennen.

- Erste Umsetzung am Beispiel eines Piloten mit reserviertem Fahrzeug. Mögliche Texte sind „Holt die Flagge“, „Kehrt zum Flitzer zurück“ und „Fährt zum nächsten Wegpunkt“.
- Die Anzeige liest den bestehenden Auftrag aus der Simulation. Nach einem neuen Befehl, einem Abbruch oder dem Verlust des Fahrzeugs muss sie sofort zum tatsächlichen Zustand passen.
- Zum Prüfen eine Fahrt mit zwei Wegpunkten anlegen, unterwegs eine Flagge einnehmen lassen und den Ablauf einmal mit **X** unterbrechen. Die Anzeige soll in beiden Grafikmodi stimmen und die Wegpunkte unverändert lassen.

**Offene Entscheidung** · Reicht die Anzeige im Auswahlfenster oder soll es zusätzlich einen Hinweis direkt über der Einheit geben?

## Planung fortschreiben

Wenn ein Vorschlag ausgewählt wird, seinen Umfang und die beobachtbaren Erfolgskriterien festhalten. Nach Auslieferung das Ergebnis unter der tatsächlichen Versionsnummer in [CHANGELOG.md](CHANGELOG.md) dokumentieren. Verschobene Teilaufgaben bleiben hier offen.
