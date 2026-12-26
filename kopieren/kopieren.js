'use strict';
// Kopierauftrag: legt STAND.md eines Projekts mit kopie.json in seinen Ordner im Zwischenlager.
// Aufruf: node kopieren/kopieren.js <Projektordner> <Ordner in SV-Stand>
//    oder: node kopieren/kopieren.js --lebenszeichen <Ordner in SV-Stand> <Projektordner>
// Die Erlaubt-Liste ist fest und steht hier, sie wird nie aus dem Lager nachgeladen (Entscheidung 002).
const fs = require('node:fs');
const path = require('node:path');
const { pruefeInhalt, fassungen, dekodiere } = require('../sperre/pruefung');

const ERLAUBT = 'STAND.md';

// Laengen je Land. Deutsche Form wird auch ohne passende Pruefziffer erkannt (erfundene IBANs).
const IBAN_LAENGE = {
  AD: 24, AT: 20, BE: 16, BG: 22, CH: 21, CY: 28, CZ: 24, DE: 22, DK: 18, EE: 20, ES: 24, FI: 18, FR: 27,
  GB: 22, GI: 23, GR: 27, HR: 21, HU: 28, IE: 22, IS: 26, IT: 27, LI: 21, LT: 20, LU: 20, LV: 21, MC: 27,
  MT: 31, NL: 18, NO: 15, PL: 28, PT: 25, RO: 24, SE: 24, SI: 19, SK: 24, SM: 27, TR: 26,
};
// Zwischen den Zeichen bis zu drei Trenner: Leerzeichen, Punkt, Strich, Schrägstrich oder Unterstrich.
const TRENNER = String.raw`[ \t\u00a0\u202f.\u00b7_\/\\\u2010-\u2015\u2044\u2212\u2215-]{0,3}`;
const DEUTSCH = new RegExp(`(?<![a-z0-9])DE${TRENNER}\\d{2}(?:${TRENNER}\\d){18}(?!\\d)`, 'i');
const ANFANG = new RegExp(`(?<![a-z0-9])(?=([a-z]{2}\\d{2}(?:${TRENNER}[a-z0-9]){11,30}))`, 'gi');

function pruefzifferPasst(iban) {
  let rest = 0;
  for (const z of iban.slice(4) + iban.slice(0, 4)) {
    const wert = parseInt(z, 36);
    rest = (rest * (wert > 9 ? 100 : 10) + wert) % 97;
  }
  return rest === 1;
}

function findeIban(zeile) {
  if (DEUTSCH.test(zeile)) return true;
  for (const treffer of zeile.matchAll(ANFANG)) {
    const laenge = IBAN_LAENGE[treffer[1].slice(0, 2).toUpperCase()];
    let iban = '';
    let i = treffer.index;
    for (; i < zeile.length && iban.length < laenge; i++) {
      if (/[a-z0-9]/i.test(zeile[i])) iban += zeile[i].toUpperCase();
    }
    if (iban.length === laenge && !/[a-z0-9]/i.test(zeile[i] ?? '') && pruefzifferPasst(iban)) return true;
  }
  return false;
}

// Grund zum Zurueckhalten oder ''. Der Fund selbst steht nie im Grund.
function sperrgrund(puffer) {
  const funde = pruefeInhalt(puffer, []);
  for (const text of fassungen(puffer)) {
    text.split('\n').forEach((zeile, i) => {
      if (findeIban(zeile)) funde.push({ zeile: i + 1, art: 'sieht aus wie: IBAN' });
    });
  }
  funde.sort((a, b) => a.zeile - b.zeile);
  return funde.length ? `${ERLAUBT} zurückgehalten: Zeile ${funde[0].zeile} ${funde[0].art}.` : '';
}

// Nur normale Dateien, keine Verknuepfungen, die aus dem Ordner hinausfuehren.
function liesDatei(datei) {
  try {
    return fs.lstatSync(datei).isFile() ? fs.readFileSync(datei) : null;
  } catch {
    return null;
  }
}

function alteZeit(datei) {
  try {
    const { stand } = JSON.parse(dekodiere(liesDatei(datei)));
    return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(stand) ? stand : null;
  } catch {
    return null;
  }
}

function kopiere({ projekt, ziel, jetzt = new Date() }) {
  const zeit = jetzt.toISOString().replace(/\.\d{3}Z$/, 'Z');
  const neu = liesDatei(path.join(projekt, ERLAUBT));
  const grund = neu === null ? `${ERLAUBT} fehlt im Projekt.` : sperrgrund(neu);

  if (fs.existsSync(ziel) && !fs.lstatSync(ziel).isDirectory()) fs.rmSync(ziel);
  fs.mkdirSync(ziel, { recursive: true });

  // Bei einem Hindernis bleibt die letzte Kopie, wenn sie die heutige Sperre noch besteht.
  let inhalt = neu;
  let stand = zeit;
  if (grund) {
    const alt = liesDatei(path.join(ziel, ERLAUBT));
    inhalt = alt !== null && !sperrgrund(alt) ? alt : null;
    stand = inhalt === null ? null : alteZeit(path.join(ziel, 'kopie.json'));
  }

  // Der Projektordner im Lager enthaelt nur, was hier neu geschrieben wird.
  for (const name of fs.readdirSync(ziel)) fs.rmSync(path.join(ziel, name), { recursive: true, force: true });
  if (inhalt !== null) fs.writeFileSync(path.join(ziel, ERLAUBT), dekodiere(inhalt));
  const kopie = { lebenszeichen: zeit, stand, ergebnis: { ok: !grund, grund } };
  fs.writeFileSync(path.join(ziel, 'kopie.json'), `${JSON.stringify(kopie, null, 2)}\n`);
  return kopie;
}

// Zeigt das Lager, was ein heiler Kopierauftrag zu diesem Projekt abgelegt hätte? Zurückgehalten zählt,
// wenn genau dieser Grund dort schon gemeldet ist (B-053).
function istAktuell(projekt, ziel, ergebnis) {
  const neu = liesDatei(path.join(projekt, ERLAUBT));
  const grund = neu === null ? `${ERLAUBT} fehlt im Projekt.` : sperrgrund(neu);
  if (grund) return !ergebnis.ok && ergebnis.grund === grund;
  const kopie = liesDatei(path.join(ziel, ERLAUBT));
  // Zeilenenden zählen nicht, sonst gäbe es Fehlalarm, wenn Git sie beim Auschecken umstellt.
  const text = (inhalt) => dekodiere(inhalt).replace(/\r\n/g, '\n');
  return ergebnis.ok && kopie !== null && text(kopie) === text(neu);
}

// Wöchentliches Lebenszeichen (Entscheidung 003): nur die Zeit in kopie.json, Stand und Ergebnis bleiben.
// Passt das Lager nicht zum Projekt oder fehlt die Angabe, bleibt es aus und der Lauf ist rot:
// Dann warnt die App nach neun Tagen, auch wenn nur der Auftrag "Kopieren" kaputt oder abgeschaltet ist.
function lebenszeichen({ projekt, ziel, jetzt = new Date() }) {
  const datei = path.join(ziel, 'kopie.json');
  let alt = null;
  try { alt = JSON.parse(dekodiere(liesDatei(datei))); } catch { /* bleibt null */ }
  if (typeof alt?.ergebnis?.ok !== 'boolean') {
    throw new Error('kopie.json fehlt oder ist unlesbar. Erst den Auftrag "Kopieren" laufen lassen.');
  }
  if (!istAktuell(projekt, ziel, alt.ergebnis)) {
    throw new Error(`${ERLAUBT} im Projekt und die Kopie passen nicht zusammen. Bitte den Auftrag "Kopieren" prüfen.`);
  }
  const kopie = { lebenszeichen: jetzt.toISOString().replace(/\.\d{3}Z$/, 'Z'), stand: alt.stand ?? null, ergebnis: alt.ergebnis };
  fs.writeFileSync(datei, `${JSON.stringify(kopie, null, 2)}\n`);
  return kopie;
}

module.exports = { kopiere, findeIban, lebenszeichen };

if (require.main === module && process.argv[2] === '--lebenszeichen') {
  const [ziel, projekt] = process.argv.slice(3);
  try {
    if (!ziel || !projekt) throw new Error('Aufruf: --lebenszeichen <Ordner in SV-Stand> <Projektordner>');
    lebenszeichen({ projekt, ziel });
    console.log('Lebenszeichen gesetzt.');
  } catch (fehler) {
    console.error(fehler.message);
    process.exitCode = 1;
  }
} else if (require.main === module) {
  const [projekt, ziel] = process.argv.slice(2);
  if (!projekt || !ziel) {
    console.error('Aufruf: node kopieren/kopieren.js <Projektordner> <Ordner in SV-Stand>');
    process.exit(2);
  }
  const { ergebnis } = kopiere({ projekt, ziel });
  console.log(ergebnis.ok ? 'Kopiert.' : ergebnis.grund);
}
