// Lädt die Browser-Skripte der App in eine isolierte Node-VM — ohne Build-Schritt,
// genau so wie TrackdayManager.html sie per <script> nacheinander lädt.

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..', '..');

function createLocalStorage(initial = {}) {
  const store = { ...initial };
  return {
    getItem: key => (key in store ? store[key] : null),
    setItem: (key, value) => { store[key] = String(value); },
    removeItem: key => { delete store[key]; },
    _store: store
  };
}

function loadScripts(files, { localStorage = createLocalStorage(), console: con = console, globals = {} } = {}) {
  const context = vm.createContext({ localStorage, crypto: globalThis.crypto, console: con, ...globals });
  for (const file of files) {
    const code = fs.readFileSync(path.join(ROOT, file), 'utf8');
    vm.runInContext(code, context, { filename: file });
  }
  return {
    localStorage,
    // Wertet einen Ausdruck im App-Kontext aus — nötig für top-level const wie DB oder STRECKEN
    get: expr => vm.runInContext(expr, context)
  };
}

// Objekte aus der VM haben andere Prototypen (anderer Realm) — für deepStrictEqual normalisieren.
const plain = value => JSON.parse(JSON.stringify(value));

module.exports = { createLocalStorage, loadScripts, plain };
