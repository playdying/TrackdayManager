# Paket 004: Content Security Policy

Nutzen:       Die App ist auch dann geschützt, wenn an einer Stelle der Schutz fehlt.
Stand:        fertig
Sprint:       1, Daten sicher halten
Abhängig von: 003
Backlog:      B-015

## Ziel
Der Browser führt nur noch Code aus, der von der App selbst kommt, auch wenn an einer Stelle der Schutz aus Paket 003
fehlen sollte.

## Akzeptanzkriterien
- [x] Die App sieht aus und bedient sich wie vorher, auch die Schrift und die Graphen.
- [x] Sie startet weiterhin offline (auf der Live-Seite oder lokal in Chrome/Edge: Netz trennen, neu laden).
- [x] In der Browser-Konsole (F12) erscheint beim normalen Bedienen keine Meldung „Content Security Policy“.
- [x] Gegenprobe auf der Testkopie: Diese Zeile in die Konsole einfügen. Der Titel des Tabs bleibt „Trackday Manager“,
      und die Konsole meldet, dass etwas blockiert wurde.
      `document.body.insertAdjacentHTML('beforeend', '<img src=x onerror="document.title=1">')`

## Betroffene Bausteine
- `TrackdayManager.html`: CSP als Meta-Zeile. Das eingebettete Skript (Anmeldung des Service Workers) wandert in eine
  eigene Datei unter `js/`.
- `sw.js`: die neue Datei in ASSETS eintragen
- `CLAUDE.md`: Projektstruktur und Ladereihenfolge ergänzen

Hinweise für den Entwickler:
- Fest eingetragene `style="…"` im Code müssen erlaubt bleiben, sonst bricht das Aussehen (Aufräumen wäre B-009).
- Google Fonts muss erlaubt bleiben, solange B-005 nicht umgesetzt ist.
- Die Gegenprobe oben einmal selbst ausführen, bevor das Paket in die Prüfung geht.

## Nötige Tests
- automatisch: Die HTML enthält die CSP, erlaubt Skripte nur von der eigenen Seite und hat kein eingebettetes Skript.
- im Browser mit Playwright: entfällt in Sprint 1 (siehe [sprint-1.md](sprint-1.md)). Stattdessen die Kriterien oben
  von Hand.

## Umsetzung (Entwickler)
- Gebaut: CSP als Meta-Zeile in `TrackdayManager.html`. Die Anmeldung des Service Workers liegt in
  `js/sw-register.js` (in `sw.js` ASSETS eingetragen). Test `tests/csp.test.js`, Doku in `CLAUDE.md` und `README.md`.
- Annahmen: Außer dem Verlangten sind auch alle übrigen Quellen auf die eigene Seite beschränkt (`default-src 'self'`,
  keine `object`, kein `base`, keine Formularziele). Bilder zusätzlich als `data:` (Pfeil-Symbol in `app.css`). Der Test
  prüft auch, dass kein Screen `onclick="…"` erzeugt, weil der Browser das jetzt still blockiert.
- Getestet mit: `node --test`, 150 von 150 grün (vier der fünf neuen Tests waren vor dem Umbau rot). Dazu von Hand
  geschriebene Skripte in Edge ohne Fenster auf `localhost` mit erfundenen Daten, Handy- und breite Ansicht:
  - Gegenprobe: vorher wurde der Titel zu „1“, jetzt bleibt er „Trackday Manager“ und die Konsole meldet die Blockade.
  - Neue Session, Bearbeiten, Verwerfen, Löschen, Filter, Graphen antippen und blättern, Export, Import: keine
    CSP-Meldung, keine Fehler.
  - Offline (Server beendet, Netz aus, neu geladen): App startet aus dem Cache.
  - Schriften Barlow und Barlow Condensed werden geladen. Bildschirmfotos vorher und nachher sind gleich, bis auf die
    Uhrzeit im Wizard und 4 kaum sichtbar abweichende Pixel in einem Bild.
  - Start per Doppelklick (`file://`): App und Aussehen laden, keine CSP-Meldung. Die Meldungen zu Manifest und
    Service Worker gab es dort schon vorher.
- Offen oder nicht geprüft: nicht auf iPhone, iPad oder in Safari und Firefox. Die Kriterien noch nicht von Hand durch
  den CEO. Die Speichern-Dialoge des Systems beim Export (Ordnerauswahl, Teilen-Menü) nicht geöffnet, nur der
  Download-Weg.

## Prüfung (Prüfer)
Runde 1, 2026-12-25: **fertig**
Fazit: Der Browser führt nur noch Code der App aus, Aussehen und Bedienung sind gleich geblieben.

Der Browser führt in der App nur noch Code von der eigenen Seite aus. Aussehen und Bedienung sind gleich geblieben.
Geprüft ist der Commit `29c9715`. Er ist noch nicht gepusht, die Live-Seite hat den Schutz bis dahin nicht.

Geprüft in Edge ohne Fenster auf `localhost`, mit erfundenen Daten und Mausklicks per Skript, Version davor gegen neue:

- Kriterium 1, erfüllt: Import (Ersetzen und Zusammenführen), Motorrad bearbeiten, neue Session, Filter, Graphen,
  Setup-Vergleich, Bearbeiten, Verwerfen, Löschen und Export in Handy- und breiter Ansicht. Die Bildschirmfotos sind
  gleich, bis auf 36 kaum sichtbar abweichende Pixel am Gabel-Symbol in einem Bild. Die Schriften werden geladen.
- Kriterium 2, erfüllt: Startet nach beendetem Server und getrenntem Netz aus dem Offline-Speicher, frisch installiert
  und nach einem Update von der alten Version. Beim Update kommt die neue Version beim zweiten Laden, die Daten bleiben.
- Kriterium 3, erfüllt: beim Bedienen keine CSP-Meldung und kein Fehler, auch nicht mit der manipulierten Sicherung
  aus Paket 003.
- Kriterium 4, erfüllt: Vorher wird der Titel zu „1“, jetzt bleibt er „Trackday Manager“ und die Konsole meldet die
  Blockade. Auch ein eingebettetes Skript, ein Skript von fremder Adresse und ein `javascript:`-Link werden blockiert.
- Annahmen des Entwicklers: vernünftig. Die zusätzlichen Beschränkungen stören nichts.
- Tests selbst ausgeführt: 150 von 150 grün, der Build läuft und enthält die neue Datei. Neun Verfälschungen in einer
  Kopie: Bei sieben schlägt ein Test fehl, bei zwei nicht (siehe Mängel).
- Nicht geprüft: iPhone, iPad, Safari und Firefox, die Live-Seite, die Speichern-Dialoge des Systems (Ordnerauswahl,
  Teilen-Menü; im Prüfskript abgeschaltet, nur der Download-Weg lief), echte Daten des CEO.

Definition of Done:
- [x] Akzeptanzkriterien erfüllt
- [x] Tests grün; Browser-Tests mit Playwright entfallen, Prüfung im Browser wie in `sprint-1.md` festgelegt
- [x] Sicherheits-Grundregeln eingehalten: keine Zugangsdaten, keine neue Bibliothek
- [x] Doku angepasst: `CLAUDE.md` und `README.md`
- [x] Umsetzung festgehalten
- [x] Prüfer hat „fertig“ gegeben, mit frischem Kontext

Mängel:
- Kann, blockiert nicht (B-022): Kein Test merkt es, wenn `js/sw-register.js` nicht mehr in der HTML geladen wird (neue
  Geräte könnten die App dann nicht offline starten) oder wenn `data:` bei den Bildern fehlt (der Pfeil in Auswahlfeldern
  verschwände). Außerdem fehlt `csp.test.js` in der Dateiübersicht in `CLAUDE.md`. Lösungsvorschlag: zwei Prüfungen in
  `tests/csp.test.js` und eine Zeile in `CLAUDE.md` ergänzen.
