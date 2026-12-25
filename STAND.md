# Stand

Eine Seite, wird am Ende jeder Sitzung überschrieben. Ältere Stände zeigt Git. Zum Weitermachen reicht der Satz: **"Lies STAND.md und mach weiter."**

**Stand vom:** 2026-12-25
**Letztes Tor:** Tor 2 (frei mit Auflagen, 2026-12-20)
**Sprint:** 1 „Daten sicher halten“, 1 von 5 Paketen fertig

## Wo wir stehen

Die App läuft live (Version 1.2). Sprint 1 ist seit 2026-12-20 geplant und freigegeben, Paket 001 ist fertig und geprüft,
002 wartet auf die GitHub-Schalter,
003 bis 005 sind offen (`plan/sprint-1.md`). Das Produkt ist auf Leitstand v0.4.0 umgestellt; `uebergaben/` ist nur noch Archiv.

## Nächster Schritt

Der CEO schaltet die GitHub-Überwachung ein, danach prüft der Prüfer Paket 002 ein zweites Mal.

## Für den CEO

- Ausprobieren: In der App exportieren, im Projektordner speichern: `git status` zeigt die Datei nicht an.
- Entscheiden:
  - Release-Tor: Gibst du das Release frei, mit der Auflage zu B-001? (`release/2026-12-20-release-bericht.md`, „empfohlen mit Auflage“)
  - Welche Stufe hat das Produkt? Davon hängt ab, wie streng die nächste Prüfung wird.
  - Tor 1 hat noch keine Freigabe-Notiz.
  - B-017 bis B-019 (Auflagen aus Tor 2, ohne Termin): Paket, später oder verworfen?
  - B-013: Soll der eigene Code eine Lizenz bekommen oder bewusst ohne bleiben?
- Selbst klicken: Secret Scanning, Push Protection und Dependabot-Warnungen einschalten (Anleitung in
  `plan/002-github-ueberwachung.md` unter „Umsetzung“).
- Getroffene Annahmen: keine offenen
- Vorschläge für den Leitstand:
  - Backlog-Tabelle um eine Spalte für die Schwere (muss/sollte/kann) ergänzen
  - Festen Ablageort für Release-Berichte festlegen (hier: `release/`)
  - Für Repos ohne npm-Pakete reichen wohl die kostenlosen GitHub-Funktionen statt gitleaks und OSV-Scanner

## Neu im Backlog

- B-001 bis B-019 seit dem 2026-12-20. Für B-001, B-003, B-006, B-008, B-011, B-014, B-015, B-016 gibt es Pakete,
  B-017 bis B-019 sind unentschieden, der Rest steht auf *später*.
- B-020 (2026-12-25, Prüfer): Sicherungen in Unterordnern sind nicht gesperrt.

## Offen und Risiken

- Die Import-Lücke B-001 ist öffentlich beschrieben und noch nicht behoben. Bis Paket 003 nur eigene Sicherungen importieren.
- Die Export-Sperre gilt nur für JSON-Dateien direkt im Projektordner, nicht in Unterordnern (B-020).
- Den Speichern-Dialog der App hat beim Prüfen von Paket 001 niemand im Browser bedient.
- Oberflächen werden in Sprint 1 von Hand geprüft, Playwright gibt es noch nicht (B-004).
- `weitermachen.txt` und `.claude/launch.json` sind bewusst nicht committet.
