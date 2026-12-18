'use strict';
/* KLOPA floor plan — puts the floor plan into the page and connects it to KLOPA.
   KLOPA draws an empty <div class="fe-root"> (floorEngineFrame in js/core/floor-engine.js); this file fills it after every page render.
   The floor plan asks KLOPA through floorHost(), and KLOPA answers through FE.receive(). Both copy the data,
   so the plan never changes KLOPA's data before KLOPA has checked it.
   Modes: workspace = Reservations (Uživo, Kalendar, Stolovi za rezervacije), pick = a guest picks a table in the booking form. */

FE.el = id => FE.root ? FE.root.querySelector('#fe-' + id) : null;
FE.t = (key, vars) => t('fe.' + key, vars);

FE.markup = () => `
  <header class="topbar">
    <div class="date-ctl" id="fe-dateCtl">
      <button type="button" class="fe-btn icon" data-day="-1" aria-label="-1">‹</button>
      <input type="date" id="fe-dateInput" aria-label="${FE.t('date')}">
      <button type="button" class="fe-btn icon" data-day="1" aria-label="+1">›</button>
      <button type="button" class="fe-btn sm" id="fe-todayBtn"></button>
    </div>
    <div class="top-right"><button type="button" class="fe-btn icon" id="fe-settingsBtn"></button></div>
  </header>
  <div class="subbar">
    <div class="floor-tabs" id="fe-floorTabs"></div>
    <div class="tools" id="fe-editTools" hidden></div>
    <div class="time-tools" id="fe-timeTools"></div>
  </div>
  <div class="main">
    <section class="stage" id="fe-stage">
      <svg id="fe-floor" class="floor" xmlns="http://www.w3.org/2000/svg"></svg>
      <div class="view-ctl" id="fe-viewCtl"></div>
      <div class="hint" id="fe-hint" hidden></div>
    </section>
    <section class="fe-timeline" id="fe-timelineView" hidden></section>
    <aside class="panel-wrap" id="fe-panelWrap">
      <button type="button" class="panel-handle" id="fe-panelHandle" aria-label="${FE.t('properties')}"><span></span></button>
      <div class="fe-panel" id="fe-panel"></div>
    </aside>
  </div>
  <dialog id="fe-dlg"></dialog>`;

(() => {
  const workspace = () => FE.embed.mode === 'workspace';
  /** To KLOPA. Like a message: later, and with a copy of the data. */
  const send = (type, values = {}) => {
    const root = FE.root, message = structuredClone({ floorEngine: type, ...values });
    queueMicrotask(() => floorHost(root, message));
  };
  const start = FE.app.init.bind(FE.app);
  let initialized = false, dirty = false, saving = false, saveStatus = '', requestId = 0;
  const requests = new Map();
  FE.embed = { mode: 'workspace', available: new Set(), selected: new Set(), blocks: [], pick(id) {
    if (FE.embed.available.has(id)) send('select', { id });
  } };

  /** Fills a new .fe-root. The plan keeps its floor, zoom and undo steps while it shows the same venue in the same mode. */
  FE.mount = root => {
    root.dataset.mounted = '';
    const mode = root.dataset.floorMode, key = mode + ':' + root.dataset.venue;
    if (FE.mountKey !== key) {
      FE.mountKey = key;
      Object.assign(FE.store.ui, { floorId: null, selection: null, moveFrom: null, viewMin: null, tool: 'select' });
      FE.store.undoStack = []; FE.store.redoStack = [];
      FE.canvas._fitted = {}; FE.canvas.view = { x: 0, y: 0, k: 1 };
    }
    FE.root = root; FE.embed.mode = mode; initialized = false;
    if (saving) saving = false; // the old plan's answer will not come back to this one
    root.innerHTML = FE.markup();
    root.dataset.mode = FE.store.ui.mode;
    FE.el('panelHandle').onclick = () => root.classList.toggle('sheet-open');
    send('ready');
  };
  new MutationObserver(() => {
    const root = [...document.querySelectorAll('.fe-root:not([data-mounted])')].pop();
    if (root) FE.mount(root);
  }).observe(document.body, { childList: true, subtree: true });

  function showSaveStatus(text, error = false) {
    saveStatus = text;
    const field = FE.el('layoutSaveStatus');
    if (field) { field.textContent = text; field.classList.toggle('save-error', error); }
  }
  function saveLayout() {
    if (saving || !dirty) return;
    saving = true; dirty = false;
    showSaveStatus(FE.t('layoutSaving'));
    send('dirty');
    send('save', { request: ++requestId, floors: FE.store.data.floors });
  }
  const changed = FE.store.changed.bind(FE.store);
  FE.store.changed = what => {
    changed(what);
    if (!workspace() || FE.store.ui.mode !== 'edit') return;
    dirty = true;
    showSaveStatus(FE.t('layoutSaving'));
    saveLayout();
  };
  const booking = (action, values) => send('booking', { action, ...values });
  function ask(type, values, reply) {
    const request = ++requestId;
    requests.set(request, reply);
    send(type, { ...values, request });
  }
  FE.embed.reschedule = (res, start, duration, tableIds) => booking('reschedule', { id: res.id, start, duration, tableIds, expected: res });
  FE.embed.saveReservation = (reservation, expected, reply) => ask('booking', { action: 'saveReservation', reservation, expected }, reply);
  FE.embed.cancelReservation = (id, reply) => ask('booking', { action: 'cancelReservation', id }, reply);
  FE.embed.bookingHours = (date, reply) => ask('booking-hours', { date }, reply);
  FE.live.seatWalkIn = (table, guests) => booking('walkin', { id: table.id, guests });
  FE.live.seat = res => { if (res) booking('seat', { id: res.id }); };
  FE.live.finish = res => { if (res) booking('finish', { id: res.id }); };
  FE.live.setStatus = (res, status) => { if (res && status === 'noshow') booking('noshow', { id: res.id }); };
  FE.live.finishMove = target => {
    const ui = FE.store.ui, move = ui.moveFrom;
    ui.moveFrom = null; FE.store.emit('move');
    const res = FE.store.data.reservations.find(row => row.id === move.resId);
    if (!res || res.tableIds.includes(target)) return;
    booking('move', { id: res.id, expected: res, tableIds: res.tableIds.map(id => id === move.fromTableId ? target : id) });
  };

  const setMode = FE.app.setMode.bind(FE.app);
  FE.app.setMode = (next, first) => {
    if (workspace() && !['edit', 'live', 'timeline'].includes(next)) return;
    setMode(workspace() ? next : 'pick', first);
    if (workspace()) send('view', { view: next });
    else FE.canvas.handler = { tap: (_, hit) => { if (hit?.kind === 'table') FE.embed.pick(hit.id); } };
  };
  const renderChrome = FE.app.renderChrome.bind(FE.app);
  FE.app.renderChrome = () => {
    const previousDate = FE.store.ui.viewDate;
    renderChrome();
    const settings = FE.el('settingsBtn'), ui = FE.store.ui;
    settings.hidden = !workspace();
    if (!workspace()) return;
    FE.el('timeTools').hidden = ui.mode !== 'live';
    for (const control of FE.el('dateCtl').querySelectorAll('button,input')) {
      const key = control.tagName === 'INPUT' ? 'onchange' : 'onclick', handler = control[key];
      control[key] = event => {
        handler?.(event);
        if (ui.viewDate !== previousDate) send('day', { date: ui.viewDate });
      };
    }
    let status = FE.el('layoutSaveStatus');
    if (!status) {
      status = document.createElement('span');
      status.id = 'fe-layoutSaveStatus'; status.setAttribute('role', 'status');
      settings.before(status);
    }
    status.hidden = ui.mode !== 'edit';
    status.textContent = saveStatus;
  };

  /** Settings of the floor plan. They are KLOPA settings of this venue, so the list, the guest form and the plan agree. */
  FE.settings = () => {
    if (!workspace()) return;
    const t = FE.t, s = FE.store.data.settings, hours = FE.embed.hours;
    const options = (list, value, label = n => n) => list.map(n => `<option value="${n}" ${+value === n ? 'selected' : ''}>${label(n)}</option>`).join('');
    const dialog = FE.dialogs.open(`<form class="dlg-form" data-settings>
      <div class="dlg-head"><h3>${t('settings')}</h3><button type="button" class="fe-btn icon ghost" data-close aria-label="${t('close')}">✕</button></div>
      <div class="dlg-body fe-settings-list">
        <h4>${t('setBooking')}</h4>
        <p class="fe-settings-note">${hours ? t('openHours', hours) : t('closedDay')} ${t('openHoursHint')} <a href="#business/settings">${t('openHoursLink')}</a>.</p>
        <div class="grid2">
          <label class="fe-field"><span>${t('defaultDuration')}</span><select name="hold">${options([60, 90, 120, 150, 180, 240], s.defaultDuration)}</select><small class="fe-muted">${t('holdHint')}</small></label>
          <label class="fe-field"><span>${t('soonWindow')}</span><select name="soon">${options([0, 15, 30, 45, 60, 90, 120], s.soonMinutes)}</select></label>
        </div>
        <p class="fe-settings-note">${t('stepInfo', { n: s.step })}</p>
        <h4>${t('setLayout')}</h4>
        <label class="fe-field"><span>${t('gridSize')}</span><select name="grid">${options([5, 10, 20, 25], s.gridSize)}</select></label>
        <h4>${t('setData')}</h4>
        <p class="fe-settings-note">${t('layoutImportHint')}</p>
        <div class="btn-row wrap">
          <label class="fe-btn">⭱ ${t('importJson')}<input type="file" accept=".json,application/json" hidden></label>
          <button type="button" class="fe-btn" data-export>⭳ ${t('exportJson')}</button>
        </div>
        <p data-error role="status" class="fe-settings-note"></p>
      </div>
      <div class="dlg-foot"><span></span><div class="btn-row"><button type="button" class="fe-btn" data-close>${t('cancel')}</button><button type="submit" class="fe-btn primary">${t('save')}</button></div></div>
    </form>`, 'dlg-settings');
    const form = dialog.querySelector('form'), note = dialog.querySelector('[data-error]');
    dialog.querySelectorAll('[data-close]').forEach(button => button.onclick = () => FE.dialogs.close());
    form.onsubmit = event => {
      event.preventDefault();
      const values = Object.fromEntries(new FormData(form));
      ask('settings', values, error => {
        if (error) { note.textContent = error; return; }
        FE.dialogs.close();
      });
    };
    dialog.querySelector('[data-export]').onclick = () => {
      const file = new Blob([JSON.stringify({ floors: FE.store.data.floors }, null, 2)], { type: 'application/json' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(file); link.download = 'klopa-floor-plan.json'; link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    };
    dialog.querySelector('input[type=file]').onchange = async event => {
      const file = event.target.files[0];
      if (!file) return;
      try {
        if (file.size > 2_000_000) throw Error('file too large');
        send('import', { floors: JSON.parse(await file.text()).floors });
      } catch { note.textContent = t('importFail'); }
    };
  };

  /** From KLOPA. */
  FE.receive = message => {
    const type = message?.floorEngine;
    if (type === 'init' && !initialized) {
      initialized = true;
      FE.store.init = () => {
        const ui = FE.store.ui, previous = ui.floorId;
        FE.store.data = FE.migrate(message.plan);
        ui.floorId = FE.store.data.floors.some(floor => floor.id === previous) ? previous : FE.store.data.floors[0].id;
        ui.selection = null; ui.moveFrom = null;
        if (workspace()) {
          ui.mode = message.view || 'live';
          ui.viewDate = message.day.date;
          FE.embed.blocks = message.day.blocks;
          FE.embed.hours = message.day.hours;
        }
        FE.store._fixFloor();
      };
      FE.embed.available = new Set(message.available); FE.embed.selected = new Set(message.selected);
      start();
    }
    if (!initialized) return;
    if (type === 'mode' && workspace()) FE.app.setMode(message.view);
    if (type === 'new-dialog' && workspace()) FE.dialogs.reservation(null, {});
    if (type === 'layout-result' && workspace()) {
      saving = false;
      if (message.error) { dirty = true; showSaveStatus(message.error, true); }
      else if (dirty) saveLayout();
      else showSaveStatus(message.notice);
    }
    if (type === 'layout-import' && workspace()) {
      if (message.error) {
        const note = FE.dialogs.dlg().querySelector('[data-error]');
        if (note) note.textContent = message.error;
        return;
      }
      FE.dialogs.close();
      FE.store.checkpoint();
      FE.store.data.floors = message.floors;
      FE.store.ui.floorId = message.floors[0].id;
      FE.store.ui.selection = null; FE.canvas._fitted = {};
      FE.store.changed('floor');
    }
    if (type === 'reply') {
      requests.get(message.request)?.(message.error ?? message.range);
      requests.delete(message.request);
    }
    if (type === 'settings-result') {
      Object.assign(FE.store.data.settings, message.settings);
      FE.store.emit('settings');
    }
    if (type === 'refresh' && workspace() && (message.changeDate || FE.store.ui.viewDate === message.day.date)) {
      if (message.changeDate) { FE.store.ui.viewDate = message.day.date; FE.store.ui.viewMin = null; }
      FE.store.data.reservations = message.day.reservations;
      Object.assign(FE.store.data.settings, message.day.settings);
      FE.embed.blocks = message.day.blocks;
      FE.embed.hours = message.day.hours;
      if (!FE.timeline._dragging && !FE.editor.drag && FE.store.ui.mode !== 'edit') FE.store.emit('refresh');
    }
    if (type === 'selection' && FE.embed.mode === 'pick') {
      FE.embed.selected = new Set(message.selected);
      const focused = document.activeElement?.dataset.id;
      FE.canvas.render();
      if (focused) [...FE.root.querySelectorAll('.tbl[tabindex]')].find(el => el.dataset.id === focused)?.focus();
    }
  };
})();
