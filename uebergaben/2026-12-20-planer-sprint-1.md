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
- **Tor 2 hat keine Freigabe-Notiz** (`entscheidungen/tore/` ist leer). Die Pakete sind auf Anweisung des CEO
  geschnitten; die Notiz sollte vor Paket 001 nachgeholt werden.
- Release-Tor (Bericht vom 2026-12-20) und Stufe des Produkts sind weiter offen.
- Mit dem Push ist die Beschreibung der Lücke B-001 öffentlich, die Lücke ist noch nicht behoben. Bis Paket 003 nur
  eigene Sicherungen importieren.
- B-010 und B-011 stehen im Backlog auf *niedrig*, obwohl sicherheitsrelevante Einträge *hoch* sein sollen.
- `AGENTS.md`, Abschnitt „Aktueller Stand“, ist veraltet (nennt noch keine Übergabenotiz).
- `weitermachen.txt` und `.claude/launch.json` sind bewusst nicht committet.

Nächster Schritt:
- CEO gibt Tor 2 frei (kurze Notiz reicht in Stufe 1).
- Entwickler setzt Paket 001 um, danach Prüfer in eigener Sitzung.

Neu im Backlog:
- nichts

Fragen an den CEO:
- Gibst du Tor 2 für die bestehende Architektur frei?
- Wohin soll die alte Exportdatei (Paket 001)?
