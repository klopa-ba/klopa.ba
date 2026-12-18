/* klopa.ba Floor Engine — geometry + table status logic (no DOM here) */
window.FE = window.FE || {};

/* ---------- geometry ---------- */
FE.pointInPoly = function (x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
    if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
};
FE.polyBounds = function (pts) {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  return { x1: Math.min(...xs), y1: Math.min(...ys), x2: Math.max(...xs), y2: Math.max(...ys) };
};
/** axis-aligned half extents of a rotated w×h box */
FE.rotExtent = function (w, h, rotDeg) {
  const a = rotDeg * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
  return { hx: (w * c + h * s) / 2, hy: (w * s + h * c) / 2 };
};
/** section (top-most) that contains the table centre */
FE.sectionOf = function (floor, table) {
  for (let i = floor.sections.length - 1; i >= 0; i--) {
    if (FE.pointInPoly(table.x, table.y, floor.sections[i].points)) return floor.sections[i];
  }
  return null;
};

/** seat dot positions in table-local coordinates (table centred at 0,0, unrotated) */
FE.seatPositions = function (t) {
  const n = Math.max(0, Math.min(40, t.seats | 0));
  const off = 13, out = [];
  if (!n) return out;
  if (t.shape === 'round') {
    const r = Math.max(t.w, t.h) / 2 + off;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + i * 2 * Math.PI / n;
      out.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    return out;
  }
  const horizontal = t.w >= t.h;
  const long = horizontal ? t.w : t.h, short = horizontal ? t.h : t.w;
  const ends = n <= 4 ? 0 : (n % 2 ? 1 : 2);
  const sides = n - ends;
  const a = Math.ceil(sides / 2), b = Math.floor(sides / 2);
  const spread = (k) => {
    const res = []; const len = long * (k <= 2 ? 0.68 : 0.86);
    for (let i = 0; i < k; i++) res.push(-len / 2 + (i + 0.5) * len / k);
    return res;
  };
  spread(a).forEach(p => out.push([p, -(short / 2 + off)]));
  spread(b).forEach(p => out.push([p, short / 2 + off]));
  if (ends >= 1) out.push([long / 2 + off, 0]);
  if (ends === 2) out.push([-(long / 2 + off), 0]);
  return horizontal ? out : out.map(([x, y]) => [y, x]);
};

/* ---------- reservations / status ---------- */
FE.ACTIVE = ['pending', 'booked', 'seated', 'done'];
FE.resEnd = (r) => r.start + r.duration;

/** reference "now" for a date: real clock for today, ±Infinity for other days */
FE.refNow = function (date) {
  const today = FE.todayStr();
  if (date === today) return FE.nowMin();
  return date < today ? Infinity : -Infinity;
};
/** the time the floor is currently shown for */
FE.viewTime = function () {
  const ui = FE.store.ui;
  if (ui.viewMin != null) return ui.viewMin;
  const ref = FE.refNow(ui.viewDate);
  if (isFinite(ref)) return ref;
  const { from } = FE.openRange();
  return from + 4 * 60; // other days: default to opening + 4h
};

FE.resForTable = function (tableId, date) {
  return FE.store.data.reservations
    .filter(r => r.date === date && r.tableIds.includes(tableId) && FE.ACTIVE.includes(r.status))
    .sort((a, b) => a.start - b.start);
};

/**
 * Status of a table at minute T on date.
 * returns { state: 'free'|'occupied'|'reserved', label, current, next, late, overdue }
 */
FE.tableStatus = function (table, date, T) {
  const ref = FE.refNow(date);
  const soon = FE.store.data.settings.soonMinutes;
  const list = FE.resForTable(table.id, date);
  const atNow = T === ref;
  let occupied = null, holding = null, next = null;
  for (const r of list) {
    const end = FE.resEnd(r);
    if (r.status === 'seated' && r.start <= T && (T < end || T <= ref)) occupied = occupied || r;
    else if (r.status === 'done' && r.start <= T && T < end && T < ref) occupied = occupied || r; // finished: only history
    else if (['pending','booked'].includes(r.status) && r.start <= T && T < end) holding = holding || r;
    else if (['pending','booked'].includes(r.status) && r.start > T && !next) next = r;
  }
  if (occupied) {
    const over = atNow && occupied.status === 'seated' ? T - FE.resEnd(occupied) : 0;
    return {
      state: 'occupied', current: occupied, next,
      overdue: over > 0 ? over : 0,
      label: over > 0 ? FE.t('overdue', { m: over }) : null
    };
  }
  if (holding) {
    const late = atNow ? T - holding.start : 0;
    return {
      state: 'reserved', current: holding, next, late: late > 0 ? late : 0,
      label: late > 0 ? FE.t('late', { m: late }) : FE.t('next', { t: FE.hm(holding.start) })
    };
  }
  if (next && next.start - T <= soon) {
    return { state: 'reserved', current: null, next, label: FE.t('next', { t: FE.hm(next.start) }) };
  }
  return { state: 'free', current: null, next, label: next ? FE.t('freeUntil', { t: FE.hm(next.start) }) : null };
};

/** free / total per section on a floor at time T */
FE.sectionStats = function (floor, date, T) {
  const map = {};
  floor.sections.forEach(s => (map[s.id] = { free: 0, total: 0 }));
  floor.tables.forEach(t => {
    const s = FE.sectionOf(floor, t);
    if (!s) return;
    map[s.id].total++;
    if (FE.tableStatus(t, date, T).state === 'free') map[s.id].free++;
  });
  return map;
};

/** other active reservations that overlap r on any of its tables */
FE.conflicts = function (r, ignoreId) {
  const end = FE.resEnd(r);
  return FE.store.data.reservations.filter(o =>
    o.id !== r.id && o.id !== ignoreId && o.date === r.date && FE.ACTIVE.includes(o.status) && o.status !== 'done' &&
    o.tableIds.some(id => r.tableIds.includes(id)) && o.start < end && r.start < FE.resEnd(o));
};
FE.seatsOf = (tableIds) => tableIds.reduce((s, id) => s + ((FE.tableById(id) || {}).seats || 0), 0);
