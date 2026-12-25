# Paket 001: Exportdateien sperren

Stand:        in Prüfung
Sprint:       1, Daten sicher halten
Abhängig von: keine
Backlog:      B-016, B-006

## Ziel
Eine Sicherungsdatei im Projektordner kann nicht mehr versehentlich ins öffentliche Repo gelangen, egal wie sie heißt.

## Akzeptanzkriterien
- [ ] Du exportierst in der App, speicherst mit dem vorgeschlagenen Namen im Projektordner, und `git status` zeigt die
      Datei nicht an.
- [ ] Dasselbe mit eigenem Namen (z. B. `Sicherung.json`): wird auch nicht angezeigt.
- [ ] Die alte Datei `trackday-export-2026-05-16 (2).json` liegt nicht mehr im Projektordner, sondern an einem Ort,
      den du bestimmt hast. Gelöscht wird sie nicht.
- [ ] Die Sperre steht in `.gitignore` und gilt damit auch in jeder anderen Kopie des Projekts.

## Betroffene Bausteine
- `.gitignore`: jede JSON-Datei direkt im Projektordner sperren, außer `manifest.json` und `package.json`
  (`/*.json`, `!/manifest.json`, `!/package.json`)
- Die alte Exportdatei: Der Entwickler fragt nach dem Zielort, bevor er sie verschiebt.

Zu beachten: Braucht die App später eine neue JSON-Datei direkt im Projektordner, muss sie als Ausnahme in
`.gitignore` eingetragen werden.

## Nötige Tests
- automatisch: `npm test` bleibt grün. `git check-ignore` trifft `Trackday-2026-12-20.json` und `Sicherung.json`,
  aber nicht `manifest.json` und `package.json`.
- im Browser mit Playwright: entfällt, keine Änderung an der Oberfläche.

## Umsetzung (Entwickler)
- Gebaut: Sperre in `.gitignore` (`/*.json`, `!/manifest.json`, `!/package.json`), Test `tests/gitignore.test.js`,
  Hinweis in `CLAUDE.md`. Die alte Exportdatei hat der CEO bereits aus dem Projektordner verschieben lassen
  (Kopie geprüft); das wurde hier nicht erneut ausgeführt.
- Annahmen: „Im Projektordner speichern“ meint den Ordner selbst, nicht seine Unterordner. Nur die dortigen
  JSON-Dateien sind gesperrt, so wie unter „Betroffene Bausteine“ beschrieben.
- Getestet mit: `npm test`, 128 von 128 grün (zwei der neuen Tests waren vor der Änderung an `.gitignore` rot).
  Zusätzlich leere Dateien `Sicherung.json` und `Trackday-2026-12-25.json` im Projektordner angelegt:
  `git status` zeigte sie nicht an; danach wieder entfernt.
- Offen oder nicht geprüft: Nicht über den Speichern-Dialog der App im Browser exportiert; die App hängt `.json`
  selbst an den Namen. Eine Sicherung in einem Unterordner (z. B. `plan/`) wäre nicht gesperrt.

## Prüfung (Prüfer)
Runde 1, JJJJ-MM-TT: fertig | zurück
- <Mangel, Schwere, Begründung, Lösungsvorschlag>
