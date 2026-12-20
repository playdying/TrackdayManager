Datum:     2026-12-20
Rolle:     Planer
KI:        Claude Code (Sonnet 5.5)
Paket:     001 bis 005, Sprint 1 „Daten sicher halten“
Stand:     fertig

Was wurde gemacht:
- Backlog dem CEO vorgelegt. Entscheidungen in `plan/backlog.md` eingetragen: B-001, B-003, B-006, B-008, B-011,
  B-014, B-015, B-016 als Pakete, alle anderen *später*, nichts verworfen.
- Fünf Pakete und `plan/sprint-1.md` (Sprintziel, Reihenfolge) angelegt.
- CEO hat entschieden: In Sprint 1 Prüfung der Oberfläche von Hand statt Playwright.
- Nichts umgesetzt. Committet und auf Wunsch des CEO gepusht, zusammen mit den Notizen von Prüfer und Sicherheit und
  Recht und dem Release-Bericht.

Wie wurde getestet:
- Befehl: `npm test` (vor dem Commit)
- Ergebnis: siehe Commit; die lokale Sperre lässt nur grüne Stände durch. Kein Code geändert.

Offen und Risiken:
- Tor 2 ist seit 2026-12-20 frei mit Auflagen B-017 bis B-019, ohne Termin (`entscheidungen/tore/2026-12-20-tor-2.md`), nach dem Schneiden der Pakete.
  Tor 1 hat keine Freigabe-Notiz.
- Release-Tor (Bericht vom 2026-12-20) und Stufe des Produkts sind weiter offen.
- Mit dem Push ist die Beschreibung der Lücke B-001 öffentlich, die Lücke ist noch nicht behoben. Bis Paket 003 nur
  eigene Sicherungen importieren.
- B-010 und B-011 stehen im Backlog auf *niedrig*, obwohl sicherheitsrelevante Einträge *hoch* sein sollen.
- `weitermachen.txt` und `.claude/launch.json` sind bewusst nicht committet.

Nächster Schritt:
- Entwickler setzt Paket 001 um, danach Prüfer in eigener Sitzung.

Neu im Backlog:
- B-017, B-018, B-019 (Auflagen aus Tor 2, Entscheidung CEO noch offen)

Fragen an den CEO:
- Wohin soll die alte Exportdatei (Paket 001)?
