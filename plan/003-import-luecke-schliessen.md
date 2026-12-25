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
- Gebaut: `escapeHtml()`, `formatDate()` und `hasValue()` in `js/utils.js`, die eigenen Kopien in den Ansichten sind
  entfernt. Alle HTML-Ausgaben der vier Ansichten maskiert (auch IDs, Zahlenfelder, Bedingung). CSS-Selektoren mit IDs
  nutzen `CSS.escape()`. 0 wird angezeigt (Baujahr, Hubraum, Leistung, Details, Textfelder im Setup). Manipulierte
  Testdatei `tests/fixtures/manipulierte-sicherung.json`, Test `tests/screens.test.js`, Hinweis in `CLAUDE.md`.
- Annahmen: Ein Datum, das nicht die Form JJJJ-MM-TT hat, wird unverändert als Text gezeigt. Bei Ritzel oder
  Kettenrad 0 stehen nur die beiden Werte da, ohne Verhältnis.
- Getestet mit: `node --test`, 145 von 145 grün (die neuen Tests waren vor dem Umbau rot). Im Vorschau-Browser unter
  `http://127.0.0.1:3000` die Testdatei über die Import-Funktion geladen (per Skript ausgelöst) und Motorräder, Wizard,
  Setup und Sessions durchgeklickt: kein eingeschleustes Element, nichts ausgeführt, keine Fehler. Danach die
  Testdaten dort gelöscht. Normale Beispieldaten ergeben in 18 HTML-Ausgaben exakt dasselbe wie vor dem Umbau.
- Offen oder nicht geprüft: Kriterium 1 und 2 noch nicht von Hand durch den CEO, nicht auf iPhone oder iPad. Falsch
  aufgebaute Dateien (z. B. Zahl statt Text bei Bestzeit oder Strecke) können die Sessions-Ansicht weiter zum Absturz
  bringen, das gehört zu B-002.

## Prüfung (Prüfer)
Runde 1, JJJJ-MM-TT: fertig | zurück
- <Mangel, Schwere, Begründung, Lösungsvorschlag>
