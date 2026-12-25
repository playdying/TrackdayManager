# Sprint 1: Daten sicher halten

Freigegeben vom CEO am 2026-12-20.

## Sprintziel

Am Ende des Sprints kannst du eine absichtlich manipulierte Sicherungsdatei importieren, und sie erscheint nur als
harmloser Text. Beschädigte Daten werden gemeldet und aufgehoben statt überschrieben. Deine Sicherungsdateien können
nicht versehentlich im öffentlichen Repo landen, und GitHub meldet Geheimnisse und bekannte Lücken von selbst.

## Pakete in Reihenfolge

| Nr. | Paket | Aus dem Backlog | Abhängig von | Stand |
|---|---|---|---|---|
| 001 | [Exportdateien sperren](001-export-dateien-sperren.md) | B-016, B-006 | keine | fertig |
| 002 | [GitHub-Überwachung](002-github-ueberwachung.md) | B-014, B-011 | keine | in Prüfung |
| 003 | [Import-Lücke schließen](003-import-luecke-schliessen.md) | B-001, B-008 | keine | offen |
| 004 | [Content Security Policy](004-content-security-policy.md) | B-015 | 003 | offen |
| 005 | [Datenverlust verhindern](005-datenverlust-verhindern.md) | B-003 | keine | offen |

Alle anderen Backlog-Einträge stehen auf *später*. Verworfen wurde nichts.

## Prüfung der Oberfläche in diesem Sprint

Die Definition of Done verlangt bei Oberflächen Browser-Tests mit Playwright. Die gibt es noch nicht (B-004, *später*).
**Für Sprint 1 entschieden:** Der Punkt wird mit „entfällt, Prüfung von Hand im Browser“ markiert. Die automatischen
Tests (`npm test`) bleiben Pflicht. Die Definition of Done selbst ändert sich nicht.

## Testen ohne Risiko für echte Daten

Manipulierte oder kaputte Testdaten nur auf der lokalen Testkopie verwenden (`npm start`,
http://localhost:3000/TrackdayManager/TrackdayManager.html), nie auf der Live-Seite. Beide haben getrennte
Datenspeicher. Hast du lokal echte Daten, vorher dort exportieren.
