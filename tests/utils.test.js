const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadScripts, plain } = require('./helpers/load-app');

const app = loadScripts(['js/utils.js']);
const {
  parseTime, formatTime, formatBestzeitInput,
  getRawValue, getNumericValue,
  compareSessionDateTime, buildCategoryScale, buildChartGroups, buildNumericAxis,
  bestTimeKey, buildBestTimes, bestTimeDelta, buildBestOverview,
  recentTracks, localDateString, resolveFilters, countLabel,
  stepValue, valueChanged,
  niceAxis, buildTimeAxis, formatTimeTick, chartConditions, nearestIndex,
  formatDecimal, backupAgeDays, exportFileName
} = Object.fromEntries([
  'formatDecimal', 'backupAgeDays', 'exportFileName',
  'stepValue', 'valueChanged',
  'niceAxis', 'buildTimeAxis', 'formatTimeTick', 'chartConditions', 'nearestIndex',
  'parseTime', 'formatTime', 'formatBestzeitInput',
  'getRawValue', 'getNumericValue',
  'compareSessionDateTime', 'buildCategoryScale', 'buildChartGroups', 'buildNumericAxis',
  'bestTimeKey', 'buildBestTimes', 'bestTimeDelta', 'buildBestOverview',
  'recentTracks', 'localDateString', 'resolveFilters', 'countLabel'
].map(name => [name, app.get(name)]));

describe('parseTime', () => {
  it('liest M:SS.mmm in Sekunden', () => {
    assert.equal(parseTime('2:04.381'), 124.381);
    assert.equal(parseTime('0:58.123'), 58.123);
  });

  it('liefert null für leere oder ungültige Eingaben', () => {
    for (const input of ['', null, undefined, '124.381', 'a:bc', '1:2:3']) {
      assert.equal(parseTime(input), null, `Eingabe: ${input}`);
    }
  });
});

describe('formatTime', () => {
  it('formatiert Sekunden als M:SS.mmm', () => {
    assert.equal(formatTime(124.381), '2:04.381');
    assert.equal(formatTime(58.123), '0:58.123');
  });

  it('zeigt einen Strich ohne Wert', () => {
    assert.equal(formatTime(null), '—');
    assert.equal(formatTime(undefined), '—');
  });

  it('ist die Umkehrung von parseTime', () => {
    for (const t of ['1:38.512', '2:20.004', '0:59.999']) {
      assert.equal(formatTime(parseTime(t)), t);
    }
  });
});

describe('formatBestzeitInput (Bestzeit-Eingabe nur mit Ziffern)', () => {
  it('formatiert beim Tippen von rechts', () => {
    assert.equal(formatBestzeitInput('204381', false), '2:04.381');
    assert.equal(formatBestzeitInput('58123', false), '58.123');
    assert.equal(formatBestzeitInput('12', false), '12');
  });

  it('füllt beim Verlassen des Feldes auf volles Format auf', () => {
    assert.equal(formatBestzeitInput('58123', true), '0:58.123');
    assert.equal(formatBestzeitInput('204', true), '0:00.204');
  });

  it('ignoriert Trennzeichen, damit Tippen am PC weiter funktioniert', () => {
    assert.equal(formatBestzeitInput('2:04.381', false), '2:04.381');
    assert.equal(formatBestzeitInput('2:04.381', true), '2:04.381');
  });

  it('liefert leer bei leerer Eingabe oder nur Nullen', () => {
    assert.equal(formatBestzeitInput('', true), '');
    assert.equal(formatBestzeitInput('000', true), '');
    assert.equal(formatBestzeitInput(null, true), '');
  });

  it('begrenzt auf 7 Ziffern', () => {
    assert.equal(formatBestzeitInput('12345678', false), '12:34.567');
  });

  it('erzeugt beim Verlassen immer etwas, das parseTime versteht', () => {
    for (const digits of ['204381', '58123', '204', '1']) {
      assert.notEqual(parseTime(formatBestzeitInput(digits, true)), null, `Eingabe: ${digits}`);
    }
    assert.equal(parseTime(formatBestzeitInput('204381', true)), 124.381);
  });
});

describe('getRawValue / getNumericValue', () => {
  const session = {
    gabel: { druckstufe_klicks: 12, zugstufe_klicks: 0, oeltyp: '' },
    elektronik: { tc_modus: ' B ' },
    reifen: { vorne: { druck: '2.1' } }
  };

  it('liest verschachtelte Pfade', () => {
    assert.equal(getRawValue(session, 'gabel.druckstufe_klicks'), '12');
    assert.equal(getNumericValue(session, 'reifen.vorne.druck'), 2.1);
  });

  it('behandelt 0 als gültigen Wert', () => {
    assert.equal(getRawValue(session, 'gabel.zugstufe_klicks'), '0');
    assert.equal(getNumericValue(session, 'gabel.zugstufe_klicks'), 0);
  });

  it('trimmt Text', () => {
    assert.equal(getRawValue(session, 'elektronik.tc_modus'), 'B');
  });

  it('liefert null für leere oder fehlende Felder (alte Sessions)', () => {
    assert.equal(getRawValue(session, 'gabel.oeltyp'), null);
    assert.equal(getRawValue(session, 'gasgriff_rolle'), null);
    assert.equal(getRawValue(session, 'federbein.hoehe_mm'), null);
    assert.equal(getRawValue({}, 'a.b.c'), null);
  });

  it('liefert null für Text bei numerischem Zugriff', () => {
    assert.equal(getNumericValue(session, 'elektronik.tc_modus'), null);
  });
});

describe('compareSessionDateTime', () => {
  it('sortiert nach Datum und Uhrzeit, älteste zuerst', () => {
    const sessions = [
      { id: 'c', datum: '2026-06-02', uhrzeit: '09:00' },
      { id: 'b', datum: '2026-06-01', uhrzeit: '14:30' },
      { id: 'a', datum: '2026-06-01', uhrzeit: '' },
      { id: 'd', datum: '2026-06-02', uhrzeit: '15:00' }
    ];
    assert.deepEqual(sessions.sort(compareSessionDateTime).map(s => s.id), ['a', 'b', 'c', 'd']);
  });
});

describe('buildCategoryScale', () => {
  it('Motor Modus: A oben, C unten', () => {
    const scale = plain(buildCategoryScale(['A', 'B', 'C']));
    assert.deepEqual(scale.valueToNum, { A: 2, B: 1, C: 0 });
    assert.deepEqual(scale.numToLabel, { 0: 'C', 1: 'B', 2: 'A' });
    assert.deepEqual(scale.yRange, [0, 2]);
  });

  it('Gasgriff Rolle: RR liegt zwischen 50 und 45', () => {
    const { valueToNum } = buildCategoryScale(['50', 'RR', '45', '40', '35']);
    assert.ok(valueToNum['50'] > valueToNum.RR);
    assert.ok(valueToNum.RR > valueToNum['45']);
    assert.equal(valueToNum['35'], 0);
  });
});

describe('buildNumericAxis (Y-Achse der Graphen)', () => {
  const axis = (values, integer) => plain(buildNumericAxis(values, integer));

  it('gleiche Kommawerte: Linie mittig, Achse in passender Größenordnung', () => {
    assert.deepEqual(axis([2.2, 2.2], false), { min: 2.1, max: 2.3, ticks: [2.3, 2.2, 2.1] });
    assert.deepEqual(axis([820, 820], false), { min: 810, max: 830, ticks: [830, 820, 810] });
  });

  it('gleiche Ganzzahlen: Schrittweite 1', () => {
    assert.deepEqual(axis([12, 12], true), { min: 11, max: 13, ticks: [13, 12, 11] });
  });

  it('gleiche Werte bei 0: keine negativen Werte auf der Achse', () => {
    assert.deepEqual(axis([0, 0], true), { min: 0, max: 1, ticks: [1, 0] });
  });

  it('gleiche Rundenzeiten: Abstand 10 Sekunden', () => {
    const { ticks } = axis([104.9, 104.9], false);
    assert.deepEqual(ticks, [114.9, 104.9, 94.9]);
  });

  it('der Wert selbst ist bei gleichen Werten immer beschriftet', () => {
    for (const [v, integer] of [[2.15, false], [28, false], [6, true], [0.5, false]]) {
      const a = axis([v, v], integer);
      assert.ok(a.ticks.includes(v), `Wert ${v}`);
      assert.ok(a.min < v || v === 0, `min unter ${v}`);
      assert.ok(a.max > v, `max über ${v}`);
    }
  });

  it('unterschiedliche Kommawerte: runde Schritte von Max bis Min', () => {
    const a = axis([2.0, 2.3], false);
    assert.deepEqual(a.ticks, [2.3, 2.2, 2.1, 2]);
    assert.equal(a.min, 2);
    assert.equal(a.max, 2.3);
  });

  it('Reifendruck 2,1 bis 2,3: keine krummen Werte wie 2,23', () => {
    const { ticks } = axis([2.1, 2.2, 2.3], false);
    assert.ok(ticks.every(t => Math.round(t * 20) === t * 20), `Ticks: ${ticks}`);
  });

  it('unterschiedliche Ganzzahlen: nur ganze Zahlen auf der Achse', () => {
    const { ticks } = axis([10, 12, 11], true);
    assert.deepEqual(ticks, [12, 11, 10]);
    assert.ok(axis([3, 30], true).ticks.every(Number.isInteger));
  });
});

describe('buildChartGroups', () => {
  const s = (id, strecke) => ({ id, strecke });
  const sessions = [
    s(1, 'Oschersleben'), s(2, 'Most'), s(3, 'Oschersleben'),
    s(4, 'Spa'), s(5, 'Most'), s(6, ''), s(7, '')
  ];

  it('ohne Motorrad-Filter keine Charts', () => {
    assert.deepEqual(plain(buildChartGroups(sessions, '', '')), []);
    assert.deepEqual(plain(buildChartGroups(sessions, '', 'Most')), []);
  });

  it('Motorrad + Strecke: genau eine Gruppe mit allen gefilterten Sessions', () => {
    const groups = plain(buildChartGroups(sessions, 'v1', 'Most'));
    assert.equal(groups.length, 1);
    assert.equal(groups[0].track, 'Most');
    assert.equal(groups[0].sessions.length, sessions.length);
  });

  it('nur Motorrad: eine Gruppe pro Strecke mit mindestens 2 Sessions, alphabetisch', () => {
    const groups = plain(buildChartGroups(sessions, 'v1', ''));
    assert.deepEqual(groups.map(g => g.track), ['Most', 'Oschersleben']);
    assert.deepEqual(groups[0].sessions.map(x => x.id), [2, 5]);
  });

  it('ignoriert Sessions ohne Strecke', () => {
    const groups = plain(buildChartGroups(sessions, 'v1', ''));
    assert.ok(!groups.some(g => g.track === ''));
  });
});

// Beispieldaten wie beim UX-Test: eine Suzuki auf zwei Strecken, trocken und nass, dazu ein zweites Motorrad
const lap = (id, strecke, bedingung, bestzeit, extra = {}) =>
  ({ id, vehicleId: 'gsxr', strecke, bedingung, bestzeit, datum: '2026-05-01', uhrzeit: '10:00', ...extra });
const laps = [
  lap('o1', 'Oschersleben', 'trocken', '1:44.512'),
  lap('o2', 'Oschersleben', 'trocken', '1:42.870'),
  lap('o3', 'Oschersleben', 'nass', '1:58.904'),
  lap('a1', 'Assen IDM Kurs', 'trocken', '1:52.340'),
  lap('a2', 'Assen IDM Kurs', 'trocken', '1:51.102'),
  lap('a3', 'Assen IDM Kurs', 'nass', '2:08.771'),
  lap('r6', 'Oschersleben', 'trocken', '1:40.000', { vehicleId: 'r6' })
];

describe('Bestzeiten je Motorrad, Strecke und Bedingung', () => {
  const best = buildBestTimes(laps);
  const delta = id => bestTimeDelta(laps.find(s => s.id === id), best);

  it('jede Strecke hat ihre eigene Bestzeit', () => {
    assert.equal(delta('o2'), 0);
    assert.equal(delta('a2'), 0, 'Assen-Bestzeit wird nicht mit Oschersleben verglichen');
    assert.equal(delta('a1'), 1.238);
  });

  it('nass wird nur mit nass verglichen', () => {
    assert.equal(delta('o3'), 0);
    assert.equal(delta('a3'), 0);
  });

  it('ein anderes Motorrad zählt nicht als Bestzeit', () => {
    assert.equal(delta('o1'), 1.642);
    assert.equal(delta('r6'), 0);
  });

  it('Sessions ohne Bedingung (alte Daten) zählen als trocken', () => {
    assert.equal(bestTimeKey({ vehicleId: 'v', strecke: 'Most' }), 'v|Most|trocken');
  });

  it('ohne gültige Zeit gibt es keinen Abstand', () => {
    assert.equal(bestTimeDelta(lap('x', 'Most', 'trocken', ''), best), null);
    assert.equal(bestTimeDelta(lap('y', 'Most', 'trocken', '1:30.000'), best), null);
  });
});

describe('buildBestOverview (Bestzeiten-Übersicht oben in Sessions)', () => {
  it('eine Zeile je Motorrad und Strecke mit trockener und nasser Bestzeit, alphabetisch', () => {
    const rows = plain(buildBestOverview(laps.filter(s => s.vehicleId === 'gsxr')));
    assert.deepEqual(rows.map(r => r.strecke), ['Assen IDM Kurs', 'Oschersleben']);
    assert.equal(rows[1].trocken.id, 'o2');
    assert.equal(rows[1].nass.id, 'o3');
  });

  it('verschiedene Motorräder auf derselben Strecke bekommen eigene Zeilen', () => {
    const rows = plain(buildBestOverview(laps.filter(s => s.strecke === 'Oschersleben')));
    assert.equal(rows.length, 2);
    assert.deepEqual(rows.map(r => r.trocken.id), ['o2', 'r6']);
  });

  it('fehlt eine Bedingung, bleibt sie leer', () => {
    const rows = buildBestOverview(laps.filter(s => s.bedingung === 'trocken' && s.vehicleId === 'gsxr'));
    assert.ok(rows.every(r => r.nass === null));
  });

  it('ignoriert Sessions ohne Zeit oder Strecke', () => {
    assert.deepEqual(plain(buildBestOverview([lap('x', 'Most', 'trocken', ''), lap('y', '', 'trocken', '1:30.000')])), []);
  });
});

describe('recentTracks (zuletzt gefahrene Strecken im Wizard)', () => {
  const s = (strecke, datum, vehicleId = 'v1', streckeKm = '') => ({ strecke, datum, uhrzeit: '10:00', vehicleId, streckeKm });
  const sessions = [
    s('Oschersleben', '2026-05-02', 'v1', '3.667'),
    s('Assen IDM Kurs', '2026-06-20'),
    s('Oschersleben', '2026-07-01', 'v1', '3.667'),
    s('Bilster Berg', '2026-04-01', 'v1', '4.2'),
    s('Most', '2026-08-01', 'v2')
  ];

  it('neueste zuerst, ohne Doppelte, nur das gewählte Motorrad', () => {
    assert.deepEqual(plain(recentTracks(sessions, 'v1')).map(t => t.name), ['Oschersleben', 'Assen IDM Kurs', 'Bilster Berg']);
  });

  it('übernimmt die Länge, auch bei eigenen Strecken', () => {
    assert.deepEqual(plain(recentTracks(sessions, 'v1'))[2], { name: 'Bilster Berg', km: '4.2' });
  });

  it('begrenzt die Anzahl', () => {
    assert.equal(recentTracks(sessions, 'v1', 2).length, 2);
  });

  it('ohne Sessions keine Vorschläge', () => {
    assert.deepEqual(plain(recentTracks(sessions, 'neu')), []);
  });
});

describe('localDateString', () => {
  it('nimmt das Datum in Ortszeit, auch kurz nach Mitternacht', () => {
    assert.equal(localDateString(new Date(2026, 4, 3, 0, 30)), '2026-05-03');
    assert.equal(localDateString(new Date(2026, 11, 31, 23, 59)), '2026-12-31');
  });
});

describe('resolveFilters (gespeicherte Filter der Sessions-Ansicht)', () => {
  const tracks = ['Oschersleben', 'Assen IDM Kurs'];

  it('ein einziges Motorrad ist automatisch gewählt', () => {
    assert.deepEqual(plain(resolveFilters({}, ['v1'], tracks)), { vehicle: 'v1', track: '', bedingung: 'alle', view: 'liste' });
  });

  it('iPhone-Ansicht: Liste als Standard, Analyse wird gemerkt', () => {
    assert.equal(resolveFilters({ view: 'analyse' }, [], []).view, 'analyse');
    assert.equal(resolveFilters({ view: 'quatsch' }, [], []).view, 'liste');
  });

  it('bei mehreren Motorrädern ohne gespeicherte Auswahl bleibt es bei allen', () => {
    assert.equal(resolveFilters({}, ['v1', 'v2'], tracks).vehicle, '');
  });

  it('übernimmt gültige gespeicherte Filter', () => {
    const saved = { vehicle: 'v2', track: 'Assen IDM Kurs', bedingung: 'nass', view: 'analyse' };
    assert.deepEqual(plain(resolveFilters(saved, ['v1', 'v2'], tracks)), saved);
  });

  it('verwirft gelöschte Motorräder, unbekannte Strecken und ungültige Bedingungen', () => {
    const saved = { vehicle: 'weg', track: 'Spa', bedingung: 'matsch' };
    assert.deepEqual(plain(resolveFilters(saved, ['v1', 'v2'], tracks)), { vehicle: '', track: '', bedingung: 'alle', view: 'liste' });
  });

  it('kommt mit fehlenden gespeicherten Daten zurecht', () => {
    assert.equal(resolveFilters(null, [], []).bedingung, 'alle');
  });
});

describe('stepValue (−/+ Tasten im Setup)', () => {
  it('Klicks: ganze Schritte', () => {
    assert.equal(stepValue('12', 1, 1), 13);
    assert.equal(stepValue('12', -1, 1), 11);
  });

  it('Federvorspannung: halbe Umdrehungen', () => {
    assert.equal(stepValue('5', 1, 0.5), 5.5);
    assert.equal(stepValue('5.5', -1, 0.5), 5);
  });

  it('Reifendruck: 0,05 bar ohne Rundungsfehler', () => {
    assert.equal(stepValue('2.3', -1, 0.05), 2.25);
    assert.equal(stepValue('2.25', 1, 0.05), 2.3);
    assert.equal(stepValue('1.9', 1, 0.05), 1.95);
  });

  it('Werte zwischen zwei Rasten springen zur nächsten Raste', () => {
    assert.equal(stepValue('2.33', 1, 0.05), 2.35);
    assert.equal(stepValue('2.33', -1, 0.05), 2.3);
  });

  it('geht nicht unter das Minimum', () => {
    assert.equal(stepValue('0', -1, 1), 0);
    assert.equal(stepValue('0.5', -1, 1), 0);
  });

  it('leeres Feld startet beim Startwert oder beim Minimum', () => {
    assert.equal(stepValue('', 1, 0.05, { start: 2 }), 2);
    assert.equal(stepValue('', 1, 1), 0);
    assert.equal(stepValue(null, -1, 1), 0);
  });

  it('versteht Komma als Dezimaltrenner', () => {
    assert.equal(stepValue('2,3', 1, 0.05), 2.35);
  });
});

describe('niceAxis / buildTimeAxis (runde Achsenwerte)', () => {
  it('Rundenzeiten trocken und nass: volle 10 Sekunden', () => {
    const a = plain(buildTimeAxis([111.102, 112.34, 128.771]));
    assert.equal(a.step, 10);
    assert.deepEqual(a.ticks, [130, 120, 110]);
  });

  it('enge Zeiten: ganze Sekunden', () => {
    const a = plain(buildTimeAxis([102.87, 104.512]));
    assert.equal(a.step, 1);
    assert.deepEqual(a.ticks, [105, 104, 103, 102]);
  });

  it('sehr enge Zeiten: Zehntel', () => {
    const a = plain(buildTimeAxis([102.87, 103.1]));
    assert.ok(a.step < 1);
    assert.ok(a.min <= 102.87 && a.max >= 103.1);
  });

  it('gleiche Zeiten: Bereich um den Wert herum', () => {
    const a = plain(buildTimeAxis([100, 100]));
    assert.ok(a.min < 100 && a.max > 100);
  });

  it('der Bereich umfasst immer alle Werte', () => {
    for (const [lo, hi] of [[1.7, 2.35], [12, 17], [0.3, 0.9], [318, 322]]) {
      const a = niceAxis(lo, hi);
      assert.ok(a.min <= lo && a.max >= hi, `${lo}–${hi}: ${a.min}–${a.max}`);
    }
  });
});

describe('formatTimeTick (Beschriftung der Zeit-Achse)', () => {
  it('volle Sekunden ohne Nachkommastellen', () => {
    assert.equal(formatTimeTick(110, 10), '1:50');
    assert.equal(formatTimeTick(120, 10), '2:00');
    assert.equal(formatTimeTick(62, 1), '1:02');
  });

  it('Zehntel und Hundertstel je nach Schrittweite', () => {
    assert.equal(formatTimeTick(102.5, 0.5), '1:42.5');
    assert.equal(formatTimeTick(102.25, 0.25), '1:42.25');
    assert.equal(formatTimeTick(61.1, 0.1), '1:01.1');
  });

  it('rundet nicht auf 1:60', () => {
    assert.equal(formatTimeTick(119.9999, 1), '2:00');
  });
});

describe('chartConditions (Graphen trennen trocken und nass)', () => {
  it('beide vorhanden: trocken zuerst', () => {
    const c = plain(chartConditions([{ bedingung: 'nass' }, { bedingung: 'trocken' }]));
    assert.deepEqual(c, { available: ['trocken', 'nass'], initial: 'trocken' });
  });

  it('nur nass: nass zuerst', () => {
    assert.equal(chartConditions([{ bedingung: 'nass' }]).initial, 'nass');
  });

  it('alte Sessions ohne Bedingung zählen als trocken', () => {
    assert.deepEqual(plain(chartConditions([{}])).available, ['trocken']);
  });
});

describe('nearestIndex (Punkt im Graphen antippen)', () => {
  it('findet den nächsten Punkt', () => {
    assert.equal(nearestIndex([10, 100, 200], 90), 1);
    assert.equal(nearestIndex([10, 100, 200], 190), 2);
  });

  it('ohne Punkte -1', () => {
    assert.equal(nearestIndex([], 50), -1);
  });
});

describe('valueChanged (Änderung zur letzten Session)', () => {
  it('gleiche Zahlen in anderer Schreibweise sind keine Änderung', () => {
    assert.equal(valueChanged('2.10', 2.1), false);
    assert.equal(valueChanged('12', 12), false);
  });

  it('andere Werte sind eine Änderung', () => {
    assert.equal(valueChanged('13', 12), true);
    assert.equal(valueChanged('B', 'A'), true);
  });

  it('Feld neu ausgefüllt oder geleert ist eine Änderung', () => {
    assert.equal(valueChanged('12', ''), true);
    assert.equal(valueChanged('', 12), true);
  });

  it('beide leer oder gleicher Text ist keine Änderung', () => {
    assert.equal(valueChanged('', undefined), false);
    assert.equal(valueChanged(' Pirelli ', 'Pirelli'), false);
  });
});

describe('formatDecimal (Komma statt Punkt in der Anzeige)', () => {
  it('Streckenlänge und Reifendruck mit Komma', () => {
    assert.equal(formatDecimal('4.555'), '4,555');
    assert.equal(formatDecimal(2.1), '2,1');
    assert.equal(formatDecimal('2.10'), '2,1');
  });

  it('ganze Zahlen ohne Komma', () => {
    assert.equal(formatDecimal(12), '12');
    assert.equal(formatDecimal('318'), '318');
    assert.equal(formatDecimal(0), '0');
  });

  it('rundet auf die gewünschten Stellen', () => {
    assert.equal(formatDecimal(43 / 16, 3), '2,688');
    assert.equal(formatDecimal(2.2549, 2), '2,25');
  });

  it('leere Werte bleiben leer, Text bleibt Text', () => {
    assert.equal(formatDecimal(''), '');
    assert.equal(formatDecimal(null), '');
    assert.equal(formatDecimal('5W'), '5W');
    assert.equal(formatDecimal('Motul'), 'Motul');
  });

  it('versteht schon vorhandenes Komma', () => {
    assert.equal(formatDecimal('2,3'), '2,3');
  });
});

describe('backupAgeDays (Letzte Sicherung)', () => {
  const now = new Date(2026, 11, 14, 10, 0);

  it('noch nie gesichert → null', () => {
    assert.equal(backupAgeDays(null, now), null);
    assert.equal(backupAgeDays('kaputt', now), null);
  });

  it('zählt Kalendertage', () => {
    assert.equal(backupAgeDays(new Date(2026, 11, 14, 8, 0).toISOString(), now), 0);
    assert.equal(backupAgeDays(new Date(2026, 11, 13, 23, 0).toISOString(), now), 1);
    assert.equal(backupAgeDays(new Date(2026, 10, 14, 10, 0).toISOString(), now), 30);
  });
});

describe('exportFileName', () => {
  it('enthält das Datum, damit sich Sicherungen nicht überschreiben', () => {
    assert.equal(exportFileName(new Date(2026, 11, 14)), 'Trackday-2026-12-14');
  });
});

describe('countLabel', () => {
  it('Einzahl und Mehrzahl', () => {
    assert.equal(countLabel(1, 'Motorrad', 'Motorräder'), '1 Motorrad');
    assert.equal(countLabel(2, 'Motorrad', 'Motorräder'), '2 Motorräder');
    assert.equal(countLabel(0, 'Session', 'Sessions'), '0 Sessions');
  });
});

describe('escapeHtml', () => {
  const escapeHtml = app.get('escapeHtml');

  it('macht Sonderzeichen zu Text', () => {
    assert.equal(escapeHtml(`<img src="x" alt='y'> & Co`),
      '&lt;img src=&quot;x&quot; alt=&#39;y&#39;&gt; &amp; Co');
  });

  it('behält 0 als 0', () => {
    assert.equal(escapeHtml(0), '0');
    assert.equal(escapeHtml('0'), '0');
  });

  it('gibt für leer und fehlend einen leeren Text', () => {
    for (const value of ['', null, undefined]) assert.equal(escapeHtml(value), '');
  });
});

describe('formatDate', () => {
  const formatDate = app.get('formatDate');

  it('zeigt JJJJ-MM-TT als TT.MM.JJJJ', () => {
    assert.equal(formatDate('2026-05-16'), '16.05.2026');
  });

  it('gibt für leer und fehlend einen leeren Text', () => {
    for (const value of ['', null, undefined]) assert.equal(formatDate(value), '');
  });

  it('lässt alles andere unverändert', () => {
    assert.equal(formatDate('<b>x</b>'), '<b>x</b>');
    assert.equal(formatDate('16.05.2026'), '16.05.2026');
    assert.equal(formatDate(20260516), '20260516');
  });
});
