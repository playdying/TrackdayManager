// ── Reine Hilfsfunktionen (kein DOM, kein localStorage) — abgedeckt durch tests/ ──

// ── Zeiten ──

function parseTime(str) {
  if (!str) return null;
  const parts = str.split(':');
  if (parts.length === 2) {
    const mins = parseInt(parts[0], 10);
    const secs = parseFloat(parts[1]);
    if (isNaN(mins) || isNaN(secs)) return null;
    return mins * 60 + secs;
  }
  return null;
}

function formatTime(seconds) {
  if (seconds === null || seconds === undefined) return '—';
  const m = Math.floor(seconds / 60);
  const s = (seconds % 60).toFixed(3).padStart(6, '0');
  return `${m}:${s}`;
}

// Formatiert eine reine Ziffernfolge zu M:SS.mmm (von rechts: 3 Ziffern ms, 2 Ziffern s, Rest min).
// final=true (blur): auf volles Format auffüllen, damit parseTime() die Zeit erkennt.
function formatBestzeitInput(raw, final) {
  let digits = String(raw || '').replace(/\D/g, '').replace(/^0+/, '').slice(0, 7);
  if (!digits) return '';
  if (final) digits = digits.padStart(6, '0');
  if (digits.length <= 3) return digits;
  const ms = digits.slice(-3);
  const rest = digits.slice(0, -3);
  const ss = rest.slice(-2);
  const mm = rest.slice(0, -2);
  return (mm ? mm + ':' : '') + ss + '.' + ms;
}

// ── Werte aus verschachtelten Session-Objekten ──

// Liefert den Wert unter einem Pfad wie 'gabel.druckstufe_klicks' als getrimmten String, oder null wenn leer.
function getRawValue(obj, path) {
  const val = path.split('.').reduce((o, k) => (o != null ? o[k] : undefined), obj);
  if (val === '' || val === undefined || val === null) return null;
  return String(val).trim() || null;
}

function getNumericValue(obj, path) {
  const raw = getRawValue(obj, path);
  if (raw === null) return null;
  const n = parseFloat(raw);
  return isNaN(n) ? null : n;
}

// ── Charts ──

function compareSessionDateTime(a, b) {
  const ad = (a.datum || '') + 'T' + (a.uhrzeit || '');
  const bd = (b.datum || '') + 'T' + (b.uhrzeit || '');
  return ad < bd ? -1 : ad > bd ? 1 : 0;
}

// Kategorien von oben nach unten (erstes Element = höchster Wert = oben im Chart).
function buildCategoryScale(categories) {
  const valueToNum = {};
  const numToLabel = {};
  categories.forEach((v, i) => {
    const num = categories.length - 1 - i;
    valueToNum[v] = num;
    numToLabel[num] = v;
  });
  return { valueToNum, numToLabel, yRange: [0, categories.length - 1] };
}

// Motorrad + Strecke gefiltert → eine Gruppe. Nur Motorrad → eine Gruppe pro Strecke mit ≥ 2 Sessions.
// Ohne Motorrad-Filter → keine Gruppen (Zeiten verschiedener Motorräder sind nicht vergleichbar).
function buildChartGroups(sessions, filterVehicle, filterTrack) {
  if (!filterVehicle) return [];
  if (filterTrack) return [{ track: filterTrack, sessions }];
  const byTrack = {};
  sessions.forEach(s => {
    if (!s.strecke) return;
    (byTrack[s.strecke] = byTrack[s.strecke] || []).push(s);
  });
  return Object.keys(byTrack).sort()
    .filter(t => byTrack[t].length >= 2)
    .map(t => ({ track: t, sessions: byTrack[t] }));
}
