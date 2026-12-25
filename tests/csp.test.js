const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'TrackdayManager.html'), 'utf8');

const meta = html.match(/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]*)"/);

// 'script-src' → ["'self'"]
const policy = Object.fromEntries(
  (meta ? meta[1] : '').split(';').map(part => part.trim().split(/\s+/)).filter(p => p[0])
    .map(([name, ...values]) => [name, values])
);

describe('Content Security Policy (TrackdayManager.html)', () => {
  it('steht als Meta-Zeile vor allem, was geladen wird', () => {
    assert.ok(meta, 'CSP-Meta-Zeile fehlt');
    assert.ok(meta.index < html.search(/<(script|link)\b/), 'die CSP gilt nur für das, was nach ihr kommt');
  });

  it('erlaubt Skripte nur von der eigenen Seite', () => {
    assert.deepEqual(policy['script-src'], ["'self'"]);
    assert.deepEqual(policy['default-src'], ["'self'"]);
    for (const name of ['script-src-elem', 'script-src-attr', 'worker-src']) {
      assert.equal(policy[name], undefined, `${name} würde script-src überstimmen`);
    }
  });

  it('lässt feste style-Angaben und Google Fonts zu', () => {
    assert.ok(policy['style-src'].includes("'unsafe-inline'"));
    assert.ok(policy['style-src'].includes('https://fonts.googleapis.com'));
    assert.ok(policy['font-src'].includes('https://fonts.gstatic.com'));
  });

  it('die HTML hat kein eingebettetes Skript', () => {
    for (const [, attrs, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      assert.match(attrs, /\ssrc="/, 'Skript ohne src: ' + body.trim().slice(0, 60));
      assert.equal(body.trim(), '');
    }
  });

  // Die CSP blockiert solche Handler still — die Funktion dahinter wäre ohne Meldung in der App tot
  it('weder HTML noch Screens nutzen onclick="…" oder javascript:-Adressen', () => {
    const files = ['TrackdayManager.html', ...fs.readdirSync(path.join(ROOT, 'js')).map(f => `js/${f}`)];
    for (const file of files) {
      const source = fs.readFileSync(path.join(ROOT, file), 'utf8');
      assert.doesNotMatch(source, /<[a-z][^<>]*\son[a-z]+\s*=|javascript:/i, file);
    }
  });
});
