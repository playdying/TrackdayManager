const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const GITHUB = path.join(__dirname, '..', '.github');

describe('GitHub Actions (Paket 002)', () => {
  it('jede Action ist auf eine Commit-Kennung festgesetzt, mit Version als Kommentar', () => {
    const dir = path.join(GITHUB, 'workflows');
    for (const file of fs.readdirSync(dir)) {
      const lines = fs.readFileSync(path.join(dir, file), 'utf8').split(/\r?\n/);
      for (const line of lines.filter(l => /^\s*(-\s+)?uses:/.test(l))) {
        assert.match(line, /uses:\s+[\w.\/-]+@[0-9a-f]{40}\s+# v\d+\.\d+\.\d+$/, `${file}: ${line.trim()}`);
      }
    }
  });

  it('Dependabot hält die Actions aktuell', () => {
    const config = fs.readFileSync(path.join(GITHUB, 'dependabot.yml'), 'utf8');
    assert.match(config, /^version: 2$/m);
    assert.match(config, /package-ecosystem: github-actions/);
  });
});
