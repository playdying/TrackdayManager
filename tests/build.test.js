const { describe, it, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { readAssets, setCacheVersion, buildSite } = require('../scripts/build-site');

const ROOT = path.join(__dirname, '..');
const assets = readAssets();
const html = fs.readFileSync(path.join(ROOT, 'TrackdayManager.html'), 'utf8');

describe('Offline-Cache (ASSETS in sw.js)', () => {
  it('alle Dateien aus der Liste existieren', () => {
    for (const rel of assets) {
      assert.ok(fs.existsSync(path.join(ROOT, rel)), `fehlt: ${rel}`);
    }
  });

  it('enthält jede Datei, die die HTML lädt (Skripte, CSS, Manifest, Icons)', () => {
    const refs = [...html.matchAll(/<(?:script[^>]*\ssrc|link[^>]*\shref)="([^"]+)"/g)]
      .map(m => m[1])
      .filter(ref => !/^https?:/.test(ref));
    assert.ok(refs.length > 5, 'zu wenige Verweise gefunden — Regex prüfen');
    for (const ref of refs) {
      assert.ok(assets.includes(ref), `${ref} wird in der HTML geladen, fehlt aber in sw.js ASSETS`);
    }
  });

  it('enthält alle Dateien in js/ und css/', () => {
    for (const dir of ['js', 'css']) {
      for (const file of fs.readdirSync(path.join(ROOT, dir))) {
        assert.ok(assets.includes(`${dir}/${file}`), `${dir}/${file} fehlt in sw.js ASSETS`);
      }
    }
  });

  it('enthält die App-Seite selbst', () => {
    assert.ok(assets.includes('TrackdayManager.html'));
  });
});

describe('setCacheVersion', () => {
  it('ersetzt den Cache-Namen', () => {
    assert.equal(setCacheVersion("const CACHE = 'trackday-dev';\nrest", 'abc1234'), "const CACHE = 'trackday-abc1234';\nrest");
  });

  it('bricht ab, wenn die Zeile fehlt, statt still eine alte Version auszuliefern', () => {
    assert.throws(() => setCacheVersion('const X = 1;', 'abc'), /nicht gefunden/);
  });

  it('die Quelle in sw.js lässt sich ersetzen', () => {
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    assert.match(setCacheVersion(sw, 'test123'), /const CACHE = 'trackday-test123';/);
  });
});

describe('buildSite (was online geht)', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'trackday-site-'));
  after(() => fs.rmSync(out, { recursive: true, force: true }));
  buildSite(out, 'abc1234');

  it('enthält alle App-Dateien', () => {
    for (const rel of assets) assert.ok(fs.existsSync(path.join(out, rel)), `fehlt im Build: ${rel}`);
  });

  it('setzt die Cache-Version auf den Commit', () => {
    assert.match(fs.readFileSync(path.join(out, 'sw.js'), 'utf8'), /const CACHE = 'trackday-abc1234';/);
  });

  it('enthält keine Entwicklungsdateien', () => {
    for (const dev of ['tests', 'scripts', 'package.json', 'CLAUDE.md', '.github']) {
      assert.ok(!fs.existsSync(path.join(out, dev)), `${dev} gehört nicht online`);
    }
  });

  it('leitet die Startadresse auf die App weiter', () => {
    assert.match(fs.readFileSync(path.join(out, 'index.html'), 'utf8'), /url=TrackdayManager\.html/);
  });
});
