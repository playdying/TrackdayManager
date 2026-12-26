# Paket 002: GitHub-Überwachung einschalten und Actions festsetzen

Nutzen:       GitHub warnt dich von selbst vor Geheimnissen und bekannten Lücken.
Stand:        fertig
Sprint:       1, Daten sicher halten
Abhängig von: keine
Backlog:      B-014, B-011

## Ziel
GitHub meldet Geheimnisse und bekannte Lücken von selbst, und die Veröffentlichung nutzt nur fest benannte Versionen
fremder Bausteine.

## Akzeptanzkriterien
- [x] In den Repo-Einstellungen auf GitHub unter „Code security“ (oder „Advanced Security“) sind Secret Scanning,
      Push Protection und Dependabot-Warnungen eingeschaltet. **Diesen Schritt klickst du selbst**, der Entwickler
      liefert die Anleitung.
- [x] In `.github/workflows/deploy.yml` steht hinter jeder Action eine lange Commit-Kennung (mit der Versionsnummer als
      Kommentar) statt `@v7`.
- [x] Es gibt `.github/dependabot.yml`, die neue Versionen der Actions vorschlägt.
- [x] Nach dem Push ist der Lauf unter „Actions“ grün und die App online erreichbar.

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
Runde 1, 2026-12-25: **zurück**
Fazit: Das Gebaute passt, aber der Push fehlt und die Schalter auf GitHub sind noch aus.

Am Gebauten ist nichts auszusetzen, der Entwickler muss nichts ändern. Zwei der vier Kriterien sind aber noch nicht
erfüllt: Der Push fehlt (Koordinator), und die Schalter auf GitHub sind noch aus (CEO).

- Kriterium 1, **nicht erfüllt:** Über die GitHub-Schnittstelle abgefragt: Secret Scanning, Push Protection und
  Dependabot-Warnungen sind aus. Die Anleitung liegt vor, ihre Beschriftungen habe ich nicht am Bildschirm geprüft.
- Kriterium 2, erfüllt: Alle sieben Stellen in `deploy.yml` nutzen eine lange Commit-Kennung mit Versionsnummer. Jede
  Kennung bei GitHub nachgeschlagen: Sie gehört zur genannten Version und ist derselbe Stand wie bisher `@v7` usw.
- Kriterium 3, erfüllt: `.github/dependabot.yml` ist da und gilt für die Actions. Ob GitHub sie annimmt, zeigt sich erst
  nach dem Push.
- Kriterium 4, **nicht erfüllt:** Der Commit `c4a78c1` liegt nur auf diesem PC. Die App ist erreichbar, aber mit dem
  Stand davor (`091c5d6`); dessen Lauf war grün.
- Tests selbst ausgeführt: 130 von 130 grün, im Projekt und in einer frischen Kopie; der Build für die Website läuft.
  Gegenprobe: Mit `@v7`, ohne Versionskommentar oder ohne `dependabot.yml` schlägt der jeweilige neue Test fehl.

Definition of Done:
- [ ] Akzeptanzkriterien erfüllt: 1 und 4 offen
- [x] Tests grün; Browser-Tests entfallen, keine Änderung an der Oberfläche
- [x] Sicherheits-Grundregeln eingehalten: keine Zugangsdaten, keine neue Bibliothek
- [x] Doku angepasst: Hinweis in `CLAUDE.md`; README entfällt, für Nutzer ändert sich nichts
- [x] Umsetzung festgehalten
- [ ] Prüfer hat „fertig“ gegeben

Mängel:
- Muss, für den Koordinator: Nicht gepusht. Ohne Push ist nicht belegt, dass die Veröffentlichung mit den festgesetzten
  Actions funktioniert. Lösungsvorschlag: pushen, dann prüfen, ob der Lauf unter „Actions“ grün ist und die App lädt.
- Muss, für den CEO: Die drei Schalter sind aus. Ohne sie meldet GitHub weder Geheimnisse noch bekannte Lücken, und das
  ist das Ziel des Pakets. Lösungsvorschlag: nach der Anleitung oben einschalten.

Für Runde 2 reichen diese beiden Punkte, solange sich am Code nichts ändert.

Runde 2, 2026-12-25: **fertig**
Fazit: Alle Schalter sind richtig gesetzt und die Veröffentlichung funktioniert.

Alle drei Schalter sind richtig gesetzt, und die Veröffentlichung mit den festgesetzten Actions funktioniert. Am Code hat
sich seit Runde 1 nichts geändert.

- Kriterium 1, erfüllt: Über die GitHub-Schnittstelle abgefragt: Secret Scanning, Push Protection und
  Dependabot-Warnungen sind an. Zurzeit gibt es keine offene Meldung.
- Kriterium 2, erfüllt: Alle Kennungen erneut bei GitHub nachgeschlagen, sie passen zu den genannten Versionen.
- Kriterium 3, erfüllt: GitHub hat `dependabot.yml` angenommen. Der erste Suchlauf war grün, hat alle fünf Actions
  gefunden und keine neuere Version gemeldet.
- Kriterium 4, erfüllt: Der Lauf zu `a39f7dc` ist grün (Tests und Veröffentlichung). Die App lädt im Browser und ist
  online auf genau diesem Stand.
- Tests selbst ausgeführt: 130 von 130 grün. Die Gegenprobe aus Runde 1 habe ich nicht wiederholt.
- Nicht geprüft: ob GitHub bei einem echten Fund wirklich meldet oder einen Push sperrt (kein Probe-Geheimnis
  hochgeladen).
- Zur Kenntnis: Der Dependabot-Suchlauf meldet im Protokoll, dass er den Leitstand (`SV-Leitstand`) nicht laden konnte.
  Er lief trotzdem durch, für die Actions wird der Leitstand nicht gebraucht.

Definition of Done:
- [x] Akzeptanzkriterien erfüllt
- [x] Tests grün; Browser-Tests entfallen, keine Änderung an der Oberfläche
- [x] Sicherheits-Grundregeln eingehalten: keine Zugangsdaten, keine neue Bibliothek
- [x] Doku angepasst: Hinweis in `CLAUDE.md`; README entfällt, für Nutzer ändert sich nichts
- [x] Umsetzung festgehalten
- [x] Prüfer hat „fertig“ gegeben, mit frischem Kontext

Mängel: keine
