const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadScripts, plain } = require('./helpers/load-app');

const app = loadScripts(['js/utils.js']);
const {
  parseTime, formatTime, formatBestzeitInput,
  getRawValue, getNumericValue,
  compareSessionDateTime, buildCategoryScale, buildChartGroups, buildNumericAxis
} = Object.fromEntries([
  'parseTime', 'formatTime', 'formatBestzeitInput',
  'getRawValue', 'getNumericValue',
  'compareSessionDateTime', 'buildCategoryScale', 'buildChartGroups', 'buildNumericAxis'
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

  it('unterschiedliche Kommawerte: 4 gleichmäßige Linien von Max bis Min', () => {
    assert.deepEqual(axis([2.0, 2.3], false), { min: 2, max: 2.3, ticks: [2.3, 2.2, 2.1, 2] });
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
