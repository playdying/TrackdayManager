# Paket 003: Import-Lücke schließen

Nutzen:       Eine manipulierte Sicherungsdatei kann in der App nichts anrichten.
Stand:        fertig
Sprint:       1, Daten sicher halten
Abhängig von: keine
Backlog:      B-001, B-008

## Ziel
Was in gespeicherten oder importierten Daten steht, zeigt die App nur als Text an und führt es nie als Code aus.

## Akzeptanzkriterien
- [x] Du importierst auf der lokalen Testkopie die mitgelieferte manipulierte Datei: In Motorräder, Wizard, Setup und
      Sessions erscheint der eingeschleuste Inhalt nur als Text (Zahlenfelder dürfen leer bleiben). Nichts Zusätzliches
      passiert.
- [x] Eigene, normale Daten sehen aus wie vorher.
- [x] Der Wert 0 (z. B. 0 Klicks) wird als 0 angezeigt, nicht als leer.
- [x] Die Schutzfunktion und die Datumsanzeige gibt es nur noch einmal, in `js/utils.js`.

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
Runde 1, 2026-12-25: **fertig**
Fazit: Eine manipulierte Sicherungsdatei kann keinen Code mehr ausführen, ihr Inhalt erscheint nur als Text.

Eine manipulierte Sicherungsdatei kann in der App keinen Code mehr ausführen, ihr Inhalt erscheint nur noch als Text.
Geprüft ist der Commit `4f5fb6c`. Er ist noch nicht gepusht, die Live-Seite hat die Lücke bis dahin weiter.

- Kriterium 1, erfüllt: Die Testdatei im Vorschau-Browser über das Import-Fenster der App eingelesen („Ersetzen“) und
  per Skript durch alle vier Ansichten geklickt, auch Bearbeiten, Speichern, Löschfragen und Filter. Kein
  eingeschleustes Element, nichts ausgeführt, keine Fehler. Gegenprobe: In der Version davor führt dieselbe Datei
  ihren Code aus.
- Kriterium 2, erfüllt: Erfundene normale Daten in alter und neuer Version durch 12 Bildschirmzustände geführt, das
  erzeugte HTML und die Feldinhalte sind überall gleich.
- Kriterium 3, erfüllt: 0 steht in Motorrad-Karte, Session-Details und Setup-Feldern als 0 (im Browser), in der
  Motorrad-Auswahl des Wizards per automatischem Test.
- Kriterium 4, erfüllt: `escapeHtml()` und `formatDate()` gibt es nur in `js/utils.js`. Die Kurzform TT.MM. für die
  Graphen (`_shortDate`) ist eine andere Anzeige und darf bleiben.
- Alle Stellen, die HTML erzeugen, im Code durchgesehen: keine ungeschützte Ausgabe gefunden.
- Annahmen des Entwicklers: beide vernünftig.
- Tests selbst ausgeführt: 145 von 145 grün, der Build läuft. Zehn Schutzstellen in einer Kopie einzeln verfälscht:
  Bei acht schlägt ein Test fehl, bei zwei nicht (siehe Mängel).
- Nicht geprüft: iPhone, iPad und Handybreite, „Zusammenführen“ mit der Testdatei, echte Daten des CEO.

Definition of Done:
- [x] Akzeptanzkriterien erfüllt
- [x] Tests grün; Browser-Tests mit Playwright entfallen, Prüfung im Browser wie in `sprint-1.md` festgelegt
- [x] Sicherheits-Grundregeln eingehalten: keine Zugangsdaten, keine neue Bibliothek
- [x] Doku angepasst: Hinweis in `CLAUDE.md`; README entfällt, für Nutzer ändert sich nichts
- [x] Umsetzung festgehalten
- [x] Prüfer hat „fertig“ gegeben, mit frischem Kontext

Mängel:
- Kann, blockiert nicht (B-021): Zwei Stellen sind geschützt, aber kein Test würde es merken, wenn der Schutz dort
  wieder verschwindet: das Datum der Nass-Bestzeit im Bestzeit-Feld und die Zeile nach „+ Umbau hinzufügen“.
  Lösungsvorschlag: Testdatei um eine Nass-Session mit manipuliertem Datum ergänzen, im Test einen Umbau hinzufügen.
