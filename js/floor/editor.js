/* KLOPA floor plan — layout editor (sections, tables, objects) */
window.FE = window.FE || {};

FE.editor = {
  drag: null,
  poly: null, // points of the free-form section being drawn

  snap(v) { const st = FE.store; const g = st.ui.snap ? (st.data.settings.gridSize || 10) : 1; return Math.round(v / g) * g; },

  setTool(tool) {
    FE.store.ui.tool = tool;
    this.poly = null; FE.canvas.preview = null;
    FE.store.emit('tool');
  },

  /* ---------- canvas handler ---------- */
  pointerDown(e, hit, p) {
    const ui = FE.store.ui;
    if (ui.tool === 'rect') {
      this.drag = { type: 'drawRect', x1: this.snap(p.x), y1: this.snap(p.y) };
      FE.canvas.preview = { type: 'rect', x1: this.drag.x1, y1: this.drag.y1, x2: this.drag.x1, y2: this.drag.y1 };
      return true;
    }
    if (ui.tool === 'poly') {
      const pt = [this.snap(p.x), this.snap(p.y)];
      if (!this.poly) this.poly = [];
      const first = this.poly[0];
      if (first && this.poly.length >= 3 && Math.hypot(first[0] - p.x, first[1] - p.y) < 14 / FE.canvas.view.k) { this.finishPoly(); return true; }
      const last = this.poly[this.poly.length - 1];
      if (!last || last[0] !== pt[0] || last[1] !== pt[1]) this.poly.push(pt);
      FE.canvas.preview = { type: 'poly', points: this.poly, cursor: pt };
      FE.canvas.render();
      return true;
    }
    if (!hit) return false;
    const item = FE.findItem(hit.kind, hit.id);
    if (!item) return false;
    // a section must be selected (tap) before it can be dragged — otherwise dragging pans the view
    const isSel = ui.selection && ui.selection.kind === hit.kind && ui.selection.id === hit.id;
    if (hit.kind === 'section' && !hit.handle && !isSel) return false;
    ui.selection = { kind: hit.kind, id: hit.id };

    if (hit.handle === 'vertex') this.drag = { type: 'vertex', item, index: hit.index };
    else if (hit.handle === 'mid') {
      FE.store.checkpoint();
      const a = item.points[hit.index], b = item.points[(hit.index + 1) % item.points.length];
      item.points.splice(hit.index + 1, 0, [this.snap((a[0] + b[0]) / 2), this.snap((a[1] + b[1]) / 2)]);
      this.drag = { type: 'vertex', item, index: hit.index + 1, started: true };
    }
    else if (hit.handle === 'rotate') this.drag = { type: 'rotate', item, orig: item.rot || 0 };
    else if (hit.handle === 'resize') this.drag = { type: 'resize', item, kind: hit.kind, ow: item.w, oh: item.h };
    else if (hit.kind === 'section') {
      const f = FE.store.floor();
      const inside = (o) => FE.pointInPoly(o.x, o.y, item.points);
      this.drag = {
        type: 'moveSection', item, sx: p.x, sy: p.y,
        pts: FE.clone(item.points),
        kids: f.tables.filter(inside).concat(f.objects.filter(inside)).map(o => ({ o, x: o.x, y: o.y }))
      };
    } else this.drag = { type: 'move', item, sx: p.x, sy: p.y, ox: item.x, oy: item.y };
    FE.store.emit('selection');
    return true;
  },

  pointerMove(e, p) {
    const ui = FE.store.ui;
    if (ui.tool === 'poly' && this.poly) {
      FE.canvas.preview = { type: 'poly', points: this.poly, cursor: [this.snap(p.x), this.snap(p.y)] };
      FE.canvas.render(); return;
    }
    const d = this.drag;
    if (!d) return;
    if (d.type === 'drawRect') {
      FE.canvas.preview = { type: 'rect', x1: d.x1, y1: d.y1, x2: this.snap(p.x), y2: this.snap(p.y) };
      FE.canvas.render(); return;
    }
    if (!d.started) {
      if (d.sx != null && Math.hypot(p.x - d.sx, p.y - d.sy) * FE.canvas.view.k < 3) return;
      FE.store.checkpoint(); d.started = true;
    }
    const it = d.item;
    if (d.type === 'move') { it.x = this.snap(d.ox + p.x - d.sx); it.y = this.snap(d.oy + p.y - d.sy); }
    else if (d.type === 'moveSection') {
      const dx = this.snap(p.x - d.sx), dy = this.snap(p.y - d.sy);
      it.points = d.pts.map(q => [q[0] + dx, q[1] + dy]);
      d.kids.forEach(k => { k.o.x = k.x + dx; k.o.y = k.y + dy; });
    }
    else if (d.type === 'vertex') it.points[d.index] = [this.snap(p.x), this.snap(p.y)];
    else if (d.type === 'rotate') {
      let a = Math.atan2(p.y - it.y, p.x - it.x) * 180 / Math.PI + 90;
      a = e.shiftKey ? Math.round(a) : Math.round(a / 15) * 15;
      it.rot = ((a % 360) + 360) % 360;
    }
    else if (d.type === 'resize') {
      const a = -(it.rot || 0) * Math.PI / 180;
      const lx = (p.x - it.x) * Math.cos(a) - (p.y - it.y) * Math.sin(a);
      const ly = (p.x - it.x) * Math.sin(a) + (p.y - it.y) * Math.cos(a);
      const pad = d.kind === 'table' ? 22 : 6;
      const min = d.kind === 'table' ? 40 : 8;
      let w = Math.max(min, this.snap(Math.abs(lx) * 2 - pad * 2));
      let h = Math.max(min, this.snap(Math.abs(ly) * 2 - pad * 2));
      if (d.kind === 'table' && it.shape !== 'rect') { w = h = Math.max(w, h); }
      it.w = w; it.h = h;
    }
    FE.canvas.render();
    FE.store.emit('panel-live');
  },

  pointerUp() {
    const d = this.drag; this.drag = null;
    if (!d) return;
    if (d.type === 'drawRect') {
      const pv = FE.canvas.preview; FE.canvas.preview = null;
      const x1 = Math.min(pv.x1, pv.x2), x2 = Math.max(pv.x1, pv.x2), y1 = Math.min(pv.y1, pv.y2), y2 = Math.max(pv.y1, pv.y2);
      if (x2 - x1 >= 40 && y2 - y1 >= 40) this.addSection([[x1, y1], [x2, y1], [x2, y2], [x1, y2]]);
      else FE.canvas.render();
      return;
    }
    if (d.started) FE.store.changed();
  },

  cancel() { this.drag = null; },

  tap(e, hit) {
    if (FE.store.ui.tool !== 'select') return;
    FE.store.ui.selection = hit ? { kind: hit.kind, id: hit.id } : null;
    FE.store.emit('selection');
  },

  dblClick(e, hit) {
    if (FE.store.ui.tool === 'poly') { this.finishPoly(); return; }
    if (hit && hit.handle === 'vertex') {
      const s = FE.findItem('section', hit.id);
      if (s && s.points.length > 3) { FE.store.checkpoint(); s.points.splice(hit.index, 1); FE.store.changed(); }
    }
  },

  finishPoly() {
    const pts = this.poly; this.poly = null; FE.canvas.preview = null;
    if (pts && pts.length >= 3) this.addSection(pts);
    else FE.canvas.render();
  },

  /* ---------- creating items ---------- */
  viewCenter() {
    const r = FE.canvas.svg.getBoundingClientRect();
    const c = FE.canvas.toWorld(r.left + r.width / 2, r.top + r.height / 2);
    return { x: this.snap(c.x), y: this.snap(c.y) };
  },
  addSection(points) {
    const f = FE.store.floor();
    FE.store.checkpoint();
    const s = { id: FE.uid('s'), name: FE.t('newSection') + ' ' + (f.sections.length + 1), color: FE.SECTION_COLORS[f.sections.length % FE.SECTION_COLORS.length], points };
    f.sections.push(s);
    FE.store.ui.selection = { kind: 'section', id: s.id };
    FE.store.ui.tool = 'select';
    FE.store.changed();
  },
  addTable(shape) {
    const c = this.viewCenter();
    const dims = { square: [100, 100, 4], rect: [180, 100, 6], round: [110, 110, 4] }[shape];
    const t = { id: FE.uid('t'), num: String(FE.nextTableNum()), shape, x: c.x, y: c.y, w: dims[0], h: dims[1], rot: 0, seats: dims[2], reservable: true };
    this._place(t);
    FE.store.checkpoint();
    FE.store.floor().tables.push(t);
    FE.store.ui.selection = { kind: 'table', id: t.id };
    FE.store.ui.tool = 'select';
    FE.store.changed();
  },
  addObject(type) {
    const c = this.viewCenter();
    const dims = { wall: [300, 10], door: [90, 14], window: [200, 8], bar: [320, 50], plant: [44, 44], text: [160, 30] }[type];
    const label = { bar: FE.t('obj_bar'), text: FE.t('obj_text'), door: '' }[type] || '';
    const o = { id: FE.uid('o'), type, x: c.x, y: c.y, w: dims[0], h: dims[1], rot: 0, label };
    FE.store.checkpoint();
    FE.store.floor().objects.push(o);
    FE.store.ui.selection = { kind: 'object', id: o.id };
    FE.store.ui.tool = 'select';
    FE.store.changed();
  },
  /** nudge a new table so it doesn't land exactly on another one */
  _place(t) {
    const f = FE.store.floor();
    for (let i = 0; i < 30 && f.tables.some(o => Math.abs(o.x - t.x) < 40 && Math.abs(o.y - t.y) < 40); i++) { t.x += 40; t.y += 40; }
  },

  /* ---------- selection actions ---------- */
  listFor(kind) { const f = FE.store.floor(); return kind === 'table' ? f.tables : kind === 'section' ? f.sections : f.objects; },
  deleteSelection() {
    const sel = FE.store.ui.selection; if (!sel) return;
    FE.store.checkpoint();
    const list = this.listFor(sel.kind);
    const i = list.findIndex(x => x.id === sel.id);
    if (i >= 0) list.splice(i, 1);
    if (sel.kind === 'table') { // remove the table from reservations
      FE.store.data.reservations.forEach(r => { r.tableIds = r.tableIds.filter(id => id !== sel.id); });
      FE.store.data.reservations = FE.store.data.reservations.filter(r => r.tableIds.length);
    }
    FE.store.ui.selection = null;
    FE.store.changed();
  },
  duplicateSelection() {
    const sel = FE.store.ui.selection; if (!sel) return;
    const item = FE.findItem(sel.kind, sel.id); if (!item) return;
    FE.store.checkpoint();
    const c = FE.clone(item);
    c.id = FE.uid(sel.kind[0]);
    if (sel.kind === 'section') { c.points = c.points.map(p => [p[0] + 40, p[1] + 40]); c.name += ' 2'; }
    else { c.x += 40; c.y += 40; }
    if (sel.kind === 'table') c.num = String(FE.nextTableNum());
    this.listFor(sel.kind).push(c);
    FE.store.ui.selection = { kind: sel.kind, id: c.id };
    FE.store.changed();
  },
  reorder(dir) {
    const sel = FE.store.ui.selection; if (!sel) return;
    const list = this.listFor(sel.kind);
    const i = list.findIndex(x => x.id === sel.id), j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return;
    FE.store.checkpoint();
    [list[i], list[j]] = [list[j], list[i]];
    FE.store.changed();
  },
  nudge(dx, dy) {
    const sel = FE.store.ui.selection; if (!sel) return;
    const it = FE.findItem(sel.kind, sel.id); if (!it) return;
    FE.store.checkpoint();
    if (sel.kind === 'section') it.points = it.points.map(p => [p[0] + dx, p[1] + dy]);
    else { it.x += dx; it.y += dy; }
    FE.store.changed();
  },

  /* ---------- floors ---------- */
  floorNameDialog(title, value, save) {
    const dialog = FE.dialogs.open(`<form class="dlg-body">
      <label class="fe-field"><span>${title}</span><input name="floorName" required maxlength="80" value="${FE.esc(value)}"></label>
      <div class="dlg-foot"><button type="button" class="fe-btn" data-cancel>${FE.t('cancel')}</button>
      <button type="submit" class="fe-btn primary">${FE.t('save')}</button></div></form>`);
    dialog.querySelector('[data-cancel]').onclick = () => FE.dialogs.close();
    dialog.querySelector('form').onsubmit = event => {
      event.preventDefault();
      const input = event.currentTarget.elements.floorName;
      const name = input.value.trim();
      if (!name) { input.value = ''; input.reportValidity(); return; }
      FE.dialogs.close();
      save(name);
    };
  },
  addFloor() {
    this.floorNameDialog(FE.t('name'), FE.t('newFloorName'), name => {
      FE.store.checkpoint();
      const f = { id: FE.uid('f'), name, sections: [], tables: [], objects: [] };
      FE.store.data.floors.push(f);
      FE.store.ui.floorId = f.id; FE.store.ui.selection = null;
      FE.store.changed('floor');
    });
  },
  renameFloor() {
    const f = FE.store.floor();
    this.floorNameDialog(FE.t('renameFloor'), f.name, name => {
      FE.store.checkpoint(); f.name = name; FE.store.changed();
    });
  },
  deleteFloor() {
    const st = FE.store;
    const canDelete = st.data.floors.length > 1;
    const dialog = FE.dialogs.open(`<div class="dlg-body"><p>${FE.t(canDelete?'confirmDeleteFloor':'cantDeleteLastFloor')}</p>
      <div class="dlg-foot"><button type="button" class="fe-btn" data-cancel>${FE.t('cancel')}</button>
      ${canDelete?`<button type="button" class="fe-btn danger" data-delete>${FE.t('delete')}</button>`:''}</div></div>`);
    dialog.querySelector('[data-cancel]').onclick = () => FE.dialogs.close();
    if (!canDelete) return;
    dialog.querySelector('[data-delete]').onclick = () => {
      FE.dialogs.close();
      st.checkpoint();
      const f = st.floor();
      const ids = f.tables.map(t => t.id);
      st.data.reservations = st.data.reservations.filter(r => !r.tableIds.some(id => ids.includes(id)));
      st.data.floors = st.data.floors.filter(x => x !== f);
      st.ui.floorId = st.data.floors[0].id; st.ui.selection = null;
      st.changed('floor');
    };
  },

  /* ---------- properties panel ---------- */
  renderPanel(el) {
    const st = FE.store, sel = st.ui.selection, t = FE.t;
    const item = sel && FE.findItem(sel.kind, sel.id);
    if (!item) {
      const f = st.floor();
      el.innerHTML = `
        <div class="fe-panel-head"><h3>${t('properties')}</h3></div>
        <p class="fe-muted">${t('editHelp')}</p>
        <div class="stat-row">
          <div class="stat"><b>${f.sections.length}</b><span>${t('sections')}</span></div>
          <div class="stat"><b>${f.tables.length}</b><span>${t('tables')}</span></div>
          <div class="stat"><b>${f.tables.reduce((a, x) => a + (x.seats | 0), 0)}</b><span>${t('seats')}</span></div>
        </div>
        <h4>${t('floors')} — ${FE.esc(f.name)}</h4>
        <div class="btn-col">
          <button type="button" class="fe-btn" data-act="renameFloor">✎ ${t('renameFloor')}</button>
          <button type="button" class="fe-btn" data-act="addFloor">＋ ${t('addFloor')}</button>
          <button type="button" class="fe-btn danger" data-act="deleteFloor">🗑 ${t('deleteFloor')}</button>
        </div>`;
      el.querySelector('[data-act=renameFloor]').onclick = () => this.renameFloor();
      el.querySelector('[data-act=addFloor]').onclick = () => this.addFloor();
      el.querySelector('[data-act=deleteFloor]').onclick = () => this.deleteFloor();
      return;
    }
    const num = (k, label, v, step) => `<label class="fe-field"><span>${label}</span><input type="number" data-k="${k}" value="${Math.round(v)}" step="${step || 1}"></label>`;
    let html = '';
    if (sel.kind === 'table') {
      html = `
        <div class="fe-panel-head"><h3>${t('table')} ${FE.esc(item.num)}</h3></div>
        <label class="fe-field"><span>${t('number')}</span><input type="text" data-k="num" value="${FE.esc(item.num)}" maxlength="6"></label>
        <div class="fe-field"><span>${t('seats')}</span>
          <div class="fe-stepper"><button type="button" class="fe-btn icon" data-step="-1">−</button><b data-seats>${item.seats}</b><button type="button" class="fe-btn icon" data-step="1">＋</button></div></div>
        <div class="fe-field"><span>${t('shape')}</span>
          <div class="seg">${['square', 'rect', 'round'].map(s => `<button type="button" class="${item.shape === s ? 'on' : ''}" data-shape="${s}">${t('shape_' + s)}</button>`).join('')}</div></div>
        <div class="grid2">${num('w', t('width'), item.w, 10)}${num('h', t('height'), item.h, 10)}</div>
        ${num('rot', t('rotation') + ' °', item.rot || 0, 15)}
        <label class="fe-check"><input type="checkbox" data-k="reservable" ${item.reservable !== false ? 'checked' : ''}> ${t('reservable')}</label>`;
    } else if (sel.kind === 'section') {
      html = `
        <div class="fe-panel-head"><h3>${t('section')}</h3></div>
        <label class="fe-field"><span>${t('name')}</span><input type="text" data-k="name" value="${FE.esc(item.name)}"></label>
        <div class="fe-field"><span>${t('color')}</span>
          <div class="fe-swatches">${FE.SECTION_COLORS.map(c => `<button type="button" class="sw ${item.color === c ? 'on' : ''}" data-color="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}</div></div>
        <p class="fe-muted small">${t('points')}: ${item.points.length}. ${t('pointsHelp')}</p>
        <div class="btn-row"><button type="button" class="fe-btn" data-act="back">↓ ${t('sendBack')}</button><button type="button" class="fe-btn" data-act="front">↑ ${t('bringFront')}</button></div>`;
    } else {
      html = `
        <div class="fe-panel-head"><h3>${t('object')}</h3></div>
        <label class="fe-field"><span>${t('type')}</span><select data-k="type">${['wall', 'door', 'window', 'bar', 'plant', 'text'].map(o => `<option value="${o}" ${item.type === o ? 'selected' : ''}>${t('obj_' + o)}</option>`).join('')}</select></label>
        <label class="fe-field"><span>${t('label')}</span><input type="text" data-k="label" value="${FE.esc(item.label || '')}"></label>
        <div class="grid2">${num('w', t('width'), item.w, 10)}${num('h', t('height'), item.h, 2)}</div>
        ${num('rot', t('rotation') + ' °', item.rot || 0, 15)}
        <div class="btn-row"><button type="button" class="fe-btn" data-act="back">↓ ${t('sendBack')}</button><button type="button" class="fe-btn" data-act="front">↑ ${t('bringFront')}</button></div>`;
    }
    html += `<div class="btn-row end">
      <button type="button" class="fe-btn" data-act="dup">⧉ ${t('duplicate')}</button>
      <button type="button" class="fe-btn danger" data-act="del">🗑 ${t('delete')}</button></div>`;
    el.innerHTML = html;

    const set = (fn) => { st.checkpoint(); fn(); st.changed(); };
    el.querySelectorAll('input[data-k], select[data-k]').forEach(inp => {
      inp.addEventListener('change', () => {
        const k = inp.dataset.k;
        if (k === 'num') {
          const v = inp.value.trim();
          if (!v) { inp.value = item.num; return; }
          if (FE.allTables().some(x => x.id !== item.id && String(x.num) === v)) { alert(t('numberTaken')); inp.value = item.num; return; }
          return set(() => (item.num = v));
        }
        if (k === 'reservable') return set(() => (item.reservable = inp.checked));
        if (inp.type === 'number') {
          let v = parseFloat(inp.value) || 0;
          if (k === 'w' || k === 'h') v = Math.max(sel.kind === 'table' ? 40 : 4, v);
          return set(() => {
            item[k] = k === 'rot' ? ((v % 360) + 360) % 360 : v;
            if (sel.kind === 'table' && item.shape !== 'rect' && (k === 'w' || k === 'h')) item.w = item.h = v;
          });
        }
        set(() => (item[k] = inp.value));
      });
    });
    el.querySelectorAll('[data-step]').forEach(b => b.onclick = () => set(() => { item.seats = FE.clamp((item.seats | 0) + (+b.dataset.step), 0, 40); }));
    el.querySelectorAll('[data-shape]').forEach(b => b.onclick = () => set(() => {
      item.shape = b.dataset.shape;
      if (item.shape !== 'rect') item.w = item.h = Math.max(item.w, item.h);
      else if (item.w === item.h) item.w = Math.round(item.h * 1.7);
    }));
    el.querySelectorAll('[data-color]').forEach(b => b.onclick = () => set(() => (item.color = b.dataset.color)));
    const act = (a, fn) => { const b = el.querySelector(`[data-act=${a}]`); if (b) b.onclick = fn; };
    act('dup', () => this.duplicateSelection());
    act('del', () => this.deleteSelection());
    act('front', () => this.reorder(1));
    act('back', () => this.reorder(-1));
  },

  /** while dragging only refresh numeric fields, so focus/typing isn't lost */
  refreshPanelLive(el) {
    const sel = FE.store.ui.selection; if (!sel) return;
    const item = FE.findItem(sel.kind, sel.id); if (!item) return;
    ['w', 'h', 'rot'].forEach(k => { const i = el.querySelector(`input[data-k=${k}]`); if (i && document.activeElement !== i) i.value = Math.round(item[k] || 0); });
  },

  onKey(e) {
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    const ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? FE.store.redo() : FE.store.undo(); return; }
    if (ctrl && e.key.toLowerCase() === 'y') { e.preventDefault(); FE.store.redo(); return; }
    if (ctrl && e.key.toLowerCase() === 'd') { e.preventDefault(); this.duplicateSelection(); return; }
    if (e.key === 'Delete' || e.key === 'Backspace') { if (FE.store.ui.selection) { e.preventDefault(); this.deleteSelection(); } return; }
    if (e.key === 'Escape') { if (this.poly) { this.poly = null; FE.canvas.preview = null; } FE.store.ui.selection = null; this.setTool('select'); return; }
    if (e.key === 'Enter' && this.poly) { this.finishPoly(); return; }
    const step = e.shiftKey ? 1 : (FE.store.data.settings.gridSize || 10);
    const arrows = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (arrows[e.key] && FE.store.ui.selection) { e.preventDefault(); this.nudge(...arrows[e.key]); }
  }
};
