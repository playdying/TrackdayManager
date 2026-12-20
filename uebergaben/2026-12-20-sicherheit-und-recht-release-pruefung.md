Datum:     2026-12-20
Rolle:     Sicherheit und Recht
KI:        Claude Code (Opus 5.5)
Paket:     keins, Release-Prüfung Stufe 1 des Stands `c50b96a` (App-Version 1.2)
Stand:     fertig

Was wurde gemacht:
- Release-Bericht mit Ampel: `release/2026-12-20-release-bericht.md`.
  Ergebnis: **empfohlen mit Auflage** (B-001 als nächstes Paket, bis dahin nur eigene Sicherungen importieren). Kein Rot.
- Geheimnisse: Grün. Arbeitsordner und ganze Git-Historie (26 Commits) durchsucht, nichts gefunden.
- Abhängigkeiten: Gelb. Keine npm-Pakete; 5 GitHub Actions und Google Fonts ohne bekannte Lücken.
  Gelb, weil keine dauerhafte Überwachung und keine festen Versionen.
- Lizenzen: Grün. Nur MIT und SIL OFL 1.1. Eigener Code ohne Lizenz (Hinweis, B-013).
- Kurz dazu: Code-Sicherheit Gelb (B-001, fehlende CSP), Datenschutz Gelb (Google Fonts, Export-Schutz).
- Kein Code und keine Einstellung geändert.

Wie wurde getestet:
- Befehl: `grep` mit Mustern für Geheimnisse über Arbeitsordner und `git log --all -p`; `gh api` für Lizenzen,
  GitHub Advisory Database und Sicherheitseinstellungen des Repos; `node --test`
- Ergebnis: keine Geheimnisse, keine Advisories; Dependabot und Secret Scanning auf GitHub aus; 125 von 125 Tests grün

Offen und Risiken:
- gitleaks und OSV-Scanner nicht eingesetzt (nicht installiert, wären neue Werkzeuge ohne Prüfung). Handsuche ersetzt sie nur teilweise.
- Stufe ist in `AGENTS.md` weiter offen. Bewertet für Stufe 1. Bei Stufe 2 werden B-001 Rot und B-005 Pflicht.
- Alle GitHub-Pages-Projekte unter `playdying.github.io` teilen sich den Browser-Speicher. Heute läuft dort nur diese App.
- Vorschlag für den Leitstand: Es gibt keinen festen Ablageort für Release-Berichte. Ich habe `release/` angelegt.
  Ein Eintrag in `vorlagen/produkt-repo/` und `rollen/sicherheit-und-recht.md` wäre gut.
- Vorschlag für den Leitstand: Die Rolle nennt gitleaks und OSV-Scanner als Kandidaten. Für Repos ohne npm-Pakete
  reichen die kostenlosen GitHub-Funktionen (B-014) wohl aus; das könnte im Leitstand stehen.

Nächster Schritt:
- CEO entscheidet am Release-Tor (Freigabe-Notiz in `entscheidungen/tore/`).
- Planer legt den Backlog vor. Vorschlag: zuerst B-014 (nur Einstellungen), dann B-001 + B-008 + B-015, dann B-006 + B-016.

Neu im Backlog:
- B-013, B-014, B-015, B-016

Fragen an den CEO:
- Gibst du das Release mit der Auflage zu B-001 frei?
- Darf B-011 (Actions fest versionieren) nach der Leitstand-Regel „sicherheitsrelevant = hoch“ auf *hoch* steigen?
- Soll der eigene Code eine Lizenz bekommen oder bewusst ohne bleiben (B-013)?
- Welche Stufe hat das Produkt? Davon hängt ab, wie streng die nächste Prüfung wird.
