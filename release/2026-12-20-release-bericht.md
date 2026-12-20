# Release-Bericht Trackday Manager

Datum: 2026-12-20 · Rolle: Sicherheit und Recht · KI: Claude Code (Opus 5.5) · Stufe: 1 (nur eigene Nutzung, angenommen, in `AGENTS.md` noch offen)
Geprüfter Stand: Commit `c50b96a` auf `master` (App-Version 1.2), dazu der Arbeitsordner mit allen nicht versionierten Dateien.

> **Empfehlung: Release empfohlen, mit Auflage.** Keine Geheimnisse, keine bekannten Lücken in den Abhängigkeiten, keine
> problematische Lizenz. Auflage: B-001 (ungeschützte Ausgabe beim Import) als nächstes Paket beheben und bis dahin nur
> eigene Sicherungsdateien importieren. Die Entscheidung trifft der CEO.
>
> **Das ist keine Rechtsberatung.** In Stufe 1 ist kein Punkt für einen Anwalt dabei.

## Ampel auf einen Blick

```mermaid
flowchart LR
    G["Geheimnisse im Repo<br/>GRÜN"]:::gruen
    A["Bekannte Lücken in<br/>Abhängigkeiten<br/>GELB"]:::gelb
    L["Lizenzen<br/>GRÜN"]:::gruen
    C["Code-Sicherheit<br/>(Kurzprüfung)<br/>GELB"]:::gelb
    D["Datenschutz<br/>(Abschnitt 1 + 3)<br/>GELB"]:::gelb
    classDef gruen fill:#b7e4c7,stroke:#2d6a4f,color:#000
    classDef gelb fill:#ffe08a,stroke:#b08900,color:#000
```

| Bereich | Ampel | Kurz |
|---|---|---|
| Geheimnisse | 🟢 Grün | Nichts gefunden, weder im Arbeitsordner noch in der ganzen Git-Historie (26 Commits) |
| Bekannte Lücken | 🟡 Gelb | Keine bekannte Lücke. Aber: nur von Hand geprüft, keine dauerhafte Überwachung, Actions nicht fest versioniert |
| Lizenzen | 🟢 Grün | Nur MIT und SIL OFL 1.1, kein Copyleft, nichts Unbekanntes |
| Code-Sicherheit | 🟡 Gelb | Bekannter Befund B-001 (Prüfer), dazu fehlt ein Schutzschild (CSP) |
| Datenschutz | 🟡 Gelb | Google Fonts überträgt die IP-Adresse (B-005), Export-Schutz lückenhaft |

Kein Bereich ist rot.

## 1. Geheimnisse im Repo: Grün

**Wie geprüft:** gitleaks und trufflehog sind auf diesem PC nicht installiert. Deshalb Suche von Hand mit `grep` nach
typischen Mustern (Passwort, Token, API-Schlüssel, private Schlüssel, Kennungen von GitHub, AWS, Google, OpenAI, Slack,
Zugangsdaten in Adressen, lange zufällige Zeichenketten):
- in allen versionierten und nicht versionierten Dateien, auch `.claude/launch.json`, `weitermachen.txt` und dem Leitstand,
- in jeder Änderung der gesamten Git-Historie aller Branches (`git log --all -p`).

**Ergebnis:**
- Kein Geheimnis gefunden. Einziger Treffer ist `id-token: write` in `deploy.yml`, eine normale Berechtigung für GitHub Pages, kein Schlüssel.
- Commits laufen unter `admin@trackday.local`. Die private E-Mail-Adresse steht nicht in der öffentlichen Historie. Gut so.
- Die App braucht keine Zugangsdaten, es gibt also auch nichts, was ins Repo rutschen könnte.
- **Hinweis:** Die Datei `trackday-export-2026-05-16 (2).json` (3 Motorräder, 11 Sessions) war nie im Repo. Sie ist nur
  auf diesem PC über `.git/info/exclude` gesperrt (Muster `trackday-export*.json`). Dieses Muster passt nicht auf den
  heutigen Standard-Dateinamen `Trackday-JJJJ-MM-TT.json` und gilt in keinem anderen Klon → B-016, ergänzt B-006.
- Auf GitHub sind Secret Scanning und Push Protection aus. Sie sind für öffentliche Repos kostenlos und würden ein
  versehentlich hochgeladenes Geheimnis sofort melden oder blockieren → B-014.

## 2. Bekannte Lücken in den Abhängigkeiten: Gelb

Das Projekt hat **keine npm-Pakete** (`package.json` ohne `dependencies`, kein `package-lock.json`, kein `node_modules`).
Damit fällt die größte Quelle für Lücken weg. Ein Scanner wie OSV hätte hier nichts zu prüfen.

Was trotzdem von außen kommt:

| Abhängigkeit | Wo | Version | Bekannte Lücken |
|---|---|---|---|
| actions/checkout | CI | `@v7` (neueste v7.0.1) | keine |
| actions/setup-node | CI | `@v7` (neueste v7.2.0) | keine |
| actions/configure-pages | CI | `@v6` (neueste v6.0.0) | keine |
| actions/upload-pages-artifact | CI | `@v5` (neueste v5.0.1) | keine |
| actions/deploy-pages | CI | `@v5` (neueste v5.0.1) | keine |
| Node.js | CI und lokal | `lts/*` (immer die aktuelle LTS) | nicht einzeln geprüft, LTS bekommt Sicherheitsupdates |
| Google Fonts (Barlow, Barlow Condensed) | in der App, zur Laufzeit | immer die aktuelle Auslieferung | keine; nur CSS und Schriftdateien, kein Code |
| SV-Leitstand | Git-Submodule | `v0.2.0` | entfällt, nur Text, wird nicht ausgeliefert |

**Quelle:** GitHub Advisory Database (Abfrage je Action) und die Sicherheitsmeldungen der jeweiligen Repos, Stand heute.

**Warum trotzdem Gelb:**
- **Keine dauerhafte Überwachung.** Dependabot ist für das Repo ausgeschaltet. Eine Lücke, die morgen bekannt wird, fällt
  niemandem auf → B-014.
- **Versionen nicht fest.** Die Actions hängen an Tags wie `@v7`, die der Anbieter jederzeit auf anderen Code umbiegen kann
  (so geschehen 2025 bei der fremden Action tj-actions/changed-files). Der Leitstand verlangt feste Versionen. Das steht
  schon als B-011 im Backlog. Nach der Leitstand-Regel ist das sicherheitsrelevant; ich schlage vor, B-011 auf *hoch* zu setzen.
- **Google Fonts ohne Prüfsumme.** Die Schrift wird bei jedem Aufruf frisch von Google geladen. Risiko gering, weil es nur
  CSS ist. Mit B-005 (Schrift selbst ausliefern) wäre auch das erledigt.

## 3. Lizenzliste: Grün

| Abhängigkeit | Lizenz | Art | Wird ausgeliefert? | Bewertung |
|---|---|---|---|---|
| actions/checkout, setup-node, configure-pages, upload-pages-artifact, deploy-pages | MIT | freizügig | nein, nur Werkzeug in der CI | unkritisch |
| Node.js | MIT (plus Lizenzen eingebauter Teile, alle freizügig) | freizügig | nein, nur Werkzeug | unkritisch |
| Schriften Barlow und Barlow Condensed (Jeremy Tribby, über Google Fonts) | SIL Open Font License 1.1 | freizügig, für Schriften | ja, wird beim Nutzer geladen | unkritisch; erlaubt Nutzung, Einbetten und Weitergabe, auch kommerziell. Nur die Schrift selbst darf nicht allein verkauft werden |
| Google Fonts als Dienst | Nutzungsbedingungen der Google Fonts API | Dienst, keine Lizenz | – | siehe Datenschutz |
| SV-Leitstand (Submodule) | keine Lizenz, privates Repo, eigenes Werk | – | nein | unkritisch, eigenes Werk |
| Eigener Code und Icons | **keine Lizenz angegeben** | – | ja | siehe unten |

- Kein starkes Copyleft (GPL, AGPL), keine unbekannte Lizenz. **Kein Fall für einen Anwalt.**
- Auch bei einem späteren Verkauf (Stufe 3) stünde keine dieser Lizenzen im Weg.
- **Hinweis zum eigenen Code:** Das Repo ist öffentlich, hat aber keine `LICENSE`-Datei. Das heißt: Jeder darf den Code
  ansehen, aber rechtlich nicht verwenden („alle Rechte vorbehalten“). Für Stufe 1 ist das in Ordnung und hält sogar alle
  Wege offen. Es sollte nur eine bewusste Entscheidung sein → B-013.
- **Hinweis zum Icon:** Die Farben folgen der Suzuki-GSX-R-Lackierung, das Icon zeigt kein Logo und keinen Markennamen.
  Für Stufe 1 unkritisch. Vor einem Verkauf sollte geprüft werden, dass weder Name noch Icon eine Marke berühren.

## 4. Code-Sicherheit (Kurzprüfung): Gelb

In Stufe 1 nur kurz. Der Prüfer hat den Code am selben Tag ausführlich gelesen (siehe `uebergaben/2026-12-20-pruefer-bestandspruefung.md`).

- **B-001 bleibt der wichtigste Befund.** Eine manipulierte Sicherungsdatei kann beim Import Code in der App ausführen.
  Was das schlimmstenfalls bedeutet: Der fremde Code könnte alle Trackday-Daten auf dem Gerät lesen, verändern, löschen
  oder an einen fremden Server schicken. Passwörter oder Konten gibt es in der App nicht.
  **Warum nicht Rot:** Ausnutzbar ist das nur, wenn man selbst eine fremde Datei importiert. In Stufe 1 importiert nur der
  CEO seine eigenen Sicherungen. Sobald andere die App nutzen oder Dateien teilen (Stufe 2), wird daraus Rot.
- **Wichtig für die Zukunft:** Alle GitHub-Pages-Projekte eines Kontos teilen sich dieselbe Adresse `playdying.github.io`
  und damit denselben Browser-Speicher. Heute läuft dort nur der Trackday Manager. Würden FIRErechner oder Finanzplan
  ebenfalls dort veröffentlicht, könnte eine Lücke wie B-001 auch deren Daten lesen. Vor so einer Veröffentlichung
  B-001 beheben oder eine eigene Adresse verwenden.
- **Kein Schutzschild (Content Security Policy).** Eine CSP ist eine Zeile im HTML, die dem Browser sagt, von wo Code
  kommen darf. Sie hätte B-001 weitgehend entschärft → B-015.
- Kein `eval`, kein `new Function`, kein `document.write`. HTTPS ist durch GitHub Pages gegeben.
- Der lokale Dev-Server lauscht im ganzen Heimnetz (B-010, bekannt). Nur relevant, solange `npm start` läuft.

## 5. Datenschutz (Checkliste, Abschnitte 1 und 3): Gelb

**Abschnitt 1, Bestandsaufnahme**
- **Welche Daten:** Motorräder, Fahrwerks- und Reifen-Setups, Strecken, Datum, Uhrzeit, Rundenzeiten, Notizen. Kein Name,
  keine E-Mail, kein Standort. Personenbezug nur, weil es die Daten einer Person sind. Freitext-Notizen könnten mehr enthalten.
- **Wozu:** Setups und Rundenzeiten vergleichen.
- **Wo:** nur im Browser-Speicher des jeweiligen Geräts. Sicherung als JSON-Datei dort, wo der Nutzer sie ablegt.
  Kein eigener Server, keine Cloud, keine Synchronisierung.
- **Wer hat Zugriff:** nur wer das Gerät benutzt.
- **Gelöscht:** wenn der Nutzer Einträge löscht oder die Website-Daten im Browser löscht.
- **Daten an Dritte:**
  - **Google** (Google Fonts): Bei jedem Aufruf geht die IP-Adresse an Google, auch in die USA. Das LG München I hat 2022
    für genau diesen Fall bei einer Website Schadensersatz zugesprochen. Bei eigener Nutzung ist das Risiko praktisch null,
    die Seite ist aber öffentlich → B-005 vor Stufe 2 beheben.
  - **GitHub** (Hosting über GitHub Pages): sieht wie jeder Webhoster die IP-Adresse beim Abruf. Für Stufe 1 hinnehmbar.
  - Kein Tracking, keine Analyse, keine KI-Schnittstelle, keine Cookies.

**Abschnitt 3, Sicherheit**
- Übertragung verschlüsselt: ja (HTTPS über GitHub Pages).
- Anmeldung: entfällt, es gibt keinen Server und keine fremden Daten.
- Passwörter: es gibt keine.
- Datensicherung: über JSON-Export; die Einstellungen zeigen das Alter der letzten Sicherung, ab 30 Tagen rot. Lücke: Beschädigte Daten werden still überschrieben
  (B-003, bekannt). Export-Dateien mit echten Daten sind im Projektordner nicht zuverlässig gegen Veröffentlichung gesperrt
  (B-006, B-016).

## Neu im Backlog

| Nr. | Kurz | Priorität (Vorschlag) |
|---|---|---|
| B-013 | Eigenen Code bewusst lizenzieren oder bewusst ohne Lizenz lassen | niedrig |
| B-014 | Secret Scanning, Push Protection und Dependabot auf GitHub einschalten | hoch |
| B-015 | Content Security Policy in `TrackdayManager.html` | hoch |
| B-016 | Export-Dateien in `.gitignore` sperren, passend zum heutigen Dateinamen | hoch |

Vorschlag für die Reihenfolge: B-014 (fünf Minuten in den GitHub-Einstellungen, kein Code), dann B-001 mit B-008 und B-015
als ein Paket, dann B-016 mit B-006.

## Grenzen dieser Prüfung

- Kein gitleaks- oder OSV-Lauf, weil die Werkzeuge nicht installiert sind und neue Werkzeuge erst geprüft werden müssen.
  Die Handsuche deckt die üblichen Muster ab, aber nicht jedes denkbare Geheimnis.
- Lizenzen von Node.js und der Schrift aus den Angaben der Anbieter auf GitHub, nicht aus einer Rechtsprüfung.
- Kein Code geändert, keine Einstellung geändert.
