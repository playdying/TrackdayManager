# Paket 005: Datenverlust verhindern

Nutzen:       Du verlierst nicht unbemerkt Daten.
Stand:        fertig
Sprint:       1, Daten sicher halten
Abhängig von: keine
Backlog:      B-003

## Ziel
Beschädigte Daten und fehlgeschlagenes Speichern werden gemeldet, statt still zu Datenverlust zu führen.

## Akzeptanzkriterien
Auf der lokalen Testkopie (vorher exportieren, falls dort echte Daten liegen):
- [x] In der Konsole (F12) `localStorage.setItem('trackday_v1', '{kaputt')` eingeben und neu laden: Die App startet und
      zeigt einen Hinweis, dass die Daten nicht gelesen werden konnten und aufgehoben wurden.
- [x] Danach ein Motorrad anlegen. `localStorage.getItem('trackday_v1_defekt')` zeigt weiterhin `{kaputt`.
- [x] Eine schon aufgehobene Kopie wird beim nächsten Fehler nicht überschrieben.
- [x] Schlägt das Speichern fehl (z. B. Speicher voll), erscheint eine Meldung, und die App zeigt nicht „gespeichert“.
      Diesen Fall prüft der automatische Test, von Hand lässt er sich schlecht nachstellen.
- [x] Vorhandene und alte Daten laden wie bisher.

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
Runde 1, 2026-12-25: **fertig**
Fazit: Nicht lesbare Daten werden aufgehoben und gemeldet, fehlgeschlagenes Speichern wird angezeigt.

Sind die gespeicherten Daten nicht lesbar, hebt die App sie auf und sagt es. Klappt das Speichern nicht, erscheint ein
Hinweis statt „gespeichert“, und die alten Daten bleiben erhalten. Geprüft ist der Stand `4f90131` (Paket `e6f3c63` plus
„App-Version 1.3“). Er ist noch nicht gepusht, die Live-Seite hat den Schutz bis dahin nicht.

Geprüft in Edge ohne Fenster auf `localhost`, mit erfundenen Daten und Mausklicks per Skript, Handygröße, den
Starthinweis auch in breiter Ansicht:

- Kriterium 1 und 2, erfüllt: Der Hinweis erscheint und bleibt bis „Verstanden“ stehen. Nach dem Anlegen eines Motorrads
  ist die Kopie weiterhin `{kaputt`, der nächste Start ist normal.
- Kriterium 3, erfüllt: Ein zweiter beschädigter Stand kommt unter `trackday_v1_defekt_2`, die erste Kopie bleibt.
- Kriterium 4, erfüllt: Motorrad anlegen mit wirklich vollem Browser-Speicher. Motorrad ändern und löschen, Session
  anlegen, ändern und löschen, Import mit Zusammenführen und Ersetzen mit künstlich blockiertem Speichern. Jedes Mal
  erscheint der Hinweis, keine Erfolgsmeldung, und die Daten bleiben unverändert. In den Formularen für Motorrad und
  Session bleiben die Eingaben stehen.
- Kriterium 5, erfüllt: Daten im alten Format (Version 1) werden umgestellt, heutige Daten bleiben Zeichen für Zeichen
  gleich, beides ohne Hinweis. Auch ein leerer Speicher startet ohne Hinweis.
- Sonderfall, erfüllt: Passt keine Kopie mehr in den Speicher (mit echter Grenze geprüft), sperrt die App das Speichern
  und die beschädigten Daten bleiben unangetastet.
- Annahmen des Entwicklers: vernünftig.
- Version: Die Einstellungen zeigen 1.3, das Datenmodell bleibt bei 2.
- Tests selbst ausgeführt: 167 von 167 grün, der Build läuft. Gegen den Code vor dem Paket schlagen 17 Tests fehl. Elf
  Verfälschungen in einer Kopie: Alle acht in `js/data.js` fallen auf, die drei in den Ansichten nicht (siehe Mängel).
- Nicht geprüft: iPhone, iPad, Safari und Firefox, die Live-Seite, echte Daten des CEO.

Definition of Done:
- [x] Akzeptanzkriterien erfüllt
- [x] Tests grün; Browser-Tests mit Playwright entfallen, Prüfung im Browser wie in `sprint-1.md` festgelegt
- [x] Sicherheits-Grundregeln eingehalten: keine Zugangsdaten, keine neue Bibliothek
- [x] Doku angepasst: `CLAUDE.md`. README nicht nötig, der Hinweis erklärt sich selbst
- [x] Umsetzung festgehalten
- [x] Prüfer hat „fertig“ gegeben, mit frischem Kontext

Mängel, keiner blockiert:
- Sollte (B-024): An die aufgehobene Kopie kommt man in der App nicht heran, auf dem iPhone also praktisch gar nicht. Sie
  belegt außerdem dauerhaft Speicher. Der Rat „Schaffe Speicherplatz“ führt in die Irre: Der Browser gibt jeder Seite nur
  ein festes Kontingent (in Edge rund 5 Millionen Zeichen), Platz auf dem Gerät freizuräumen hilft nicht.
  Lösungsvorschlag: in den Einstellungen die Kopie als Datei sichern und danach löschen können, Hinweistext anpassen.
- Kann (B-025): Kein Test merkt es, wenn die Hinweise in `js/app.js` nicht mehr angezeigt werden oder eine Ansicht schon
  vor dem Speichern „angelegt“ meldet. Lösungsvorschlag: beides in `tests/screens.test.js` prüfen.
- Kann (B-026): Steht in einer sonst lesbaren Liste ein leerer Eintrag (`null`), bleibt die Ansicht Motorräder leer und
  es erscheint kein Hinweis. Die Daten bleiben dabei erhalten. Lösungsvorschlag: solche Einträge beim Laden als
  beschädigt behandeln, zusammen mit B-002.
