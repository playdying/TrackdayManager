# Trackday Manager: Regeln für alle KIs

Dieses Produkt entsteht im SV-Leitstand.

**Lies zuerst `leitstand/AGENTS.md`** und halte dich daran. Diese Datei ergänzt nur, was für dieses Produkt gilt.

## Steckbrief

- **Warum:** Fahrwerks-, Reifen- und Elektronik-Setup sowie Rundenzeiten je Trackday-Session festhalten, damit man sieht,
  welches Setup auf welcher Strecke bei welcher Bedingung am schnellsten war. *(aus dem Code abgeleitet, Begründung aus Phase 0: offen)*
- **Stufe:** 1 (nur für den Eigentümer)
- **Nutzer:** Motorradfahrer auf Trackdays, am Handy an der Strecke, dazu iPad und PC. Genutzt wird es nur vom Eigentümer.
- **Technik:** Mobile-first PWA aus reinem HTML/CSS/JavaScript ohne Framework und Build, globale Skripte mit IIFE-Modulen,
  Daten nur im `localStorage` des Geräts, JSON-Export/Import zur Sicherung, Offline-Cache per Service Worker,
  veröffentlicht über GitHub Pages (Action: Tests → Build → Pages). Details in `CLAUDE.md`. *(Tor 2: frei mit Auflagen am 2026-12-20)*
- **Tests starten:** `npm test` (eingebauter Node-Test-Runner `node:test`, keine npm-Pakete)
- **Testadresse:** http://localhost:3002/TrackdayManager/TrackdayManager.html, fest vergeben (`npm start`)
- **Browser-Prüfung:** ohne Playwright, weil das Produkt bewusst keine npm-Pakete nutzt. Es gilt die Ausnahme aus
  `leitstand/checklisten/definition-of-done.md`. *(vom CEO freigegeben am 2026-12-27)*

## Aktueller Stand

Steht in `STAND.md`. Pakete und Backlog liegen in `plan/`, Freigaben in `entscheidungen/tore/`.

## Besonderheiten dieses Produkts

- Ausführliche Projektregeln, Datenmodell und Bedienkonzept stehen in `CLAUDE.md`.
- Läuft bereits produktiv (App-Version 1.3, Datenmodell `DB_VERSION = 2`); Änderungen am Datenmodell brauchen eine Migration
  mit Test für alte Daten.
- Einziger Branch ist `master`.
- Weitere Besonderheiten: offen
