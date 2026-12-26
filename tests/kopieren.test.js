// Liefert STAND.md nach SV-Stand, das SV Control anzeigt. Die Dateien in kopieren/ und sperre/ sind Kopien aus
// dem Repo SV-Control: dort ändern und hierher übernehmen. Alles hier Geprüfte ist erfunden.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const ORDNER = 'trackday-manager';
// Erst zur Laufzeit zusammengesetzt, damit nichts davon im öffentlichen Repo steht.
const GEHEIM = {
  'Schlüssel': 'Zugang: ' + 'ghp_' + 'a1B2'.repeat(9),
  'Passwort': 'Pass' + 'wort: "' + 'erfunden-4711"',
  'IBAN': 'Konto: ' + 'DE00 1234 5678 ' + '9012 3456 78',
};
const auftrag = name => fs.readFileSync(path.join(ROOT, '.github', 'workflows', `${name}.yml`), 'utf8').replace(/\r\n/g, '\n');
const geladen = text => /sparse-checkout: \|\n((?: {12}\S.*\n)+)/.exec(text)[1].trim().split('\n').map(z => z.trim());
const lies = datei => fs.readFileSync(datei, 'utf8');

// Wie bei GitHub: nur die geladenen Dateien, daneben ein leeres Lager, dann der Befehl aus dem Auftrag.
function nachgestellt(t) {
  const basis = fs.mkdtempSync(path.join(os.tmpdir(), 'trackday-kopie-'));
  t.after(() => fs.rmSync(basis, { recursive: true, force: true }));
  for (const name of ['kopieren', 'lebenszeichen']) {
    for (const datei of geladen(auftrag(name)).filter(d => d !== '/STAND.md')) {
      fs.mkdirSync(path.dirname(path.join(basis, datei)), { recursive: true });
      fs.copyFileSync(path.join(ROOT, datei), path.join(basis, datei));
    }
  }
  const stand = text => fs.writeFileSync(path.join(basis, 'STAND.md'), text);
  const lauf = name => {
    const befehl = /- run: node (kopieren\/kopieren\.js .*)\n/.exec(auftrag(name))[1].split(' ');
    return spawnSync(process.execPath, befehl, { cwd: basis, encoding: 'utf8' });
  };
  const ziel = path.join(basis, 'lager', ORDNER);
  return { basis, ziel, stand, lauf, kopie: () => JSON.parse(lies(path.join(ziel, 'kopie.json'))) };
}

describe('Stand an SV Control liefern', () => {
  it('beide Aufträge laden nur Kopierprogramm, Sperre und STAND.md', () => {
    for (const name of ['kopieren', 'lebenszeichen']) {
      assert.deepEqual(geladen(auftrag(name)), ['/kopieren/kopieren.js', '/sperre/pruefung.js', '/STAND.md'], name);
      assert.match(auftrag(name), /sparse-checkout-cone-mode: false/, name);
      assert.match(auftrag(name), /if: github\.ref == 'refs\/heads\/master'/, name);
      assert.doesNotMatch(auftrag(name), /pull_request|sv-control|refs\/heads\/main/, name);
    }
    assert.match(auftrag('kopieren'), /branches: \[master\]/);
  });

  it('kopiert werden nur STAND.md und kopie.json, in den eigenen Ordner', t => {
    const { basis, ziel, stand, lauf, kopie } = nachgestellt(t);
    stand('erfundener Stand\n');
    assert.equal(lauf('kopieren').status, 0);
    assert.deepEqual(fs.readdirSync(path.join(basis, 'lager')), [ORDNER]);
    assert.deepEqual(fs.readdirSync(ziel).sort(), ['STAND.md', 'kopie.json']);
    assert.equal(kopie().ergebnis.ok, true);
    assert.equal(lauf('lebenszeichen').status, 0);
    assert.match(auftrag('kopieren'), new RegExp(`git add -A -- ${ORDNER}\\n`));
    assert.match(auftrag('lebenszeichen'), new RegExp(`git add -- ${ORDNER}/kopie\\.json\\n`));
    assert.match(auftrag('kopieren'), new RegExp(`node \\.\\./kopieren/kopieren\\.js \\.\\. ${ORDNER} &&`));
    assert.match(auftrag('lebenszeichen'), new RegExp(`--lebenszeichen ${ORDNER} \\.\\. &&`));
  });

  for (const [fall, zeile] of Object.entries(GEHEIM)) {
    it(`die Sperre hält zurück: ${fall}`, t => {
      const { ziel, stand, lauf, kopie } = nachgestellt(t);
      stand('erfundener Stand\n');
      lauf('kopieren');
      stand(`# Stand\n${zeile}\n`);
      lauf('kopieren');
      assert.equal(kopie().ergebnis.ok, false);
      assert.match(kopie().ergebnis.grund, /zurückgehalten: Zeile 2/);
      assert.equal(lies(path.join(ziel, 'STAND.md')), 'erfundener Stand\n');
    });
  }

  it('ohne passende Kopie bleibt das Lebenszeichen aus', t => {
    const { stand, lauf, kopie } = nachgestellt(t);
    stand('alt\n');
    lauf('kopieren');
    const davor = kopie();
    stand('neu\n');
    assert.equal(lauf('lebenszeichen').status, 1);
    assert.deepEqual(kopie(), davor);
  });

  it('nichts davon geht mit der App online', () => {
    const { readAssets } = require('../scripts/build-site');
    assert.deepEqual(readAssets().filter(d => /^(kopieren|sperre)\/|STAND/.test(d)), []);
  });
});
