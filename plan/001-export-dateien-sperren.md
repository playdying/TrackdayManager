# Paket 001: Exportdateien sperren

Nutzen:       Deine Sicherungen landen nicht versehentlich im öffentlichen Repo.
Stand:        fertig
Sprint:       1, Daten sicher halten
Abhängig von: keine
Backlog:      B-016, B-006

## Ziel
Eine Sicherungsdatei im Projektordner kann nicht mehr versehentlich ins öffentliche Repo gelangen, egal wie sie heißt.

## Akzeptanzkriterien
- [x] Du exportierst in der App, speicherst mit dem vorgeschlagenen Namen im Projektordner, und `git status` zeigt die
      Datei nicht an.
- [x] Dasselbe mit eigenem Namen (z. B. `Sicherung.json`): wird auch nicht angezeigt.
- [x] Die alte Datei `trackday-export-2026-05-16 (2).json` liegt nicht mehr im Projektordner, sondern an einem Ort,
      den du bestimmt hast. Gelöscht wird sie nicht.
- [x] Die Sperre steht in `.gitignore` und gilt damit auch in jeder anderen Kopie des Projekts.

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
Runde 1, 2026-12-25: **fertig**
Fazit: Sicherungsdateien direkt im Projektordner nimmt Git nicht mehr auf, egal wie sie heißen.

Sicherungsdateien direkt im Projektordner nimmt Git nicht mehr auf, egal wie sie heißen.

- Kriterien 1, 2 und 4: In einer frischen Kopie des Projekts sechs Sicherungsdateien angelegt (vorgeschlagener Name,
  eigene Namen, alter Name, Name mit „(1)“). `git status` zeigte keine davon, auch `git add .` nahm keine auf.
- Kriterium 3: Die alte Datei liegt im Zielordner, den der CEO genannt hat, und nicht mehr im Projektordner.
  In der Git-Historie kommt sie nicht vor.
- Tests selbst ausgeführt: 128 von 128 grün, im Projekt und in der frischen Kopie. Gegenprobe: Ohne die Sperre und ohne
  die Ausnahmen schlagen die neuen Tests fehl, sie prüfen also das Richtige. Der Build für die Website läuft.
- Nicht geprüft: das Speichern über den Dialog der App. Aus dem Code gelesen: Sie schlägt immer einen Namen mit
  `.json` vor.

Definition of Done:
- [x] Akzeptanzkriterien erfüllt
- [x] Tests grün; Browser-Tests entfallen, keine Änderung an der Oberfläche
- [x] Sicherheits-Grundregeln eingehalten: keine Zugangsdaten, keine neue Bibliothek
- [x] Doku angepasst: Hinweis in `CLAUDE.md`; README entfällt, für Nutzer ändert sich nichts
- [x] Umsetzung festgehalten
- [x] Prüfer hat „fertig“ gegeben, mit frischem Kontext

Mängel:
- Kann, blockiert nicht (B-020): Eine Sicherung in einem Unterordner, z. B. `plan/`, ist nicht gesperrt. Das Paket
  verlangt das nicht. Lösungsvorschlag: `Trackday-*.json` ohne Schrägstrich zusätzlich in `.gitignore` eintragen;
  das deckt den vorgeschlagenen Namen in allen Ordnern ab.
