# Paket 001: Exportdateien sperren

Stand:        offen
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
- Gebaut: 
- Annahmen: 
- Getestet mit: <Befehl und Ergebnis>
- Offen oder nicht geprüft: 

## Prüfung (Prüfer)
Runde 1, JJJJ-MM-TT: fertig | zurück
- <Mangel, Schwere, Begründung, Lösungsvorschlag>
