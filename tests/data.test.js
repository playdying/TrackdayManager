const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadScripts, createLocalStorage, plain } = require('./helpers/load-app');

const SCRIPTS = ['js/utils.js', 'js/data.js'];
const STORAGE_KEY = 'trackday_v1';

const freshApp = (localStorage = createLocalStorage(), options = {}) =>
  loadScripts(SCRIPTS, { localStorage, ...options });

// Session im alten Format (Version 1): ein Reifen-Objekt mit druck_vorne / druck_hinten
const v1Session = {
  id: 's-old',
  vehicleId: 'v-old',
  datum: '2024-05-01',
  strecke: 'Oschersleben',
  bedingung: 'trocken',
  reifen: { hersteller: 'Pirelli', modell: 'Diablo SC', compound: 'SC1', druck_vorne: 2.1, druck_hinten: 1.9 },
  bestzeit: '1:38.512'
};

const v1Export = () => JSON.stringify({
  version: 1,
  app: 'trackday-manager',
  data: { vehicles: [{ id: 'v-old', name: 'Alte R6' }], sessions: [v1Session] }
});

describe('Speichern und Laden (localStorage)', () => {
  it('startet ohne gespeicherte Daten leer', () => {
    const app = freshApp();
    assert.deepEqual(plain(app.get('DB')), { version: 2, vehicles: [], sessions: [], events: [] });
  });

  it('übersteht kaputte Daten im localStorage', () => {
    const storage = createLocalStorage({ [STORAGE_KEY]: '{kaputt' });
    const app = freshApp(storage, { console: { error: () => {} } });
    assert.equal(app.get('getVehicles()').length, 0);
  });

  it('Motorrad und Session bleiben nach Neustart erhalten', () => {
    const storage = createLocalStorage();
    const app = freshApp(storage);
    const v = app.get('addVehicle({ name: "R6" })');
    app.get(`addSession({ vehicleId: "${v.id}", strecke: "Most", bestzeit: "1:45.000" })`);

    const reloaded = freshApp(storage);
    assert.equal(reloaded.get('getVehicles()')[0].name, 'R6');
    assert.equal(reloaded.get('getSessions()')[0].strecke, 'Most');
  });

  it('migriert Version-1-Daten im localStorage auf das neue Reifenformat', () => {
    const storage = createLocalStorage({
      [STORAGE_KEY]: JSON.stringify({ version: 1, vehicles: [], sessions: [structuredClone(v1Session)], events: [] })
    });
    const app = freshApp(storage);
    const reifen = plain(app.get('getSessions()')[0].reifen);
    assert.deepEqual(reifen.vorne, { hersteller: 'Pirelli', modell: 'Diablo SC', compound: 'SC1', druck: 2.1 });
    assert.equal(reifen.hinten.druck, 1.9);
    assert.equal(JSON.parse(storage.getItem(STORAGE_KEY)).version, 2);
  });
});

describe('Motorräder und Sessions', () => {
  it('neue Session hat alle Felder, auch die Gasgriff-Rolle', () => {
    const app = freshApp();
    const s = plain(app.get('addSession({ vehicleId: "v1", gasgriff_rolle: "RR" })'));
    assert.equal(s.gasgriff_rolle, 'RR');
    assert.equal(s.bedingung, 'trocken');
    assert.ok(s.id);
    assert.ok(s.createdAt);
  });

  it('Gasgriff-Rolle ist optional', () => {
    const app = freshApp();
    assert.equal(app.get('addSession({ vehicleId: "v1" })').gasgriff_rolle, '');
  });

  it('Motorrad löschen entfernt auch seine Sessions', () => {
    const app = freshApp();
    const a = app.get('addVehicle({ name: "A" })');
    const b = app.get('addVehicle({ name: "B" })');
    app.get(`addSession({ vehicleId: "${a.id}" })`);
    app.get(`addSession({ vehicleId: "${b.id}" })`);
    app.get(`deleteVehicle("${a.id}")`);
    assert.deepEqual(plain(app.get('getSessions()')).map(s => s.vehicleId), [b.id]);
  });

  it('letzte Session pro Motorrad (für das Vorausfüllen des Setups)', () => {
    const app = freshApp();
    const first = app.get('addSession({ vehicleId: "v1", notiz: "alt" })');
    first.createdAt = '2026-01-01T10:00:00.000Z';
    app.get('addSession({ vehicleId: "v1", notiz: "neu" })');
    assert.equal(app.get('getLastSessionForVehicle("v1")').notiz, 'neu');
    assert.equal(app.get('getLastSessionForVehicle("unbekannt")'), null);
  });
});

describe('Import: Datei prüfen (parseImportText)', () => {
  const app = freshApp();
  const parseImportText = app.get('parseImportText');

  it('lehnt ungültiges JSON ab', () => {
    assert.throws(() => parseImportText('kein json'), { message: 'Datei konnte nicht gelesen werden.' });
  });

  it('lehnt Dateien anderer Apps ab', () => {
    assert.throws(
      () => parseImportText(JSON.stringify({ app: 'andere-app', version: 2, data: {} })),
      { message: /kein Trackday Manager Export/ }
    );
    assert.throws(() => parseImportText('null'), { message: /kein Trackday Manager Export/ });
  });

  it('lehnt Dateien ohne Version ab', () => {
    assert.throws(
      () => parseImportText(JSON.stringify({ app: 'trackday-manager', data: {} })),
      { message: /Unbekannte Version/ }
    );
  });

  it('nennt die Version, wenn die Datei aus einer neueren App stammt', () => {
    assert.throws(
      () => parseImportText(JSON.stringify({ app: 'trackday-manager', version: 99, data: {} })),
      { message: /Version 99/ }
    );
  });

  it('lehnt Dateien ohne Daten ab', () => {
    assert.throws(
      () => parseImportText(JSON.stringify({ app: 'trackday-manager', version: 2 })),
      { message: 'Datei enthält keine Daten.' }
    );
  });

  it('importiert alte Exporte (Version 1) und migriert die Reifen', () => {
    const data = plain(parseImportText(v1Export()));
    assert.equal(data.vehicles[0].name, 'Alte R6');
    assert.deepEqual(data.sessions[0].reifen.vorne, { hersteller: 'Pirelli', modell: 'Diablo SC', compound: 'SC1', druck: 2.1 });
    assert.equal(data.sessions[0].reifen.hinten.druck, 1.9);
    assert.equal(data.sessions[0].bestzeit, '1:38.512');
  });

  it('importiert Version-2-Exporte ohne neuere Felder wie die Gasgriff-Rolle', () => {
    const data = plain(parseImportText(JSON.stringify({
      app: 'trackday-manager',
      version: 2,
      data: { vehicles: [], sessions: [{ id: 's1', vehicleId: 'v1', strecke: 'Most', elektronik: { tc_stufe: 3 } }] }
    })));
    assert.equal(data.sessions.length, 1);
    assert.equal(data.sessions[0].gasgriff_rolle, undefined);
    assert.deepEqual(data.events, []);
  });

  it('Export und erneuter Import ergeben dieselben Daten', () => {
    const source = freshApp();
    const v = source.get('addVehicle({ name: "R6" })');
    source.get(`addSession({ vehicleId: "${v.id}", strecke: "Spa", gasgriff_rolle: "45", bestzeit: "2:20.004" })`);
    const exported = JSON.stringify(source.get('getExportPayload()'));

    const data = plain(parseImportText(exported));
    assert.deepEqual(data.vehicles, plain(source.get('getVehicles()')));
    assert.deepEqual(data.sessions, plain(source.get('getSessions()')));
  });
});

describe('Import: Daten übernehmen (applyImport)', () => {
  const setup = () => {
    const storage = createLocalStorage();
    const app = freshApp(storage);
    app.get('DB.vehicles.push({ id: "v1", name: "Vorhanden" })');
    app.get('DB.sessions.push({ id: "s1", vehicleId: "v1", notiz: "lokal" })');
    return { app, storage };
  };
  const incoming = {
    vehicles: [{ id: 'v1', name: 'Aus Datei' }, { id: 'v2', name: 'Neu' }],
    sessions: [{ id: 's1', vehicleId: 'v1', notiz: 'aus Datei' }, { id: 's2', vehicleId: 'v2' }],
    events: []
  };

  it('Zusammenführen fügt nur neue Einträge hinzu und behält lokale', () => {
    const { app, storage } = setup();
    app.get('applyImport')(structuredClone(incoming), 'merge');

    assert.deepEqual(plain(app.get('getVehicles()')).map(v => v.name), ['Vorhanden', 'Neu']);
    assert.deepEqual(plain(app.get('getSessions()')).map(s => s.id), ['s1', 's2']);
    assert.equal(app.get('getSession("s1")').notiz, 'lokal');
    assert.equal(JSON.parse(storage.getItem(STORAGE_KEY)).vehicles.length, 2);
  });

  it('zweimal Zusammenführen erzeugt keine Duplikate', () => {
    const { app } = setup();
    app.get('applyImport')(structuredClone(incoming), 'merge');
    app.get('applyImport')(structuredClone(incoming), 'merge');
    assert.equal(app.get('getVehicles()').length, 2);
    assert.equal(app.get('getSessions()').length, 2);
  });

  it('Ersetzen übernimmt genau den Inhalt der Datei', () => {
    const { app, storage } = setup();
    app.get('applyImport')(structuredClone(incoming), 'replace');

    assert.deepEqual(plain(app.get('getVehicles()')).map(v => v.name), ['Aus Datei', 'Neu']);
    assert.equal(app.get('getSession("s1")').notiz, 'aus Datei');
    assert.equal(JSON.parse(storage.getItem(STORAGE_KEY)).sessions.length, 2);
  });

  it('Ersetzen mit einer Datei ohne Events leert die Events', () => {
    const { app } = setup();
    app.get('DB.events.push({ id: "e1" })');
    app.get('applyImport')({ vehicles: [], sessions: [] }, 'replace');
    assert.equal(app.get('getEvents()').length, 0);
  });
});

describe('Letzte Sicherung merken', () => {
  it('ist anfangs leer und bleibt nach Neustart erhalten', () => {
    const storage = createLocalStorage();
    assert.equal(freshApp(storage).get('getLastExport()'), null);
    freshApp(storage).get('setLastExport')('2026-12-14T10:00:00.000Z');
    assert.equal(freshApp(storage).get('getLastExport()'), '2026-12-14T10:00:00.000Z');
  });

  it('liegt getrennt von den Daten', () => {
    const storage = createLocalStorage();
    freshApp(storage).get('setLastExport')();
    assert.equal(storage.getItem(STORAGE_KEY), null);
  });
});

describe('Öltyp als Text', () => {
  it('Text wie „5W“ bleibt erhalten, alte Zahlenwerte auch', () => {
    const app = freshApp();
    const neu = app.get('addSession')({ vehicleId: 'v1', gabel: { oeltyp: 'Motul 5W' } });
    const alt = app.get('addSession')({ vehicleId: 'v1', gabel: { oeltyp: 5 } });
    assert.equal(neu.gabel.oeltyp, 'Motul 5W');
    assert.equal(alt.gabel.oeltyp, 5);
  });
});

describe('getLastSessionForVehicle (Vorlage fürs Setup)', () => {
  const setup = sessions => {
    const app = freshApp();
    sessions.forEach(s => app.get('DB.sessions').push(s));
    return id => app.get('getLastSessionForVehicle')(id)?.id ?? null;
  };

  it('nimmt die Session mit dem neuesten Datum, nicht die zuletzt angelegte', () => {
    const last = setup([
      { id: 'juni', vehicleId: 'v1', datum: '2026-06-20', uhrzeit: '15:30', createdAt: '2026-06-20T15:00:00Z' },
      { id: 'nachgetragen-mai', vehicleId: 'v1', datum: '2026-05-02', uhrzeit: '10:00', createdAt: '2026-12-01T10:00:00Z' }
    ]);
    assert.equal(last('v1'), 'juni');
  });

  it('am selben Tag zählt die Uhrzeit', () => {
    const last = setup([
      { id: 'nachmittag', vehicleId: 'v1', datum: '2026-05-02', uhrzeit: '14:05' },
      { id: 'vormittag', vehicleId: 'v1', datum: '2026-05-02', uhrzeit: '10:20' }
    ]);
    assert.equal(last('v1'), 'nachmittag');
  });

  it('alte Sessions ohne Uhrzeit und createdAt funktionieren', () => {
    const last = setup([
      { id: 'alt', vehicleId: 'v1', datum: '2024-05-01' },
      { id: 'neuer', vehicleId: 'v1', datum: '2024-06-01' }
    ]);
    assert.equal(last('v1'), 'neuer');
  });

  it('nur Sessions des gewählten Motorrads, sonst null', () => {
    const last = setup([{ id: 'r6', vehicleId: 'v2', datum: '2026-07-01' }]);
    assert.equal(last('v1'), null);
    assert.equal(last('v2'), 'r6');
  });
});

describe('Filter der Sessions-Ansicht merken', () => {
  it('bleiben nach Neustart erhalten', () => {
    const storage = createLocalStorage();
    freshApp(storage).get('saveFilterPrefs')({ vehicle: 'v1', track: 'Most', bedingung: 'nass', view: 'analyse' });
    assert.deepEqual(plain(freshApp(storage).get('loadFilterPrefs()')), { vehicle: 'v1', track: 'Most', bedingung: 'nass', view: 'analyse' });
  });

  it('liegen getrennt von den Daten und landen nicht im Export', () => {
    const storage = createLocalStorage();
    const app = freshApp(storage);
    app.get('saveFilterPrefs')({ vehicle: 'v1' });
    assert.equal(storage.getItem(STORAGE_KEY), null);
    assert.equal(JSON.stringify(app.get('getExportPayload()')).includes('v1'), false);
  });

  it('ohne oder mit kaputten gespeicherten Filtern gibt es ein leeres Objekt', () => {
    assert.deepEqual(plain(freshApp().get('loadFilterPrefs()')), {});
    const storage = createLocalStorage({ trackday_filter: '{kaputt' });
    assert.deepEqual(plain(freshApp(storage).get('loadFilterPrefs()')), {});
  });
});
