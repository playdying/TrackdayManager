# Stand

Eine Seite, wird am Ende jeder Sitzung überschrieben. Ältere Stände zeigt Git. Zum Weitermachen reicht der Satz: **"Lies STAND.md und mach weiter."**

**Stand vom:** 2026-12-25
**Letztes Tor:** Release-Tor (frei für Version 1.3, 2026-12-25)
**Sprint:** keiner. Sprint 1 „Daten sicher halten“ ist fertig, 5 von 5 Paketen.

## Wo wir stehen

**Pausiert, bis der CEO eigene Wünsche hat.** Kein Sprint 2. Version 1.3 ist live, freigegeben und auf dem iPhone
getestet. Stufe 1, nur für den CEO. Das Produkt läuft auf Leitstand v0.4.0; `uebergaben/` ist nur noch Archiv.

## Nächster Schritt

Nichts, bis der CEO einen Wunsch äußert. Dann legt der Planer ihn zusammen mit dem Backlog vor.

## Für den CEO

- Ausprobieren: nichts offen
- Entscheiden: nichts offen. Tor 1 entfällt (Bestandsprojekt), eigener Code bleibt bewusst ohne Lizenz.
- Selbst klicken: nur wenn Dependabot einen Vorschlag anlegt. Ist die Prüfung grün: „Merge pull request“. Das
  veröffentlicht die App neu.
- Getroffene Annahmen: keine offenen
- Vorschläge für den Leitstand:
  - Backlog-Tabelle um eine Spalte für die Schwere (muss/sollte/kann) ergänzen
  - Festen Ablageort für Release-Berichte festlegen (hier: `release/`)
  - Für Repos ohne npm-Pakete reichen wohl die kostenlosen GitHub-Funktionen statt gitleaks und OSV-Scanner

## Neu im Backlog

- Nichts Neues. Alle offenen Einträge stehen auf *später*, B-017 bis B-019 erst ab Stufe 2.

## Offen und Risiken

- Beschädigte Daten hebt die App auf, man kommt aber in der App nicht an die Kopie heran (B-024). Regelmäßig
  exportieren bleibt die eigentliche Sicherung.
- Falsch aufgebaute Importdateien können die App vermutlich zum Absturz bringen (B-002).
- Auf iPad und Firefox ist Version 1.3 nicht geprüft.
