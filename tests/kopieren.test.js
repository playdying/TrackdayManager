// Liefert STAND.md, Backlog, Pakete und Sprint-Dateien nach SV-Stand, das SV Control anzeigt. Die Dateien in kopieren/ und sperre/ sind Kopien aus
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
const GELADEN = ['/kopieren/kopieren.js', '/sperre/pruefung.js', '/STAND.md', '/plan/backlog.md', '/plan/[0-9][0-9][0-9]-*.md', '/plan/sprint-*.md'];

// Wie bei GitHub: nur die geladenen Dateien, daneben ein leeres Lager, dann der Befehl aus dem Auftrag.
function nachgestellt(t) {
  const basis = fs.mkdtempSync(path.join(os.tmpdir(), 'trackday-kopie-'));
  t.after(() => fs.rmSync(basis, { recursive: true, force: true }));
  for (const name of ['kopieren', 'lebenszeichen']) {
    for (const datei of geladen(auftrag(name)).filter(d => d !== '/STAND.md' && !d.startsWith('/plan/'))) {
      fs.mkdirSync(path.dirname(path.join(basis, datei)), { recursive: true });
      fs.copyFileSync(path.join(ROOT, datei), path.join(basis, datei));
    }
  }
  const schreib = (name, text) => {
    fs.mkdirSync(path.dirname(path.join(basis, name)), { recursive: true });
    fs.writeFileSync(path.join(basis, name), text);
  };
  const stand = text => schreib('STAND.md', text);
  const lauf = name => {
    const befehl = /- run: node (kopieren\/kopieren\.js .*)\n/.exec(auftrag(name))[1].split(' ');
    return spawnSync(process.execPath, befehl, { cwd: basis, encoding: 'utf8' });
  };
  const ziel = path.join(basis, 'lager', ORDNER);
  return { basis, ziel, schreib, stand, lauf, kopie: () => JSON.parse(lies(path.join(ziel, 'kopie.json'))) };
}

describe('Stand an SV Control liefern', () => {
  it('beide Aufträge laden nur Kopierprogramm, Sperre, STAND.md, Backlog, Pakete und Sprint-Dateien', () => {
    for (const name of ['kopieren', 'lebenszeichen']) {
      assert.deepEqual(geladen(auftrag(name)), GELADEN, name);
      assert.match(auftrag(name), /sparse-checkout-cone-mode: false/, name);
      assert.match(auftrag(name), /if: github\.ref == 'refs\/heads\/master'/, name);
      assert.doesNotMatch(auftrag(name), /pull_request|sv-control|refs\/heads\/main/, name);
    }
    assert.match(auftrag('kopieren'), /branches: \[master\]/);
  });

  it('ohne plan/ werden nur STAND.md und kopie.json kopiert, in den eigenen Ordner', t => {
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

  it('ein Push am Backlog, an einem Paket oder an einer Sprint-Datei startet den Kopierauftrag', () => {
    assert.ok(auftrag('kopieren').includes("    paths:\n      - STAND.md\n      - plan/backlog.md\n      - 'plan/[0-9][0-9][0-9]-*.md'\n      - 'plan/sprint-*.md'\n"));
  });

  it('aus plan/ kommen nur Backlog, Pakete und Sprint-Dateien mit, eine gelöschte Datei verschwindet', t => {
    const { basis, ziel, schreib, stand, lauf, kopie } = nachgestellt(t);
    stand('erfundener Stand\n');
    for (const name of ['backlog.md', '001-erstes.md', '002-zweites.md', 'sprint-1.md', 'sprint-x.md', 'README.md', '003-notiz.txt']) {
      schreib(`plan/${name}`, 'erfunden\n');
    }
    assert.equal(lauf('kopieren').status, 0);
    assert.deepEqual(fs.readdirSync(ziel).sort(), ['001-erstes.md', '002-zweites.md', 'STAND.md', 'backlog.md', 'kopie.json', 'sprint-1.md']);
    assert.equal(lauf('lebenszeichen').status, 0);
    fs.rmSync(path.join(basis, 'plan', '002-zweites.md'));
    assert.equal(lauf('lebenszeichen').status, 1);
    assert.equal(lauf('kopieren').status, 0);
    assert.equal(fs.existsSync(path.join(ziel, '002-zweites.md')), false);
    assert.equal(kopie().ergebnis.ok, true);
  });

  it('zurückgehalten wird nur die betroffene Datei, genannt mit Zeile und ohne Fund', t => {
    const { ziel, schreib, stand, lauf, kopie } = nachgestellt(t);
    stand('erfundener Stand\n');
    schreib('plan/backlog.md', `# Backlog\n${GEHEIM['Passwort']}\n`);
    schreib('plan/001-erstes.md', 'erfunden\n');
    lauf('kopieren');
    assert.deepEqual(fs.readdirSync(ziel).sort(), ['001-erstes.md', 'STAND.md', 'kopie.json']);
    assert.match(kopie().ergebnis.grund, /plan\/backlog\.md zurückgehalten: Zeile 2/);
    assert.doesNotMatch(kopie().ergebnis.grund, /4711/);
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
    assert.deepEqual(readAssets().filter(d => /^(kopieren|sperre|plan)\/|STAND/.test(d)), []);
  });
});
