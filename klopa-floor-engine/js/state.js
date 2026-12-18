/* klopa.ba Floor Engine — data model, store, undo/redo, storage, demo data
 *
 * Data shape (saved as JSON):
 * {
 *   version: 1,
 *   settings: { lang, venueName, openFrom, openTo, step, defaultDuration, soonMinutes, gridSize },
 *   floors: [{ id, name,
 *     sections: [{ id, name, color, points: [[x,y],...] }],
 *     tables:   [{ id, num, shape: 'square'|'rect'|'round', x, y, w, h, rot, seats, reservable }],
 *     objects:  [{ id, type: 'wall'|'door'|'window'|'bar'|'plant'|'text', x, y, w, h, rot, label }]
 *   }],
 *   reservations: [{ id, tableIds: [], date: 'YYYY-MM-DD', start: minutes, duration: minutes,
 *                    name, phone, guests, note, status: 'booked'|'seated'|'done'|'cancelled'|'noshow' }]
 * }
 * Times are minutes from midnight of the service day (can go past 1440 for after-midnight).
 */
window.FE = window.FE || {};

FE.STORAGE_KEY = 'klopa-floor-engine-v1';
FE.SECTION_COLORS = ['#a855f7', '#6366f1', '#3b82f6', '#0ea5e9', '#14b8a6', '#22c55e', '#84cc16', '#eab308', '#f97316', '#ef4444', '#ec4899', '#64748b'];

/* ---------- helpers ---------- */
FE.uid = (p) => (p || 'id') + '_' + Math.random().toString(36).slice(2, 9);
FE.clone = (o) => JSON.parse(JSON.stringify(o));
FE.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
FE.pad = (n) => String(n).padStart(2, '0');
FE.todayStr = () => { const d = new Date(); return d.getFullYear() + '-' + FE.pad(d.getMonth() + 1) + '-' + FE.pad(d.getDate()); };
FE.nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
FE.hm = (min) => { const m = ((Math.round(min) % 1440) + 1440) % 1440; return FE.pad(Math.floor(m / 60)) + ':' + FE.pad(m % 60); };
FE.parseHm = (s) => { const [h, m] = String(s || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
FE.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
FE.openRange = () => {
  const s = FE.store.data.settings;
  const from = FE.parseHm(s.openFrom);
  let to = FE.parseHm(s.openTo);
  if (to <= from) to += 1440; // closes after midnight (e.g. 24:00 or 02:00)
  return { from, to };
};

FE.defaultSettings = () => ({
  lang: 'bs', venueName: 'Moj restoran', openFrom: '08:00', openTo: '24:00',
  step: 15, defaultDuration: 120, soonMinutes: 60, gridSize: 10
});

FE.emptyData = () => ({
  version: 1, settings: FE.defaultSettings(),
  floors: [{ id: FE.uid('f'), name: 'Prizemlje', sections: [], tables: [], objects: [] }],
  reservations: []
});

/* ---------- store ---------- */
FE.store = {
  data: null,
  ui: {
    mode: 'live',          // 'edit' | 'live' | 'timeline'
    floorId: null,
    selection: null,       // { kind: 'table'|'section'|'object', id } in edit; { kind:'table', id } in live
    tool: 'select',        // edit tool: 'select' | 'rect' | 'poly'
    snap: true,
    viewDate: FE.todayStr(),
    viewMin: null,         // null = follow the clock
    moveFrom: null,        // live: { resId, fromTableId } while moving guests
    tlZoom: 2              // timeline pixels per minute
  },
  undoStack: [], redoStack: [],
  listeners: [],
  _saveTimer: null,

  init() {
    let raw = null;
    try { raw = localStorage.getItem(FE.STORAGE_KEY); } catch (e) { /* storage blocked */ }
    if (raw) {
      try { this.data = FE.migrate(JSON.parse(raw)); } catch (e) { this.data = null; }
    }
    if (!this.data) this.data = FE.buildDemo();
    this.ui.floorId = this.data.floors[0].id;
    try {
      const ui = JSON.parse(localStorage.getItem(FE.STORAGE_KEY + '-ui') || '{}');
      if (ui.mode) this.ui.mode = ui.mode;
      if (ui.floorId && this.data.floors.some(f => f.id === ui.floorId)) this.ui.floorId = ui.floorId;
      if (typeof ui.snap === 'boolean') this.ui.snap = ui.snap;
      if (ui.tlZoom) this.ui.tlZoom = ui.tlZoom;
    } catch (e) { /* ignore */ }
  },

  floor() { return this.data.floors.find(f => f.id === this.ui.floorId) || this.data.floors[0]; },

  on(fn) { this.listeners.push(fn); },
  emit(what) { this.listeners.forEach(fn => fn(what || 'all')); },

  /** call BEFORE a layout mutation that should be undoable */
  checkpoint() {
    this.undoStack.push(JSON.stringify(this.data.floors));
    if (this.undoStack.length > 100) this.undoStack.shift();
    this.redoStack = [];
  },
  undo() {
    if (!this.undoStack.length) return;
    this.redoStack.push(JSON.stringify(this.data.floors));
    this.data.floors = JSON.parse(this.undoStack.pop());
    this._fixFloor(); this.changed();
  },
  redo() {
    if (!this.redoStack.length) return;
    this.undoStack.push(JSON.stringify(this.data.floors));
    this.data.floors = JSON.parse(this.redoStack.pop());
    this._fixFloor(); this.changed();
  },
  _fixFloor() {
    if (!this.data.floors.some(f => f.id === this.ui.floorId)) this.ui.floorId = this.data.floors[0].id;
    const sel = this.ui.selection;
    if (sel && !FE.findItem(sel.kind, sel.id)) this.ui.selection = null;
  },

  /** call AFTER any mutation: saves and re-renders */
  changed(what) {
    clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => this.save(), 250);
    this.emit(what);
  },
  save() {
    try {
      localStorage.setItem(FE.STORAGE_KEY, JSON.stringify(this.data));
      localStorage.setItem(FE.STORAGE_KEY + '-ui', JSON.stringify({ mode: this.ui.mode, floorId: this.ui.floorId, snap: this.ui.snap, tlZoom: this.ui.tlZoom }));
    } catch (e) { console.warn('Could not save', e); }
  },
  replaceData(d) {
    this.data = FE.migrate(d);
    this.ui.floorId = this.data.floors[0].id;
    this.ui.selection = null; this.undoStack = []; this.redoStack = [];
    this.changed();
  }
};

FE.migrate = function (d) {
  if (!d || !Array.isArray(d.floors) || !d.floors.length) throw new Error('bad data');
  d.version = 1;
  d.settings = Object.assign(FE.defaultSettings(), d.settings || {});
  d.reservations = Array.isArray(d.reservations) ? d.reservations : [];
  d.floors.forEach(f => {
    f.id = f.id || FE.uid('f'); f.sections = f.sections || []; f.tables = f.tables || []; f.objects = f.objects || [];
    f.tables.forEach(t => { t.rot = t.rot || 0; if (t.reservable === undefined) t.reservable = true; });
    f.objects.forEach(o => { o.rot = o.rot || 0; });
  });
  return d;
};

/* ---------- lookups ---------- */
FE.findItem = function (kind, id) {
  const f = FE.store.floor();
  const list = kind === 'table' ? f.tables : kind === 'section' ? f.sections : f.objects;
  return list.find(x => x.id === id) || null;
};
FE.allTables = () => FE.store.data.floors.flatMap(f => f.tables.map(t => Object.assign({ floorId: f.id }, t)));
FE.tableById = (id) => { for (const f of FE.store.data.floors) { const t = f.tables.find(x => x.id === id); if (t) return t; } return null; };
FE.tableLabel = (id) => { const t = FE.tableById(id); return t ? String(t.num) : '?'; };
FE.nextTableNum = () => {
  const nums = FE.allTables().map(t => parseInt(t.num, 10)).filter(n => !isNaN(n));
  return nums.length ? Math.max(...nums) + 1 : 1;
};

/* ---------- demo data (mirrors the reference screenshot) ---------- */
FE.buildDemo = function () {
  const d = FE.emptyData();
  const f = d.floors[0];
  f.name = 'Prizemlje';
  const sec = (name, color, x1, y1, x2, y2) => ({ id: FE.uid('s'), name, color, points: [[x1, y1], [x2, y1], [x2, y2], [x1, y2]] });
  f.sections.push(
    sec('Prozor', '#d946ef', 80, 50, 1090, 215),
    sec('Glavna sala', '#8b5cf6', 80, 295, 895, 690),
    sec('Privatna sala', '#65a30d', 990, 295, 1425, 675),
    sec('Bar', '#3b82f6', 1505, 85, 1895, 690)
  );
  const tb = (num, shape, x, y, w, h, seats) => ({ id: FE.uid('t'), num: String(num), shape, x, y, w, h, rot: 0, seats, reservable: true });
  [160, 372, 585, 797, 1010].forEach((x, i) => f.tables.push(tb(i + 1, 'square', x, 135, 104, 104, 2)));
  [168, 380, 592, 805].forEach((x, i) => f.tables.push(tb(i + 6, 'square', x, 385, 120, 120, 4)));
  [168, 380, 592, 805].forEach((x, i) => f.tables.push(tb(i + 10, 'square', x, 597, 120, 120, 4)));
  f.tables.push(tb(14, 'rect', 1199, 385, 240, 120, 10));
  f.tables.push(tb(15, 'rect', 1100, 590, 165, 105, 6));
  f.tables.push(tb(16, 'rect', 1313, 590, 165, 105, 6));
  [[1594, 172], [1806, 172], [1594, 385], [1806, 385], [1594, 597], [1806, 597]].forEach((p, i) =>
    f.tables.push(tb(17 + i, 'round', p[0], p[1], 120, 120, 4)));
  f.objects.push(
    { id: FE.uid('o'), type: 'window', x: 585, y: 30, w: 1010, h: 8, rot: 0, label: '' },
    { id: FE.uid('o'), type: 'bar', x: 1945, y: 387, w: 44, h: 560, rot: 0, label: 'Šank' },
    { id: FE.uid('o'), type: 'door', x: 940, y: 745, w: 90, h: 14, rot: 0, label: 'Ulaz' },
    { id: FE.uid('o'), type: 'wall', x: 445, y: 745, w: 890, h: 10, rot: 0, label: '' },
    { id: FE.uid('o'), type: 'wall', x: 1500, y: 745, w: 1030, h: 10, rot: 0, label: '' },
    { id: FE.uid('o'), type: 'plant', x: 1465, y: 715, w: 40, h: 40, rot: 0, label: '' }
  );

  // second floor: terrace with a free-form (L-shaped) section
  const terr = { id: FE.uid('f'), name: 'Terasa', sections: [], tables: [], objects: [] };
  terr.sections.push({ id: FE.uid('s'), name: 'Terasa', color: '#f97316', points: [[60, 60], [900, 60], [900, 300], [480, 300], [480, 620], [60, 620]] });
  [[170, 170], [380, 170], [590, 170], [790, 190], [170, 380], [370, 380], [170, 530], [370, 530]].forEach((p, i) =>
    terr.tables.push(tb(30 + i, i < 4 ? 'round' : 'square', p[0], p[1], 100, 100, i < 4 ? 4 : 2)));
  terr.objects.push({ id: FE.uid('o'), type: 'plant', x: 940, y: 80, w: 50, h: 50, rot: 0, label: '' });
  terr.objects.push({ id: FE.uid('o'), type: 'text', x: 680, y: 450, w: 160, h: 30, rot: 0, label: 'Pogled na grad' });
  d.floors.push(terr);

  // reservations around "now" so every status is visible
  const s = d.settings;
  const from = FE.parseHm(s.openFrom), to = FE.parseHm(s.openTo) <= from ? FE.parseHm(s.openTo) + 1440 : FE.parseHm(s.openTo);
  const base = FE.clamp(Math.floor(FE.nowMin() / 15) * 15, from + 60, to - 300);
  const date = FE.todayStr();
  const byNum = (n) => f.tables.concat(terr.tables).find(t => t.num === String(n)).id;
  const r = (nums, start, dur, name, guests, status, phone, note) => d.reservations.push({
    id: FE.uid('r'), tableIds: [].concat(nums).map(byNum), date, start: base + start, duration: dur,
    name, phone: phone || '', guests, note: note || '', status
  });
  r(2, -45, 120, 'Amra H.', 2, 'seated', '061 234 567');
  r(8, -30, 120, 'Kenan M.', 4, 'seated');
  r(19, -20, 90, 'Lejla S.', 3, 'seated');
  r(4, 45, 120, 'Selma K.', 2, 'booked', '062 111 222', 'Godišnjica');
  r(11, 75, 120, 'Haris B.', 4, 'booked');
  r(3, 120, 120, 'Mirza D.', 2, 'booked');
  r(5, 105, 90, 'Ena P.', 2, 'booked');
  r(6, 180, 120, 'Adnan T.', 3, 'booked');
  r(9, 150, 120, 'Jasmin R.', 4, 'booked');
  r(12, 165, 75, 'Nermin A.', 2, 'booked');
  r([12, 13], 255, 150, 'Firma Gamus', 8, 'booked', '', 'Spojeni stolovi');
  r(15, 105, 120, 'Dino V.', 5, 'booked');
  r(16, 150, 120, 'Aida Z.', 6, 'booked');
  r(20, 150, 90, 'Tarik O.', 2, 'booked');
  r(14, 240, 180, 'Rođendan — Merima', 10, 'booked', '063 999 000', 'Torta u 21h');
  r(1, -180, 75, 'Sanel K.', 2, 'done');
  r(30, 60, 120, 'Zlatan I.', 3, 'booked');
  return d;
};
