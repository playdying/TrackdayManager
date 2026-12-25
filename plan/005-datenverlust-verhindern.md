# Paket 005: Datenverlust verhindern

Stand:        offen
Sprint:       1, Daten sicher halten
Abhängig von: keine
Backlog:      B-003

## Ziel
Beschädigte Daten und fehlgeschlagenes Speichern werden gemeldet, statt still zu Datenverlust zu führen.

## Akzeptanzkriterien
Auf der lokalen Testkopie (vorher exportieren, falls dort echte Daten liegen):
- [ ] In der Konsole (F12) `localStorage.setItem('trackday_v1', '{kaputt')` eingeben und neu laden: Die App startet und
      zeigt einen Hinweis, dass die Daten nicht gelesen werden konnten und aufgehoben wurden.
- [ ] Danach ein Motorrad anlegen. `localStorage.getItem('trackday_v1_defekt')` zeigt weiterhin `{kaputt`.
- [ ] Eine schon aufgehobene Kopie wird beim nächsten Fehler nicht überschrieben.
- [ ] Schlägt das Speichern fehl (z. B. Speicher voll), erscheint eine Meldung, und die App zeigt nicht „gespeichert“.
      Diesen Fall prüft der automatische Test, von Hand lässt er sich schlecht nachstellen.
- [ ] Vorhandene und alte Daten laden wie bisher.

## Betroffene Bausteine
- `js/data.js` (`_loadData`, `_saveData`)
- `js/app.js` (Hinweis beim Start, Meldung)
- ggf. die Screens, die nach dem Speichern eine Bestätigung zeigen
- `CLAUDE.md`: neuen Schlüssel im Datenmodell nennen

Kein neues Datenmodell: `DB_VERSION` bleibt 2, es kommt nur ein Schlüssel für die aufgehobene Kopie dazu.

## Nötige Tests
- automatisch: in `tests/data.test.js` beschädigte Daten (Kopie bleibt erhalten, auch nach dem Speichern und bei einem
  zweiten Fehler), voller Speicher, und „alte Daten laden“.
- im Browser mit Playwright: entfällt in Sprint 1 (siehe [sprint-1.md](sprint-1.md)). Stattdessen die Kriterien oben
  von Hand.

## Umsetzung (Entwickler)
- Gebaut: In `js/data.js` wird ein nicht lesbarer Stand (kein JSON oder falscher Aufbau) unter `trackday_v1_defekt`
  aufgehoben. Schlägt das Speichern fehl, geht `DB` auf den gespeicherten Stand zurück und es wird ein `SaveError`
  geworfen, dadurch erscheint keine Bestätigung und offene Eingaben bleiben stehen. `js/app.js` zeigt beide Fälle als
  Hinweis mit „Verstanden“. Die Screens sind unverändert. Tests in `tests/data.test.js`, Doku in `CLAUDE.md`.
- Annahmen:
  - Ein weiterer, anderer beschädigter Stand kommt unter `trackday_v1_defekt_2`, `_3`, … (im Paket war nur ein
    Schlüssel genannt, so geht aber auch der zweite Stand nicht verloren).
  - Lässt sich keine Kopie anlegen, speichert die App nichts, bis wieder Platz ist.
  - Kann nur der Filter oder das Sicherungsdatum nicht gespeichert werden, läuft die App ohne Meldung weiter.
- Getestet mit: `node --test`, 167 von 167 grün (die 17 neuen Tests waren vor dem Umbau rot). Im Vorschau-Browser auf
  `localhost` mit leerem Speicher: `{kaputt` setzen und neu laden (Hinweis erscheint), Motorrad anlegen (Kopie bleibt
  `{kaputt`), Speichern zum Scheitern gebracht (Hinweis erscheint, Eingabefenster bleibt offen, kein zweites Motorrad).
- Offen oder nicht geprüft: nicht auf iPhone, iPad, Safari oder Firefox, nicht mit wirklich vollem Speicher. Im Browser
  nur das Anlegen eines Motorrads mit Speicherfehler durchgespielt, die anderen Aktionen nur im automatischen Test.
  Die Kriterien noch nicht von Hand durch den CEO.

## Prüfung (Prüfer)
Runde 1, JJJJ-MM-TT: fertig | zurück
- <Mangel, Schwere, Begründung, Lösungsvorschlag>
