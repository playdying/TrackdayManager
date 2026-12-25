@leitstand/AGENTS.md
@AGENTS.md

# Trackday Manager — Projektübersicht für Claude

## Was ist das?
Mobile-first Web-App zur Verwaltung von Motorrad-Trackday-Daten.
Pure HTML/CSS/JS, kein Framework, kein Server.
Datenspeicherung via localStorage. Zielgeräte: iPhone, iPad, Desktop.
Sprache: Deutsch. Design: Dark Theme.

## Hosting & Aufruf
**Live:** https://playdying.github.io/TrackdayManager/TrackdayManager.html
**Lokal:** `npm start` → http://localhost:3000/TrackdayManager/TrackdayManager.html (oder `TrackdayManager.html` per Doppelklick öffnen, dann ohne Service Worker).
**PWA:** Als Homescreen-App installierbar (iOS Safari: Teilen → Zum Home-Bildschirm).
**Git:** Einziger Branch ist `master` — Standard-Branch auf GitHub. Keinen `main` anlegen.

## CI/CD (GitHub Actions)
- `.github/workflows/deploy.yml` läuft bei jedem Push: erst `npm test`, dann — nur auf `master` und nur bei grünen
  Tests — `scripts/build-site.js` und Veröffentlichung auf GitHub Pages (Pages-Quelle: „GitHub Actions“).
  Schlagen Tests fehl, bleibt die alte Version online und GitHub schickt eine E-Mail.
- Online geht nur, was in `sw.js` unter ASSETS steht (plus `sw.js` und eine `index.html`-Weiterleitung).
  Tests, Skripte und Doku werden nicht veröffentlicht.
- Actions sind auf Commit-Kennungen festgesetzt (Version als Kommentar, geprüft von `tests/ci.test.js`).
  `.github/dependabot.yml` schlägt monatlich neue Versionen als Pull Request vor.
- Status prüfen: `gh run list --limit 3` bzw. `gh run view <id> --log-failed`
- Lokale Sperre: `scripts/hooks/pre-commit` bricht Commits bei roten Tests ab. Einmal pro Klon aktivieren:
  `git config core.hooksPath scripts/hooks` (auf diesem PC erledigt). Notfalls `git commit --no-verify`.

## Projektstruktur
```
TrackdayManager.html      ← App-Shell: nur HTML-Gerüst, lädt CSS + JS extern
css/
  app.css                 ← Komplettes Dark-Theme Design-System
js/
  sw-register.js          ← Meldet den Service Worker an (eigene Datei wegen der CSP)
  utils.js                ← Reine Hilfsfunktionen ohne DOM/localStorage (Zeiten, Bestzeit-Eingabe, Bestzeiten je Gruppe, Chart-Gruppen, Kategorien, Filter, Texte, escapeHtml, formatDate)
  data.js                 ← Datenschicht: localStorage, CRUD, Migration, Export/Import
  screen-fahrzeuge.js     ← Motorrad-Verwaltung (CRUD mit Inline-Edit)
  screen-wizard.js        ← Wizard: Motorrad (nur bei mehreren) → Bedingungen → Strecke; Antippen geht direkt weiter
  screen-setup.js         ← Setup-Erfassung (Fahrwerk, Reifen, Elektronik) + Edit-Modus
  screen-zeiten.js        ← Sessions-Übersicht, Charts, Filter, Session löschen/bearbeiten
  export-import.js        ← JSON Export/Import mit Merge/Replace + Dateinamen-Modal
  app.js                  ← Router (App.navigate/back), Bottom-Nav, Zahnrad, Toast, Rückfrage-Sheet, Boot
manifest.json             ← PWA Manifest
sw.js                     ← Service Worker (Offline-Cache; ASSETS = Liste aller Dateien, die online gehen)
icon.svg                  ← App-Icon (Stoppuhr auf Suzuki-Blau, neongelber Streifen, Curb rot/weiß)
icon-180.png / -192 / -512 ← PNG-Versionen ohne runde Ecken (iOS braucht PNG als apple-touch-icon)
package.json              ← Nur Skripte (npm test, npm start, npm run build) — keine Abhängigkeiten
.github/workflows/deploy.yml ← CI/CD: Tests, dann Veröffentlichung auf GitHub Pages
.github/dependabot.yml       ← Monatliche Vorschläge für neue Action-Versionen
tests/
  utils.test.js           ← Tests für js/utils.js
  data.test.js            ← Tests für js/data.js (Speichern, Migration, Import)
  screens.test.js         ← Ansichten mit manipulierten Daten: alles nur Text, 0 bleibt 0
  fixtures/               ← Manipulierte Sicherungsdatei (nur erfundene Daten)
  build.test.js           ← Tests für Build und Offline-Cache (fehlt eine Datei in sw.js ASSETS?)
  ci.test.js              ← Tests für die GitHub-Dateien (Actions festgesetzt, Dependabot-Datei da)
  gitignore.test.js       ← Tests für die Sperre der Sicherungsdateien in .gitignore
  helpers/load-app.js     ← Lädt die Browser-Skripte in eine Node-VM mit simuliertem localStorage
scripts/
  serve.js                ← Lokaler Dev-Server ohne Abhängigkeiten (App unter /TrackdayManager/ wie auf GitHub Pages)
  build-site.js           ← Baut _site/ für GitHub Pages und setzt die Cache-Version
  hooks/pre-commit        ← Lokale Sperre: kein Commit bei roten Tests
CLAUDE.md                 ← Diese Datei
README.md                 ← GitHub Projektbeschreibung
```

## Script-Ladereihenfolge in TrackdayManager.html
Im `<head>` zuerst `js/sw-register.js` (unabhängig von den anderen), am Ende des `<body>`:
1. `js/utils.js`            — muss zuerst geladen sein (parseTime, formatTime u.a. werden von data.js und den Screens genutzt)
2. `js/data.js`             — definiert DB, STRECKEN, CRUD-Funktionen
3. `js/screen-fahrzeuge.js`
4. `js/screen-wizard.js`
5. `js/screen-setup.js`
6. `js/screen-zeiten.js`
7. `js/export-import.js`
8. `js/app.js`              — muss zuletzt geladen sein (referenziert alle anderen Screens)

Neue Dateien, die die App braucht, immer in `sw.js` unter ASSETS eintragen — sonst fehlen sie offline und online
(`tests/build.test.js` schlägt dann fehl). Die Cache-Version **nicht** von Hand ändern, sie wird automatisch gesetzt.

`.gitignore` sperrt jede JSON-Datei direkt im Projektordner, damit keine Sicherung ins öffentliche Repo gerät.
Eine neue JSON-Datei dort, die ins Repo gehört, als Ausnahme eintragen (wie `manifest.json` und `package.json`).

## Content Security Policy
Die Meta-Zeile oben in `TrackdayManager.html` erlaubt Code nur von der eigenen Seite (`tests/csp.test.js`):
- Kein eingebettetes `<script>`, kein `onclick="…"`, keine `javascript:`-Adresse. Ereignisse mit `addEventListener`
  binden. Der Browser blockiert Verstöße ohne Meldung in der App.
- `style="…"` bleibt erlaubt (`'unsafe-inline'` nur bei `style-src`).
- Neue fremde Quellen (Schrift, Bild, Abruf) müssen in die Zeile eingetragen werden. Fremd erlaubt ist nur Google Fonts.

## Tests & Qualität
- **Vor jedem Commit `npm test` ausführen — nur bei grünen Tests committen.**
- Node.js LTS ist installiert (`C:\Program Files\nodejs\`). In einer Shell, die vor der Installation gestartet wurde,
  ist `node` evtl. nicht im PATH → `& "C:\Program Files\nodejs\node.exe" --test`
- Test-Runner: eingebautes `node:test` + `node:assert/strict`, keine npm-Pakete
- Die App-Skripte bleiben reine Browser-Skripte (keine `module.exports`). `tests/helpers/load-app.js` lädt sie per `vm`
  in einen Kontext mit simuliertem `localStorage`. Top-level `const` (z.B. `DB`) über `app.get('DB')` lesen,
  Objekte aus der VM vor `deepEqual` mit `plain()` normalisieren (anderer Realm).
- Neue Rechen-/Logikfunktionen ohne DOM gehören in `js/utils.js` und bekommen Tests in `tests/utils.test.js`
- Änderungen an Datenmodell, Migration oder Import → Test in `tests/data.test.js`, inkl. „alte Daten importieren"
- Lokal im Browser testen: `npm start` → http://localhost:3000/TrackdayManager/TrackdayManager.html
  (Der Vorschau-Browser im Claude-App-Bereich blockiert Service Worker — Fehlermeldung dort ist harmlos)

## Datenmodell (DB_VERSION = 2)
```
vehicles[]  → id, name, year, motor, fahrwerk, bremsen, getriebe, gewicht, umbauten, notizen
sessions[]  → id, vehicleId, datum, uhrzeit, strecke, streckeKm, bedingung,
               temperatur{luft, asphalt},
               gabel{negativfederweg_mm, durchstreckung_mm, federvorspannung, druckstufe_klicks, zugstufe_klicks, oeltyp (Text, alt Zahl), oelstand_mm},
               federbein{negativfederweg_mm, hoehe_mm, messpunkt, federvorspannung, druckstufe_klicks, zugstufe_klicks},
               sekundaer{ritzel, kettenrad, kettenlaenge},
               reifen{vorne{hersteller, modell, compound, druck}, hinten{...}},
               elektronik{tc_stufe, tc_modus},
               gasgriff_rolle,
               bestzeit, notiz
events[]    → nicht mehr aktiv genutzt (Feature entfernt, Daten bleiben in localStorage)
```
Daten liegen unter dem Schlüssel `trackday_v1`. Die Filter der Sessions-Ansicht (Motorrad, Strecke, Bedingung,
iPhone-Ansicht Liste/Graphen) liegen getrennt unter `trackday_filter` (`loadFilterPrefs`/`saveFilterPrefs` in data.js)
und gehören nicht zum Export.

**Beschädigte Daten und Speicherfehler** (data.js): Lässt sich `trackday_v1` nicht lesen, wird der Rohtext unverändert
unter `trackday_v1_defekt` aufgehoben (weitere Fälle `_2`, `_3`, …, nie überschreiben; gehört nicht zum Export) und die
App meldet das beim Start. Ist keine Kopie möglich, wird nicht gespeichert. Schlägt `_saveData()` fehl, setzt es `DB` auf
den gespeicherten Stand zurück, meldet es über `onSaveError()` (Hinweis in app.js) und wirft einen `SaveError`. Deshalb
Bestätigungen erst **nach** dem Speichern anzeigen.

## Navigation & Bedienung (app.js)
- Untere Leiste: Motorräder | + | Sessions (Grid `1fr auto 1fr`, Plus genau mittig).
  Einstellungen nur über das Zahnrad oben rechts (`App.settingsButton()`), Zurück mit `App.back()`
- Wizard und Setup: `body.flow` blendet die untere Leiste aus (Fehltipp würde Eingaben verwerfen)
- `App.toast(text, { highlight })` für Bestätigungen, `App.confirmSheet({...}, onConfirm)` für Rückfragen;
  Datenfehler zeigt app.js als Hinweis, der bestätigt werden muss
- Tippflächen mindestens 44 px, Eingabefelder mindestens 16 px Schrift (sonst zoomt iOS beim Antippen),
  Beschriftungen ohne Versalien, Zeiten mit `font-variant-numeric: tabular-nums`

## iPad und PC (ab 768 px, Media Query am Ende von app.css)
- Handy (< 768 px) bleibt einspaltig, max. 480 px breit. Ab 768 px: `#app` bis 1180 px, untere Leiste bleibt 480 px mittig
- Sessions: `#zeiten-content.zeiten-layout` hat drei Bereiche `.zeiten-best`, `.zeiten-charts`, `.zeiten-list`.
  Handy untereinander; breit als Raster links Bestzeiten + Liste, rechts Graphen (sticky, scrollt eigenständig).
  Ohne Graphen (`:not(.has-charts)`) eine mittige Spalte. Breitenänderung → `ScreenZeiten.redraw()` (Canvas neu zeichnen)
- Setup: `.setup-grid` mit `grid-template-areas` (Bestzeit | Notiz, Gabel | Federbein, Reifen vorne | hinten,
  Sekundär | Elektronik, Gasgriff | Basisdaten); jeder Abschnitt hat eine `sec-*`-Klasse
- Motorräder: `.vehicle-grid` als Kartenraster; Wizard und Einstellungen als 640-px-Spalte in der Mitte

## Screen: Setup (screen-setup.js)
- Bestzeit steht ganz oben (ohne Scrollen eintragbar). Neue Session: Bestzeit und Notiz leer, nicht aus der Vorlage
- Feste Speichern-Leiste unten (`.savebar`, sticky)
- −/+ Tasten (`STEPPERS`) für Klicks, Vorspannung (0,5), Reifendruck (0,05, leer startet bei 2,0), TC-Stufe;
  Rechenlogik in `stepValue()` (utils.js)
- Geänderte Werte gegenüber der Vorlage (letzte Session bzw. bearbeitete Session) werden blau mit „vorher: …“
  markiert (`FIELD_PATHS`, `valueChanged()` in utils.js)
- Zurück mit ungespeicherten Änderungen → Rückfrage „Eingaben verwerfen?“
- Vorlage = neueste Session nach Datum + Uhrzeit (`getLastSessionForVehicle`), nicht nach createdAt
- Nach dem Speichern: Toast, bei neuer Bestzeit gelb; Session wird in der Liste markiert (`ScreenZeiten.highlight`)

## Screen: Wizard (screen-wizard.js)
- Nur ein Motorrad → Schritt 1 entfällt (2 Punkte statt 3), Zurück aus Schritt 2 führt zu Motorräder
- Motorrad bzw. Strecke antippen geht direkt weiter (kein „Weiter“-Button), Strecke öffnet sofort das Setup
- „Zuletzt gefahren“: bis zu 3 Strecken des Motorrads, neueste zuerst, auch eigene Strecken (`recentTracks()` in utils.js)
- Datum in Ortszeit über `localDateString()` (nicht `toISOString()`, das wäre UTC)

## Screen: Sessions (screen-zeiten.js)
- Umbenennung: früher "Zeiten", jetzt "Sessions" (Nav-Label + Screen-Titel)
- **Bestzeiten** sind nur vergleichbar bei gleichem Motorrad + Strecke + Bedingung (`bestTimeKey()` in utils.js).
  „★ Best“ und der Abstand (+x s) in der Liste kommen aus `buildBestTimes()` / `bestTimeDelta()` über alle Sessions.
  Oben: eine Strecke → große Bestzeit (trocken, darunter nass); mehrere → Tabelle je Strecke (`buildBestOverview()`),
  Zeile antippen filtert auf Motorrad + Strecke
- **Filter** werden gemerkt und beim Öffnen mit `resolveFilters()` geprüft; nur ein Motorrad → automatisch gewählt.
  Bedingung (Alle/Trocken/Nass) steht in einer eigenen Zeile der Filter-Bar
- **Chart-Gruppen** (`buildChartGroups()` in utils.js, aufgerufen in `_renderContent`):
  - Motorrad + Strecke gefiltert → genau eine Gruppe (nur diese Strecke, ohne Überschrift)
  - Nur Motorrad gefiltert → automatisch eine Gruppe pro Strecke mit ≥ 2 Sessions,
    jeweils mit Streckenname als Überschrift (alphabetisch sortiert)
  - Kein Motorrad gefiltert → keine Charts (Zeiten verschiedener Motorräder nicht vergleichbar)
- **iPhone: Umschalter „Liste | Graphen“** (`_view`, in den Filtern gemerkt, Standard Liste). CSS blendet den
  anderen Bereich aus; ab 768 px ist beides sichtbar und der Umschalter verschwindet
- **Graphen vergleichen nur eine Bedingung:** je Strecke Umschalter Trocken/Nass (`_groupCond`, `chartConditions()`),
  nur sichtbar bei Filter „Alle“ und wenn beide vorkommen. Trocken zuerst
- Rundenzeit-Graph und Setup-Vergleich einer Strecke teilen die x-Achse (eine Stelle je Session) und die Auswahl:
  Punkt antippen (`nearestIndex()`) markiert die Session in beiden Graphen mit Ring, Details in `.chart-info`
  darunter (`_selected` je Strecke). Bestzeit-Session ist in beiden Graphen gelb. Gemeinsame Zeichenfunktion `_drawLineChart`
- Rundenzeit-Graph: mind. 2 Sessions mit Zeit, sonst Hinweis. Y-Achse runde Zeiten aus `buildTimeAxis()` +
  `formatTimeTick()` (z.B. 1:50 / 2:00 oder 1:51.5)
- **Setup-Vergleich** pro Strecke unter dem Rundenzeit-Graph
  - Pfeile oder Wischen zum Blättern; Tipp auf den Titel öffnet die Auswahlliste aller Werte (Bottom-Sheet)
  - Nur Parameter mit mind. 2 Datenpunkten werden angezeigt
  - Position wird pro Strecke gemerkt (`_setupChartIdxByTrack`), Reset bei Filterwechsel
  - Y-Achse für Zahlen kommt aus `buildNumericAxis()` (utils.js), Kommawerte mit runden Schritten (`niceAxis()`).
    Sind alle Werte gleich, wird der Bereich um den Wert geöffnet (Linie mittig, z.B. 2.1/2.2/2.3 bar)
  - SETUP_PARAMS-Typen:
    - Standard (float): runde Gridlinien (1/2/2,5/5 × 10ⁿ), 2 Nachkommastellen
    - `integer: true`: Gridlinien nur auf ganzen Zahlen
    - `categorical: true` + `categories: [...]`: Text auf Y-Achse, feste Reihenfolge
      (erstes Element oben; Motor Modus: A/B/C, Gasgriff Rolle: 50/RR/45/40/35)

## Eingabe-Validierung (screen-setup.js)
| Feld | step | Typ |
|------|------|-----|
| Druckstufe, Zugstufe (Gabel + Federbein) | 1 | integer |
| Ritzel, Kettenrad, Kettenlänge | 1 | integer |
| TC Stufe | 1 | integer |
| Federvorspannung (Gabel + Federbein) | 0.5 | halbe Umdrehungen |
| Reifen Druck | 0.01 | float |
| Negativfederweg, Durchstreckung, Höhe, Öllevel (mm) | 0.01 | float |
| Temperaturen (Luft, Asphalt) | 0.01 | float |
| Motor Modus (tc_modus) | — | Text (A, B, C, Sport…) |
| Öltyp (gabel.oeltyp) | — | Text (z.B. 5W, Motul 7.5W); alte Sessions haben hier eine Zahl |
| Gasgriff Rolle (gasgriff_rolle) | — | Dropdown: 35, 40, 45, RR, 50 (RR liegt zwischen 45 und 50) |
| Bestzeit | — | `inputmode="numeric"` + Auto-Formatierung in `formatBestzeitInput()` (utils.js): nur Ziffern tippen, von rechts interpretiert (3 = ms, 2 = s, Rest = min), z.B. 204381 → 2:04.381; blur füllt auf volles M:SS.mmm auf |

## Export (plattformübergreifend)
`getExportPayload()` liefert das JSON-Objekt. Die Speicherlogik in `ScreenEinstellungen._doExport()`:
1. **`showSaveFilePicker`** — Desktop Chrome/Edge: echter Speichern-Dialog mit Ordnerauswahl
2. **`navigator.share` mit File** — iOS Safari: Share-Sheet → „In Dateien sichern"
3. **Fallback Download-Link** — alle anderen Browser

Vor dem Export erscheint ein Modal zur Eingabe des Dateinamens (Default: `Trackday-JJJJ-MM-TT` aus `exportFileName()`,
damit sich Sicherungen nicht überschreiben). Nach erfolgreichem Export wird das Datum mit `setLastExport()` gemerkt
(eigener Schlüssel `trackday_last_export`). Die Einstellungen zeigen „Zuletzt vor X Tagen gesichert“ (`backupAgeDays()`),
rot bei „Noch nie“ oder über 30 Tagen. Import mit „Ersetzen“ fragt ein zweites Mal nach (`App.confirmSheet`).

## Service Worker
- Cache-Name in der Quelle ist `trackday-dev` und wird **automatisch** ersetzt: beim Veröffentlichen durch den Commit
  (`trackday-<sha7>`, scripts/build-site.js), lokal von `npm start` durch den jüngsten Änderungszeitpunkt.
  Dadurch kommt jedes Update auf iPhone/iPad an. Nicht von Hand hochzählen.
- Beim Install werden alle Dateien mit `cache: 'reload'` geholt. Sonst landen Kopien aus dem HTTP-Cache im neuen
  Cache (GitHub Pages erlaubt `max-age=600`), und ein Update innerhalb von 10 Minuten bliebe beim alten Stand hängen

## App-Version
- Angezeigt in den Einstellungen, eine Stelle: `APP_VERSION` oben in `js/export-import.js` (aktuell 1.2)
- Unabhängig davon: `DB_VERSION` (Datenmodell, data.js) und Cache-Name in `sw.js`
- Cacht: HTML, CSS, alle JS-Dateien, manifest.json, icon.svg
- Strategie: Cache-first, Fallback auf HTML bei Netzwerkfehler

## Farben & Icon
Farbschema nach der Suzuki-GSX-R-Lackierung des Users (#326). Alle Farben nur als Variablen in `css/app.css` (:root):
- `--accent` Suzuki-Blau #2b9ce8 — Buttons, aktive Navigation/Filter, Graphenlinien (Text auf Blau dunkel, Icons weiß)
- `--highlight` Neongelb #e4f73a — alles rund um Bestzeit (Wert, „★ Best“, bester Punkt im Chart, Badge „trocken“)
- `--secondary` Curb-Rot, `--danger` Warnungen/Löschen, `--rain` Badge „nass“
- Abstand zur Bestzeit (+x s) in der Liste grau (`--text-muted`), nicht rot — langsamer ist kein Fehler
- Bedingung als gezeichnetes Symbol (`App.conditionIcon()`), keine Emojis ☀ 🌧
- Zahlen in der Anzeige mit Komma über `formatDecimal()` (4,555 km, 2,1 bar). Rundenzeiten und Abstände bleiben
  mit Punkt (1:42.870, +1.642 s), wie auf Zeitnahme-Monitoren. Eingabefelder sind unverändert
- Hintergrund Blauschwarz #070b13 (auch `theme_color` in manifest.json und `<meta theme-color>`)
- Zu jeder Farbe gibt es `--*-rgb` für `rgba(var(--accent-rgb), 0.1)`
- Canvas-Charts lesen die Farben zur Laufzeit über `_chartColors()` in screen-zeiten.js — keine festen Hex-Werte im JS
- Icon ändern: `icon.svg` bearbeiten, dann PNGs neu erzeugen (Edge headless mit `rx="0"`-Variante auf 512px rendern,
  180/192 per System.Drawing herunterskalieren — Edge kann keine Fenster < ~500px)

## Wichtige Designentscheidungen
- Alles aus gespeicherten oder importierten Daten (auch IDs und Zahlenfelder) geht durch `escapeHtml()` (utils.js),
  bevor es in `innerHTML` landet; in CSS-Selektoren durch `CSS.escape()`. Keine eigenen Kopien je Screen
- Ob ein Wert eingetragen ist, entscheidet `hasValue()` (0 zählt), nicht die Wahrheitsprüfung
- Alle Felder optional (leerer String = nicht gesetzt)
- Setup-Screen: Felder werden aus der neuesten Session (nach Datum) pro Motorrad vorausgefüllt
- Edit-Modus: `ScreenSetup.startWithSession(session)` lädt bestehende Session zum Bearbeiten
- Filter-Bar: eigener `<div>` außerhalb scroll-content (verhindert overflow-clipping)
- Drag-to-scroll auf Filter-Bar für Desktop-Maus
- Custom Bottom-Sheet Dropdowns statt native `<select>` für Filter
- `toY`: langsamere Zeiten oben, schnellere unten (Linie geht runter = Verbesserung)
- Motor Modus heißt intern `elektronik.tc_modus` (Datenfeld unverändert, nur Label geändert)
- Motorrad-Felder `bremsen.bias` (Bremsbalance) und `getriebe.differential` werden nicht mehr angezeigt oder
  bearbeitet (Auto-Begriffe). Vorhandene Werte bleiben beim Speichern erhalten (`...v.bremsen` in `_saveEdit`)
- Safari (iPhone/iPad) streckt `<input>` im Flex-Layout nicht auf die Höhe der Nachbarn (Chrome schon) →
  in Zeilen mit Buttons (z.B. `.stepper`) feste gleiche `height` setzen. Im Vorschau-Browser fällt das nicht auf
- Listen nach Datum immer mit `compareSessionDateTime()` sortieren, nie mit `new Date()` — alte Sessions ohne Uhrzeit
  ergeben sonst ein ungültiges Datum

## Bekannte Eigenheiten
- `_attachCardEvents()` nur in `render()` aufrufen, NICHT in `_renderList()` (sonst doppelte Listener → Toggle funktioniert nicht)
- Chart-Sort: String-Vergleich `YYYY-MM-DDTHH:MM` statt `new Date()` (robuster)
- `updateSession` macht shallow merge — verschachtelte Objekte (gabel, federbein etc.) werden komplett übergeben
- Google Fonts wird extern geladen — App funktioniert offline, aber mit Fallback-Schrift

## Strecken (STRECKEN-Array in js/data.js)
Assen IDM Kurs, Oschersleben, Mettet, Rijeka, Most, Brünn, Lausitzring, Spa, Zolder, Wuppertal, Hagen, RacelandKart, Vledderveen

## Label-Konventionen
- Druckstufe → "Druckstufe (Klicks Offen)"
- Zugstufe → "Zugstufe (Klicks Offen)"
- Federvorspannung → "Federvorspannung (Umdr. Zu)"
- TC Modus → "Motor Modus" (Label, Datenfeld bleibt `elektronik.tc_modus`)
