// Meldet den Service Worker (Offline-Cache) an. Eigene Datei, weil die CSP in TrackdayManager.html
// kein eingebettetes Skript zulässt.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/TrackdayManager/sw.js', { scope: '/TrackdayManager/' });
  });
}
