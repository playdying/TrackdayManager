# Trackday Manager: Regeln für alle KIs

Dieses Produkt entsteht im SV-Leitstand.

**Lies zuerst `leitstand/AGENTS.md`** und halte dich daran. Diese Datei ergänzt nur, was für dieses Produkt gilt.

## Steckbrief

- **Warum:** Fahrwerks-, Reifen- und Elektronik-Setup sowie Rundenzeiten je Trackday-Session festhalten, damit man sieht,
  welches Setup auf welcher Strecke bei welcher Bedingung am schnellsten war. *(aus dem Code abgeleitet, Begründung aus Phase 0: offen)*
- **Stufe:** offen
- **Nutzer:** Motorradfahrer auf Trackdays, am Handy an der Strecke, dazu iPad und PC. *(aus dem Code abgeleitet; ob nur
  der Eigentümer oder auch andere: offen)*
- **Technik:** Mobile-first PWA aus reinem HTML/CSS/JavaScript ohne Framework und Build, globale Skripte mit IIFE-Modulen,
  Daten nur im `localStorage` des Geräts, JSON-Export/Import zur Sicherung, Offline-Cache per Service Worker,
  veröffentlicht über GitHub Pages (Action: Tests → Build → Pages). Details in `CLAUDE.md`. *(Tor 2: frei mit Auflagen am 2026-12-20)*
- **Tests starten:** `npm test` (eingebauter Node-Test-Runner `node:test`, keine npm-Pakete)

## Aktueller Stand

- **Letztes Tor:** Tor 2 frei mit Auflagen am 2026-12-20 (`entscheidungen/tore/`); Tor 1 und Release-Tor offen
- **Neueste Übergabenotiz:** `uebergaben/2026-12-20-planer-sprint-1.md`
- **Backlog:** `plan/backlog.md`

## Besonderheiten dieses Produkts

- Ausführliche Projektregeln, Datenmodell und Bedienkonzept stehen in `CLAUDE.md`.
- Läuft bereits produktiv (App-Version 1.2, Datenmodell `DB_VERSION = 2`); Änderungen am Datenmodell brauchen eine Migration
  mit Test für alte Daten.
- Einziger Branch ist `master`.
- Weitere Besonderheiten: offen
