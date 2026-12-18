/* klopa.ba Floor Engine — app shell: top bar, mode switching, wiring */
window.FE = window.FE || {};

FE.ICONS = {
  select: '<path d="M5 3l14 8-6 1.5L10 19z"/>',
  rect: '<rect x="4" y="5" width="16" height="14" rx="2" stroke-dasharray="3 2"/>',
  poly: '<path d="M4 5h9v6h7v8H4z" stroke-dasharray="3 2"/>',
  square: '<rect x="6" y="6" width="12" height="12" rx="2"/><circle cx="12" cy="3" r="1.3"/><circle cx="12" cy="21" r="1.3"/>',
  rectT: '<rect x="3" y="7" width="18" height="10" rx="2"/><circle cx="8" cy="4" r="1.3"/><circle cx="16" cy="4" r="1.3"/><circle cx="8" cy="20" r="1.3"/><circle cx="16" cy="20" r="1.3"/>',
  round: '<circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="2.8" r="1.3"/><circle cx="12" cy="21.2" r="1.3"/><circle cx="2.8" cy="12" r="1.3"/><circle cx="21.2" cy="12" r="1.3"/>',
  wall: '<rect x="2" y="10" width="20" height="4" fill="currentColor"/>',
  door: '<path d="M4 20h16M6 20V6a14 14 0 0 1 14 14"/>',
  window: '<rect x="2" y="10" width="20" height="4"/><path d="M12 10v4"/>',
  bar: '<rect x="3" y="8" width="18" height="8" rx="2"/><path d="M7 8v8M12 8v8M17 8v8" opacity=".4"/>',
  plant: '<circle cx="12" cy="13" r="7"/><path d="M12 6c-2 3-2 6 0 9 2-3 2-6 0-9z"/>',
  text: '<path d="M5 6h14M12 6v13"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>',
  grid: '<path d="M4 4h16v16H4zM4 10h16M4 16h16M10 4v16M16 4v16" opacity=".8"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  full: '<path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/><path d="M4 4l6 6M20 4l-6 6M4 20l6-6M20 20l-6-6" opacity=".5"/>',
  actual: '<rect x="5" y="5" width="14" height="14" rx="2" stroke-dasharray="2 2"/>'
};
FE.icon = (n) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${FE.ICONS[n] || ''}</svg>`;

FE.app = {
  init() {
    FE.store.init();
    FE.canvas.init(document.getElementById('floor'));
    FE.timeline.init(document.getElementById('timelineView'));
    FE.store.on((what) => this.onChange(what));

    document.addEventListener('keydown', (e) => {
      if (document.getElementById('dlg').open) return;
      if (FE.store.ui.mode === 'edit') FE.editor.onKey(e);
      else if (e.key === 'Escape' && FE.store.ui.moveFrom) FE.live.cancelMove();
    });
    // keep clock-driven views fresh
    setInterval(() => {
      const ui = FE.store.ui;
      if (ui.mode !== 'edit' && ui.viewMin == null && !FE.timeline._dragging) this.onChange('tick');
    }, 30000);
    document.addEventListener('fullscreenchange', () => setTimeout(() => FE.canvas.fit(), 60));

    this.setMode(FE.store.ui.mode, true);
  },

  setMode(mode, first) {
    const ui = FE.store.ui;
    ui.mode = mode;
    ui.selection = null; ui.moveFrom = null;
    FE.editor.poly = null; FE.canvas.preview = null; ui.tool = 'select';
    FE.canvas.handler = mode === 'edit' ? FE.editor : FE.live;
    document.body.dataset.mode = mode;
    FE.store.save();
    this.renderChrome();
    this.renderMain(true);
    if (first) setTimeout(() => FE.canvas.ensureFitted(), 30);
  },

  onChange(what) {
    if (what === 'panel-live') { if (FE.store.ui.mode === 'edit') FE.editor.refreshPanelLive(document.getElementById('panel')); return; }
    this.renderChrome();
    this.renderMain(what === 'floor');
    if (what === 'selection' || what === 'floor') this.keepSelectionVisible();
  },

  /** phone: the bottom sheet covers the lower part of the map — pan so the picked item stays visible */
  keepSelectionVisible() {
    const sel = FE.store.ui.selection;
    if (!sel || window.innerWidth > 820 || FE.store.ui.mode !== 'live') return;
    const it = FE.findItem(sel.kind, sel.id); if (!it) return;
    const c = sel.kind === 'section' ? (b => ({ x: (b.x1 + b.x2) / 2, y: (b.y1 + b.y2) / 2 }))(FE.polyBounds(it.points)) : it;
    const cv = FE.canvas, r = cv.svg.getBoundingClientRect();
    const visibleBottom = Math.min(r.bottom, window.innerHeight * 0.38) - r.top;
    const sy = c.y * cv.view.k + cv.view.y, sx = c.x * cv.view.k + cv.view.x;
    let moved = false;
    if (sy > visibleBottom - 30 || sy < 20) { cv.view.y += (Math.max(60, visibleBottom / 2)) - sy; moved = true; }
    if (sx < 20 || sx > r.width - 20) { cv.view.x += r.width / 2 - sx; moved = true; }
    if (moved) { cv.applyView(); cv.render(); }
  },

  renderMain(floorChanged) {
    const ui = FE.store.ui;
    const isTl = ui.mode === 'timeline';
    document.getElementById('stage').hidden = isTl;
    document.getElementById('timelineView').hidden = !isTl;
    if (isTl) FE.timeline.render();
    else {
      FE.canvas.render();
      if (floorChanged) requestAnimationFrame(() => FE.canvas.ensureFitted());
    }
    this.renderPanel();
  },

  renderPanel() {
    const el = document.getElementById('panel');
    const mode = FE.store.ui.mode;
    if (mode === 'edit') FE.editor.renderPanel(el);
    else if (mode === 'live') FE.live.renderPanel(el);
    else el.innerHTML = '';
    const hasSel = !!FE.store.ui.selection || !!FE.store.ui.moveFrom;
    if (hasSel && !this._hadSel) document.body.classList.add('sheet-open');      // phone: open the sheet when something is picked
    if (!hasSel && this._hadSel) document.body.classList.remove('sheet-open');
    this._hadSel = hasSel;
  },

  renderChrome() {
    const st = FE.store, ui = st.ui, s = st.data.settings, t = FE.t;
    document.documentElement.lang = s.lang;
    document.title = 'klopa.ba · ' + t('appName');
    document.getElementById('venue').textContent = s.venueName;

    // modes
    const modes = document.getElementById('modeSeg');
    modes.innerHTML = ['edit', 'live', 'timeline'].map(m => `<button class="${ui.mode === m ? 'on' : ''}" data-mode="${m}">${t('mode_' + m)}</button>`).join('');
    modes.querySelectorAll('button').forEach(b => b.onclick = () => this.setMode(b.dataset.mode));

    // date
    const dateCtl = document.getElementById('dateCtl');
    dateCtl.hidden = ui.mode === 'edit';
    const di = document.getElementById('dateInput');
    di.value = ui.viewDate;
    di.onchange = () => { if (di.value) { ui.viewDate = di.value; ui.viewMin = null; ui.selection = null; st.emit('date'); } };
    dateCtl.querySelectorAll('[data-day]').forEach(b => b.onclick = () => {
      const d = new Date(ui.viewDate + 'T12:00:00'); d.setDate(d.getDate() + (+b.dataset.day));
      ui.viewDate = d.getFullYear() + '-' + FE.pad(d.getMonth() + 1) + '-' + FE.pad(d.getDate());
      ui.viewMin = null; ui.selection = null; st.emit('date');
    });
    const todayBtn = document.getElementById('todayBtn');
    todayBtn.textContent = t('today');
    todayBtn.hidden = ui.viewDate === FE.todayStr();
    todayBtn.onclick = () => { ui.viewDate = FE.todayStr(); ui.viewMin = null; st.emit('date'); };

    // language + settings
    document.querySelectorAll('[data-lang]').forEach(b => {
      b.classList.toggle('on', b.dataset.lang === s.lang);
      b.onclick = () => { s.lang = b.dataset.lang; st.changed('lang'); };
    });
    const sb = document.getElementById('settingsBtn');
    sb.innerHTML = FE.icon('gear'); sb.title = t('settings');
    sb.onclick = () => FE.dialogs.settings();

    // floors
    const ft = document.getElementById('floorTabs');
    ft.innerHTML = st.data.floors.map(f => `<button class="${f.id === ui.floorId ? 'on' : ''}" data-floor="${f.id}">${FE.esc(f.name)}</button>`).join('') +
      (ui.mode === 'edit' ? `<button class="add" data-addfloor title="${t('addFloor')}">＋</button>` : '');
    ft.querySelectorAll('[data-floor]').forEach(b => b.onclick = () => {
      if (ui.floorId === b.dataset.floor) return;
      ui.floorId = b.dataset.floor; ui.selection = null; ui.moveFrom = null; FE.editor.poly = null; FE.canvas.preview = null;
      st.save(); st.emit('floor');
    });
    const af = ft.querySelector('[data-addfloor]'); if (af) af.onclick = () => FE.editor.addFloor();

    this.renderEditTools();
    this.renderTimeTools();
    this.renderViewCtl();

    // hint
    const hint = document.getElementById('hint');
    let h = '';
    if (ui.mode === 'edit' && ui.tool === 'rect') h = t('rectHint');
    if (ui.mode === 'edit' && ui.tool === 'poly') h = t('polyHint');
    if (ui.moveFrom) h = t('pickTargetTable');
    hint.textContent = h; hint.hidden = !h;
  },

  renderEditTools() {
    const ui = FE.store.ui, t = FE.t;
    const el = document.getElementById('editTools');
    el.hidden = ui.mode !== 'edit';
    if (el.hidden) return;
    const tb = (attrs, icon, label, on) => `<button class="tool ${on ? 'on' : ''}" ${attrs} title="${label}">${FE.icon(icon)}<span>${label}</span></button>`;
    el.innerHTML = `
      <div class="tool-group">
        ${tb('data-tool="select"', 'select', t('tool_select'), ui.tool === 'select')}
        ${tb('data-tool="rect"', 'rect', t('tool_rect'), ui.tool === 'rect')}
        ${tb('data-tool="poly"', 'poly', t('tool_poly'), ui.tool === 'poly')}
      </div>
      <div class="tool-group">
        ${tb('data-table="square"', 'square', t('add_square'))}
        ${tb('data-table="rect"', 'rectT', t('add_rect'))}
        ${tb('data-table="round"', 'round', t('add_round'))}
      </div>
      <div class="tool-group">
        ${['wall', 'door', 'window', 'bar', 'plant', 'text'].map(o => tb(`data-obj="${o}"`, o, t('add_' + o))).join('')}
      </div>
      <div class="tool-group">
        ${tb('data-act="undo"' + (FE.store.undoStack.length ? '' : ' disabled'), 'undo', t('undo'))}
        ${tb('data-act="redo"' + (FE.store.redoStack.length ? '' : ' disabled'), 'redo', t('redo'))}
        ${tb('data-act="snap"', 'grid', t('snap'), ui.snap)}
      </div>`;
    el.querySelectorAll('[data-tool]').forEach(b => b.onclick = () => FE.editor.setTool(b.dataset.tool));
    el.querySelectorAll('[data-table]').forEach(b => b.onclick = () => FE.editor.addTable(b.dataset.table));
    el.querySelectorAll('[data-obj]').forEach(b => b.onclick = () => FE.editor.addObject(b.dataset.obj));
    el.querySelector('[data-act=undo]').onclick = () => FE.store.undo();
    el.querySelector('[data-act=redo]').onclick = () => FE.store.redo();
    el.querySelector('[data-act=snap]').onclick = () => { ui.snap = !ui.snap; FE.store.save(); this.renderEditTools(); };
  },

  renderTimeTools() {
    const st = FE.store, ui = st.ui, t = FE.t;
    const el = document.getElementById('timeTools');
    el.hidden = ui.mode === 'edit';
    if (el.hidden) return;
    const { from, to } = FE.openRange();
    const T = FE.viewTime();
    const following = ui.viewMin == null;
    const prev = el.querySelector('input[type=range]');
    if (prev && document.activeElement === prev && el.dataset.mode === ui.mode) { // don't rebuild while the user drags the slider
      el.querySelector('.time-val').textContent = FE.hm(T);
      return;
    }
    el.dataset.mode = ui.mode;
    el.innerHTML = `
      <div class="time-ctl">
        <span class="time-val ${following ? 'live' : ''}">${following && isFinite(FE.refNow(ui.viewDate)) ? '● ' : ''}${FE.hm(T)}</span>
        <input type="range" min="${from}" max="${to}" step="5" value="${FE.clamp(T, from, to)}" aria-label="${t('time')}">
        <button class="btn sm ${following ? 'hidden' : ''}" data-now>${t('now')}</button>
      </div>
      <div class="legend">
        <span class="lg st-free"><i></i>${t('st_free')}</span>
        <span class="lg st-reserved"><i></i>${t('st_reserved')}</span>
        <span class="lg st-occupied"><i></i>${t('st_occupied')}</span>
      </div>`;
    const range = el.querySelector('input[type=range]');
    range.addEventListener('input', () => {
      ui.viewMin = +range.value;
      el.querySelector('.time-val').textContent = FE.hm(ui.viewMin);
      el.querySelector('.time-val').classList.remove('live');
      el.querySelector('[data-now]').classList.remove('hidden');
      if (ui.mode === 'timeline') FE.timeline.render(); else { FE.canvas.render(); this.renderPanel(); }
    });
    el.querySelector('[data-now]').onclick = () => { ui.viewMin = null; st.emit('time'); };
  },

  renderViewCtl() {
    const t = FE.t;
    const el = document.getElementById('viewCtl');
    el.innerHTML = `
      <button class="btn icon" data-v="out" title="${t('zoomOut')}">−</button>
      <span id="zoomLabel" class="zoom-label">${Math.round(FE.canvas.view.k * 100)}%</span>
      <button class="btn icon" data-v="in" title="${t('zoomIn')}">＋</button>
      <button class="btn" data-v="fit" title="${t('fit')}">${FE.icon('fit')}<span class="hide-sm">${t('fit')}</span></button>
      <button class="btn" data-v="actual" title="${t('actualSize')}">${FE.icon('actual')}<span class="hide-sm">${t('actualSize')}</span></button>
      <button class="btn icon" data-v="full" title="${t('fullscreen')}">${FE.icon('full')}</button>`;
    el.querySelector('[data-v=out]').onclick = () => FE.canvas.zoomCenter(1 / 1.2);
    el.querySelector('[data-v=in]').onclick = () => FE.canvas.zoomCenter(1.2);
    el.querySelector('[data-v=fit]').onclick = () => FE.canvas.fit();
    el.querySelector('[data-v=actual]').onclick = () => FE.canvas.actualSize();
    el.querySelector('[data-v=full]').onclick = () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else (document.documentElement.requestFullscreen || function () {}).call(document.documentElement);
    };
  }
};

document.addEventListener('DOMContentLoaded', () => FE.app.init());
