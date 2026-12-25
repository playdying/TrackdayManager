# Stand

Eine Seite, wird am Ende jeder Sitzung überschrieben. Ältere Stände zeigt Git. Zum Weitermachen reicht der Satz: **"Lies STAND.md und mach weiter."**

**Stand vom:** 2026-12-25
**Letztes Tor:** Tor 2 (frei mit Auflagen, 2026-12-20)
**Sprint:** 1 „Daten sicher halten“, 5 von 5 Paketen fertig

## Wo wir stehen

Sprint 1 ist fertig: Alle Pakete 001 bis 005 sind gebaut, geprüft und live (`plan/sprint-1.md`). Die App hat jetzt
Version 1.3. Das Produkt läuft auf Leitstand v0.4.0; `uebergaben/` ist nur noch Archiv.

## Nächster Schritt

Der CEO probiert das Ergebnis am Gerät aus, danach legt der Planer ihm den Backlog für Sprint 2 vor.

## Für den CEO

- Ausprobieren:
  - iPhone oder iPad: App zweimal öffnen, in den Einstellungen steht 1.3. Schrift, Graphen und Export nach iCloud Drive wie vorher?
  - Lokale Testkopie: `tests/fixtures/manipulierte-sicherung.json` importieren, alles erscheint nur als Text.
  - Lokale Testkopie: beschädigte Daten werden gemeldet (Schritte in `plan/005-datenverlust-verhindern.md`).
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

- B-020 bis B-022 (Prüfer): kleine Lücken bei Export-Sperre und Tests.
- B-023 (Entwickler): Daten aus einer neueren App-Version könnten von einer älteren zurückgeschrieben werden.
- B-024 (Prüfer, *sollte*): Aufgehobene beschädigte Daten lassen sich in der App nicht herunterholen, am iPhone praktisch gar nicht.
- B-025, B-026 (Prüfer): Testlücke bei den Hinweisen; ein leerer Eintrag lässt die Ansicht Motorräder leer.

## Offen und Risiken

- Nichts aus Sprint 1 ist auf iPhone, iPad, Safari oder Firefox geprüft.
- Falsch aufgebaute Importdateien können die App vermutlich noch zum Absturz bringen (B-002).
- Die Export-Sperre gilt nur für JSON-Dateien direkt im Projektordner (B-020).
- Oberflächen haben keine automatischen Browser-Tests (B-004).
- `weitermachen.txt` und `.claude/launch.json` sind bewusst nicht committet.
