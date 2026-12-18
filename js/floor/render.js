/* KLOPA floor plan — SVG canvas: pan/zoom + drawing the floor */
window.FE = window.FE || {};

const SVGNS = 'http://www.w3.org/2000/svg';

FE.canvas = {
  svg: null, world: null, view: { x: 0, y: 0, k: 1 },
  handler: null,        // active mode controller: { pointerDown(e, hit, p), pointerMove(e,p), pointerUp(e,p), dblClick(e,hit,p) }
  pointers: new Map(),
  pan: null, pinch: null,
  preview: null,        // drawing preview, set by editor: { type:'rect', x1,y1,x2,y2 } | { type:'poly', points, cursor }
  _fitted: {},

  init(svg) {
    this.svg = svg;
    svg.innerHTML = `
      <defs>
        <pattern id="fe-grid" width="10" height="10" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="1" fill="var(--grid-dot)"/>
        </pattern>
        <symbol id="fe-guest" viewBox="0 0 24 24"><path fill="currentColor" d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm0 2c-3 0-6 1.6-6 4v1.5h12V17c0-2.4-3-4-6-4Zm7.5-2a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm.6 2.1c1.9.5 3.9 1.7 3.9 3.9v1.5h-4.5V17c0-1.6-.8-2.9-2-3.8.9-.2 1.8-.2 2.6-.1Z"/></symbol>
      </defs>
      <rect class="fe-bg" x="-50000" y="-50000" width="100000" height="100000" fill="transparent"/>
      <g class="fe-world"></g>`;
    this.world = svg.querySelector('.fe-world');
    this.bg = svg.querySelector('.fe-bg');

    svg.addEventListener('pointerdown', (e) => this._down(e));
    svg.addEventListener('pointermove', (e) => this._move(e));
    svg.addEventListener('pointerup', (e) => this._up(e));
    svg.addEventListener('pointercancel', (e) => this._up(e));
    svg.addEventListener('dblclick', (e) => {
      if (this.handler && this.handler.dblClick) this.handler.dblClick(e, this._hit(e.target), this.toWorld(e.clientX, e.clientY));
    });
    svg.addEventListener('wheel', (e) => {
      e.preventDefault();
      const f = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015));
      this.zoomAt(f, e.clientX, e.clientY);
    }, { passive: false });
    if (!this.wired) { this.wired = true; window.addEventListener('resize', () => { if (this.svg.isConnected) this.applyView(); }); }
  },

  /* ----- coordinates ----- */
  toWorld(cx, cy) {
    const r = this.svg.getBoundingClientRect();
    return { x: (cx - r.left - this.view.x) / this.view.k, y: (cy - r.top - this.view.y) / this.view.k };
  },
  applyView() {
    const v = this.view;
    this.world.setAttribute('transform', `translate(${v.x},${v.y}) scale(${v.k})`);
    const z = FE.el('zoomLabel');
    if (z) z.textContent = Math.round(v.k * 100) + '%';
  },
  zoomAt(f, cx, cy) {
    const r = this.svg.getBoundingClientRect();
    const k = FE.clamp(this.view.k * f, 0.15, 4);
    const px = cx - r.left, py = cy - r.top;
    this.view.x = px - (px - this.view.x) * (k / this.view.k);
    this.view.y = py - (py - this.view.y) * (k / this.view.k);
    this.view.k = k;
    this.applyView(); this.render();
  },
  zoomCenter(f) { const r = this.svg.getBoundingClientRect(); this.zoomAt(f, r.left + r.width / 2, r.top + r.height / 2); },
  bounds() {
    const f = FE.store.floor();
    let b = null;
    const add = (x1, y1, x2, y2) => { b = b ? { x1: Math.min(b.x1, x1), y1: Math.min(b.y1, y1), x2: Math.max(b.x2, x2), y2: Math.max(b.y2, y2) } : { x1, y1, x2, y2 }; };
    f.sections.forEach(s => { const p = FE.polyBounds(s.points); add(p.x1, p.y1 - 20, p.x2, p.y2); });
    f.tables.concat(f.objects).forEach(t => { const e = FE.rotExtent(t.w, t.h, t.rot); add(t.x - e.hx - 20, t.y - e.hy - 20, t.x + e.hx + 20, t.y + e.hy + 30); });
    return b || { x1: 0, y1: 0, x2: 1000, y2: 700 };
  },
  fit() {
    const r = this.svg.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const b = this.bounds(), pad = 30;
    const k = FE.clamp(Math.min((r.width - pad * 2) / (b.x2 - b.x1), (r.height - pad * 2) / (b.y2 - b.y1)), 0.15, 2);
    this.view.k = k;
    this.view.x = (r.width - (b.x2 - b.x1) * k) / 2 - b.x1 * k;
    this.view.y = (r.height - (b.y2 - b.y1) * k) / 2 - b.y1 * k;
    this.applyView(); this.render();
  },
  actualSize() {
    const r = this.svg.getBoundingClientRect(), b = this.bounds();
    this.view.k = 1;
    this.view.x = Math.min(30 - b.x1, (r.width - (b.x2 - b.x1)) / 2 - b.x1);
    this.view.y = Math.min(30 - b.y1, (r.height - (b.y2 - b.y1)) / 2 - b.y1);
    this.applyView(); this.render();
  },
  /** fit each floor the first time it is shown */
  ensureFitted() {
    const id = FE.store.ui.floorId;
    const bounds = this.svg.getBoundingClientRect();
    if (!this._fitted[id] && bounds.width && bounds.height) { this._fitted[id] = true; this.fit(); }
  },

  /* ----- pointer plumbing ----- */
  _hit(target) {
    const el = target.closest && target.closest('[data-kind]');
    if (!el) return null;
    return { kind: el.dataset.kind, id: el.dataset.id, handle: el.dataset.handle || null, index: el.dataset.index != null ? +el.dataset.index : null, el };
  },
  _down(e) {
    this.svg.setPointerCapture(e.pointerId);
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.pointers.size === 2) {
      // start pinch; cancel whatever the mode was doing
      if (this.handler && this.handler.cancel) this.handler.cancel();
      this.pan = null;
      const [a, b] = [...this.pointers.values()];
      this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
      return;
    }
    if (this.pointers.size > 2) return;
    const p = this.toWorld(e.clientX, e.clientY);
    const hit = this._hit(e.target);
    const used = this.handler && this.handler.pointerDown(e, hit, p);
    if (!used) this.pan = { sx: e.clientX, sy: e.clientY, vx: this.view.x, vy: this.view.y, moved: false, hit };
  },
  _move(e) {
    if (this.pointers.has(e.pointerId)) this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.pinch && this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
      this.view.x += cx - this.pinch.cx; this.view.y += cy - this.pinch.cy;
      this.pinch.cx = cx; this.pinch.cy = cy;
      this.zoomAt(d / (this.pinch.d || d), cx, cy);
      this.pinch.d = d;
      return;
    }
    const p = this.toWorld(e.clientX, e.clientY);
    if (this.pan) {
      const dx = e.clientX - this.pan.sx, dy = e.clientY - this.pan.sy;
      if (Math.abs(dx) + Math.abs(dy) > 4) this.pan.moved = true;
      if (this.pan.moved) { this.view.x = this.pan.vx + dx; this.view.y = this.pan.vy + dy; this.applyView(); }
      return;
    }
    if (this.handler && this.handler.pointerMove) this.handler.pointerMove(e, p);
  },
  _up(e) {
    this.pointers.delete(e.pointerId);
    if (this.pinch) { if (this.pointers.size < 2) this.pinch = null; return; }
    const p = this.toWorld(e.clientX, e.clientY);
    if (this.pan) {
      const pan = this.pan; this.pan = null;
      if (!pan.moved && this.handler && this.handler.tap) this.handler.tap(e, pan.hit, p);
      return;
    }
    if (this.handler && this.handler.pointerUp) this.handler.pointerUp(e, p);
  },

  /* ----- drawing ----- */
  el(tag, attrs, parent) {
    const n = document.createElementNS(SVGNS, tag);
    for (const k in attrs) if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  },

  render() {
    if (!this.world) return;
    const st = FE.store, f = st.floor(), ui = st.ui, edit = ui.mode === 'edit';
    const date = ui.viewDate, T = FE.viewTime();
    const W = this.world;
    W.innerHTML = '';
    const k = this.view.k;
    this.svg.classList.toggle('is-edit', edit);
    this.svg.classList.toggle('tool-draw', edit && ui.tool !== 'select');
    this.svg.classList.toggle('is-moving', !!ui.moveFrom);

    if (edit) {
      const gs = st.data.settings.gridSize || 10;
      const pat = this.svg.querySelector('#fe-grid');
      pat.setAttribute('width', gs * 2); pat.setAttribute('height', gs * 2);
      this.el('rect', { x: -5000, y: -5000, width: 12000, height: 12000, fill: 'url(#fe-grid)', 'pointer-events': 'none' }, W);
    }

    const picker = FE.embed?.mode === 'pick';
    const stats = edit || picker ? null : FE.sectionStats(f, date, T);
    const statusById = {};
    if (!edit) f.tables.forEach(t => (statusById[t.id] = picker ? {state: FE.embed.available.has(t.id)?'free':'booked'} : FE.tableStatus(t, date, T)));
    const sel = ui.selection;

    /* sections */
    const gSec = this.el('g', { class: 'layer-sections' }, W);
    f.sections.forEach(s => {
      const g = this.el('g', { class: 'sec' + (sel && sel.kind === 'section' && sel.id === s.id ? ' selected' : ''), 'data-kind': 'section', 'data-id': s.id }, gSec);
      this.el('polygon', {
        points: s.points.map(p => p.join(',')).join(' '),
        fill: s.color, 'fill-opacity': 0.07, stroke: s.color, 'stroke-opacity': 0.55,
        'stroke-width': 1.6, 'stroke-dasharray': '6 5', 'stroke-linejoin': 'round', class: 'sec-poly'
      }, g);
    });

    /* objects */
    const gObj = this.el('g', { class: 'layer-objects' }, W);
    f.objects.forEach(o => this.drawObject(gObj, o, sel && sel.kind === 'object' && sel.id === o.id, edit));

    /* tables */
    const gTbl = this.el('g', { class: 'layer-tables' }, W);
    f.tables.forEach(t => this.drawTable(gTbl, t, edit ? null : statusById[t.id],
      picker ? FE.embed.selected.has(t.id) : sel && sel.kind === 'table' && sel.id === t.id, edit));

    /* section labels (on top) */
    const gLab = this.el('g', { class: 'layer-labels' }, W);
    f.sections.forEach(s => {
      const b = FE.polyBounds(s.points);
      const top = s.points.filter(p => p[1] === b.y1).sort((a, c) => a[0] - c[0])[0] || [b.x1, b.y1];
      let txt;
      if (picker) txt = s.name;
      else if (edit) {
        const ts = f.tables.filter(t => FE.sectionOf(f, t) === s);
        txt = `${s.name} · ${ts.length} / ${ts.reduce((a, t) => a + (t.seats | 0), 0)} ${FE.t('seatsShort')}`;
      } else {
        const sv = stats[s.id] || { free: 0, total: 0 };
        txt = `${s.name} · ${sv.free}/${sv.total}`;
      }
      const w = this.textW(txt, 15) + 40;
      const g = this.el('g', { class: 'sec-label', 'data-kind': 'section', 'data-id': s.id, transform: `translate(${top[0] + 18},${top[1] - 16})` }, gLab);
      this.el('rect', { x: 0, y: 0, width: w, height: 32, rx: 16, fill: 'var(--surface)', stroke: s.color, 'stroke-opacity': 0.45 }, g);
      this.el('circle', { cx: 16, cy: 16, r: 5, fill: s.color }, g);
      const tx = this.el('text', { x: 28, y: 21, class: 'sec-label-text' }, g);
      tx.textContent = txt;
    });

    /* edit overlays */
    if (edit && sel) this.drawSelection(W, sel, k);
    if (edit && this.preview) this.drawPreview(W, k);
  },

  textW(s, size) { return String(s).length * size * 0.56; },

  drawTable(parent, t, status, selected, edit) {
    const state = status ? status.state : 'free';
    const ui = FE.store.ui;
    const moveSrc = ui.moveFrom && ui.moveFrom.fromTableId === t.id;
    const cls = ['tbl', 'st-' + state, selected ? 'selected' : '', moveSrc ? 'move-src' : '', status && (status.late || status.overdue) ? 'warn' : '', t.reservable === false ? 'not-res' : ''].join(' ');
    const g = this.el('g', { class: cls, 'data-kind': 'table', 'data-id': t.id, transform: `translate(${t.x},${t.y})` }, parent);
    const r = this.el('g', { transform: `rotate(${t.rot || 0})` }, g);
    const guests = status && status.current && ['occupied', 'reserved'].includes(status.state) ? status.current.guests : 0;
    FE.seatPositions(t).forEach((p, i) => this.el('circle', { cx: p[0], cy: p[1], r: 6.5, class: 'seat' + (i < guests ? ' on' : '') }, r));
    if (t.shape === 'round') this.el('ellipse', { cx: 0, cy: 0, rx: t.w / 2, ry: t.h / 2, class: 'tbl-shape' }, r);
    else this.el('rect', { x: -t.w / 2, y: -t.h / 2, width: t.w, height: t.h, rx: Math.min(12, t.w / 6, t.h / 6), class: 'tbl-shape' }, r);

    const num = this.el('text', { x: 0, y: 7, class: 'tbl-num', 'text-anchor': 'middle' }, g);
    num.textContent = t.num;

    const e = FE.rotExtent(t.w, t.h, t.rot || 0);
    if (edit || FE.embed?.mode === 'pick') {
      const s = this.el('text', { x: 0, y: 28, class: 'tbl-seats', 'text-anchor': 'middle' }, g);
      s.textContent = t.seats + ' ' + FE.t('seatsShort');
      if (!edit) {
        const free = state === 'free';
        g.setAttribute('role','button');
        g.setAttribute('aria-label', `${FE.t('table')} ${t.num}, ${s.textContent}, ${FE.t(free?'st_free':'st_reserved')}`);
        g.setAttribute('aria-disabled', String(!free));
        g.setAttribute('aria-pressed', String(Boolean(selected)));
        if (free) g.setAttribute('tabindex','0');
        g.addEventListener('keydown',event=>{
          if (event.key==='Enter' || event.key===' ') { event.preventDefault(); FE.embed.pick(t.id); }
        });
      }
      return;
    }
    if (state === 'occupied' || (state === 'reserved' && status.current)) {
      const bx = t.shape === 'round' ? e.hx * 0.72 : e.hx - 2, by = t.shape === 'round' ? -e.hy * 0.72 : -e.hy + 2;
      const b = this.el('g', { class: 'badge', transform: `translate(${bx},${by})` }, g);
      this.el('circle', { r: 13 }, b);
      if (guests) {
        const gt = this.el('text', { y: 4.5, 'text-anchor': 'middle', class: 'badge-txt' }, b); gt.textContent = guests;
      } else this.el('use', { href: '#fe-guest', x: -8, y: -8, width: 16, height: 16 }, b);
    }
    if (status && status.label) {
      const w = this.textW(status.label, 15) + 22;
      const lg = this.el('g', { class: 'tbl-pill', transform: `translate(${-w / 2},${e.hy - 14})` }, g);
      this.el('rect', { width: w, height: 26, rx: 13 }, lg);
      const lt = this.el('text', { x: w / 2, y: 18, 'text-anchor': 'middle' }, lg);
      lt.textContent = status.label;
    }
  },

  drawObject(parent, o, selected, edit) {
    const g = this.el('g', { class: 'obj obj-' + o.type + (selected ? ' selected' : ''), 'data-kind': 'object', 'data-id': o.id, transform: `translate(${o.x},${o.y}) rotate(${o.rot || 0})` }, parent);
    const w = o.w, h = o.h;
    switch (o.type) {
      case 'wall': this.el('rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: 2, class: 'o-wall' }, g); break;
      case 'window': this.el('rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: 2, class: 'o-window' }, g); break;
      case 'door': {
        this.el('rect', { x: -w / 2, y: -h / 2, width: w, height: h, class: 'o-door-gap' }, g);
        this.el('path', { d: `M ${-w / 2} ${-h / 2} L ${-w / 2} ${-h / 2 - w} A ${w} ${w} 0 0 1 ${w / 2} ${-h / 2}`, class: 'o-door' }, g);
        break;
      }
      case 'bar': this.el('rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: 8, class: 'o-bar' }, g); break;
      case 'plant': {
        const r = Math.min(w, h) / 2;
        this.el('circle', { r, class: 'o-pot' }, g);
        for (let i = 0; i < 6; i++) {
          const a = i * Math.PI / 3;
          this.el('ellipse', { cx: Math.cos(a) * r * 0.45, cy: Math.sin(a) * r * 0.45, rx: r * 0.42, ry: r * 0.22, transform: `rotate(${i * 60} ${Math.cos(a) * r * 0.45} ${Math.sin(a) * r * 0.45})`, class: 'o-leaf' }, g);
        }
        break;
      }
      case 'text': this.el('rect', { x: -w / 2, y: -h / 2, width: w, height: h, class: 'o-hit' }, g); break;
    }
    if (o.label) {
      const vertical = h > w * 1.5 && o.type !== 'text';
      const ty = o.type === 'door' ? h / 2 + 16 : o.type === 'text' ? 6 : 5;
      const tx = this.el('text', { x: 0, y: ty, 'text-anchor': 'middle', class: 'o-label' + (o.type === 'text' ? ' o-text' : ''), transform: vertical ? 'rotate(-90)' : null }, g);
      tx.textContent = o.label;
    }
  },

  drawSelection(W, sel, k) {
    const item = FE.findItem(sel.kind, sel.id);
    if (!item) return;
    const hs = 8 / k;
    const g = this.el('g', { class: 'sel-layer' }, W);
    if (sel.kind === 'section') {
      const pts = item.points;
      pts.forEach((p, i) => {
        const q = pts[(i + 1) % pts.length];
        // midpoint handle: insert a vertex
        this.el('circle', { cx: (p[0] + q[0]) / 2, cy: (p[1] + q[1]) / 2, r: hs * 0.7, class: 'h-mid', 'data-kind': 'section', 'data-id': item.id, 'data-handle': 'mid', 'data-index': i }, g);
      });
      pts.forEach((p, i) => this.el('rect', { x: p[0] - hs, y: p[1] - hs, width: hs * 2, height: hs * 2, rx: 2 / k, class: 'h-vertex', 'data-kind': 'section', 'data-id': item.id, 'data-handle': 'vertex', 'data-index': i }, g));
      return;
    }
    const pad = sel.kind === 'table' ? 22 : 6;
    const w = item.w + pad * 2, h = item.h + pad * 2;
    const box = this.el('g', { transform: `translate(${item.x},${item.y}) rotate(${item.rot || 0})` }, g);
    this.el('rect', { x: -w / 2, y: -h / 2, width: w, height: h, class: 'sel-box', 'stroke-width': 1.5 / k }, box);
    this.el('line', { x1: 0, y1: -h / 2, x2: 0, y2: -h / 2 - 26 / k, class: 'sel-line', 'stroke-width': 1.5 / k }, box);
    this.el('circle', { cx: 0, cy: -h / 2 - 26 / k, r: hs, class: 'h-rot', 'data-kind': sel.kind, 'data-id': item.id, 'data-handle': 'rotate' }, box);
    this.el('rect', { x: w / 2 - hs, y: h / 2 - hs, width: hs * 2, height: hs * 2, rx: 2 / k, class: 'h-resize', 'data-kind': sel.kind, 'data-id': item.id, 'data-handle': 'resize' }, box);
  },

  drawPreview(W, k) {
    const pv = this.preview;
    const g = this.el('g', { class: 'preview', 'pointer-events': 'none' }, W);
    const color = FE.SECTION_COLORS[FE.store.floor().sections.length % FE.SECTION_COLORS.length];
    if (pv.type === 'rect') {
      this.el('rect', { x: Math.min(pv.x1, pv.x2), y: Math.min(pv.y1, pv.y2), width: Math.abs(pv.x2 - pv.x1), height: Math.abs(pv.y2 - pv.y1), fill: color, 'fill-opacity': 0.08, stroke: color, 'stroke-width': 2 / k, 'stroke-dasharray': `${6 / k} ${5 / k}` }, g);
    } else if (pv.type === 'poly' && pv.points.length) {
      const pts = pv.points.concat(pv.cursor ? [pv.cursor] : []);
      this.el('polyline', { points: pts.map(p => p.join(',')).join(' '), fill: color, 'fill-opacity': 0.06, stroke: color, 'stroke-width': 2 / k, 'stroke-dasharray': `${6 / k} ${5 / k}` }, g);
      pv.points.forEach((p, i) => this.el('circle', { cx: p[0], cy: p[1], r: (i === 0 ? 9 : 5) / k, fill: i === 0 ? color : 'var(--surface)', stroke: color, 'stroke-width': 2 / k }, g));
    }
  }
};
