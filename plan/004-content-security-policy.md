# Paket 004: Content Security Policy

Stand:        offen
Sprint:       1, Daten sicher halten
Abhängig von: 003
Backlog:      B-015

## Ziel
Der Browser führt nur noch Code aus, der von der App selbst kommt, auch wenn an einer Stelle der Schutz aus Paket 003
fehlen sollte.

## Akzeptanzkriterien
- [ ] Die App sieht aus und bedient sich wie vorher, auch die Schrift und die Graphen.
- [ ] Sie startet weiterhin offline (auf der Live-Seite oder lokal in Chrome/Edge: Netz trennen, neu laden).
- [ ] In der Browser-Konsole (F12) erscheint beim normalen Bedienen keine Meldung „Content Security Policy“.
- [ ] Gegenprobe auf der Testkopie: Diese Zeile in die Konsole einfügen. Der Titel des Tabs bleibt „Trackday Manager“,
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
Runde 1, JJJJ-MM-TT: fertig | zurück
- <Mangel, Schwere, Begründung, Lösungsvorschlag>
