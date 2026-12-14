// ── Screen Zeiten: Bestzeiten & Graph ──

const ScreenZeiten = (() => {

  let _filterVehicle = '';
  let _filterTrack = '';
  let _filterBedingung = 'alle';
  const expandedSessions = new Set();
  let _deleteConfirmId = null;
  let _setupChartIdxByTrack = {};
  let _highlightId = null;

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

    // Gerade gespeicherte Session muss sichtbar sein → Filter, die sie ausblenden, anpassen
    const saved = _highlightId ? getSession(_highlightId) : null;
    if (saved) {
      if (_filterVehicle && _filterVehicle !== saved.vehicleId) _filterVehicle = saved.vehicleId;
      if (_filterTrack && _filterTrack !== saved.strecke) _filterTrack = saved.strecke;
      if (_filterBedingung !== 'alle' && _filterBedingung !== saved.bedingung) _filterBedingung = 'alle';
      saveFilterPrefs({ vehicle: _filterVehicle, track: _filterTrack, bedingung: _filterBedingung });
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
    saveFilterPrefs({ vehicle: _filterVehicle, track: _filterTrack, bedingung: _filterBedingung });
    _setupChartIdxByTrack = {};
    _renderFilters();
    _renderContent();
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

    const chartGroups = buildChartGroups(filtered, _filterVehicle, _filterTrack);

    // filtered ist bereits nach Datum aufsteigend sortiert
    chartGroups.forEach(g => {
      g.chartData = g.sessions
        .filter(s => parseTime(s.bestzeit) !== null)
        .map(s => ({
          datum: s.datum,
          uhrzeit: s.uhrzeit,
          timeSeconds: parseTime(s.bestzeit),
          bestzeit: s.bestzeit,
          bedingung: s.bedingung
        }));
    });

    const _dateOf = x => new Date((x.datum || '') + 'T' + (x.uhrzeit || ''));
    const timelineItems = filtered
      .slice()
      .sort((a, b) => _dateOf(b) - _dateOf(a));

    // Drei Bereiche: Handy untereinander (Bestzeiten, Graphen, Liste),
    // ab Tablet-Breite links Bestzeiten + Liste, rechts die Graphen (Raster in app.css)
    el.classList.toggle('has-charts', chartGroups.length > 0);
    el.innerHTML = `
      <div class="zeiten-best">${_buildBestBanner(overview)}</div>

      ${chartGroups.length ? `
      <div class="zeiten-charts">
      ${chartGroups.map((g, i) => `
        ${!_filterTrack ? `
        <div class="group-title" style="margin-top:${i === 0 ? '0' : '18px'}">${_esc(g.track)}</div>` : ''}
        ${g.chartData.length >= 2 ? `
        <div class="chart-container">
          <div class="card-label">Rundenzeiten, älteste links</div>
          <canvas class="zeiten-chart" data-group="${i}" height="160"></canvas>
        </div>` : ''}
        <div class="setup-chart-wrapper" data-group="${i}"></div>
      `).join('')}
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

    // Draw lap time charts (one per group)
    el.querySelectorAll('canvas.zeiten-chart').forEach(cv => {
      const g = chartGroups[Number(cv.dataset.group)];
      if (g && g.chartData.length >= 2) _drawChart(cv, g.chartData);
    });

    // Draw setup comparison carousels (one per group)
    chartGroups.forEach((g, i) => _renderSetupCarousel(g.sessions, i, g.track));
  }

  // ── Setup Chart Carousel ──

  function _renderSetupCarousel(sessions, groupIdx, trackKey) {
    const wrapper = document.querySelector(`.setup-chart-wrapper[data-group="${groupIdx}"]`);
    if (!wrapper) return;

    // Filter to params that have >= 2 data points
    const activeParams = SETUP_PARAMS.filter(p => {
      if (p.categorical) return sessions.filter(s => getRawValue(s, p.key) !== null).length >= 2;
      return sessions.filter(s => getNumericValue(s, p.key) !== null).length >= 2;
    });

    if (activeParams.length === 0) return;

    // Clamp index (per track)
    let idx = _setupChartIdxByTrack[trackKey] || 0;
    if (idx >= activeParams.length || idx < 0) idx = 0;
    _setupChartIdxByTrack[trackKey] = idx;

    const current = activeParams[idx];
    const hasPrev = idx > 0;
    const hasNext = idx < activeParams.length - 1;

    const goTo = newIdx => {
      _setupChartIdxByTrack[trackKey] = newIdx;
      _renderSetupCarousel(sessions, groupIdx, trackKey);
    };

    wrapper.innerHTML = `
      <div class="chart-container">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
          <button class="btn-icon setup-prev" style="opacity:${hasPrev ? 1 : 0.25};flex-shrink:0" ${hasPrev ? '' : 'disabled'}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
          </button>
          <div style="text-align:center;flex:1;padding:0 8px">
            <div class="card-label" style="margin-bottom:0">
              Setup-Vergleich ${idx + 1} von ${activeParams.length}
            </div>
            <div style="font-size:15px;font-weight:600;color:var(--text);margin-top:2px">
              ${_esc(current.label)}${current.unit ? `<span style="color:var(--text-muted);font-weight:400"> (${current.unit})</span>` : ''}
            </div>
          </div>
          <button class="btn-icon setup-next" style="opacity:${hasNext ? 1 : 0.25};flex-shrink:0" ${hasNext ? '' : 'disabled'}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="9 18 15 12 9 6"/>
            </svg>
          </button>
        </div>
        <canvas class="setup-chart" height="160"></canvas>
        <div style="display:flex;justify-content:center;align-items:center;gap:5px;margin-top:10px;flex-wrap:wrap">
          ${activeParams.map((_, i) => `
            <div style="height:5px;border-radius:3px;background:${i === idx ? 'var(--accent)' : 'var(--border)'};width:${i === idx ? '16px' : '5px'};transition:all 0.2s"></div>
          `).join('')}
        </div>
      </div>`;

    // Navigation buttons
    wrapper.querySelector('.setup-prev')?.addEventListener('click', () => {
      if (idx > 0) goTo(idx - 1);
    });
    wrapper.querySelector('.setup-next')?.addEventListener('click', () => {
      if (idx < activeParams.length - 1) goTo(idx + 1);
    });

    // Touch / swipe support
    const container = wrapper.querySelector('.chart-container');
    let touchStartX = 0;
    container.addEventListener('touchstart', e => {
      touchStartX = e.touches[0].clientX;
    }, { passive: true });
    container.addEventListener('touchend', e => {
      const diff = touchStartX - e.changedTouches[0].clientX;
      if (Math.abs(diff) > 50) {
        if (diff > 0 && idx < activeParams.length - 1) goTo(idx + 1);
        if (diff < 0 && idx > 0) goTo(idx - 1);
      }
    }, { passive: true });

    // Prepare data for chart (sorted oldest → newest, only sessions with this param)
    let chartSessions, numToLabel = null, yRange = null;

    if (current.categorical) {
      const rawSessions = sessions
        .filter(s => getRawValue(s, current.key) !== null)
        .sort(compareSessionDateTime);
      // Feste Kategorien falls definiert (z.B. ['A','B','C']), sonst aus den Daten ableiten
      const categories = current.categories
        ? current.categories.slice()
        : [...new Set(rawSessions.map(s => getRawValue(s, current.key)))].sort();
      const scale = buildCategoryScale(categories);
      numToLabel = scale.numToLabel;
      yRange = scale.yRange;
      chartSessions = rawSessions.map(s => ({
        datum: s.datum,
        value: scale.valueToNum[getRawValue(s, current.key)] ?? 0
      }));
    } else {
      chartSessions = sessions
        .filter(s => getNumericValue(s, current.key) !== null)
        .sort(compareSessionDateTime)
        .map(s => ({ datum: s.datum, value: getNumericValue(s, current.key) }));
    }

    const canvas = wrapper.querySelector('canvas.setup-chart');
    if (canvas) _drawSetupChart(canvas, chartSessions, current.unit, numToLabel, current.integer || false, yRange);
  }

  function _drawSetupChart(canvas, data, unit, numToLabel = null, integer = false, yRange = null) {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const W = rect.width || canvas.parentElement.clientWidth - 32;
    const H = 160;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.height = H + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    const C = _chartColors();

    const pad = { top: 16, right: 16, bottom: 36, left: 64 };
    const cW = W - pad.left - pad.right;
    const cH = H - pad.top - pad.bottom;

    const values = data.map(d => d.value);
    let minV, maxV, ticks;
    if (numToLabel) {
      // Kategorisch: alle definierten Stufen als Gitterlinien, auch wenn nicht alle vorkommen
      [minV, maxV] = yRange;
      ticks = Object.keys(numToLabel).map(Number).sort((a, b) => b - a);
    } else {
      ({ min: minV, max: maxV, ticks } = buildNumericAxis(values, integer));
    }
    const rangeV = maxV - minV || 1;

    const toX = i => pad.left + (i / Math.max(data.length - 1, 1)) * cW;
    const toY = v => pad.top + ((maxV - v) / rangeV) * cH;

    const fmtVal = v => {
      if (numToLabel) return numToLabel[v] ?? String(v);
      const num = Number.isInteger(v) ? String(v) : parseFloat(v.toFixed(2)).toString();
      return num + (unit ? ' ' + unit : '');
    };

    // Grid lines + Y labels
    ctx.strokeStyle = C.border;
    ctx.lineWidth = 1;
    ctx.fillStyle = C.muted;
    ctx.font = `12px 'Barlow', sans-serif`;
    ctx.textAlign = 'right';
    ticks.forEach(v => {
      const y = toY(v);
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(W - pad.right, y);
      ctx.stroke();
      ctx.fillText(fmtVal(v), pad.left - 4, y + 4);
    });

    // X labels (dates)
    ctx.fillStyle = C.muted;
    ctx.font = `12px 'Barlow', sans-serif`;
    ctx.textAlign = 'center';
    const step = Math.max(1, Math.floor(data.length / 4));
    data.forEach((d, i) => {
      if (i % step === 0 || i === data.length - 1) {
        ctx.fillText(_shortDate(d.datum), toX(i), H - 6);
      }
    });

    if (data.length < 2) {
      // Single point — just a dot in the center
      ctx.fillStyle = C.accent;
      ctx.strokeStyle = C.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pad.left + cW / 2, pad.top + cH / 2, 5, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    // Line
    ctx.strokeStyle = C.accent;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    data.forEach((d, i) => {
      i === 0 ? ctx.moveTo(toX(i), toY(d.value)) : ctx.lineTo(toX(i), toY(d.value));
    });
    ctx.stroke();

    // Fill under line
    ctx.fillStyle = C.accentFill;
    ctx.beginPath();
    data.forEach((d, i) => {
      i === 0 ? ctx.moveTo(toX(i), toY(d.value)) : ctx.lineTo(toX(i), toY(d.value));
    });
    ctx.lineTo(toX(data.length - 1), H - pad.bottom);
    ctx.lineTo(toX(0), H - pad.bottom);
    ctx.closePath();
    ctx.fill();

    // Dots
    data.forEach((d, i) => {
      ctx.fillStyle = C.surface2;
      ctx.strokeStyle = C.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(toX(i), toY(d.value), 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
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

  // ── Lap Time Chart ──

  function _drawChart(canvas, data) {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const W = rect.width || canvas.parentElement.clientWidth - 32;
    const H = 160;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.height = H + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    const C = _chartColors();

    const pad = { top: 16, right: 16, bottom: 36, left: 62 };
    const cW = W - pad.left - pad.right;
    const cH = H - pad.top - pad.bottom;

    const times = data.map(d => d.timeSeconds);
    const minT = Math.min(...times);
    const axis = buildNumericAxis(times, false);
    const maxT = axis.max;
    const rangeT = axis.max - axis.min || 1;

    const toX = i => pad.left + (i / (data.length - 1)) * cW;
    const toY = t => pad.top + ((maxT - t) / rangeT) * cH;

    // Grid lines + Y labels
    ctx.strokeStyle = C.border;
    ctx.lineWidth = 1;
    ctx.fillStyle = C.muted;
    ctx.font = `12px 'Barlow', sans-serif`;
    ctx.textAlign = 'right';
    axis.ticks.forEach(t => {
      const y = toY(t);
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(W - pad.right, y);
      ctx.stroke();
      ctx.fillText(formatTime(t), pad.left - 6, y + 4);
    });

    // X labels (dates)
    ctx.fillStyle = C.muted;
    ctx.font = `12px 'Barlow', sans-serif`;
    ctx.textAlign = 'center';
    const step = Math.max(1, Math.floor(data.length / 4));
    data.forEach((d, i) => {
      if (i % step === 0 || i === data.length - 1) {
        ctx.fillText(_shortDate(d.datum), toX(i), H - 6);
      }
    });

    // Line
    ctx.strokeStyle = C.accent;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    data.forEach((d, i) => {
      i === 0 ? ctx.moveTo(toX(i), toY(d.timeSeconds)) : ctx.lineTo(toX(i), toY(d.timeSeconds));
    });
    ctx.stroke();

    // Fill under line
    ctx.fillStyle = C.accentFill;
    ctx.beginPath();
    data.forEach((d, i) => {
      i === 0 ? ctx.moveTo(toX(i), toY(d.timeSeconds)) : ctx.lineTo(toX(i), toY(d.timeSeconds));
    });
    ctx.lineTo(toX(data.length - 1), H - pad.bottom);
    ctx.lineTo(toX(0), H - pad.bottom);
    ctx.closePath();
    ctx.fill();

    // Dots
    data.forEach((d, i) => {
      const isBest = d.timeSeconds === minT;
      ctx.fillStyle = isBest ? C.highlight : C.surface2;
      ctx.strokeStyle = isBest ? C.highlight : C.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(toX(i), toY(d.timeSeconds), isBest ? 6 : 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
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
