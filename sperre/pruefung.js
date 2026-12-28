'use strict';
// Sperre: In app/ stehen nie echte Projektnamen oder etwas wie ein Schlüssel.
// Treffer nennen Datei, Zeile und Art, aber nie den gefundenen Schlüssel.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const SCHLUESSEL_MUSTER = [
  ['GitHub-Schlüssel', /gh[pousr]_[A-Za-z0-9]{20,}/],
  ['GitHub-Schlüssel', /github_pat_[A-Za-z0-9_]{22,}/],
  ['privater Schlüssel', /-----BEGIN [A-Z ]*PRIVATE KEY/],
  ['AWS-Schlüssel', /\bAKIA[0-9A-Z]{16}\b/],
  ['Google-Schlüssel', /\bAIza[0-9A-Za-z_-]{35}/],
  ['Schlüssel eines KI-Dienstes', /\bsk-[A-Za-z0-9_-]{20,}/],
  ['Slack-Schlüssel', /\bxox[abprs]-[A-Za-z0-9-]{10,}/],
  ['Anmelde-Token (Schlüssel)', /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\./],
  ['Stripe-Schlüssel', /(?<![A-Za-z0-9])(?:[sr]k_(?:live|test)|whsec)_[A-Za-z0-9]{16,}/],
  ['npm-Schlüssel', /(?<![A-Za-z0-9])npm_[A-Za-z0-9]{30,}/],
  // Mit Ziffer, damit "Bearer Authentifizierung" ein Wort bleibt. Auch "Bearer:", fett oder in Code-Zeichen.
  ['Bearer-Schlüssel', /(?<![A-Za-z0-9])bearer[ \t:*_`"'<„“”«»]{1,8}(?=[A-Za-z._~+\/=-]*\d)[A-Za-z0-9._~+\/=-]{12,}/i],
];

// "Passwort: Wert" und Verwandte, mit und ohne Anführungszeichen. Bei Passwörtern zählt schon
// ein einzelnes Wort, bei Schlüsseln und Token braucht es Ziffern oder Sonderzeichen.
const ZUWEISUNG = /(?:(passwor[dt]|passwd|(?<![a-z])pwd|kennwort)|secret(?:[ _-]?key)?|token|access[ _-]?key|api[ _-]?key|schl(?:ü|ue)ssel)["']?[ \t\u00a0]*(?::=?|=(?![=>]))[ \t\u00a0]*/gi;
const STATUSWORT = new Set(('offen fehlt fehlen vergessen geändert ändern aendern gesetzt eingeben eingegeben unbekannt '
  + 'festgelegt erledigt keines nicht entfällt vorhanden falsch richtig abgelaufen required optional hidden '
  + 'string undefined inherit getestet eingerichtet geprüft angelegt gespeichert hinterlegt').split(' '));
// Hinter einem Passwort-Wort darf der Ablageort stehen, wenn sonst nichts folgt (B-045).
const ABLAGE_REST = /^(?:(?:im|in) )?(?:tresor|keepass(?:xc)?|bitwarden|1password|passwort-?manager|schlüsselbund)[.,;:!?)\]]*$/i;
// Nur vollständige Platzhalter: <...>, ${...}, %NAME%, $env:NAME, $NAME, Maskierung.
const PLATZHALTER = /^(?:<[^<>]*>|\$\{\{[^{}]*\}\}|\$\{[^{}]*\}|\$\([^()]*\)|\$env:\w+|\$[A-Z_][A-Z0-9_]*|%[A-Z_][A-Z0-9_]*%|\.\.\.|…|\*+|x{4,})(?=$|[\s.,;:)\]}"'`])/;
const VERWEIS = /^(?:https?:\/\/\S*|(?:\d{4}-\d{2}-\d{2}(?:T[\d:.+Z-]*)?|\d{1,2}\.\d{1,2}\.(?:\d{2,4})?|[\w.-]*(?:\/[\w.-]+)*\.(?:md|js|json|yml|yaml|txt|ps1|html|css|png))[.,;:!?)\]]*)$/i;
// Nur eindeutiger Code: "name;", "a.b;", "lies()", "lies(wert);" oder ein offener Aufruf "a.b(".
const KETTE = String.raw`[A-Za-z_$][\w$]*(?:\??\.[A-Za-z_$][\w$]*)*`;
const CODE = new RegExp(String.raw`^(?:[A-Za-z_$]+[)\]}]*;|[A-Za-z_$][\w$]*(?:\??\.[A-Za-z_$][\w$]*)+[)\]}]*;`
  + String.raw`|${KETTE}\(\)[)\]};,]*|${KETTE}\((?:${KETTE})?\)[)\]}]*;|${KETTE}\((?:${KETTE},?)?)$`);
const SONDERZEICHEN = /[!@#$%^&+=?<>{}|~§]/;
// Öffnendes Anführungszeichen und was es schließen darf.
const ANFUEHRUNG = { '"': '"', "'": "'", '`': '`', '„': '“”"', '“': '”"', '”': '”', '«': '»', '»': '«', '‚': '‘’\'', '‘': '’' };

// Angaben in Prosa, die trotz Ziffer kein Passwort sind: "mindestens 12 Zeichen", "bis 2027", "B-014".
const VORWORT = /^(?:mindestens|höchstens|min|max|ab|bis|seit|am|vom|um|nach|paket|schritt|zeile|runde|version|nr|sprint|tor|abschnitt|punkt|seite|kapitel|stufe|frage|pakete|schritte|zeilen|punkte|seiten|abschnitte)\.?$/i;
const EINHEIT = /^(?:zeichen|stellen|tage[n]?|wochen|monate[n]?|jahre[n]?|minuten|stunden|mal|versuche[n]?|prozent)\b/i;
const ANGABE = /^(?:\d{1,2}:\d{2}|[A-Z]-\d{3}|#\d+|\d+(?:-\p{L}+)+|(?:\p{L}\.)+\p{L}?)$/u;

// "Pakete 003, 004 und 006": Die Zahl gehört zu einer Aufzählung, die mit einem Vorwort beginnt.
function inAufzaehlung(woerter, i) {
  for (let j = i; j >= 0;) {
    if (VORWORT.test(woerter[j])) return true;
    if (/^\d{1,3},$/.test(woerter[j])) j -= 1;
    else if (/^(?:und|oder)$/i.test(woerter[j]) && /^\d{1,3}$/.test(woerter[j - 1] ?? '')) j -= 2;
    else return false;
  }
  return false;
}

// "mein Hund 4711": ein späteres Wort mit Ziffer oder Sonderzeichen.
function spaeterVerdaechtig(rest) {
  const woerter = rest.split(/\s+/, 8);
  return woerter.slice(1, 7).some((roh, i) => {
    const wort = roh.replace(/^[(\["'`„“«»‚‘]+|[.,;:!?)\]"'`“”«»‘’]+$/g, '');
    if (!/[\p{L}\d]/u.test(wort) || !(/\d/.test(wort) || SONDERZEICHEN.test(wort))) return false;
    if (VERWEIS.test(wort) || ANGABE.test(wort)) return false;
    if (/^\d+$/.test(wort) && (VORWORT.test(woerter[i]) || EINHEIT.test(woerter[i + 2] ?? ''))) return false;
    if (/^\d{1,3}$/.test(wort) && inAufzaehlung(woerter, i)) return false;
    if (/^\d{1,2}\.\d{1,2}$/.test(wort) && VORWORT.test(woerter[i])) return false;
    return true;
  });
}

function istGeheimerWert(rest, istPasswort) {
  if (PLATZHALTER.test(rest) || (istPasswort && ABLAGE_REST.test(rest))) return false;
  const zu = ANFUEHRUNG[rest[0]];
  if (zu) {
    let ende = 1;
    while (ende < rest.length && !zu.includes(rest[ende])) ende++;
    if (ende < rest.length) {
      const wert = rest.slice(1, ende);
      if (wert.length < 8 || PLATZHALTER.exec(wert)?.[0] === wert) return false;
      return istPasswort || !/\s/.test(wert) || /\d/.test(wert);
    }
  }
  const wort = /^[^\s"'`]*/.exec(rest)[0];
  if (CODE.test(wort)) return false;
  if (istPasswort && spaeterVerdaechtig(rest)) return true;
  if (VERWEIS.test(wort)) return false;
  const kern = wort.replace(/^[(\[]+|[.,;:!?)\]]+$/g, '');
  const nurBuchstaben = /^\p{L}*(?:-\p{L}+)*$/u.test(kern);
  if (!istPasswort) {
    // Ein langes Stück aus Buchstaben und Ziffern oder Sonderzeichen, nicht "90-Tage-Laufzeit".
    const gemischt = kern.split(/[-_/]/).some(t => t.length >= 8 && /\d/.test(t) && /\p{L}/u.test(t));
    return wort.length >= 8 && !nurBuchstaben && (gemischt || SONDERZEICHEN.test(wort));
  }
  if (ANGABE.test(kern)) return false;
  // Auch ein kurzes erstes Wort: "4711 Hund", "Ab12! und mehr". "3x falsch" bleibt eine Angabe.
  const deutlich = /[\p{L}\d]/u.test(kern) && !/^\d+x$/i.test(kern)
    && (SONDERZEICHEN.test(wort) || /\d{4}/.test(kern) || (/\d/.test(kern) && /\p{L}/u.test(kern)));
  if (wort.length < 6) return deutlich;
  const merkmal = !nurBuchstaben && (/[\d._()\[\]*]/.test(kern) || SONDERZEICHEN.test(wort));
  const alleinInDerZeile = rest.slice(wort.length).trim() === '';
  return merkmal || (alleinInDerZeile && !STATUSWORT.has(kern.toLowerCase()));
}

// Die Regel von vor Paket 006, auf der unveränderten Zeile: Was sie fand, wird immer gefunden.
const FEST_IN_ANFUEHRUNG = /(?:passwor[dt]|kennwort|secret|token|api[_-]?key|schl(?:ü|ue)ssel)["']?\s*[:=]\s*["'`][^"'`\s]{8,}["'`]/i;

// Ab hier Paket 007 (B-025, B-030). Die Regeln kommen dazu, die oberen bleiben unverändert:
// Was die Sperre davor fand, findet sie weiter.
const PASSWORT = '(?:passwor[dt]|passwd|(?<![a-z])pwd|kennwort)';
// "Passwort für NAS", "Passwort (NAS)": höchstens 40 Zeichen zwischen Wort und Doppelpunkt.
const ZUSATZ = String.raw`(?:[ \t\u00a0]+(?:für|fuer|fürs|vom|von|zum|zur|beim)[ \t\u00a0][^:=|\n]{1,40}?|[ \t\u00a0]*\([^():=|\n]{1,40}\))`;
const MIT_ZUSATZ = new RegExp(String.raw`${PASSWORT}${ZUSATZ}["']?[ \t\u00a0]*(?::=?|=(?![=>]))[ \t\u00a0]*`, 'gi');

// "Passwort NAS: ..." ohne "für": ein bis drei Namen dazwischen, jeder groß oder mit Ziffer am Anfang.
// Mit kleinen Wörtern ("Passwort ändern unter: ...") ist es ein Satz.
const OHNE_FUER = new RegExp(String.raw`${PASSWORT}((?:[ \t\u00a0]+[\p{L}\d][\p{L}\d._-]{0,30}){1,3})`
  + String.raw`(?:[ \t\u00a0]*\([^():=|\n]{1,40}\))?["']?[ \t\u00a0]*(?::=?|=(?![=>]))[ \t\u00a0]*`, 'giu');
const nurNamen = text => text.trim().split(/\s+/).every(w => /^[\p{Lu}\d]/u.test(w));

// "4711-Hund-Katze" ist ein Passwort, "90-Tage-Regel" eine Angabe. Ab vier Ziffern zählt jedes Wort.
const ZAHL_STRICH = /^(\d+)-(\p{L}+)(?:-[\p{L}\d]+)*$/u;
const ANGABEWORT = /^(?:tag|tage|tages|wochen|monats?|monate|jahres?|jahre|minuten|stunden|sekunden|zeichen|stellen|stellig|stufig|punkte|schritte|faktor|augen|klick|euro|prozent|mal|fach|er|ig)$/i;

// Zusätzlich für Passwörter: kurz in Anführungszeichen und Zahl mit Bindestrich am Anfang.
function istPasswortRest(rest) {
  const zu = ANFUEHRUNG[rest[0]];
  if (zu) {
    let ende = 1;
    while (ende < rest.length && ende <= 8 && !zu.includes(rest[ende])) ende++;
    if (ende < rest.length && zu.includes(rest[ende])) {
      const wert = rest.slice(1, ende);
      if (wert.length < 3 || PLATZHALTER.exec(wert)?.[0] === wert) return false;
      if (/\d/.test(wert) || SONDERZEICHEN.test(wert)) return true;
      return /^\p{L}+$/u.test(wert) && !STATUSWORT.has(wert.toLowerCase());
    }
  }
  const erstes = /^[^\s"'`]{0,200}/.exec(rest)[0].replace(/^[(\[]+|[.,;:!?)\]]+$/g, '');
  const t = ZAHL_STRICH.exec(erstes);
  return t !== null && (t[1].length >= 4 || !ANGABEWORT.test(t[2]));
}

const istPasswortWert = rest => istGeheimerWert(rest, true) || istPasswortRest(rest);

// Fett und kursiv weg, damit "**Passwort:** Wert" wie "Passwort: Wert" gelesen wird.
const ohneAuszeichnung = text => text.replace(/<\/?(?:b|strong|i|em)>/gi, '')
  .replace(/\*\*|__|(?<![A-Za-z0-9])[*_]|[*_](?![A-Za-z0-9])/g, '');

// "Passwort-NAS:", "Passwörter NAS:", "Passwort NAS/Router:", "Passwort „NAS“:" (B-044).
const ZEICHEN_UM_NAMEN = '["\'`„“”‚‘’«»]?';
const NAME = `${ZEICHEN_UM_NAMEN}[\\p{L}\\d][\\p{L}\\d._]{0,30}${ZEICHEN_UM_NAMEN}`;
const NAHE_FORM = new RegExp(String.raw`(?:passwörter|kennwörter|passwor[dt]e?|kennworte?|passwd|(?<![a-z])pwd)`
  + String.raw`((?:-|[ \t\u00a0]+)${NAME}(?:(?:-|[ \t]*\/[ \t]*|[ \t\u00a0]+)${NAME}){0,2})`
  + String.raw`(?:[ \t\u00a0]*\([^():=|\n]{1,40}\))?[ \t\u00a0]*(?::=?|=(?![=>]))[ \t\u00a0]*`, 'giu');
// Wörter, die kein Gerät benennen: "Passwort-Sperre: ..." ist ein Satz.
const THEMA = /^(?:manager|regeln?|richtlinie|länge|stärke|schutz|sperre|prüfung|feld|eingabe|abfrage|reset|wechsel|änderung|test|frage|hinweis|status)$/i;
function sindGeraetenamen(text) {
  const woerter = text.split(/[\s\/"'`„“”‚‘’«»-]+/).filter(Boolean);
  return woerter.length > 0 && woerter.every(w => /^(?:neu|alt|aktuell)$/.test(w) || (/^[\p{Lu}\d]/u.test(w) && !THEMA.test(w)));
}

// Ab hier Paket 016 (B-048), ebenfalls nur zusätzlich.
const MEHRZAHL = '(?:passwörter|kennwörter|passworte|kennworte)';
const JEDE_FORM = String.raw`(?:passwörter|kennwörter|passwor[dt]e?|kennworte?|passwd|(?<![a-z])pwd)`;
const KLAMMER = String.raw`(?:[ \t\u00a0]*\([^():=|\n]{1,40}\))?`;
const ZEICHEN = String.raw`["']?[ \t\u00a0]*(?::=?|=(?![=>]))[ \t\u00a0]*`;
// "Passwörter: ...", "Passwörter für NAS: ...".
const NUR_MEHRZAHL = new RegExp(`${MEHRZAHL}(?:${ZUSATZ})?${ZEICHEN}`, 'gi');
// "Passwort-Manager: ..." und "Passwort-Test: ...". Nur der Ablageort oder ein Statuswort bleibt frei.
const MANAGER_TEST = new RegExp(String.raw`${JEDE_FORM}(?:[ \t\u00a0]+|[ \t]*[\p{Pd}\u2212][ \t]*)(?:manager|test)`
  + `${KLAMMER}${ZEICHEN}`, 'giu');
// "Passwort NAS und Router:", "Passwort – NAS:": auch "und", "&", "+" und lange Striche zwischen den Namen.
const VERBINDER = String.raw`(?:[ \t]*[\p{Pd}\u2212\/&+][ \t]*|[ \t\u00a0]+(?:und[ \t\u00a0]+)?)`;
const NAHE_VERBUNDEN = new RegExp(String.raw`${JEDE_FORM}(${VERBINDER}${NAME}(?:${VERBINDER}${NAME}){0,2})`
  + `${KLAMMER}${ZEICHEN}`, 'giu');
const ohneVerbinder = text => text.replace(/(?<=\s)und(?=\s)|[\p{Pd}\u2212&+]/gu, ' ');

// Ab hier Paket 053 (B-070), wieder nur zusätzlich.
const KANTE = '["\'`„“”‚‘’«»]';
// Wie VERBINDER, dazu Komma und "oder".
const VERBINDER_WEIT = String.raw`(?:[ \t]*[\p{Pd}\u2212\/&+,][ \t]*|[ \t\u00a0]+(?:(?:und|oder)[ \t\u00a0]+)?)`;
const NAMEN = anzahl => `((?:${VERBINDER_WEIT}${NAME}){${anzahl}})`;
const DOPPELPUNKT = String.raw`${KANTE}{0,2}[ \t\u00a0]*(?::=?|=(?![=>]))[ \t\u00a0]*`;
const ohneBindewoerter = text => ohneVerbinder(text).replace(/,|(?<=\s)oder(?=\s)/g, ' ');
// Die Namen dazwischen müssen Geräte benennen, dann zählt der Wert wie hinter "Passwort:".
const MIT_GERAETEN = [
  `${JEDE_FORM}${NAMEN('1,4')}${KLAMMER}${DOPPELPUNKT}`,
  // "Passwortmanager:", "Passwort-Manager NAS:".
  String.raw`${JEDE_FORM}(?:[ \t\u00a0]*[\p{Pd}\u2212][ \t\u00a0]*|[ \t\u00a0]+)?(?:manager|test)${NAMEN('0,3')}${KLAMMER}${DOPPELPUNKT}`,
  // „Passwörter“: ...
  `${JEDE_FORM}${KANTE}{1,2}()${KLAMMER}${DOPPELPUNKT}`,
].map(quelle => new RegExp(quelle, 'giu'));

// Die folgenden Regeln schauen nur auf Werte, die wie ein Passwort aussehen: Ziffern und Buchstaben,
// Sonderzeichen und Buchstaben oder mindestens vier Ziffern.
const MAILADRESSE = /^[\w.+-]+@[\w-]+(?:\.[\w-]+)+$/;
function istStark(roh) {
  const wort = roh.replace(/^[(\["'`„“”‚‘’«»]+|[.,;:!?)\]"'`“”‘’«»]+$/g, '');
  if (wort.length < 4 || wort.length > 80 || /\s/.test(wort)) return false;
  if ([VERWEIS, ANGABE, MAILADRESSE, CODE].some(muster => muster.test(wort))) return false;
  if (PLATZHALTER.exec(wort)?.[0] === wort || ABLAGE_REST.test(wort)) return false;
  return /^\d{4,}$/.test(wort) || (/\p{L}/u.test(wort) && (/\d/.test(wort) || SONDERZEICHEN.test(wort)));
}
// Ein Wert allein, höchstens mit einer Klammer dahinter, auch als Paar "admin / Wert".
const ALLEIN = /^(?:[^\s\/,]{1,60}[ \t]?[\/,][ \t]{0,3})?([^\s]{1,82})(?:[ \t]{1,3}\([^()]{0,40}\))?[.,;!]?$/;
const starkAllein = text => {
  const t = VERWEIS.test(text) ? null : ALLEIN.exec(text);
  return t !== null && istStark(t[1]);
};

// "Passwort nas: ...", "Passwort lautet: ..." und "Zugang", "Zugangsdaten", "Login", "PIN".
const VOR_WERT = [
  String.raw`${JEDE_FORM}(?:manager|test)?${NAMEN('0,4')}${KLAMMER}${DOPPELPUNKT}`,
  String.raw`(?<![\p{L}\d])(?:zugangsdaten|zugang|login|pin)(?![\p{L}\d])${NAMEN('0,3')}${KLAMMER}${DOPPELPUNKT}`,
].map(quelle => new RegExp(quelle, 'giu'));
// Ohne Doppelpunkt: "Passwort lautet ...", "Passwort für das NAS ist ...".
const LAUTET = new RegExp(String.raw`${JEDE_FORM}(?:(?:[ \t\u00a0]+|-)(?:(?:für|fuer|fürs|vom|von|zum|zur|beim)[ \t\u00a0]+`
  + String.raw`(?:(?:das|den|die|dem|der)[ \t\u00a0]+)?)?[\p{L}\d][\p{L}\d._]{0,30}){0,3}[ \t\u00a0]+(?:lautet|ist|heißt|heisst)`
  + String.raw`(?:[ \t\u00a0]+(?:jetzt|nun|neu))?[ \t\u00a0]+`, 'giu');
// Ab hier Paket 054 (B-043, B-118), wieder nur zusätzlich und nur für deutliche Werte.
const PIN_WORT = String.raw`(?<![\p{L}\d])pin(?![\p{L}\d])`;
// "PIN ist ...", gebaut wie LAUTET.
const PIN_LAUTET = new RegExp(String.raw`${PIN_WORT}(?:(?:[ \t\u00a0]+|-)(?:(?:für|fuer|fürs|vom|von|zum|zur|beim)[ \t\u00a0]+`
  + String.raw`(?:(?:das|den|die|dem|der)[ \t\u00a0]+)?)?[\p{L}\d][\p{L}\d._]{0,30}){0,3}[ \t\u00a0]+(?:lautet|ist|heißt|heisst)`
  + String.raw`(?:[ \t\u00a0]+(?:jetzt|nun|neu))?[ \t\u00a0]+`, 'giu');
// Bis zu 120 Zeichen zwischen "Passwort" und Doppelpunkt, innerhalb eines Satzes. "PW:" wie "PIN:".
// "PW" ohne das Kennzeichen i: In Bilddateien steht zufällig auch "pW=".
const WEITER_WEG = [
  new RegExp(String.raw`${JEDE_FORM}(?=[ \t\u00a0(-])(?:z\.[ \t]?B\.|(?!z\.)[^:=|.!?\n]|\.(?!\s)){0,120}?${DOPPELPUNKT}`, 'giu'),
  new RegExp(String.raw`(?<![\p{L}\d])(?:PW|Pw|pw)(?![\p{L}\d])${NAMEN('0,3')}${KLAMMER}${DOPPELPUNKT}`, 'gu'),
];
// "Login: admin: Wert": Der Benutzer vor dem zweiten Doppelpunkt zählt nicht zum Wert.
const BENUTZER_DAVOR = /^[\p{L}\d._@+-]{1,60}:[ \t]+/u;
const ohneBenutzer = text => text.replace(BENUTZER_DAVOR, '');
const ZUGANGSWORT = String.raw`(?<![\p{L}\d])(?:zugangsdaten|zugang|login|pin)(?![\p{L}\d])`;
const MIT_BENUTZER = new RegExp(`${ZUGANGSWORT}${NAMEN('0,3')}${KLAMMER}${DOPPELPUNKT}`, 'giu');

// "AES-256" ist ein Verfahren, kein Passwort.
const VERFAHREN = /^\p{Lu}{2,6}-\d{1,4}[.,;:!?]?$/u;

function hatNaheForm(klar) {
  const rest = t => klar.slice(t.index + t[0].length).trimEnd();
  return MIT_GERAETEN.some(muster => [...klar.matchAll(muster)]
      .some(t => (!t[1] || sindGeraetenamen(ohneBindewoerter(t[1]))) && istPasswortWert(rest(t))))
    || VOR_WERT.some(muster => [...klar.matchAll(muster)].some(t => starkAllein(rest(t))))
    || WEITER_WEG.some(muster => [...klar.matchAll(muster)].some(t => starkAllein(rest(t))))
    || [...klar.matchAll(MIT_BENUTZER)].some(t => BENUTZER_DAVOR.test(rest(t)) && starkAllein(ohneBenutzer(rest(t))))
    || [LAUTET, PIN_LAUTET].flatMap(muster => [...klar.matchAll(muster)]).some(t => {
      const wort = /^\S{0,90}/.exec(rest(t))[0];
      return !VERFAHREN.test(wort) && istStark(wort);
    });
}

// "Passwort:" und der Wert erst darunter. Liefert die Zeilen mit dem Wert, ab 0.
const NUR_BESCHRIFTUNG = new RegExp(String.raw`${JEDE_FORM}[^:=|\n]{0,60}:$`, 'iu');
// Paket 054: auch "Zugangsdaten:", "Zugang:", "Login:", "PIN:", "PW:" und Überschriften ohne Doppelpunkt.
const ZUGANG_BESCHRIFTUNG = new RegExp(String.raw`(?<![\p{L}\d])(?:zugangsdaten|zugang|login|pin|pw)(?![\p{L}\d])`
  + String.raw`[^:=|\n]{0,60}:$`, 'iu');
const UEBERSCHRIFT = new RegExp(String.raw`^#{1,6}[ \t]+(?:[\p{L}\d]+[ -]){0,2}(?:[\p{L}\d]{1,30}-)?`
  + String.raw`(?:${JEDE_FORM}|zugangsdaten|zugang|login|pin|pw)(?![\p{L}\d])(?:[ -][\p{L}\d._]{1,30}){0,3}`
  + String.raw`(?:[ \t]*\([^()]{0,40}\))?[ \t]*:?(?:[ \t]+#+)?$`, 'iu');
function folgezeilenFunde(roh) {
  const funde = new Set();
  roh.forEach((zeile, i) => {
    const klar = ohneAuszeichnung(zeile).trimEnd();
    const kopf = klar.replace(/^(?:[ \t]*>)*[ \t]*/, '');
    const neu = ZUGANG_BESCHRIFTUNG.test(klar) || (kopf.length <= 120 && UEBERSCHRIFT.test(kopf));
    if (!neu && !NUR_BESCHRIFTUNG.test(klar)) return;
    let j = i + 1;
    // Höchstens eine Leerzeile und ein Codezaun dazwischen.
    if ((roh[j] ?? '').replace(/^(?:[ \t]*>)+/, '').trim() === '') j++;
    if ((roh[j] ?? '').trim().startsWith('```')) j++;
    const wert = ohneAuszeichnung((roh[j] ?? '').trim().replace(/^(?:>[ \t]*)*(?:(?:[-*+]|\d{1,3}\.)[ \t]+)?/, ''));
    if (starkAllein(wert) || (neu && starkAllein(ohneBenutzer(wert)))) funde.add(j);
  });
  return funde;
}

function hatZuweisung(zeile) {
  if (FEST_IN_ANFUEHRUNG.test(zeile)) return true;
  const klar = ohneAuszeichnung(zeile);
  const rest = t => klar.slice(t.index + t[0].length).trimEnd();
  return [...klar.matchAll(ZUWEISUNG)].some(t => istGeheimerWert(rest(t), Boolean(t[1])) || (Boolean(t[1]) && istPasswortRest(rest(t))))
    || [...klar.matchAll(MIT_ZUSATZ)].some(t => istPasswortWert(rest(t)))
    || [...klar.matchAll(OHNE_FUER)].some(t => nurNamen(t[1]) && istPasswortWert(rest(t)))
    || [...klar.matchAll(NAHE_FORM)].some(t => sindGeraetenamen(t[1]) && istPasswortWert(rest(t)))
    || [NUR_MEHRZAHL, MANAGER_TEST].some(muster => [...klar.matchAll(muster)].some(t => istPasswortWert(rest(t))))
    || [...klar.matchAll(NAHE_VERBUNDEN)].some(t => sindGeraetenamen(ohneVerbinder(t[1])) && istPasswortWert(rest(t)))
    || hatNaheForm(klar);
}

// Eine Zelle, die nur das Wort "Passwort" ist, auch "Passwörter", "WLAN-Passwort", "Passwort neu",
// "Passwort für NAS", "Passwort (alt)".
const PASSWORTFORM = '(?:passwor[dt](?:e|s)?|passwörter|passwd|(?<![a-z])pwd|kennwort(?:e)?|kennwörter)';
const BESCHRIFTUNG = new RegExp(String.raw`^(?:[\p{L}\d]+[ -]){0,2}[\p{L}-]{0,30}${PASSWORTFORM}`
  + String.raw`(?:[ \t]+(?:neu|alt|aktuell))?(?:${ZUSATZ})?[ \t]*:?$`, 'iu');
// Als Wert zählt nicht, was selbst nur "Passwort" sagt. Enger als oben, damit nichts durchrutscht.
const NUR_WORT = new RegExp(String.raw`^(?:[\p{L}\d]+[ -]){0,2}[\p{L}-]{0,30}${PASSWORT}(?:${ZUSATZ})?[ \t]*:?$`, 'iu');
const teile = text => text.split(/[/&+]|\bund\b/).map(t => t.trim());

// Wo in der Zelle das Passwort beschriftet ist: null, oder die Stelle in "Benutzer / Passwort".
function beschriftung(zelle) {
  if (zelle.length > 80) return null;
  if (BESCHRIFTUNG.test(zelle)) return { stelle: 0, anzahl: 1 };
  const t = teile(zelle);
  const stelle = t.findIndex(teil => BESCHRIFTUNG.test(teil));
  return stelle < 0 ? null : { stelle, anzahl: t.length };
}
// Nur als Spaltenüberschrift: "PW", "Zugangsdaten" und Passwort-Wörter mit Gerätenamen, auch in
// Code-Zeichen oder als "Benutzer, PW". Wer dort nur den Ablageort nennt, bleibt frei.
// Die Regel von vor Paket 008: Was sie als Überschrift erkannte, bleibt eine.
const SPALTE_BISHER = new RegExp(String.raw`^(?:[\p{L}\d]+[ -]){0,2}(?:[\p{L}\d]{1,30}-)?(?:PW|Zugangsdaten)`
  + String.raw`(?:[ \t]+(?:neu|alt|aktuell))?(?:${ZUSATZ})?[ \t]*:?$`, 'iu');
// "für", "vom" und Verwandte sind kein Gerätename, sie beginnen den Zusatz.
const KEIN_NAME = String.raw`(?!(?:für|fuer|fürs|vom|von|zum|zur|beim)(?![\p{L}\d]))`;
const SPALTENWORT = new RegExp(String.raw`^(?:[\p{L}\d]+[ -]){0,2}(?:[\p{L}\d]{1,30}-)?(?:PW|Zugangsdaten|${PASSWORTFORM})`
  + String.raw`((?:(?:[ \t]+|-)${KEIN_NAME}[\p{L}\d][\p{L}\d._\/]{0,30}){0,3})(?:${ZUSATZ})?[ \t]*:?$`, 'iu');
const ABLAGEORT = /^(?:im |in )?(?:tresor|keepass|bitwarden|passwortmanager|schlüsselbund)$/i;

function istSpaltenwort(text) {
  const t = SPALTENWORT.exec(text);
  return t !== null && (!t[1].trim() || sindGeraetenamen(t[1]));
}

function spaltenwort(zelle) {
  if (zelle.length > 80) return null;
  const bisher = SPALTE_BISHER.test(zelle) ? [zelle] : teile(zelle);
  const gefunden = bisher.findIndex(teil => SPALTE_BISHER.test(teil));
  if (gefunden >= 0) return { stelle: gefunden, anzahl: bisher.length };
  // "Passwort – NAS" wie "Passwort-NAS" lesen.
  const klar = zelle.replace(/["'`„“”‚‘’«»]/g, '').replace(/[ \t]*[\u2012-\u2015\u2212][ \t]*/g, '-').trim();
  const t = istSpaltenwort(klar) ? [klar] : klar.split(/[/&+,]|\bund\b/).map(teil => teil.trim());
  const stelle = t.findIndex(istSpaltenwort);
  return stelle < 0 ? null : { stelle, anzahl: t.length };
}

// "admin / Wort" und "admin, Wort": Der Teil an der Stelle des Passworts, sonst der zweite.
const PAAR = /^([^\s/,]+)[ \t]*[/,][ \t]*([^\s/,]+)$/;
function paarTeil(zelle, { stelle, anzahl }) {
  if (VERWEIS.test(zelle)) return null;
  const t = PAAR.exec(zelle);
  return t ? t[anzahl === 2 ? stelle + 1 : 2] : null;
}

// Paket 016: "admin: Wort", "Anna Muster / Wort", "admin / Wort (alt)". Liefert die möglichen Passwort-Teile.
const BENUTZER_WERT = /^[\p{L}\d._@+-]{1,60}:[ \t]*(\S+)$/u;
const NAME_PAAR = /^(\p{Lu}[\p{L}.'-]*(?:[ \t]+\p{Lu}[\p{L}.'-]*){1,2})[ \t]*[/,][ \t]*([^\s/,]+)$/u;
function weitereTeile(zelle, b) {
  // Nur am Anfang der Leerzeichen suchen, sonst kostet jede Stelle darin den ganzen Rest (B-072).
  const ohne = zelle.replace(/(?<![ \t])[ \t]*\([^()]{0,40}\)$/, '');
  if (VERWEIS.test(ohne)) return [];
  const name = NAME_PAAR.exec(ohne);
  return [paarTeil(ohne, b), BENUTZER_WERT.exec(ohne)?.[1], name?.[b.anzahl === 2 ? b.stelle + 1 : 2]].filter(Boolean);
}

// Paket 053: "Wort (alt)", "anna muster / Wort", "Anna Muster: Wort", "admin - Wort", "admin / Wort, alt"
// und "..., Kennung: Wort".
const STAND_DAHINTER = /\((?:alt|neu|aktuell)\b[^()]{0,40}\)$/i;
const KLEINER_NAME_PAAR = /^(\p{Ll}[\p{L}.'-]*(?:[ \t]+\p{Ll}[\p{L}.'-]*){1,2})[ \t]*[\/,][ \t]*([^\s\/,]+)$/u;
const NAME_WERT = /^\p{L}[\p{L}.'-]*(?:[ \t]+\p{L}[\p{L}.'-]*){1,2}:[ \t]*(\S+)$/u;
const STRICH_WERT = /^([\p{L}\d._@+]{1,60})[ \t]+[-–—][ \t]+(\S+)$/u;
const SPAETER_WERT = /[,;\/][ \t]*[\p{L}-]{1,30}:[ \t]*([^\s,;]+)$/u;
function naheTeile(zelle, b) {
  const stelle = b.anzahl === 2 ? b.stelle + 1 : 2;
  const stand = STAND_DAHINTER.exec(zelle);
  const vorStand = stand ? zelle.slice(0, stand.index).trim() : '';
  const komma = /,[ \t]*(?:alt|neu|aktuell|seit)\b[^,\/]{0,30}$/i.exec(zelle) ?? /(?<=\/[^,\/]{1,60}),[^,\/]{0,40}$/.exec(zelle);
  const ohne = komma ? zelle.slice(0, komma.index).trim() : '';
  const strich = STRICH_WERT.exec(zelle);
  return [
    /^\S+$/.test(vorStand) ? vorStand : null,
    ...(ohne ? [paarTeil(ohne, b), ...weitereTeile(ohne, b)] : []),
    KLEINER_NAME_PAAR.exec(zelle)?.[stelle],
    NAME_WERT.exec(zelle)?.[1],
    strich && !ABLAGEORT.test(strich[1]) ? strich[2] : null,
    SPAETER_WERT.exec(zelle)?.[1],
  ].filter(Boolean);
}

// Spalten "Zugang" und "Login": Dort stehen auch Rechte wie "nur Lesen", darum nur deutliche Werte.
const ZUGANGSSPALTE = new RegExp(String.raw`^(?:[\p{L}\d]+[ -]){0,2}(?:[\p{L}\d]{1,30}-)?(?:Zugang|Login)`
  + String.raw`(?:[ \t]+(?:neu|alt|aktuell))?(?:${ZUSATZ})?[ \t]*:?$`, 'iu');
// Paket 054: dazu "Logins", "Zugänge", "PIN", ein Gerätename dahinter und "Benutzer / Login".
const ZUGANGSSPALTE_WEIT = new RegExp(String.raw`^(?:[\p{L}\d]+[ -]){0,2}(?:[\p{L}\d]{1,30}-)?(?:Zugang|Zugänge|Logins?|PIN)`
  + String.raw`((?:(?:[ \t]+|-)${KEIN_NAME}[\p{L}\d][\p{L}\d._]{0,30}){0,3})(?:${ZUSATZ})?[ \t]*:?$`, 'iu');
const istZugangsspalte = zelle => zelle.length <= 80 && (ZUGANGSSPALTE.test(zelle)
  || zelle.split(/[\/&+,]|\bund\b/).some(teil => {
    const t = ZUGANGSSPALTE_WEIT.exec(teil.trim());
    return t !== null && (!t[1].trim() || sindGeraetenamen(t[1]));
  }));
// "Passwort NAS" und "PW" links in einer Zeile: Dort zählt der Wert wie neben "Passwort".
const PASSWORT_MIT_NAME = new RegExp(String.raw`^(?:[\p{L}\d]+[ -]){0,2}(?:[\p{L}\d]{1,30}-)?(?:PW|${PASSWORTFORM})`
  + String.raw`((?:(?:[ \t]+|-)${KEIN_NAME}[\p{L}\d][\p{L}\d._\/]{0,30}){0,3})(?:${ZUSATZ})?[ \t]*:?$`, 'iu');
function istPasswortzeile(zelle) {
  if (zelle.length > 80) return false;
  const t = PASSWORT_MIT_NAME.exec(zelle);
  return t !== null && (!t[1].trim() || sindGeraetenamen(t[1]));
}
const zugangsTeile = zelle => zelle.split(/[\/,;]|:[ \t]|[ \t][-–—][ \t]|\(/).map(t => t.trim());
// Beschriftung links in einer Zeile: "Passwort-NAS", "Passwort-Manager", "Login NAS", "PIN".
const ZEILENNAME = new RegExp(String.raw`^(?:[\p{L}\d]+[ -]){0,2}(?:[\p{L}\d]{1,30}-)?(?:${JEDE_FORM}|zugangsdaten|zugang|login|pin(?![\p{L}])|pw(?![\p{L}]))`
  + String.raw`[\p{L}\d ._\/&+,()\p{Pd}]{0,50}:?$`, 'iu');

const TRENNZEILE = /^(?:\|[ \t]*)?:?-+:?[ \t]*(?:\|[ \t]*(?::?-+:?[ \t]*)?)*$/;

function zellenVon(zeile) {
  const zellen = zeile.trim().split(/(?<!\\)\|/).map(z => ohneAuszeichnung(z.trim()).trim());
  if (zeile.trim().startsWith('|')) zellen.shift();
  if (zeile.trim().endsWith('|')) zellen.pop();
  return zellen;
}

// Markdown-Tabellen, auch in Zitaten: Passwörter in der Spalte "Passwort" oder rechts neben der Beschriftung.
// Ergebnis: die Nummern der betroffenen Zeilen, ab 0.
function tabellenFunde(roh) {
  const zeilen = roh.map(z => z.replace(/^(?:[ \t]*>)+/, '').trim());
  const funde = new Set();
  // Bei "Benutzer / Passwort" zählt auch der Teil an derselben Stelle allein.
  const wertDrin = (zelle, { stelle, anzahl }) => {
    if (zelle === undefined || (zelle.length <= 80 && NUR_WORT.test(zelle))) return false;
    const t = anzahl > 1 ? zelle.split('/') : [];
    return istPasswortWert(zelle) || (t.length === anzahl && istPasswortWert(t[stelle].trim()));
  };
  let spalten = new Map(); // Spalte -> Beschriftung, aus den Kopfzeilen der laufenden Tabelle
  let weitere = new Map(); // ebenso für "PW" und "Zugangsdaten", getrennt, damit sich nichts überschreibt
  let zugang = new Set(); // Spalten "Zugang" und "Login"
  let mitKopf = false; // Tabellen ohne Randstriche erkennt man an der Trennzeile
  for (let i = 0; i < zeilen.length; i++) {
    if (!zeilen[i].includes('|')) {
      spalten = new Map();
      weitere = new Map();
      zugang = new Set();
      mitKopf = false;
      continue;
    }
    const zellen = zellenVon(zeilen[i]);
    const beschriftet = zellen.map(beschriftung);
    // Eine Linie "---" ohne senkrechten Strich ist keine Trennzeile.
    const naechste = zeilen[i + 1] ?? '';
    const vorTrennzeile = naechste.includes('|') && TRENNZEILE.test(naechste);
    // Kopfzeile kann nur sein, was am Anfang einer Tabelle steht. Eine spätere Strichzeile verdeckt nichts.
    const kopf = vorTrennzeile && !(i > 0 && zeilen[i - 1].startsWith('|'));
    // Folgt auf die Linie ohne Strich eine weitere Zeile mit Strich, laufen die Spalten weiter.
    const vorLinie = /^:?-+:?$/.test(naechste) && (zeilen[i + 2] ?? '').includes('|');
    const tabelle = mitKopf || vorTrennzeile || vorLinie || zeilen[i].startsWith('|');
    // Ein senkrechter Strich allein, etwa in Programmcode, macht noch keine Tabelle.
    if (!tabelle) continue;
    const inSpalte = [...spalten].some(([s, b]) => wertDrin(zellen[s], b))
      || [...weitere].some(([s, b]) => {
        const zelle = zellen[s] ?? '';
        if (ABLAGEORT.test(zelle)) return false;
        return wertDrin(zelle, b) || [paarTeil(zelle, b), ...weitereTeile(zelle, b), ...naheTeile(zelle, b)]
          .some(teil => teil && !ABLAGEORT.test(teil) && istPasswortWert(teil));
      });
    const links = zellen.map((z, s) => beschriftet[s] ?? (istPasswortzeile(z) ? { stelle: 0, anzahl: 1 } : null));
    const daneben = links.some((b, s) => b && wertDrin(zellen[s + 1], b)
      // In der Kopfzeile ist ein Wort eine Überschrift, erst Ziffern oder Sonderzeichen machen es zum Wert.
      && (!kopf || /\d/.test(zellen[s + 1]) || SONDERZEICHEN.test(zellen[s + 1])));
    const deutlich = [...zugang].some(s => !VERWEIS.test(zellen[s] ?? '') && zugangsTeile(zellen[s] ?? '').some(istStark))
      || zellen.some((z, s) => z.length <= 80 && ZEILENNAME.test(z) && starkAllein(zellen[s + 1] ?? ''));
    if (inSpalte || daneben || deutlich) funde.add(i);
    if (vorTrennzeile || vorLinie) {
      mitKopf = true;
      beschriftet.forEach((b, s) => { if (b) spalten.set(s, b); });
      zellen.map(spaltenwort).forEach((b, s) => { if (b) weitere.set(s, b); });
      zellen.forEach((z, s) => { if (istZugangsspalte(z)) zugang.add(s); });
    }
    if (vorLinie) i++;
  }
  return funde;
}

// HTML-Tabellen (Paket 054) als Markdown-Tabellen lesen, dann gelten dieselben Regeln.
const HTML_MARKE = /<(\/?)(table|thead|tr|th|td)(?![\p{L}\d-])[^<>]*>/giu;
const zellText = roh => roh.replace(/<\/?[a-z][^<>]*>/gi, ' ').replace(/&nbsp;/gi, ' ')
  .replace(/\s+/g, ' ').trim().replaceAll('|', '\\|');

// Ergebnis: die Nummern der Zeilen, in denen eine betroffene Tabellenreihe beginnt, ab 0.
function htmlFunde(text) {
  const funde = new Set();
  let reihen = [];
  let reihe = null;
  let zelleAb = -1;
  let imKopf = false;
  let zeile = 0;
  let gezaehlt = 0;
  const zeileBei = stelle => {
    for (; gezaehlt < stelle; gezaehlt++) if (text[gezaehlt] === '\n') zeile++;
    return zeile;
  };
  const zelleZu = bis => {
    if (zelleAb >= 0) reihe.zellen.push(zellText(text.slice(zelleAb, bis)));
    zelleAb = -1;
  };
  const tabelleZu = () => {
    const zeilen = [];
    const herkunft = [];
    reihen.filter(r => r.zellen.length).forEach((r, i) => {
      zeilen.push(`| ${r.zellen.join(' | ')} |`);
      herkunft.push(r.zeile);
      if (i === 0 && r.kopf) {
        zeilen.push('|---|');
        herkunft.push(r.zeile);
      }
    });
    for (const i of tabellenFunde(zeilen)) funde.add(herkunft[i]);
    reihen = [];
    reihe = null;
  };
  const neueReihe = stelle => {
    reihe = { zellen: [], zeile: zeileBei(stelle), kopf: true };
    reihen.push(reihe);
  };
  for (const t of text.matchAll(HTML_MARKE)) {
    const zu = t[1] === '/';
    const marke = t[2].toLowerCase();
    zelleZu(t.index);
    if (marke === 'table') tabelleZu();
    else if (marke === 'thead') imKopf = !zu;
    else if (marke === 'tr') {
      if (zu) reihe = null;
      else neueReihe(t.index);
    } else if (!zu) {
      if (!reihe) neueReihe(t.index);
      if (marke === 'td' && !imKopf) reihe.kopf = false;
      zelleAb = t.index + t[0].length;
    }
  }
  zelleZu(text.length);
  tabelleZu();
  return funde;
}

function leseNamen(text) {
  return text.split(/\r?\n/).map(z => z.trim()).filter(z => z && !z.startsWith('#'));
}

// Was in Namen keine Rolle spielt: Leerraum, Striche, Punkte, Schrägstriche, unsichtbare Zeichen.
const EGAL = /[\s_.+~\/\\·\u2022\u2027\u2044\u2212\u2215\p{Pd}\p{Cf}]/u;
const vereinfache = (s) => [...s].filter(z => !EGAL.test(z)).join('').toLowerCase();

// Schreibweisen wie %20, %2520, &nbsp; oder &#45; an einer Stelle: [Zeichen, Länge].
const KODIERT = /%(?:25)*(?:C2%A0|[0-7][0-9A-F])|&(?:nbsp|#\d{1,5}|#x[0-9A-F]{1,4});/iy;

function zeichenAn(text, i) {
  KODIERT.lastIndex = i;
  const t = KODIERT.exec(text)?.[0];
  if (!t) return [text[i], 1];
  if (/nbsp|C2%A0/i.test(t)) return [' ', t.length];
  const code = t[0] === '%' ? parseInt(t.slice(-2), 16)
    : t[2].toLowerCase() === 'x' ? parseInt(t.slice(3, -1), 16) : Number(t.slice(2, -1));
  return [String.fromCharCode(code), t.length];
}

// Seltene Schreibweisen (B-027): mehrbytige %-Folgen, benannte Trennzeichen und \u-Folgen.
const SELTEN = /%(?:25)*[CE][0-9A-F](?:%(?:25)*[89AB][0-9A-F]){1,2}|&(?:ndash|mdash|minus|hyphen|dash|middot|bull|sol|frasl|shy|period|lowbar|zwj|zwnj|ensp|emsp|thinsp);|\\u[0-9A-F]{4}/iy;

function zeichenSelten(text, i) {
  SELTEN.lastIndex = i;
  const t = SELTEN.exec(text)?.[0];
  if (!t) return zeichenAn(text, i);
  if (t[0] === '&') return [' ', t.length];
  if (t[0] === '\\') return [String.fromCharCode(parseInt(t.slice(2), 16)), t.length];
  try {
    return [decodeURIComponent(t.replace(/%(?:25)+/g, '%')), t.length];
  } catch {
    return zeichenAn(text, i);
  }
}

// UTF-16 am Kennzeichen oder an den Nullbytes erkennen, sonst UTF-8.
function dekodiere(puffer) {
  let art = 'utf-8';
  if (puffer[0] === 0xff && puffer[1] === 0xfe) art = 'utf-16le';
  else if (puffer[0] === 0xfe && puffer[1] === 0xff) art = 'utf-16be';
  else {
    const nullen = [0, 0];
    for (let i = 0; i < puffer.length; i++) if (puffer[i] === 0) nullen[i % 2]++;
    // Bei UTF-16 liegen die Nullbytes fast alle auf einer Seite.
    const [wenig, viel] = [...nullen].sort((a, b) => a - b);
    if (viel > puffer.length / 5 && viel > 4 * wenig) art = nullen[1] > nullen[0] ? 'utf-16le' : 'utf-16be';
  }
  // Übrige Nullzeichen dürfen keinen Fund zerteilen.
  return new TextDecoder(art).decode(puffer).replaceAll('\0', '');
}

function zeileVon(text, stelle) {
  return text.slice(0, stelle).split('\n').length;
}

// Vereinfachter Text und je Zeichen seine Stelle im Original, für die Zeilennummer.
function vereinfacht(text, lies) {
  let einfach = '';
  const stellen = [];
  for (let i = 0, laenge; i < text.length; i += laenge) {
    let zeichen;
    [zeichen, laenge] = lies(i);
    if (EGAL.test(zeichen)) continue;
    for (const z of zeichen.toLowerCase()) {
      einfach += z;
      stellen.push(i);
    }
  }
  return { einfach, stellen };
}

function pruefeText(text, namen) {
  const treffer = [];

  // Unverändert und mit aufgelösten Kodierungen suchen, jede Stelle nur einmal melden.
  const fassungen = [vereinfacht(text, i => [text[i], 1]), vereinfacht(text, i => zeichenAn(text, i)),
    vereinfacht(text, i => zeichenSelten(text, i))];
  for (const name of namen) {
    const gesucht = vereinfache(name);
    const fundorte = new Set();
    for (const { einfach, stellen } of fassungen) {
      for (let i = einfach.indexOf(gesucht); i !== -1; i = einfach.indexOf(gesucht, i + 1)) fundorte.add(stellen[i]);
    }
    for (const stelle of [...fundorte].sort((a, b) => a - b)) {
      treffer.push({ zeile: zeileVon(text, stelle), art: `echter Name "${name}"` });
    }
  }

  const zeilen = text.split('\n');
  const inTabellen = tabellenFunde(zeilen);
  const darunter = folgezeilenFunde(zeilen);
  const inHtml = htmlFunde(text);
  zeilen.forEach((zeile, i) => {
    for (const [art, muster] of SCHLUESSEL_MUSTER) {
      if (muster.test(zeile)) treffer.push({ zeile: i + 1, art: `sieht aus wie: ${art} (Schlüssel)` });
    }
    if (hatZuweisung(zeile) || inTabellen.has(i) || darunter.has(i) || inHtml.has(i)) {
      treffer.push({ zeile: i + 1, art: 'sieht aus wie: fest eingetragenes Passwort oder Schlüssel (Schlüssel)' });
    }
  });
  return treffer;
}

// Eine Datei wird zweimal gelesen: roh als UTF-8, wie vor Paket 006, und dekodiert.
// So geht nichts verloren, was die rohe Lesart findet (etwa hinter einem Nullzeichen).
function fassungen(puffer) {
  return [...new Set([puffer.toString('utf8'), dekodiere(puffer)])];
}

function pruefeInhalt(inhalt, namen) {
  const [erste, ...weitere] = Buffer.isBuffer(inhalt) ? fassungen(inhalt) : [inhalt];
  const treffer = pruefeText(erste, namen);
  const schluessel = t => `${t.zeile} ${t.art}`;
  const bekannt = new Set(treffer.map(schluessel));
  for (const text of weitere) treffer.push(...pruefeText(text, namen).filter(t => !bekannt.has(schluessel(t))));
  return treffer;
}

// dateien: [{ pfad, inhalt, puffer }]. Zeile 0 heißt: Der Treffer steht im Dateinamen.
function pruefeDateien(dateien, namen) {
  return dateien.flatMap(({ pfad, inhalt, puffer }) => [
    ...pruefeText(pfad, namen).map(t => ({ pfad, ...t, zeile: 0 })),
    ...pruefeInhalt(puffer ?? inhalt, namen).map(t => ({ pfad, ...t })),
  ]);
}

function dateienAusOrdner(wurzel, ordner) {
  return fs.readdirSync(path.join(wurzel, ordner), { recursive: true, withFileTypes: true })
    .filter(e => !e.isDirectory())
    .map(e => {
      const voll = path.join(e.parentPath, e.name);
      const puffer = fs.readFileSync(voll);
      return { pfad: path.relative(wurzel, voll).replaceAll('\\', '/'), inhalt: dekodiere(puffer), puffer };
    });
}

// Die für den Commit vorgemerkte Fassung. Sie kann von der Datei auf der Platte abweichen.
function dateienAusIndex(wurzel, ordner, env = process.env) {
  const git = (...args) => execFileSync('git', args, { cwd: wurzel, env, maxBuffer: 64 * 1024 * 1024 });
  return git('ls-files', '-z', '--', ordner).toString('utf8').split('\0').filter(Boolean)
    .map(pfad => {
      const puffer = git('show', `:${pfad}`);
      return { pfad, inhalt: dekodiere(puffer), puffer };
    });
}

module.exports = { leseNamen, pruefeText, pruefeInhalt, fassungen, dekodiere, pruefeDateien, dateienAusOrdner, dateienAusIndex };
