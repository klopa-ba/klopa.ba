/* KLOPA floor plan — data model, store, undo/redo. KLOPA keeps the data; js/floor/bridge.js loads and saves it.
 *
 * Data shape (saved as JSON):
 * {
 *   version: 1,
 *   settings: { venueName, openFrom, openTo, step, defaultDuration, soonMinutes, gridSize },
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
  venueName: '', openFrom: '08:00', openTo: '24:00',
  step: 15, defaultDuration: 120, soonMinutes: 60, gridSize: 10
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

  init() {}, // set by js/floor/bridge.js for every mount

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
  save() {} // KLOPA saves: js/floor/bridge.js sends the layout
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
