# Paket 002: GitHub-Überwachung einschalten und Actions festsetzen

Stand:        offen
Sprint:       1, Daten sicher halten
Abhängig von: keine
Backlog:      B-014, B-011

## Ziel
GitHub meldet Geheimnisse und bekannte Lücken von selbst, und die Veröffentlichung nutzt nur fest benannte Versionen
fremder Bausteine.

## Akzeptanzkriterien
- [ ] In den Repo-Einstellungen auf GitHub unter „Code security“ (oder „Advanced Security“) sind Secret Scanning,
      Push Protection und Dependabot-Warnungen eingeschaltet. **Diesen Schritt klickst du selbst**, der Entwickler
      liefert die Anleitung.
- [ ] In `.github/workflows/deploy.yml` steht hinter jeder Action eine lange Commit-Kennung (mit der Versionsnummer als
      Kommentar) statt `@v7`.
- [ ] Es gibt `.github/dependabot.yml`, die neue Versionen der Actions vorschlägt.
- [ ] Nach dem Push ist der Lauf unter „Actions“ grün und die App online erreichbar.

## Betroffene Bausteine
- `.github/workflows/deploy.yml`
- `.github/dependabot.yml` (neu)
- Repo-Einstellungen auf GitHub

Ergänzung zu B-014 („kein Code nötig“): Für fest gesetzte Actions schickt GitHub keine Dependabot-Warnungen. Deshalb
gehört die Datei `dependabot.yml` dazu, sie hält die Kennungen aktuell.

Laufender Aufwand: Dependabot legt ab dann ab und zu einen Änderungsvorschlag (Pull Request) an, den du annehmen musst.

## Nötige Tests
- automatisch: `npm test` bleibt grün, der GitHub-Lauf nach dem Push ist grün.
- im Browser mit Playwright: entfällt, keine Änderung an der Oberfläche.

## Umsetzung (Entwickler)
- Gebaut: 
- Annahmen: 
- Getestet mit: <Befehl und Ergebnis>
- Offen oder nicht geprüft: 

## Prüfung (Prüfer)
Runde 1, JJJJ-MM-TT: fertig | zurück
- <Mangel, Schwere, Begründung, Lösungsvorschlag>
