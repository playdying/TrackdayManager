const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const { loadScripts } = require('./helpers/load-app');

const ROOT = path.join(__dirname, '..');

// Sperrt die .gitignore des Projekts den Pfad? Lokale Sperren (.git/info/exclude, globale
// Git-Einstellung) zählen nicht, weil sie in anderen Kopien des Projekts fehlen.
function lockedByGitignore(file) {
  const result = spawnSync('git', ['check-ignore', '--no-index', '--verbose', file], { cwd: ROOT, encoding: 'utf8' });
  assert.ok(result.status === 0 || result.status === 1, `git check-ignore fehlgeschlagen: ${result.stderr || result.error}`);
  const match = result.stdout.match(/^(.*?):\d+:(.*)\t/);
  return Boolean(match) && match[1] === '.gitignore' && !match[2].startsWith('!');
}

describe('Sicherungsdateien gelangen nicht ins Repo (.gitignore)', () => {
  it('sperrt den vorgeschlagenen Exportnamen', () => {
    const app = loadScripts(['js/utils.js']);
    const name = app.get('exportFileName(new Date(2026, 11, 20))') + '.json';
    assert.ok(lockedByGitignore(name), name);
  });

  it('sperrt eigene und alte Namen', () => {
    for (const name of ['Sicherung.json', 'trackday-export-2026-05-16 (2).json']) {
      assert.ok(lockedByGitignore(name), name);
    }
  });

  it('lässt die JSON-Dateien des Projekts durch', () => {
    for (const name of ['manifest.json', 'package.json']) {
      assert.ok(!lockedByGitignore(name), name);
    }
  });
});
