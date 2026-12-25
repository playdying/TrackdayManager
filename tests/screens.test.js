// Prüft die HTML-Ausgabe der Ansichten mit der manipulierten Testdatei aus tests/fixtures.
// Das DOM ist nur so weit nachgebaut, wie die Ansichten es zum Rendern brauchen.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadScripts, createLocalStorage } = require('./helpers/load-app');

const FIXTURE = fs.readFileSync(path.join(__dirname, 'fixtures', 'manipulierte-sicherung.json'), 'utf8');

const unescapeHtml = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'").replace(/&amp;/g, '&');

function createDom() {
  const html = [];      // jedes gesetzte innerHTML
  const byId = {};

  function element(dataset = {}) {
    let inner = '';
    const found = {};
    const listeners = {};
    const el = {
      dataset, style: {}, value: '', textContent: '',
      classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
      get innerHTML() { return inner; },
      set innerHTML(v) { inner = v; html.push(v); for (const k in found) delete found[k]; },
      addEventListener: (type, fn) => { (listeners[type] = listeners[type] || []).push(fn); },
      fire: (type, event = {}) => (listeners[type] || []).forEach(fn => fn({ stopPropagation() {}, target: el, ...event })),
      // [data-xyz] → je Vorkommen im HTML ein Element mit passendem dataset
      querySelectorAll: selector => {
        const m = selector.match(/^\[data-([a-z-]+)\]$/);
        if (!m) return [];
        const key = m[1].replace(/-(\w)/g, (_, c) => c.toUpperCase());
        return found[selector] = found[selector] ||
          [...inner.matchAll(new RegExp(`data-${m[1]}="([^"]*)"`, 'g'))].map(x => element({ [key]: unescapeHtml(x[1]) }));
      },
      querySelector: () => element(),
      closest: () => element(),
      appendChild() {}, append() {}, replaceWith() {}, remove() {}, setAttribute() {}, focus() {}, scrollIntoView() {}
    };
    return el;
  }

  const document = {
    getElementById: id => byId[id] = byId[id] || element(),
    querySelector: () => null,
    querySelectorAll: () => [],
    createElement: () => element(),
    addEventListener() {},
    body: element()
  };
  return { document, html, element };
}

function loadUi() {
  const dom = createDom();
  const app = loadScripts(
    ['js/utils.js', 'js/data.js', 'js/screen-fahrzeuge.js', 'js/screen-wizard.js',
      'js/screen-setup.js', 'js/screen-zeiten.js', 'js/app.js'],
    {
      localStorage: createLocalStorage(),
      globals: {
        document: dom.document,
        window: { addEventListener() {}, innerWidth: 1200 },
        CSS: { escape: s => String(s).replace(/[^\w-]/g, c => '\\' + c) },
        requestAnimationFrame() {},
        setTimeout() {}, clearTimeout() {}
      }
    });
  app.get('(text) => applyImport(parseImportText(text), "replace")')(FIXTURE);
  const output = () => dom.html.join('\n');
  return { app, dom, output, get: app.get };
}

// Die App selbst verwendet nirgends <img> — jedes <img> stammt also aus den Daten
function assertOnlyText(output) {
  assert.ok(output.includes('&lt;img'), 'eingeschleuster Inhalt erscheint als Text');
  const at = output.indexOf('<img');
  assert.equal(at, -1, 'unmaskiert: ' + output.slice(at - 120, at + 80));
}

const clickOn = attr => ({ target: { closest: sel => (sel === `[${attr.name}]` ? { dataset: attr.dataset } : null) } });

describe('manipulierte Daten erscheinen nur als Text', () => {
  it('Motorräder: Karten, aufgeklappt, Bearbeiten und Löschen', () => {
    const ui = loadUi();
    ui.get('ScreenFahrzeuge').render();
    const list = ui.dom.document.getElementById('fahrzeuge-list');
    const id = ui.get('getVehicles()[0].id');
    list.fire('click', clickOn({ name: 'data-toggle', dataset: { toggle: id } }));
    list.fire('click', clickOn({ name: 'data-edit', dataset: { edit: id } }));
    list.fire('click', clickOn({ name: 'data-delete-vehicle', dataset: { deleteVehicle: id } }));
    assertOnlyText(ui.output());
  });

  it('Wizard: Motorrad- und Streckenauswahl', () => {
    const ui = loadUi();
    ui.get('ScreenWizard').start();
    ui.get('ScreenWizard').render();
    const screen = ui.dom.document.getElementById('screen-wizard');
    screen.querySelectorAll('[data-select-vehicle]')[0].fire('click');
    ui.dom.document.getElementById('wiz-luft').value = '"><img src=x>';
    ui.dom.document.getElementById('wizard-next-2').fire('click');
    assert.ok(screen.innerHTML.includes('Zuletzt gefahren'));
    assertOnlyText(ui.output());
  });

  it('Setup: Vorlage und Bearbeiten', () => {
    const ui = loadUi();
    const screen = ui.dom.document.getElementById('screen-setup');
    const session = ui.get('getSessions()[0]');
    ui.get('ScreenSetup').startWithWizardState({
      vehicleId: session.vehicleId, strecke: session.strecke, bedingung: 'trocken', temperatur: {}
    });
    ui.get('ScreenSetup').render();
    assertOnlyText(screen.innerHTML);
    ui.get('ScreenSetup').startWithSession(session);
    ui.get('ScreenSetup').render();
    assertOnlyText(screen.innerHTML);
  });

  it('Sessions: Bestzeiten, Liste und Details', () => {
    const ui = loadUi();
    ui.get('ScreenZeiten').render();
    const content = ui.dom.document.getElementById('zeiten-content');
    const count = content.querySelectorAll('[data-expand-session]').length;
    assert.equal(count, 4);
    for (let i = 0; i < count; i++) content.querySelectorAll('[data-expand-session]')[i].fire('click');
    content.querySelectorAll('[data-delete-session]')[0].fire('click');
    assertOnlyText(ui.output());
  });

  it('Sessions: eine Strecke (große Bestzeit) mit Graphen-Überschriften', () => {
    const ui = loadUi();
    const s = ui.get('getSessions()[0]');
    ui.get('saveFilterPrefs')({ vehicle: s.vehicleId, track: s.strecke, bedingung: 'alle' });
    ui.get('ScreenZeiten').render();
    assert.ok(ui.output().includes('bestzeit-banner'));
    assertOnlyText(ui.output());
  });
});

describe('der Wert 0 wird als 0 angezeigt', () => {
  it('Motorrad: Baujahr, Hubraum und Leistung', () => {
    const ui = loadUi();
    ui.get('ScreenFahrzeuge').render();
    assert.match(ui.output(), /0 · 0 · 0 · 1 Session/);
    ui.dom.document.getElementById('fahrzeuge-list')
      .fire('click', clickOn({ name: 'data-toggle', dataset: { toggle: 'probe-null' } }));
    assert.match(ui.dom.document.getElementById('fahrzeuge-list').innerHTML, /Hubraum<\/span>\s*<span class="kv-value">0</);
  });

  it('Wizard: Motorrad-Auswahl', () => {
    const ui = loadUi();
    ui.get('ScreenWizard').start();
    ui.get('ScreenWizard').render();
    assert.match(ui.output(), /list-item-meta">0 · 0 · 0</);
  });

  it('Sessions: Details mit 0 Klicks, 0 bar, Motor Modus 0', () => {
    const ui = loadUi();
    ui.get('saveFilterPrefs')({ vehicle: 'probe-null' });
    ui.get('ScreenZeiten').render();
    const content = ui.dom.document.getElementById('zeiten-content');
    content.querySelectorAll('[data-expand-session]')[0].fire('click');
    for (const [key, value] of [['Gabel Druckstufe', '0 Klicks'], ['Druck Vorne', '0 bar'], ['Motor Modus', '0'],
      ['Federbein Höhe', '0 mm \\(0\\)']]) {
      assert.match(content.innerHTML, new RegExp(`${key}</span>\\s*<span class="kv-value">${value}<`), key);
    }
  });

  it('Setup: 0 aus der Vorlage steht im Feld', () => {
    const ui = loadUi();
    ui.get('ScreenSetup').startWithSession(ui.get('getSession("probe-null-session")'));
    ui.get('ScreenSetup').render();
    assert.match(ui.output(), /id="gabel-druck" value="0"/);
    assert.match(ui.output(), /id="fb-messpunkt" value="0"/);
  });
});
