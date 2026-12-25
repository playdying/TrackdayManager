# Paket 003: Import-Lücke schließen

Stand:        offen
Sprint:       1, Daten sicher halten
Abhängig von: keine
Backlog:      B-001, B-008

## Ziel
Was in gespeicherten oder importierten Daten steht, zeigt die App nur als Text an und führt es nie als Code aus.

## Akzeptanzkriterien
- [ ] Du importierst auf der lokalen Testkopie die mitgelieferte manipulierte Datei: In Motorräder, Wizard, Setup und
      Sessions erscheint der eingeschleuste Inhalt nur als Text (Zahlenfelder dürfen leer bleiben). Nichts Zusätzliches
      passiert.
- [ ] Eigene, normale Daten sehen aus wie vorher.
- [ ] Der Wert 0 (z. B. 0 Klicks) wird als 0 angezeigt, nicht als leer.
- [ ] Die Schutzfunktion und die Datumsanzeige gibt es nur noch einmal, in `js/utils.js`.

## Betroffene Bausteine
- `js/utils.js`: eine gemeinsame Escape-Funktion und `_formatDate`
- `js/screen-zeiten.js` (Sessions-Liste: `id`, `bestzeit`, `uhrzeit`, `bedingung`, `datum`)
- `js/screen-wizard.js` (Baujahr, Hubraum, Leistung, `id`)
- `js/screen-setup.js` (Zahlenfelder aus der Vorlage)
- `js/screen-fahrzeuge.js` (`id`)
- `tests/fixtures/` (manipulierte Testdatei, nur erfundene Daten)

Die genannten Stellen stammen aus der Bestandsprüfung. Der Entwickler prüft **alle** HTML-Ausgaben, nicht nur diese.

Nicht Teil des Pakets: Das Abweisen falsch aufgebauter Importdateien (B-002, *später*).

## Nötige Tests
- automatisch: Tests für die Escape-Funktion in `tests/utils.test.js` (Sonderzeichen, 0, leer, fehlender Wert) und für
  die Datumsanzeige.
- im Browser mit Playwright: entfällt in Sprint 1 (siehe [sprint-1.md](sprint-1.md)). Stattdessen von Hand: die
  manipulierte Datei importieren und alle vier Ansichten durchklicken.

## Umsetzung (Entwickler)
- Gebaut: 
- Annahmen: 
- Getestet mit: <Befehl und Ergebnis>
- Offen oder nicht geprüft: 

## Prüfung (Prüfer)
Runde 1, JJJJ-MM-TT: fertig | zurück
- <Mangel, Schwere, Begründung, Lösungsvorschlag>
