// ── Screen Zeiten: Bestzeiten & Graph ──

const ScreenZeiten = (() => {

  let _filterVehicle = '';
  let _filterTrack = '';
  let _filterBedingung = 'alle';
  const expandedSessions = new Set();
  let _deleteConfirmId = null;
  let _setupChartIdxByTrack = {};
  let _highlightId = null;
  let _view = 'liste';          // iPhone: 'liste' oder 'analyse' (Graphen); breit ist beides sichtbar
  let _groupCond = {};          // Strecke → 'trocken' | 'nass' für die Graphen dieser Strecke
  let _selected = {};           // Strecke → angetippte Session (in beiden Graphen markiert)

  // Nach dem Speichern: diese Session beim nächsten Anzeigen kurz hervorheben und in den Blick scrollen
  function highlight(id) {
    _highlightId = id;
  }

  const SETUP_PARAMS = [
    { key: 'reifen.vorne.druck',           label: 'Reifen Druck Vorne',        unit: 'bar' },
    { key: 'reifen.hinten.druck',          label: 'Reifen Druck Hinten',       unit: 'bar' },
    { key: 'gabel.druckstufe_klicks',      label: 'Gabel Druckstufe',          unit: 'Klicks', integer: true },
    { key: 'gabel.zugstufe_klicks',        label: 'Gabel Zugstufe',            unit: 'Klicks', integer: true },
    { key: 'gabel.federvorspannung',       label: 'Gabel Federvorspannung',    unit: 'Umdr.' },
    { key: 'gabel.negativfederweg_mm',     label: 'Gabel Negativfederweg',     unit: 'mm' },
    { key: 'gabel.durchstreckung_mm',      label: 'Gabel Durchstreckung',      unit: 'mm' },
    { key: 'gabel.oelstand_mm',            label: 'Gabel Öllevel',             unit: 'mm' },
    { key: 'federbein.druckstufe_klicks',  label: 'Federbein Druckstufe',      unit: 'Klicks', integer: true },
    { key: 'federbein.zugstufe_klicks',    label: 'Federbein Zugstufe',        unit: 'Klicks', integer: true },
    { key: 'federbein.federvorspannung',   label: 'Federbein Federvorspannung',unit: 'Umdr.' },
    { key: 'federbein.negativfederweg_mm', label: 'Federbein Negativfederweg', unit: 'mm' },
    { key: 'federbein.hoehe_mm',           label: 'Federbein Höhe',            unit: 'mm' },
    { key: 'sekundaer.ritzel',             label: 'Ritzel',                    unit: 'Z.', integer: true },
    { key: 'sekundaer.kettenrad',          label: 'Kettenrad',                 unit: 'Z.', integer: true },
    { key: 'elektronik.tc_stufe',          label: 'TC Stufe',                  unit: '', integer: true },
    { key: 'elektronik.tc_modus',          label: 'Motor Modus',               unit: '', categorical: true, categories: ['A', 'B', 'C'] },
    { key: 'gasgriff_rolle',               label: 'Gasgriff Rolle',            unit: '', categorical: true, categories: ['50', 'RR', '45', '40', '35'] },
    { key: 'temperatur.luft',              label: 'Lufttemperatur',            unit: '°C' },
    { key: 'temperatur.asphalt',           label: 'Asphalttemperatur',         unit: '°C' },
  ];

  function render() {
    const tracks = [...new Set(getSessions().map(s => s.strecke).filter(Boolean))];
    const f = resolveFilters(loadFilterPrefs(), getVehicles().map(v => v.id), tracks);
    _filterVehicle = f.vehicle;
    _filterTrack = f.track;
    _filterBedingung = f.bedingung;
    _view = f.view;

    // Gerade gespeicherte Session muss sichtbar sein → Filter, die sie ausblenden, anpassen
    const saved = _highlightId ? getSession(_highlightId) : null;
    if (saved) {
      _view = 'liste';
      if (_filterVehicle && _filterVehicle !== saved.vehicleId) _filterVehicle = saved.vehicleId;
      if (_filterTrack && _filterTrack !== saved.strecke) _filterTrack = saved.strecke;
      if (_filterBedingung !== 'alle' && _filterBedingung !== saved.bedingung) _filterBedingung = 'alle';
      _savePrefs();
    }

    const el = document.getElementById('screen-zeiten');
    el.innerHTML = `
      <div class="screen-header">
        <span class="screen-title">Sessions</span>
        ${App.settingsButton()}
      </div>
      <div class="filter-bar" id="zeiten-filter-bar"></div>
      <div class="scroll-content zeiten-layout" id="zeiten-content"></div>`;

    _renderFilters();
    _renderContent();
  }

  function _renderFilters() {
    const bar = document.getElementById('zeiten-filter-bar');
    const vehicles = getVehicles();
    const allSessions = getSessions();
    const tracks = [...new Set(allSessions.map(s => s.strecke).filter(Boolean))];

    const vehicleLabel = _filterVehicle
      ? _esc(vehicles.find(v => v.id === _filterVehicle)?.name || 'Motorrad')
      : 'Alle Motorräder';
    const trackLabel = _filterTrack ? _esc(_filterTrack) : 'Alle Strecken';

    bar.innerHTML = `
      <button class="filter-chip ${_filterVehicle ? 'active' : ''}" id="filter-vehicle-btn">
        ${vehicleLabel}
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="margin-left:5px;flex-shrink:0"><polyline points="6 9 12 15 18 9"/></svg>
      </button>
      <button class="filter-chip ${_filterTrack ? 'active' : ''}" id="filter-track-btn">
        ${trackLabel}
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="margin-left:5px;flex-shrink:0"><polyline points="6 9 12 15 18 9"/></svg>
      </button>
      <div class="filter-break"></div>
      <button class="filter-chip ${_filterBedingung === 'alle' ? 'active' : ''}" data-cond="alle">Alle</button>
      <button class="filter-chip ${_filterBedingung === 'trocken' ? 'active' : ''}" data-cond="trocken">☀ Trocken</button>
      <button class="filter-chip ${_filterBedingung === 'nass' ? 'active' : ''}" data-cond="nass">🌧 Nass</button>
    `;

    document.getElementById('filter-vehicle-btn').addEventListener('click', () => {
      const options = [
        { label: 'Alle Motorräder', value: '' },
        ...vehicles.map(v => ({ label: v.name, value: v.id }))
      ];
      _openFilterSheet('Motorrad', options, _filterVehicle, val => {
        _filterVehicle = val;
        _applyFilters();
      });
    });

    document.getElementById('filter-track-btn').addEventListener('click', () => {
      const options = [
        { label: 'Alle Strecken', value: '' },
        ...tracks.map(t => ({ label: t, value: t }))
      ];
      _openFilterSheet('Strecke', options, _filterTrack, val => {
        _filterTrack = val;
        _applyFilters();
      });
    });

    bar.querySelectorAll('[data-cond]').forEach(btn => {
      btn.addEventListener('click', () => {
        _filterBedingung = btn.dataset.cond;
        _applyFilters();
      });
    });

    if (!bar.dataset.dragScroll) {
      _enableDragScroll(bar);
      bar.dataset.dragScroll = '1';
    }
  }

  // Filter merken (übersteht App-Neustart) und Ansicht neu aufbauen
  function _applyFilters() {
    _savePrefs();
    _setupChartIdxByTrack = {};
    _selected = {};
    _renderFilters();
    _renderContent();
  }

  function _savePrefs() {
    saveFilterPrefs({ vehicle: _filterVehicle, track: _filterTrack, bedingung: _filterBedingung, view: _view });
  }

  function _enableDragScroll(el) {
    let startX = 0;
    let scrollLeft = 0;
    let dragging = false;
    let moved = false;

    el.addEventListener('mousedown', e => {
      dragging = true;
      moved = false;
      startX = e.pageX - el.getBoundingClientRect().left;
      scrollLeft = el.scrollLeft;
      el.classList.add('dragging');
    });

    window.addEventListener('mouseup', () => {
      dragging = false;
      el.classList.remove('dragging');
    });

    window.addEventListener('mousemove', e => {
      if (!dragging) return;
      const x = e.pageX - el.getBoundingClientRect().left;
      const walk = x - startX;
      if (Math.abs(walk) > 4) moved = true;
      el.scrollLeft = scrollLeft - walk;
    });

    el.addEventListener('click', e => {
      if (moved) e.stopPropagation();
    }, true);
  }

  function _renderContent() {
    const el = document.getElementById('zeiten-content');
    const allSessions = getSessions();

    let filtered = allSessions.filter(s => {
      if (_filterVehicle && s.vehicleId !== _filterVehicle) return false;
      if (_filterTrack && s.strecke !== _filterTrack) return false;
      if (_filterBedingung !== 'alle' && s.bedingung !== _filterBedingung) return false;
      return true;
    });

    filtered = filtered.sort((a, b) => {
      const da = new Date(a.datum + 'T' + (a.uhrzeit || '00:00'));
      const db = new Date(b.datum + 'T' + (b.uhrzeit || '00:00'));
      return da - db;
    });

    // Bestzeit und Abstand je Motorrad + Strecke + Bedingung, unabhängig vom Filter
    const bestTimes = buildBestTimes(allSessions);
    const overview = buildBestOverview(filtered);

    // filtered ist nach Datum aufsteigend sortiert → Sessions jeder Gruppe auch
    const chartGroups = buildChartGroups(filtered, _filterVehicle, _filterTrack);

    const _dateOf = x => new Date((x.datum || '') + 'T' + (x.uhrzeit || ''));
    const timelineItems = filtered
      .slice()
      .sort((a, b) => _dateOf(b) - _dateOf(a));

    // Drei Bereiche: Handy untereinander (Bestzeiten, Graphen, Liste),
    // ab Tablet-Breite links Bestzeiten + Liste, rechts die Graphen (Raster in app.css)
    // iPhone: Umschalter Liste / Graphen (CSS blendet den anderen Bereich aus; breit ist beides sichtbar)
    el.classList.toggle('has-charts', chartGroups.length > 0);
    el.classList.toggle('view-analyse', _view === 'analyse');
    el.innerHTML = `
      <div class="zeiten-best">
        ${_buildBestBanner(overview)}
        ${chartGroups.length ? `
        <div class="seg view-toggle">
          <button class="${_view === 'liste' ? 'active' : ''}" data-view="liste">Liste</button>
          <button class="${_view === 'analyse' ? 'active' : ''}" data-view="analyse">Graphen</button>
        </div>` : ''}
      </div>

      ${chartGroups.length ? `
      <div class="zeiten-charts">
        ${chartGroups.map((g, i) => _buildChartGroup(g, i)).join('')}
      </div>` : ''}

      <div class="zeiten-list">
      ${timelineItems.length === 0 ? `
      <div class="empty-state">
        <svg class="empty-state-icon" width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2">
          <circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/>
        </svg>
        <p class="empty-state-title">Noch keine Sessions</p>
        <p class="empty-state-text">Tippe auf + um deine erste Trackday-Session zu erfassen.</p>
      </div>` : `
      <div class="card-label">${countLabel(filtered.length, 'Session', 'Sessions')}</div>
      ${timelineItems.map(s => _buildHistoryEntry(s, bestTimes)).join('')}
      `}
      <div style="height:8px"></div>
      </div>`;

    el.querySelectorAll('[data-view]').forEach(btn => {
      btn.addEventListener('click', () => {
        _view = btn.dataset.view;
        _savePrefs();
        _renderContent();
      });
    });

    // Zeile der Bestzeiten-Übersicht antippen → auf Motorrad + Strecke filtern
    el.querySelectorAll('[data-best-track]').forEach(row => {
      row.addEventListener('click', () => {
        _filterVehicle = row.dataset.bestVehicle;
        _filterTrack = row.dataset.bestTrack;
        _applyFilters();
        document.getElementById('screen-zeiten').scrollTop = 0;
      });
    });

    // Event listeners for session list
    el.querySelectorAll('[data-expand-session]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.expandSession;
        expandedSessions.has(id) ? expandedSessions.delete(id) : expandedSessions.add(id);
        _deleteConfirmId = null;
        _renderContent();
      });
    });

    el.querySelectorAll('[data-edit-session]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const session = getSessions().find(s => s.id === btn.dataset.editSession);
        if (!session) return;
        ScreenSetup.startWithSession(session);
        ScreenSetup.render();
        App.navigate('setup');
      });
    });

    el.querySelectorAll('[data-delete-session]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        _deleteConfirmId = _deleteConfirmId === btn.dataset.deleteSession ? null : btn.dataset.deleteSession;
        _renderContent();
      });
    });

    el.querySelectorAll('[data-confirm-delete-session]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        deleteSession(btn.dataset.confirmDeleteSession);
        expandedSessions.delete(btn.dataset.confirmDeleteSession);
        _deleteConfirmId = null;
        _renderContent();
      });
    });

    el.querySelectorAll('[data-cancel-delete-session]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        _deleteConfirmId = null;
        _renderContent();
      });
    });

    if (_highlightId) {
      const entry = el.querySelector(`[data-expand-session="${_highlightId}"]`)?.closest('.history-entry');
      if (entry) {
        entry.classList.add('just-saved');
        requestAnimationFrame(() => entry.scrollIntoView({ block: 'center' }));
      }
      _highlightId = null;
    }

    // Graphen erst zeichnen, wenn sie sichtbar sind (Canvas braucht die echte Breite)
    chartGroups.forEach((g, i) => _renderGroupCharts(g, i));
  }

  // ── Graphen je Strecke ──
  // Rundenzeit- und Setup-Graph einer Strecke teilen sich die x-Achse (eine Stelle je Session) und die Auswahl:
  // Ein angetippter Punkt ist in beiden Graphen markiert. Verglichen wird nur innerhalb einer Bedingung.

  const _condOf = s => (s.bedingung === 'nass' ? 'nass' : 'trocken');

  function _buildChartGroup(g, i) {
    const conds = chartConditions(g.sessions);
    if (_filterBedingung !== 'alle') _groupCond[g.track] = _filterBedingung;
    if (!conds.available.includes(_groupCond[g.track])) _groupCond[g.track] = conds.initial;
    const cond = _groupCond[g.track];
    const showCondToggle = _filterBedingung === 'alle' && conds.available.length > 1;

    return `
      <div class="chart-group" data-group="${i}" style="margin-top:${i === 0 ? '0' : '22px'}">
        ${!_filterTrack || showCondToggle ? `
        <div class="chart-group-head">
          <div class="group-title">${!_filterTrack ? _esc(g.track) : ''}</div>
          ${showCondToggle ? `
          <div class="seg seg-small">
            <button class="${cond === 'trocken' ? 'active' : ''}" data-group-cond="trocken">Trocken</button>
            <button class="${cond === 'nass' ? 'active' : ''}" data-group-cond="nass">Nass</button>
          </div>` : ''}
        </div>` : ''}
        <div class="chart-container lap-chart">
          <div class="card-label">Rundenzeiten ${cond}, älteste links</div>
          <canvas class="zeiten-chart" height="160"></canvas>
          <div class="chart-info"></div>
        </div>
        <div class="setup-chart-wrapper"></div>
      </div>`;
  }

  function _renderGroupCharts(g, i) {
    const wrap = document.querySelector(`.chart-group[data-group="${i}"]`);
    if (!wrap || !wrap.offsetWidth) return; // ausgeblendet (iPhone, Ansicht „Liste“)

    wrap.querySelectorAll('[data-group-cond]').forEach(btn => {
      btn.onclick = () => {
        _groupCond[g.track] = btn.dataset.groupCond;
        delete _selected[g.track];
        _setupChartIdxByTrack[g.track] = _setupChartIdxByTrack[g.track] || 0;
        wrap.outerHTML = _buildChartGroup(g, i);
        _renderGroupCharts(g, i);
      };
    });

    const cond = _groupCond[g.track];
    const sessions = g.sessions.filter(s => _condOf(s) === cond);
    const timed = sessions.filter(s => parseTime(s.bestzeit) !== null);
    const best = timed.reduce((a, b) => (!a || parseTime(b.bestzeit) < parseTime(a.bestzeit) ? b : a), null);
    const ctx = {
      track: g.track,
      sessions,
      bestId: best?.id || null,
      redraw: () => _renderGroupCharts(g, i)
    };

    // Rundenzeiten
    const lapBox = wrap.querySelector('.lap-chart');
    if (timed.length >= 2) {
      const times = timed.map(s => parseTime(s.bestzeit));
      const axis = buildTimeAxis(times);
      _drawLineChart(lapBox.querySelector('canvas'), ctx, {
        points: timed.map(s => ({ idx: sessions.indexOf(s), value: parseTime(s.bestzeit), session: s })),
        min: axis.min, max: axis.max, ticks: axis.ticks,
        fmtY: t => formatTimeTick(t, axis.step)
      });
      _setInfo(lapBox, ctx, s => s.bestzeit || 'ohne Zeit');
    } else {
      lapBox.querySelector('canvas').remove();
      lapBox.querySelector('.chart-info').textContent =
        `Für einen Verlauf braucht es mindestens 2 Sessions ${cond} mit Zeit.`;
    }

    _renderSetupCarousel(wrap.querySelector('.setup-chart-wrapper'), ctx);
  }

  // Zeile unter dem Graphen: Details zum angetippten Punkt
  function _setInfo(box, ctx, valueOf) {
    const info = box.querySelector('.chart-info');
    const sel = ctx.sessions.find(s => s.id === _selected[ctx.track]);
    if (!sel) {
      info.textContent = 'Punkt antippen für Details';
      info.classList.remove('has-selection');
      return;
    }
    const parts = [_formatDate(sel.datum) + (sel.uhrzeit ? ' ' + sel.uhrzeit : ''), valueOf(sel)];
    if (sel.bestzeit && !valueOf(sel).includes(sel.bestzeit)) parts.push('Runde ' + sel.bestzeit);
    info.textContent = parts.join(' · ') + (sel.id === ctx.bestId ? '  ★ Bestzeit' : '');
    info.classList.add('has-selection');
  }

  // ── Setup-Vergleich ──

  function _renderSetupCarousel(wrapper, ctx) {
    const { sessions, track } = ctx;
    const activeParams = SETUP_PARAMS.filter(p => p.categorical
      ? sessions.filter(s => getRawValue(s, p.key) !== null).length >= 2
      : sessions.filter(s => getNumericValue(s, p.key) !== null).length >= 2);

    if (activeParams.length === 0) { wrapper.innerHTML = ''; return; }

    let idx = _setupChartIdxByTrack[track] || 0;
    if (idx >= activeParams.length || idx < 0) idx = 0;
    _setupChartIdxByTrack[track] = idx;

    const current = activeParams[idx];
    const hasPrev = idx > 0;
    const hasNext = idx < activeParams.length - 1;
    const goTo = newIdx => {
      _setupChartIdxByTrack[track] = newIdx;
      _renderSetupCarousel(wrapper, ctx);
    };

    wrapper.innerHTML = `
      <div class="chart-container">
        <div class="setup-chart-head">
          <button class="btn-icon setup-prev" ${hasPrev ? '' : 'disabled'} aria-label="Vorheriger Setup-Wert">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
          </button>
          <button class="setup-picker" aria-label="Setup-Wert wählen">
            <span class="card-label" style="margin-bottom:0">Setup-Vergleich ${idx + 1} von ${activeParams.length}</span>
            <span class="setup-picker-label">
              ${_esc(current.label)}${current.unit ? `<span class="setup-picker-unit"> (${current.unit})</span>` : ''}
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
            </span>
          </button>
          <button class="btn-icon setup-next" ${hasNext ? '' : 'disabled'} aria-label="Nächster Setup-Wert">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
          </button>
        </div>
        <canvas class="setup-chart" height="160"></canvas>
        <div class="chart-info"></div>
      </div>`;

    wrapper.querySelector('.setup-prev').addEventListener('click', () => hasPrev && goTo(idx - 1));
    wrapper.querySelector('.setup-next').addEventListener('click', () => hasNext && goTo(idx + 1));
    wrapper.querySelector('.setup-picker').addEventListener('click', () => {
      const options = activeParams.map((p, n) => ({ label: p.label + (p.unit ? ` (${p.unit})` : ''), value: String(n) }));
      _openFilterSheet('Setup-Wert', options, String(idx), val => goTo(Number(val)));
    });

    // Wischen zum Blättern
    const container = wrapper.querySelector('.chart-container');
    let touchStartX = 0;
    container.addEventListener('touchstart', e => { touchStartX = e.touches[0].clientX; }, { passive: true });
    container.addEventListener('touchend', e => {
      const diff = touchStartX - e.changedTouches[0].clientX;
      if (Math.abs(diff) > 50) {
        if (diff > 0 && hasNext) goTo(idx + 1);
        if (diff < 0 && hasPrev) goTo(idx - 1);
      }
    }, { passive: true });

    const unit = current.unit ? ' ' + current.unit : '';
    let points, axis, fmtY, labelOf;
    if (current.categorical) {
      const categories = current.categories
        ? current.categories.slice()
        : [...new Set(sessions.map(s => getRawValue(s, current.key)).filter(v => v !== null))].sort();
      const scale = buildCategoryScale(categories);
      points = sessions
        .filter(s => getRawValue(s, current.key) !== null)
        .map(s => ({ idx: sessions.indexOf(s), value: scale.valueToNum[getRawValue(s, current.key)] ?? 0, session: s }));
      axis = { min: scale.yRange[0], max: scale.yRange[1], ticks: Object.keys(scale.numToLabel).map(Number).sort((a, b) => b - a) };
      fmtY = v => scale.numToLabel[v] ?? String(v);
      labelOf = s => `${getRawValue(s, current.key) ?? '—'}`;
    } else {
      points = sessions
        .filter(s => getNumericValue(s, current.key) !== null)
        .map(s => ({ idx: sessions.indexOf(s), value: getNumericValue(s, current.key), session: s }));
      axis = buildNumericAxis(points.map(p => p.value), current.integer || false);
      fmtY = v => (Number.isInteger(v) ? String(v) : parseFloat(v.toFixed(2)).toString()) + unit;
      labelOf = s => {
        const v = getNumericValue(s, current.key);
        return v === null ? '—' : `${parseFloat(v.toFixed(2))}${unit}`;
      };
    }

    _drawLineChart(wrapper.querySelector('canvas'), ctx, { points, min: axis.min, max: axis.max, ticks: axis.ticks, fmtY });
    _setInfo(container, ctx, labelOf);
  }

  // ── Linien-Graph (Rundenzeiten und Setup-Werte) ──
  // x: eine Stelle je Session der Strecke (gleich in beiden Graphen), y: Wert. Bestzeit-Session gelb,
  // angetippte Session mit hellem Ring. Antippen wählt den nächsten Punkt.

  function _drawLineChart(canvas, ctx, { points, min, max, ticks, fmtY }) {
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const W = canvas.getBoundingClientRect().width;
    if (!W) return;
    const H = 160;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.height = H + 'px';

    const c = canvas.getContext('2d');
    c.scale(dpr, dpr);
    const C = _chartColors();

    const pad = { top: 16, right: 16, bottom: 36, left: 64 };
    const cW = W - pad.left - pad.right;
    const cH = H - pad.top - pad.bottom;
    const n = ctx.sessions.length;
    const range = max - min || 1;
    const inset = 14; // Abstand der äußeren Punkte zur Beschriftung und zum Rand
    const toX = i => pad.left + inset + (n <= 1 ? (cW - 2 * inset) / 2 : (i / (n - 1)) * (cW - 2 * inset));
    const toY = v => pad.top + ((max - v) / range) * cH;

    // Gitter + y-Beschriftung
    c.strokeStyle = C.border;
    c.lineWidth = 1;
    c.fillStyle = C.muted;
    c.font = `12px 'Barlow', sans-serif`;
    c.textAlign = 'right';
    ticks.forEach(v => {
      const y = toY(v);
      c.beginPath();
      c.moveTo(pad.left, y);
      c.lineTo(W - pad.right, y);
      c.stroke();
      c.fillText(fmtY(v), pad.left - 6, y + 4);
    });

    // x-Beschriftung: Datum, höchstens etwa 4 Stück
    c.textAlign = 'center';
    const step = Math.max(1, Math.ceil(n / 4));
    ctx.sessions.forEach((s, i) => {
      if (i % step === 0 || i === n - 1) c.fillText(_shortDate(s.datum), toX(i), H - 8);
    });

    if (points.length >= 2) {
      c.strokeStyle = C.accent;
      c.lineWidth = 2;
      c.lineJoin = 'round';
      c.beginPath();
      points.forEach((p, k) => (k === 0 ? c.moveTo(toX(p.idx), toY(p.value)) : c.lineTo(toX(p.idx), toY(p.value))));
      c.stroke();

      c.fillStyle = C.accentFill;
      c.lineTo(toX(points[points.length - 1].idx), H - pad.bottom);
      c.lineTo(toX(points[0].idx), H - pad.bottom);
      c.closePath();
      c.fill();
    }

    const selectedId = _selected[ctx.track];
    points.forEach(p => {
      const x = toX(p.idx), y = toY(p.value);
      const isBest = p.session.id === ctx.bestId;
      if (p.session.id === selectedId) {
        c.strokeStyle = C.text;
        c.lineWidth = 2;
        c.beginPath();
        c.arc(x, y, 10, 0, Math.PI * 2);
        c.stroke();
      }
      c.fillStyle = isBest ? C.highlight : C.surface2;
      c.strokeStyle = isBest ? C.highlight : C.accent;
      c.lineWidth = 2;
      c.beginPath();
      c.arc(x, y, isBest ? 6 : 4.5, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    });

    // Antippen: nächsten Punkt wählen, beide Graphen der Strecke neu zeichnen
    canvas.onclick = e => {
      const rect = canvas.getBoundingClientRect();
      const k = nearestIndex(points.map(p => toX(p.idx)), e.clientX - rect.left);
      if (k < 0) return;
      const id = points[k].session.id;
      _selected[ctx.track] = _selected[ctx.track] === id ? undefined : id;
      ctx.redraw();
    };
  }

  // ── Filter Sheet ──

  function _openFilterSheet(title, options, current, onSelect) {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-handle"></div>
        <div class="modal-title">${title} wählen</div>
        <div id="filter-sheet-options">
          ${options.map(opt => `
            <div class="filter-sheet-option ${opt.value === current ? 'active' : ''}" data-value="${_esc(opt.value)}">
              <span>${_esc(opt.label)}</span>
              ${opt.value === current ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>` : ''}
            </div>`).join('')}
        </div>
        <div style="height:8px"></div>
      </div>`;

    document.body.appendChild(overlay);
    overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });

    overlay.querySelectorAll('.filter-sheet-option').forEach(opt => {
      opt.addEventListener('click', () => {
        onSelect(opt.dataset.value);
        overlay.remove();
      });
    });
  }

  // ── Bestzeiten oben ──
  // Eine Strecke: große Bestzeit (trocken, darunter nass). Mehrere: eine Zeile je Strecke, antippbar.

  function _buildBestBanner(rows) {
    if (!rows.length) return '';
    const vehicleName = id => getVehicle(id)?.name || '';

    if (rows.length === 1) {
      const r = rows[0];
      const main = r.trocken || r.nass;
      const other = r.trocken ? r.nass : null;
      return `
      <div class="bestzeit-banner">
        <div>
          <div class="bestzeit-label">Bestzeit ${_esc(r.strecke)}</div>
          <div class="bestzeit-value">${_esc(main.bestzeit)}</div>
          <div class="bestzeit-meta">
            ${[_formatDate(main.datum), getVehicles().length > 1 ? vehicleName(r.vehicleId) : '', main.reifen?.vorne?.hersteller]
              .filter(Boolean).map(_esc).join(' · ')}
          </div>
          ${other ? `
          <div class="bestzeit-other">Nass: <strong>${_esc(other.bestzeit)}</strong> · ${_formatDate(other.datum)}</div>` : ''}
        </div>
        <div><span class="badge badge-${main.bedingung === 'nass' ? 'nass' : 'trocken'}">${main.bedingung === 'nass' ? 'nass' : 'trocken'}</span></div>
      </div>`;
    }

    const showVehicle = new Set(rows.map(r => r.vehicleId)).size > 1;
    return `
      <div class="bestzeit-banner bestzeit-overview">
        <div class="best-row best-row-head">
          <span class="bestzeit-label">Bestzeiten</span>
          <span class="best-row-time"><span class="badge badge-trocken">trocken</span></span>
          <span class="best-row-time"><span class="badge badge-nass">nass</span></span>
        </div>
        ${rows.map(r => `
        <button class="best-row" data-best-track="${_esc(r.strecke)}" data-best-vehicle="${_esc(r.vehicleId)}">
          <span class="best-row-track">
            ${_esc(r.strecke)}
            ${showVehicle ? `<small>${_esc(vehicleName(r.vehicleId))}</small>` : ''}
          </span>
          <span class="best-row-time ${r.trocken ? 'trocken' : 'empty'}">${r.trocken ? _esc(r.trocken.bestzeit) : '—'}</span>
          <span class="best-row-time ${r.nass ? 'nass' : 'empty'}">${r.nass ? _esc(r.nass.bestzeit) : '—'}</span>
        </button>`).join('')}
      </div>`;
  }

  // ── History Entry ──

  function _buildHistoryEntry(s, bestTimes) {
    const delta = bestTimeDelta(s, bestTimes);
    const isBest = delta === 0;
    const isExpanded = expandedSessions.has(s.id);
    const isDeleteConfirm = _deleteConfirmId === s.id;

    return `
      <div class="history-entry">
        <div class="history-entry-header" data-expand-session="${s.id}">
          <div class="history-entry-times">
            <div class="history-entry-time">${s.bestzeit || '—'}</div>
            <div class="history-entry-delta ${isBest ? 'best' : ''}">
              ${isBest ? '★ Best' : delta !== null ? '+' + delta.toFixed(3) + ' s' : ''}
            </div>
          </div>
          <div class="history-entry-info">
            <div class="history-entry-track">${_esc(s.strecke)}</div>
            <div class="history-entry-date">
              ${_formatDate(s.datum)}${s.uhrzeit ? ' · ' + s.uhrzeit : ''}
              <span class="badge badge-${s.bedingung}">${s.bedingung}</span>
            </div>
          </div>
        </div>
        ${isExpanded ? `
        <div class="history-entry-body">
          ${_buildSessionDetail(s)}
          <div class="divider"></div>
          ${isDeleteConfirm ? `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
            <span style="font-size:14px;color:var(--danger)">Session wirklich löschen?</span>
            <div style="display:flex;gap:8px">
              <button class="btn btn-ghost" data-cancel-delete-session="${s.id}">Abbrechen</button>
              <button class="btn btn-danger" data-confirm-delete-session="${s.id}">Löschen</button>
            </div>
          </div>` : `
          <div style="display:flex;gap:8px">
            <button class="btn btn-secondary" data-edit-session="${s.id}" style="flex:1">
              Bearbeiten
            </button>
            <button class="btn btn-ghost" data-delete-session="${s.id}">
              Löschen…
            </button>
          </div>`}
        </div>` : ''}
      </div>`;
  }

  function _buildSessionDetail(s) {
    const v = getVehicle(s.vehicleId);
    const rv = s.reifen?.vorne;
    const rh = s.reifen?.hinten;
    const reifenVorne = [rv?.hersteller, rv?.modell, rv?.compound].filter(Boolean).join(' ');
    const reifenHinten = [rh?.hersteller, rh?.modell, rh?.compound].filter(Boolean).join(' ');
    const rows = [
      ['Motorrad', v?.name],
      ['Lufttemperatur', s.temperatur?.luft !== '' ? s.temperatur?.luft + ' °C' : null],
      ['Asphalttemperatur', s.temperatur?.asphalt !== '' ? s.temperatur?.asphalt + ' °C' : null],
      ['Reifen Vorne', reifenVorne || null],
      ['Druck Vorne', rv?.druck !== '' && rv?.druck !== undefined ? rv.druck + ' bar' : null],
      ['Reifen Hinten', reifenHinten || null],
      ['Druck Hinten', rh?.druck !== '' && rh?.druck !== undefined ? rh.druck + ' bar' : null],
      ['Ritzel / Kettenrad', (s.sekundaer?.ritzel && s.sekundaer?.kettenrad) ? `${s.sekundaer.ritzel} / ${s.sekundaer.kettenrad} = ${(s.sekundaer.kettenrad / s.sekundaer.ritzel).toFixed(3)}` : null],
      ['Kettenlänge', s.sekundaer?.kettenlaenge ? s.sekundaer.kettenlaenge + ' Glieder' : null],
      ['Gabel Negativfederweg', _num(s.gabel?.negativfederweg_mm, 'mm')],
      ['Gabel Durchstreckung', _num(s.gabel?.durchstreckung_mm, 'mm')],
      ['Gabel Vorspannung', s.gabel?.federvorspannung !== '' && s.gabel?.federvorspannung !== undefined ? s.gabel.federvorspannung + ' Umdr.' : null],
      ['Gabel Druckstufe', s.gabel?.druckstufe_klicks !== '' ? s.gabel?.druckstufe_klicks + ' Klicks' : null],
      ['Gabel Zugstufe', s.gabel?.zugstufe_klicks !== '' ? s.gabel?.zugstufe_klicks + ' Klicks' : null],
      ['Gabel Öltyp', s.gabel?.oeltyp !== '' && s.gabel?.oeltyp !== undefined ? String(s.gabel.oeltyp) : null],
      ['Gabel Öllevel', s.gabel?.oelstand_mm !== '' && s.gabel?.oelstand_mm !== undefined ? s.gabel.oelstand_mm + ' mm' : null],
      ['Federbein Negativfederweg', _num(s.federbein?.negativfederweg_mm, 'mm')],
      ['Federbein Vorspannung', s.federbein?.federvorspannung !== '' && s.federbein?.federvorspannung !== undefined ? s.federbein.federvorspannung + ' Umdr.' : null],
      ['Federbein Druckstufe', s.federbein?.druckstufe_klicks !== '' ? s.federbein?.druckstufe_klicks + ' Klicks' : null],
      ['Federbein Zugstufe', s.federbein?.zugstufe_klicks !== '' ? s.federbein?.zugstufe_klicks + ' Klicks' : null],
      ['Federbein Höhe', s.federbein?.hoehe_mm ? s.federbein.hoehe_mm + ' mm' + (s.federbein?.messpunkt ? ' (' + s.federbein.messpunkt + ')' : '') : null],
      ['TC Stufe', s.elektronik?.tc_stufe !== '' && s.elektronik?.tc_stufe !== undefined ? String(s.elektronik.tc_stufe) : null],
      ['Motor Modus', s.elektronik?.tc_modus || null],
      ['Gasgriff Rolle', s.gasgriff_rolle || null],
    ].filter(([, v]) => v);

    return `
      <div class="kv-grid" style="margin-bottom:${s.notiz ? '12px' : '0'}">
        ${rows.map(([k, val]) => `
          <div class="kv-item">
            <span class="kv-key">${k}</span>
            <span class="kv-value">${_esc(String(val))}</span>
          </div>`).join('')}
      </div>
      ${s.notiz ? `<div style="font-size:14px;color:var(--text-muted);line-height:1.6;padding-top:8px;border-top:1px solid var(--border)">
        ${_esc(s.notiz)}
      </div>` : ''}`;
  }

  // Zahl mit Einheit, oder null wenn leer (0 ist ein gültiger Wert)
  function _num(value, unit) {
    if (value === '' || value === undefined || value === null) return null;
    return value + ' ' + unit;
  }

  // ── Helpers ──

  // Canvas kennt keine CSS-Variablen — Farben beim Zeichnen aus :root lesen, damit sie nur in app.css stehen.
  function _chartColors() {
    const css = getComputedStyle(document.documentElement);
    const v = name => css.getPropertyValue(name).trim();
    return {
      accent: v('--accent'),
      accentFill: `rgba(${v('--accent-rgb')}, 0.10)`,
      highlight: v('--highlight'),
      text: v('--text'),
      border: v('--border'),
      muted: v('--text-muted'),
      surface2: v('--surface-2')
    };
  }

  function _shortDate(dateStr) {
    if (!dateStr) return '';
    const [, m, d] = dateStr.split('-');
    return `${d}.${m}.`;
  }

  function _formatDate(dateStr) {
    if (!dateStr) return '';
    const [y, m, d] = dateStr.split('-');
    return `${d}.${m}.${y}`;
  }

  function _esc(str) {
    if (!str && str !== 0) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // Neu zeichnen nach Breitenänderung (iPad drehen, Fenster am PC) — Canvas-Graphen skalieren nicht selbst
  function redraw() {
    if (document.getElementById('zeiten-content')) _renderContent();
  }

  return { render, highlight, redraw };
})();
