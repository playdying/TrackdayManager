// Lokaler Entwicklungs-Server ohne Abhängigkeiten.
// Stellt die App unter /TrackdayManager/ bereit — gleicher Pfad wie auf GitHub Pages,
// damit Service Worker und Manifest (absolute Pfade) auch lokal funktionieren.
//   npm start  →  http://localhost:3000/TrackdayManager/TrackdayManager.html

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { readAssets, setCacheVersion } = require('./build-site');

const ROOT = path.join(__dirname, '..');

// Lokale Cache-Version aus dem jüngsten Änderungszeitpunkt der gecachten Dateien:
// Jede gespeicherte Änderung ergibt einen neuen Service-Worker, der die frischen Dateien lädt.
function localVersion() {
  const files = [...readAssets(), 'sw.js'];
  const newest = Math.max(...files.map(f => fs.statSync(path.join(ROOT, f)).mtimeMs));
  return 'local-' + Math.floor(newest).toString(36);
}
const BASE = '/TrackdayManager/';
const PORT = Number(process.env.PORT) || 3000;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png'
};

http.createServer((req, res) => {
  const urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);

  if (urlPath === '/' || urlPath === BASE.slice(0, -1) || urlPath === BASE) {
    res.writeHead(302, { Location: BASE + 'TrackdayManager.html' });
    return res.end();
  }
  if (!urlPath.startsWith(BASE)) {
    res.writeHead(404);
    return res.end('Not found');
  }

  const file = path.join(ROOT, urlPath.slice(BASE.length));
  if (!file.startsWith(ROOT + path.sep)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.readFile(file, (err, content) => {
    if (err) {
      res.writeHead(404);
      return res.end('Not found');
    }
    if (file === path.join(ROOT, 'sw.js')) {
      content = setCacheVersion(content.toString('utf8'), localVersion());
    }
    res.writeHead(200, {
      'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-store'
    });
    res.end(content);
  });
}).listen(PORT, () => {
  console.log(`Trackday Manager: http://localhost:${PORT}${BASE}TrackdayManager.html`);
});
