# Stand

Eine Seite, wird am Ende jeder Sitzung überschrieben. Ältere Stände zeigt Git. Zum Weitermachen reicht der Satz: **"Lies STAND.md und mach weiter."**

**Stand vom:** 2026-12-25
**Letztes Tor:** Tor 2 (frei mit Auflagen, 2026-12-20)
**Sprint:** 1 „Daten sicher halten“, 4 von 5 Paketen fertig

## Wo wir stehen

Die App läuft live (Version 1.2). Sprint 1 ist seit 2026-12-20 geplant und freigegeben, die Pakete 001 bis 004 sind fertig
und geprüft, 005 ist offen (`plan/sprint-1.md`). Das Produkt ist auf Leitstand v0.4.0 umgestellt; `uebergaben/` ist nur noch Archiv.

## Nächster Schritt

Der Koordinator lässt den Entwickler Paket 005 (Datenverlust verhindern) umsetzen und danach den Prüfer prüfen.

## Für den CEO

- Ausprobieren: In der App exportieren, im Projektordner speichern: `git status` zeigt die Datei nicht an.
  Zu Paket 003: auf der lokalen Testkopie `tests/fixtures/manipulierte-sicherung.json` importieren, alles erscheint nur als Text.
- Entscheiden:
  - Release-Tor: Gibst du das Release frei, die Auflage zu B-001 ist inzwischen erfüllt. (`release/2026-12-20-release-bericht.md`, „empfohlen mit Auflage“)
  - Welche Stufe hat das Produkt? Davon hängt ab, wie streng die nächste Prüfung wird.
  - Tor 1 hat noch keine Freigabe-Notiz.
  - B-017 bis B-019 (Auflagen aus Tor 2, ohne Termin): Paket, später oder verworfen?
  - B-013: Soll der eigene Code eine Lizenz bekommen oder bewusst ohne bleiben?
- Selbst klicken: nichts. Dependabot-Vorschläge (Pull Requests) bei grüner Prüfung mit „Merge pull request“ annehmen.
- Getroffene Annahmen: keine offenen
- Vorschläge für den Leitstand:
  - Backlog-Tabelle um eine Spalte für die Schwere (muss/sollte/kann) ergänzen
  - Festen Ablageort für Release-Berichte festlegen (hier: `release/`)
  - Für Repos ohne npm-Pakete reichen wohl die kostenlosen GitHub-Funktionen statt gitleaks und OSV-Scanner

## Neu im Backlog

- B-001 bis B-019 seit dem 2026-12-20. Für B-001, B-003, B-006, B-008, B-011, B-014, B-015, B-016 gibt es Pakete,
  B-017 bis B-019 sind unentschieden, der Rest steht auf *später*.
- B-020 (2026-12-25, Prüfer): Sicherungen in Unterordnern sind nicht gesperrt.
- B-021 (2026-12-25, Prüfer): Zwei Schutzstellen haben keinen Test.
- B-022 (2026-12-25, Prüfer): Kleine Testlücken rund um die Content Security Policy.

## Offen und Risiken

- Die Import-Lücke B-001 ist seit Paket 003 geschlossen. Falsch aufgebaute Importdateien können die App vermutlich
  noch zum Absturz bringen (B-002, *später*).
- Die Export-Sperre gilt nur für JSON-Dateien direkt im Projektordner, nicht in Unterordnern (B-020).
- Den Speichern-Dialog der App hat beim Prüfen von Paket 001 niemand im Browser bedient.
- Die Content Security Policy (Paket 004) ist auf iPhone, iPad, Safari und Firefox nicht geprüft.
- Oberflächen werden in Sprint 1 von Hand geprüft, Playwright gibt es noch nicht (B-004).
- `weitermachen.txt` und `.claude/launch.json` sind bewusst nicht committet.
