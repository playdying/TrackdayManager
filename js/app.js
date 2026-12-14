// ── Router & App Init ──

const App = (() => {

  let _current = null;
  let _previous = null;
  let _toastTimer = null;

  // Während der Erfassung (Wizard, Setup) ist die untere Leiste ausgeblendet:
  // Ein versehentlicher Tipp darauf würde sonst alle Eingaben verwerfen.
  const FLOW_SCREENS = ['wizard', 'setup'];

  function navigate(screen) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-btn[data-screen]').forEach(b => b.classList.remove('active'));

    const el = document.getElementById(`screen-${screen}`);
    if (!el) return;
    el.classList.add('active');
    if (_current !== screen) _previous = _current;
    _current = screen;

    document.body.classList.toggle('flow', FLOW_SCREENS.includes(screen));

    const navBtn = document.querySelector(`.nav-btn[data-screen="${screen}"]`);
    if (navBtn) navBtn.classList.add('active');

    _initScreen(screen);
  }

  // Zurück zur vorherigen Ansicht (Einstellungen haben keinen eigenen Platz in der unteren Leiste)
  function back() {
    const target = _previous && !FLOW_SCREENS.includes(_previous) ? _previous : 'fahrzeuge';
    navigate(target);
  }

  function _initScreen(screen) {
    switch (screen) {
      case 'fahrzeuge':      ScreenFahrzeuge.render(); break;
      case 'wizard':         ScreenWizard.render(); break;
      case 'setup':          ScreenSetup.render(); break;
      case 'zeiten':         ScreenZeiten.render(); break;
      case 'einstellungen':  ScreenEinstellungen.render(); break;
    }
  }

  // Zahnrad oben rechts in Motorräder und Sessions
  function settingsButton() {
    return `
      <button class="btn-icon" data-open-settings title="Einstellungen" aria-label="Einstellungen">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="3"/>
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
        </svg>
      </button>`;
  }

  // Kurze Bestätigung über der unteren Leiste, z.B. „Session gespeichert“
  function toast(message, { highlight = false } = {}) {
    let el = document.getElementById('toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast';
      el.className = 'toast';
      el.setAttribute('role', 'status');
      document.getElementById('app').appendChild(el);
    }
    el.textContent = message;
    el.classList.toggle('toast-highlight', highlight);
    el.classList.add('visible');
    clearTimeout(_toastTimer);
    _toastTimer = setTimeout(() => el.classList.remove('visible'), 2800);
  }

  // Bottom-Sheet mit Rückfrage. onConfirm läuft nur nach Tipp auf den roten Button.
  function confirmSheet({ title, text, confirmLabel, cancelLabel }, onConfirm) {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-handle"></div>
        <div class="modal-title">${title}</div>
        ${text ? `<p class="modal-text">${text}</p>` : ''}
        <div class="modal-actions">
          <button class="btn btn-primary btn-full" data-sheet-cancel>${cancelLabel}</button>
          <button class="btn btn-danger btn-full" data-sheet-confirm>${confirmLabel}</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    const close = () => overlay.remove();
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
    overlay.querySelector('[data-sheet-cancel]').addEventListener('click', close);
    overlay.querySelector('[data-sheet-confirm]').addEventListener('click', () => { close(); onConfirm(); });
  }

  function _initNav() {
    document.querySelectorAll('.nav-btn[data-screen]').forEach(btn => {
      btn.addEventListener('click', () => navigate(btn.dataset.screen));
    });

    document.getElementById('btn-new-session').addEventListener('click', () => {
      if (getVehicles().length === 0) {
        navigate('fahrzeuge');
        return;
      }
      ScreenWizard.start();
    });

    // Zahnrad-Buttons werden bei jedem Rendern neu erzeugt → ein Listener für alle
    document.getElementById('app').addEventListener('click', e => {
      if (e.target.closest('[data-open-settings]')) navigate('einstellungen');
    });
  }

  // Nur bei Breitenänderung neu zeichnen (die Höhe ändert sich auf dem iPhone schon beim Scrollen)
  function _initResize() {
    let lastWidth = window.innerWidth;
    let timer = null;
    window.addEventListener('resize', () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (window.innerWidth === lastWidth) return;
        lastWidth = window.innerWidth;
        if (_current === 'zeiten') ScreenZeiten.redraw();
      }, 200);
    });
  }

  function init() {
    _initNav();
    _initResize();
    navigate('fahrzeuge');
  }

  return { navigate, back, init, settingsButton, toast, confirmSheet };
})();

// Boot
document.addEventListener('DOMContentLoaded', () => App.init());
