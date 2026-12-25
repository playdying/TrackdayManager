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
- Gebaut: Alle fünf Actions in `deploy.yml` auf Commit-Kennungen festgesetzt (checkout v7.0.1, setup-node v7.2.0,
  configure-pages v6.0.0, upload-pages-artifact v5.0.1, deploy-pages v5.0.1), `.github/dependabot.yml` angelegt,
  Test `tests/ci.test.js`, Hinweis in `CLAUDE.md`. Die Repo-Einstellungen wurden nicht verändert.
- Annahmen: Festgesetzt ist genau der Stand, auf den `@v7` usw. am 2026-12-25 zeigte (kein Versionssprung).
  Dependabot sucht monatlich, damit selten Arbeit anfällt.
- Getestet mit: `node --test`, 130 von 130 grün (die zwei neuen Tests waren vor der Änderung rot). Die Kennungen
  wurden über die GitHub-API den Versionsnummern zugeordnet.
- Offen oder nicht geprüft: Noch nicht gepusht, also Kriterium 4 (GitHub-Lauf grün, App online) offen. Kriterium 1
  klickt der CEO nach der Anleitung unten; am 2026-12-25 waren Secret Scanning, Push Protection und
  Dependabot-Warnungen noch aus.

Anleitung für den CEO (Beschriftungen nicht am Bildschirm geprüft, GitHub benennt sie gelegentlich um):

1. https://github.com/playdying/TrackdayManager/settings/security_analysis öffnen (oder im Repo: **Settings**, links
   unter „Security“ **Advanced Security** bzw. „Code security“).
2. Bei **Dependabot alerts** auf **Enable**. Ist die Schaltfläche ausgegraut, zuerst **Dependency graph** einschalten.
3. Bei **Secret Protection** bzw. „Secret scanning“ auf **Enable** (für öffentliche Repos kostenlos).
4. Darunter bei **Push protection** auf **Enable**. Steht dort schon „Disable“, ist es bereits an.
5. Seite neu laden: Bei allen drei steht jetzt **Disable**. Das heißt, sie sind eingeschaltet.

Später legt Dependabot ab und zu einen Pull Request an. Ist dessen Prüfung grün, auf **Merge pull request** klicken.

## Prüfung (Prüfer)
Runde 1, JJJJ-MM-TT: fertig | zurück
- <Mangel, Schwere, Begründung, Lösungsvorschlag>
