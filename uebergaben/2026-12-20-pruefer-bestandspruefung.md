Datum:     2026-12-20
Rolle:     Prüfer
KI:        Claude Code (Opus 5.5)
Paket:     keins, Bestandsprüfung des ganzen Codes (noch keine Arbeitspakete)
Stand:     zurück (ein Muss-Befund, B-001)

Was wurde gemacht:
- Ganzen Code gelesen: `js/` (8 Dateien), `tests/`, `scripts/`, `sw.js`, `TrackdayManager.html`, CI in `.github/`.
- Geprüft auf Tests, Lesbarkeit, überflüssigen Code, grobe Sicherheitsfehler, Definition of Done.
- Kein Code geändert. 12 Befunde in `plan/backlog.md` eingetragen (Schwere in eckigen Klammern).
- Da es kein Paket gibt, steht auch der Muss-Befund B-001 im Backlog statt in einer Mängelliste an den Entwickler.

Wie wurde getestet:
- Befehl: `node --test` (auch mit `--experimental-test-coverage`)
- Ergebnis: 125 von 125 Tests grün. Die Tests prüfen sinnvolle Fälle (alte Daten, Migration, Import, Build und Offline-Liste).
- Testskript im Scratch-Ordner (nicht im Repo): Import mit `vehicles` als Objekt stürzt ab (B-002);
  beschädigte Daten werden beim nächsten Speichern überschrieben (B-003).
- Vorschau-Browser mit `npm start`: Session mit HTML in der Bestzeit in den Speicher gelegt; das HTML erscheint in der
  Sessions-Liste als echtes Element (B-001). Testdaten danach gelöscht, Server gestoppt. Keine Konsolenfehler beim Start.
- Kein Playwright-Durchlauf: nicht eingerichtet (B-004).

Definition of Done (auf den Bestand angewendet):
- Akzeptanzkriterien erfüllt: entfällt, es gibt kein Paket mit Kriterien.
- Tests grün: teilweise. Logik- und Build-Tests grün, Oberflächentests mit Playwright fehlen (B-004).
- Sicherheits-Grundregeln: teilweise. Keine Passwörter oder Schlüssel gefunden. Aber ungeschützte Ausgabe (B-001),
  Google Fonts als externe Abhängigkeit ohne Freigabe (B-005), Actions nicht fest versioniert (B-011).
- Doku angepasst: erfüllt für Stufe 1 (README sagt was, wie starten, wie testen). Kleine Lücken in B-012.
- Übergabenotiz geschrieben: ja, diese.
- Prüfer hat "fertig" gegeben: nein, Urteil "zurück" wegen B-001.

Offen und Risiken:
- B-001 ist nur über eine manipulierte Sicherungsdatei ausnutzbar. Solange nur eigene Exporte importiert werden,
  ist das Risiko gering, aber die App ist öffentlich und der Import ist genau dafür gedacht, Dateien von außen zu laden.
- B-003: Datenverlust ist selten, aber die Daten liegen nur auf dem Gerät. Ohne aktuellen Export wären sie weg.
- Stufe des Produkts ist offen (`AGENTS.md`). Die Schwere der Befunde ist für Stufe 1 bewertet.

Nächster Schritt:
- Planer legt dem CEO den Backlog vor. Vorschlag: B-001 und B-008 zusammen als erstes Paket (gemeinsame
  Escape-Funktion mit Test), danach B-002 und B-003 (Import und Speichern absichern), dann B-006 (schnell erledigt).

Neu im Backlog:
- B-001 bis B-012

Fragen an den CEO:
- Sollen Oberflächentests mit Playwright kommen (B-004)? Das wäre das erste npm-Paket im Projekt und widerspricht der
  bisherigen Regel „keine npm-Pakete“. Alternative: Oberflächen nur von Hand im Browser prüfen und die DoD dafür anpassen.
- Die Export-Datei `trackday-export-2026-05-16 (2).json` im Projektordner: darf sie weg oder woanders hin (B-006)?
- Vorschlag für den Leitstand: Die Backlog-Tabelle hat keine Spalte für die Schwere (muss/sollte/kann). Ich habe sie
  in die Beschreibung geschrieben. Eine eigene Spalte wäre für eine spätere Leitstand-Oberfläche besser lesbar.
