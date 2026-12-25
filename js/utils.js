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

// Y-Achse für Zahlenwerte: Bereich und Beschriftungs-Werte (absteigend, oberster zuerst).
// Sind alle Werte gleich, wird der Bereich um den Wert herum geöffnet (Schrittweite passend zur
// Größenordnung, bei Ganzzahlen 1), damit die Linie mittig liegt. Nicht-negative Werte bleiben ≥ 0.
function buildNumericAxis(values, integer) {
  const clean = x => Math.round(x * 1e9) / 1e9;
  const min = Math.min(...values);
  const max = Math.max(...values);

  if (min === max) {
    const d = integer ? 1 : 10 ** (Math.floor(Math.log10(Math.abs(min) || 1)) - 1);
    const lo = min >= 0 && min - d < 0 ? 0 : clean(min - d);
    const hi = clean(min + d);
    const ticks = [hi, min, lo].filter((v, i, arr) => arr.indexOf(v) === i);
    return { min: lo, max: hi, ticks };
  }

  const range = max - min;
  if (integer) {
    let step = 1;
    if (range > 20) step = Math.ceil(range / 4 / 5) * 5;
    else if (range > 8) step = Math.ceil(range / 4);
    else if (range > 4) step = 2;
    const ticks = new Set([Math.round(min), Math.round(max)]);
    for (let v = Math.ceil(min / step) * step; v <= max + 0.001; v += step) ticks.add(Math.round(v));
    return { min, max, ticks: [...ticks].sort((a, b) => b - a) };
  }

  return niceAxis(min, max);
}

// Achse mit runden Schritten (1, 2, 2,5 oder 5 × Zehnerpotenz), etwa targetTicks Linien.
// Bereich wird auf ganze Schritte erweitert, Beschriftungen absteigend (oberste zuerst).
function niceAxis(min, max, targetTicks = 4) {
  const clean = x => Math.round(x * 1e9) / 1e9;
  const raw = (max - min) / Math.max(targetTicks - 1, 1);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const step = clean((norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10) * mag);
  const lo = clean(Math.floor(clean(min / step)) * step);
  const hi = clean(Math.ceil(clean(max / step)) * step);
  const ticks = [];
  for (let v = hi; v >= lo - step / 2; v = clean(v - step)) ticks.push(v);
  return { min: lo, max: hi, ticks, step };
}

// Y-Achse für Rundenzeiten in Sekunden: runde Werte wie 1:50 / 2:00 statt 1:56.992.
// Gleiche Zeiten → ±1 Sekunde, damit die Linie mittig liegt.
function buildTimeAxis(times) {
  const min = Math.min(...times);
  const max = Math.max(...times);
  return min === max ? niceAxis(min - 1, max + 1, 3) : niceAxis(min, max);
}

// Beschriftung einer Zeit-Achse: nur so viele Nachkommastellen, wie die Schrittweite braucht.
// formatTimeTick(110, 10) → '1:50', formatTimeTick(102.5, 0.5) → '1:42.5'
function formatTimeTick(seconds, step) {
  const places = step >= 1 ? 0 : (String(step).split('.')[1] || '').length;
  const total = Number(seconds.toFixed(places));
  const m = Math.floor(total / 60);
  const s = (total - m * 60).toFixed(places);
  return `${m}:${s.padStart(places ? places + 3 : 2, '0')}`;
}

// Graphen einer Strecke vergleichen nur Sessions einer Bedingung (nass ist viel langsamer).
// Liefert die vorhandenen Bedingungen und welche zuerst gezeigt wird (trocken, sofern vorhanden).
function chartConditions(sessions) {
  const available = ['trocken', 'nass'].filter(c =>
    sessions.some(s => (s.bedingung === 'nass' ? 'nass' : 'trocken') === c));
  return { available, initial: available[0] || 'trocken' };
}

// Index des Punkts, dessen x-Position am nächsten an x liegt (Antippen eines Graphen).
function nearestIndex(xs, x) {
  let best = -1, dist = Infinity;
  xs.forEach((px, i) => {
    const d = Math.abs(px - x);
    if (d < dist) { dist = d; best = i; }
  });
  return best;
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

// ── Bestzeiten ──
// Rundenzeiten sind nur vergleichbar bei gleichem Motorrad, gleicher Strecke und gleicher Bedingung.
// Sessions ohne Bedingung (alte Daten) zählen als trocken.

function bestTimeKey(s) {
  return [s.vehicleId || '', s.strecke || '', s.bedingung === 'nass' ? 'nass' : 'trocken'].join('|');
}

// Schnellste Zeit in Sekunden je Vergleichsgruppe: { 'vehicleId|strecke|bedingung': sekunden }
function buildBestTimes(sessions) {
  const best = {};
  sessions.forEach(s => {
    const t = parseTime(s.bestzeit);
    if (t === null) return;
    const k = bestTimeKey(s);
    if (!(k in best) || t < best[k]) best[k] = t;
  });
  return best;
}

// Abstand zur Bestzeit der eigenen Vergleichsgruppe in Sekunden (0 = Bestzeit), null ohne gültige Zeit.
function bestTimeDelta(session, bestTimes) {
  const t = parseTime(session.bestzeit);
  const b = bestTimes[bestTimeKey(session)];
  if (t === null || b === undefined) return null;
  return Math.round((t - b) * 1000) / 1000;
}

// Je Motorrad + Strecke die schnellste trockene und die schnellste nasse Session, alphabetisch nach Strecke.
function buildBestOverview(sessions) {
  const rows = {};
  sessions.forEach(s => {
    const t = parseTime(s.bestzeit);
    if (t === null || !s.strecke) return;
    const k = (s.vehicleId || '') + '|' + s.strecke;
    const row = rows[k] = rows[k] || { vehicleId: s.vehicleId || '', strecke: s.strecke, trocken: null, nass: null };
    const cond = s.bedingung === 'nass' ? 'nass' : 'trocken';
    if (!row[cond] || t < parseTime(row[cond].bestzeit)) row[cond] = s;
  });
  return Object.values(rows).sort((a, b) =>
    a.strecke.localeCompare(b.strecke, 'de') || a.vehicleId.localeCompare(b.vehicleId));
}

// ── Wizard ──

// Zuletzt gefahrene Strecken eines Motorrads, neueste zuerst, ohne Doppelte (auch eigene Strecken).
function recentTracks(sessions, vehicleId, limit = 3) {
  const seen = new Set();
  const out = [];
  sessions
    .filter(s => s.vehicleId === vehicleId && s.strecke)
    .sort((a, b) => compareSessionDateTime(b, a))
    .forEach(s => {
      if (seen.has(s.strecke) || out.length >= limit) return;
      seen.add(s.strecke);
      out.push({ name: s.strecke, km: s.streckeKm || '' });
    });
  return out;
}

// Datum als YYYY-MM-DD in Ortszeit (toISOString wäre UTC und liefert nachts den Vortag).
function localDateString(date) {
  const pad = n => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// ── Sessions-Filter ──

// Prüft gespeicherte Filter gegen die aktuellen Daten. Gibt es nur ein Motorrad, ist es vorgewählt,
// damit die Graphen ohne Umweg erscheinen.
function resolveFilters(saved, vehicleIds, tracks) {
  const s = saved || {};
  let vehicle = vehicleIds.includes(s.vehicle) ? s.vehicle : '';
  if (!vehicle && vehicleIds.length === 1) vehicle = vehicleIds[0];
  const track = tracks.includes(s.track) ? s.track : '';
  const bedingung = ['alle', 'trocken', 'nass'].includes(s.bedingung) ? s.bedingung : 'alle';
  // iPhone: Liste oder Graphen (Analyse) — Liste zuerst, die braucht man an der Strecke
  const view = s.view === 'analyse' ? 'analyse' : 'liste';
  return { vehicle, track, bedingung, view };
}

// ── −/+ Tasten im Setup ──

// Nächster Wert beim Tippen auf − oder +: rastet auf die Schrittweite ein, nie unter min.
// Leeres Feld startet bei start (z.B. 2.0 bar), sonst bei min.
function stepValue(current, direction, step, { min = 0, start = null } = {}) {
  const decimals = (String(step).split('.')[1] || '').length;
  const round = v => Number(v.toFixed(decimals));
  const cur = parseFloat(String(current ?? '').replace(',', '.'));
  if (isNaN(cur)) return round(start ?? min);
  const snapped = Math.round(cur / step) * step;
  // Liegt der Wert zwischen zwei Rasten (z.B. 2.33 bei 0.05), geht der erste Schritt nur bis zur nächsten Raste
  const next = Math.abs(snapped - cur) > 1e-9
    ? (direction > 0 ? Math.ceil(cur / step) * step : Math.floor(cur / step) * step)
    : snapped + direction * step;
  return round(Math.max(min, next));
}

// Hat sich ein Feld gegenüber der letzten Session geändert? Zahlen werden als Zahlen verglichen (2.1 = 2.10).
function valueChanged(current, previous) {
  const a = String(current ?? '').trim();
  const b = String(previous ?? '').trim();
  if (a === b) return false;
  if (a !== '' && b !== '' && !isNaN(Number(a)) && !isNaN(Number(b))) return Number(a) !== Number(b);
  return true;
}

// ── Texte ──

// Alles, was aus gespeicherten oder importierten Daten in innerHTML landet, muss hier durch —
// sonst könnte eine manipulierte Sicherungsdatei Code einschleusen. 0 bleibt '0', fehlend wird ''.
function escapeHtml(value) {
  if (!value && value !== 0) return '';
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// Datum für die Anzeige: '2026-05-16' → '16.05.2026'. Alles andere bleibt unverändert (vor innerHTML escapen).
function formatDate(dateStr) {
  if (!dateStr) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr));
  return m ? `${m[3]}.${m[2]}.${m[1]}` : String(dateStr);
}

// Ist ein Wert eingetragen? 0 zählt, leer und fehlend nicht.
function hasValue(value) {
  return value === 0 || Boolean(value);
}

// Zahl für die Anzeige mit deutschem Komma: 4.555 → '4,555', 2.10 → '2,1'. Leer/ungültig → ''.
// Rundenzeiten (1:42.870) bleiben bewusst mit Punkt, wie auf Zeitnahme-Monitoren.
function formatDecimal(value, maxDecimals = 3) {
  if (value === '' || value === null || value === undefined) return '';
  const text = String(value).trim();
  const n = typeof value === 'number' ? value : (text === '' ? NaN : Number(text.replace(',', '.')));
  if (isNaN(n)) return text; // Text wie „Motul 5W“ unverändert
  return String(parseFloat(n.toFixed(maxDecimals))).replace('.', ',');
}

// Tage seit der letzten Sicherung (Export), null wenn noch nie gesichert.
function backupAgeDays(lastIso, now = new Date()) {
  if (!lastIso) return null;
  const last = new Date(lastIso);
  if (isNaN(last)) return null;
  const day = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.max(0, Math.round((day(now) - day(last)) / 86400000));
}

// Vorschlag für den Export-Dateinamen mit Datum, damit sich Sicherungen nicht überschreiben
function exportFileName(date = new Date()) {
  return `Trackday-${localDateString(date)}`;
}

// Anzahl mit passendem Wort: countLabel(1, 'Motorrad', 'Motorräder') → '1 Motorrad'
function countLabel(n, singular, pluralForm) {
  return `${n} ${n === 1 ? singular : pluralForm}`;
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
