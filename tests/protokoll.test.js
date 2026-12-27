// B-055: Die Protokolle öffentlicher Projekte sieht jeder. Nichts darin darf aus SV-Stand stammen, was andere
// Projekte dort abgelegt haben, auch wenn beim zweiten Versuch ihre Commits geholt werden.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');

const WURZEL = path.join(__dirname, '..');
const FREMD = 'geheimprojekt';

// Ohne GIT_-Variablen, sonst träfe git in der lokalen Sperre das echte Repo.
function umgebung(basis) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')));
  const leer = path.join(basis, 'gitconfig');
  fs.writeFileSync(leer, '[user]\n\tname = Probe\n\temail = probe@example.invalid\n');
  return { ...env, GIT_CONFIG_GLOBAL: leer, GIT_CONFIG_NOSYSTEM: '1' };
}
function shell() {
  if (process.platform !== 'win32') return 'bash';
  const kern = execFileSync('git', ['--exec-path'], { encoding: 'utf8' }).trim();
  return path.resolve(kern, '../../..', 'bin', 'bash.exe');
}

const SCHRITT = /working-directory: lager\n        run: \|\n((?: {10}.*\n)+)/;

// Spielt den Schiebe-Schritt eines Auftrags durch, während andere Projekte `mal`-mal dazwischenkommen.
function zusammenstoss(t, auftrag, mal) {
  const basis = fs.mkdtempSync(path.join(os.tmpdir(), 'sv-protokoll-'));
  t.after(() => fs.rmSync(basis, { recursive: true, force: true }));
  const env = umgebung(basis);
  const git = (cwd, ...args) => execFileSync('git', args, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] });
  const schreib = (ordner, dateien) => {
    for (const [name, inhalt] of Object.entries(dateien)) {
      fs.mkdirSync(path.dirname(path.join(ordner, name)), { recursive: true });
      fs.writeFileSync(path.join(ordner, name), inhalt);
    }
  };
  const lege = (klon, betreff) => { git(klon, 'add', '-A'); git(klon, 'commit', '-qm', betreff); git(klon, 'push', '-q'); };

  git(basis, 'init', '-q', '--bare', '-b', 'master', 'lager.git');
  git(basis, 'clone', '-q', 'lager.git', 'andere');
  schreib(path.join(basis, 'andere'), {
    'trackday-manager/STAND.md': 'erfunden\n',
    'trackday-manager/kopie.json': '{"lebenszeichen":"2026-12-01T00:00:00Z","stand":null,"ergebnis":{"ok":true,"grund":""}}\n',
  });
  lege(path.join(basis, 'andere'), 'Anfang');

  const lauf = path.join(basis, 'lauf');
  schreib(lauf, { 'STAND.md': 'erfunden\n' });
  for (const datei of ['kopieren/kopieren.js', 'sperre/pruefung.js']) {
    schreib(lauf, { [datei]: fs.readFileSync(path.join(WURZEL, datei)) });
  }
  git(lauf, 'clone', '-q', '../lager.git', 'lager');
  const text = fs.readFileSync(path.join(WURZEL, '.github', 'workflows', `${auftrag}.yml`), 'utf8').replace(/\r\n/g, '\n');
  const befehl = /- run: node (kopieren\/kopieren\.js .*)\n/.exec(text)[1].split(' ');
  execFileSync(process.execPath, befehl, { cwd: lauf, env, stdio: 'ignore' });

  // Auch ein neuer Zweig dort darf nicht mit Namen auftauchen.
  git(path.join(basis, 'andere'), 'push', '-q', 'origin', `HEAD:refs/heads/${FREMD}`);

  // Vor jedem unserer Pushes schiebt ein anderes Projekt, so wird er wirklich abgewiesen.
  fs.writeFileSync(path.join(lauf, 'lager', '.git', 'hooks', 'pre-push'), [
    '#!/bin/sh',
    'unset $(git rev-parse --local-env-vars)',
    'n=$(cat ../../zaehler 2>/dev/null || echo 0)',
    `[ "$n" -ge ${mal} ] && exit 0`,
    'echo $((n + 1)) > ../../zaehler',
    `cd ../../andere && mkdir -p ${FREMD} && echo $n > ${FREMD}/STAND.md &&`,
    `git add -A && git commit -qm "Kopie ${FREMD}" && git push -q origin HEAD >/dev/null 2>&1`,
    '',
  ].join('\n'), { mode: 0o755 });

  const schritt = SCHRITT.exec(text)[1].replace(/^ {10}/gm, '');
  // So ruft GitHub einen Schritt auf.
  const ergebnis = spawnSync(shell(), ['-e', '-c', `sleep() { echo "Pause $1"; }\n${schritt}`], { cwd: path.join(lauf, 'lager'), env, encoding: 'utf8' });
  const protokoll = ergebnis.stdout + ergebnis.stderr;
  const anzahl = git(path.join(basis, 'lager.git'), 'log', '--format=%s').toString().trim().split('\n').length;
  const zaehle = muster => (protokoll.match(muster) || []).length;
  return { status: ergebnis.status, protokoll, anzahl, abgewiesen: zaehle(/\[(remote )?rejected\]/g), pausen: zaehle(/^Pause \d+$/gm) };
}

describe('Öffentliche Protokolle', () => {
  for (const auftrag of ['kopieren', 'lebenszeichen']) {
    it(`${auftrag}: viermal abgewiesen, beim fünften Mal angekommen`, t => {
      const { status, protokoll, anzahl, abgewiesen, pausen } = zusammenstoss(t, auftrag, 4);
      assert.equal(status, 0, protokoll);
      assert.equal(abgewiesen, 4, protokoll);
      assert.equal(pausen, 4, 'vor jedem neuen Versuch eine Pause');
      assert.equal(anzahl, 6, 'Anfang, vier fremde Stände und unserer');
      assert.doesNotMatch(protokoll, new RegExp(FREMD, 'i'));
    });

    it(`${auftrag}: fünfmal abgewiesen, der Lauf ist rot und nichts ist kopiert`, t => {
      const { status, protokoll, anzahl, abgewiesen, pausen } = zusammenstoss(t, auftrag, 5);
      assert.equal(status, 1, protokoll);
      assert.equal(abgewiesen, 5, protokoll);
      assert.equal(pausen, 4);
      assert.equal(anzahl, 6, 'Anfang und fünf fremde Stände, keiner von uns');
      assert.match(protokoll, /::error::.*nichts wurde nach SV-Stand geschrieben/);
      assert.doesNotMatch(protokoll, new RegExp(FREMD, 'i'));
    });
  }
});

// SV Control Paket 034: Kommt nichts an, meldet der Auftragsteil "melden" das auf einem eigenen Zweig.
const MELDEZWEIG = 'refs/heads/gescheitert/trackday-manager';
const liesAuftrag = auftrag => fs.readFileSync(path.join(WURZEL, '.github', 'workflows', `${auftrag}.yml`), 'utf8').replace(/\r\n/g, '\n');
const meldeteil = auftrag => liesAuftrag(auftrag).split('\n  melden:\n')[1] ?? '';

// Wie bei GitHub: eine flache Kopie von SV-Stand, danach schreibt ein anderes Projekt, dann läuft der Schritt.
function meldelager(t) {
  const basis = fs.mkdtempSync(path.join(os.tmpdir(), 'sv-melden-'));
  t.after(() => fs.rmSync(basis, { recursive: true, force: true }));
  const env = umgebung(basis);
  const git = (cwd, ...args) => execFileSync('git', args, { cwd: path.join(basis, cwd), env, stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim();
  const lege = name => {
    fs.mkdirSync(path.join(basis, 'andere', FREMD), { recursive: true });
    fs.writeFileSync(path.join(basis, 'andere', FREMD, 'STAND.md'), name);
    git('andere', 'add', '-A');
    git('andere', 'commit', '-qm', `Kopie ${FREMD} ${name}`);
    git('andere', 'push', '-q', 'origin', 'HEAD');
  };
  git('.', 'init', '-q', '--bare', '-b', 'master', 'lager.git');
  git('.', 'clone', '-q', 'lager.git', 'andere');
  lege('eins');
  git('.', 'clone', '-q', '--depth', '1', `file://${path.join(basis, 'lager.git').replaceAll('\\', '/')}`, 'lager');
  lege('zwei');
  // Was der Server zurückmeldet, darf auch nicht ins Protokoll.
  const haken = code => fs.writeFileSync(path.join(basis, 'lager.git', 'hooks', 'pre-receive'),
    `#!/bin/sh\necho ${FREMD}\nexit ${code}\n`, { mode: 0o755 });
  haken(0);
  const melde = (auftrag, zeit) => {
    const block = SCHRITT.exec(meldeteil(auftrag));
    assert.ok(block, `${auftrag}: kein Auftragsteil "melden"`);
    const ergebnis = spawnSync(shell(), ['-e', '-c', block[1].replace(/^ {10}/gm, '')],
      { cwd: path.join(basis, 'lager'), env: { ...env, GIT_COMMITTER_DATE: zeit }, encoding: 'utf8' });
    return { status: ergebnis.status, protokoll: ergebnis.stdout + ergebnis.stderr };
  };
  return { git, haken, melde };
}

for (const auftrag of ['kopieren', 'lebenszeichen']) {
  it(`${auftrag}: die Meldung liegt ohne Dateien auf dem eigenen Zweig und ersetzt die vorige`, t => {
    const { git, melde } = meldelager(t);
    const haupt = git('lager.git', 'rev-parse', 'master');
    for (const zeit of ['2026-12-01T10:00:00Z', '2026-12-02T11:00:00Z']) {
      const { status, protokoll } = melde(auftrag, zeit);
      assert.strictEqual(status, 0, protokoll);
      assert.strictEqual(protokoll, '');
      assert.strictEqual(Date.parse(git('lager.git', 'log', '-1', '--format=%cI', MELDEZWEIG)), Date.parse(zeit));
    }
    assert.strictEqual(git('lager.git', 'rev-list', '--count', MELDEZWEIG), '1', 'ohne Vorgänger');
    assert.strictEqual(git('lager.git', 'ls-tree', '-r', MELDEZWEIG), '', 'ohne Dateien');
    assert.strictEqual(git('lager.git', 'log', '-1', '--format=%B', MELDEZWEIG), 'Kopieren gescheitert');
    assert.strictEqual(git('lager.git', 'rev-parse', 'master'), haupt, 'der Stand bleibt unberührt');
    assert.strictEqual(git('lager.git', 'for-each-ref', '--format=%(refname)'), `${MELDEZWEIG}\nrefs/heads/master`);
  });

  it(`${auftrag}: kommt auch die Meldung nicht an, ist der Lauf rot und verrät nichts`, t => {
    const { git, haken, melde } = meldelager(t);
    haken(1);
    const { status, protokoll } = melde(auftrag, '2026-12-01T10:00:00Z');
    assert.strictEqual(status, 1, protokoll);
    assert.strictEqual(protokoll.trim(), '::error::Die Meldung ist nicht angekommen.');
    assert.strictEqual(git('lager.git', 'for-each-ref', '--format=%(refname)'), 'refs/heads/master');
  });

  it(`${auftrag}: gemeldet wird nur nach Scheitern oder Abbruch, mit demselben Lieferschlüssel`, () => {
    const teil = meldeteil(auftrag);
    assert.match(teil, new RegExp(`^ {4}needs: ${auftrag}$`, 'm'));
    // failure() allein reicht nicht: Eine Zeitüberschreitung führt GitHub als abgebrochen.
    assert.strictEqual(/^ {4}if: (.*)$/m.exec(teil)?.[1],
      `always() && (needs.${auftrag}.result == 'failure' || needs.${auftrag}.result == 'cancelled')`);
    assert.match(teil, /repository: \$\{\{ github\.repository_owner \}\}\/SV-Stand\n {10}ssh-key: \$\{\{ secrets\.SV_STAND_SCHLUESSEL \}\}\n {10}path: lager\n/);
    assert.match(teil, /^ {4}timeout-minutes: 5$/m);
    assert.deepStrictEqual(teil.match(/git push.*$/gm),
      [`git push --quiet --force origin "$meldung:${MELDEZWEIG}" >/dev/null 2>&1 && exit 0`]);
  });
}
