// Baut die Website für GitHub Pages: kopiert genau die Dateien, die der Service Worker cacht (ASSETS in sw.js),
// plus sw.js selbst nach <ziel> und setzt die Cache-Version auf den Commit. Dadurch bekommt jedes Update eine
// neue Cache-Version und kommt auf iPhone/iPad an, ohne dass sie von Hand erhöht werden muss.
//   node scripts/build-site.js [ziel=_site] [version=dev]
// Wird in .github/workflows/deploy.yml aufgerufen, nur wenn alle Tests grün sind.

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const BASE = '/' + path.basename(ROOT) + '/';
const CACHE_PATTERN = /const CACHE = '[^']*';/;

// Liest die ASSETS-Liste aus sw.js und liefert die Pfade relativ zum Projektordner (z.B. 'js/app.js').
function readAssets(swSource = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8')) {
  const block = swSource.match(/const ASSETS = \[([\s\S]*?)\];/);
  if (!block) throw new Error('ASSETS-Liste in sw.js nicht gefunden');
  return [...block[1].matchAll(/'([^']+)'/g)].map(m => {
    if (!m[1].startsWith(BASE)) throw new Error(`Asset liegt nicht unter ${BASE}: ${m[1]}`);
    return m[1].slice(BASE.length);
  });
}

// Ersetzt den Cache-Namen in sw.js, z.B. 'trackday-dev' → 'trackday-1a2b3c4'.
function setCacheVersion(swSource, version) {
  if (!CACHE_PATTERN.test(swSource)) throw new Error("Zeile const CACHE = '...'; in sw.js nicht gefunden");
  return swSource.replace(CACHE_PATTERN, `const CACHE = 'trackday-${version}';`);
}

const INDEX_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="refresh" content="0; url=TrackdayManager.html">
  <title>Trackday Manager</title>
</head>
<body><a href="TrackdayManager.html">Trackday Manager öffnen</a></body>
</html>
`;

function buildSite(outDir, version) {
  const assets = readAssets();
  fs.rmSync(outDir, { recursive: true, force: true });
  for (const rel of assets) {
    const target = path.join(outDir, rel);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join(ROOT, rel), target);
  }
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  fs.writeFileSync(path.join(outDir, 'sw.js'), setCacheVersion(sw, version));
  // Kurzer Link https://playdying.github.io/TrackdayManager/ leitet auf die App weiter
  fs.writeFileSync(path.join(outDir, 'index.html'), INDEX_HTML);
  return { files: assets.length + 2, version };
}

if (require.main === module) {
  const outDir = path.resolve(ROOT, process.argv[2] || '_site');
  const version = (process.argv[3] || 'dev').slice(0, 7);
  const result = buildSite(outDir, version);
  console.log(`Website gebaut: ${result.files} Dateien in ${outDir}, Cache-Version trackday-${result.version}`);
}

module.exports = { readAssets, setCacheVersion, buildSite };
