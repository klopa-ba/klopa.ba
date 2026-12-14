'use strict';
/* Modules a venue can switch on or off, and the rules for table reservations. No HTML here. */

/* ---------------- Modules ----------------
   `page` = page in the Business menu, hidden while the module is off.
   `setup` = that page stays reachable from Moduli while the module is off, so it can be prepared first. */
const MODULES = [
  { id: 'delivery', group: 'guests', icon: 'bike', label: 'type.delivery', page: 'delivery', setup: true, service: true },
  { id: 'pickup', group: 'guests', icon: 'bag', label: 'type.pickup', service: true },
  { id: 'tables', group: 'guests', icon: 'table', label: 'biz.tables', page: 'tables', setup: true, service: true },
  { id: 'reservations', group: 'guests', icon: 'calendar', label: 'biz.reservations', page: 'reservations', setup: true, service: true },
  { id: 'loyalty', group: 'grow', icon: 'gift', label: 'biz.loyalty', page: 'loyalty', setup: true },
  { id: 'promotions', group: 'grow', icon: 'percent', label: 'biz.promotions', page: 'promotions' },
  { id: 'marketing', group: 'grow', icon: 'megaphone', label: 'mkt.title', page: 'marketing' },
  { id: 'messages', group: 'grow', icon: 'send', label: 'msg.title', page: 'messages' },
  { id: 'reports', group: 'money', icon: 'chart', label: 'biz.reports', page: 'reports' },
  { id: 'cash', group: 'money', icon: 'cash', label: 'biz.cash', page: 'cash' },
];
const MODULE_GROUPS = ['guests', 'grow', 'money'];
const Modules = {
  on(v, id) {
    if (id === 'delivery' || id === 'pickup') return v[id];
    return id === 'tables' ? v.dineIn : id === 'reservations' ? v.booking.on : id === 'loyalty' ? v.loyalty.active : !v.off.includes(id);
  },
  /** Why a module cannot be switched off now, as a text key; empty when it can. */
  problem(v, id) {
    if (MODULES.find(m => m.id === id).service && !MODULES.some(m => m.service && m.id !== id && this.on(v, m.id))) return 'set.oneService';
    return id === 'tables' && v.tables.some(x => Tables.orders(v, x).length) ? 'mod.tablesBusy' : '';
  },
  set(v, id, on) {
    if (id === 'delivery' || id === 'pickup') v[id] = on; else if (id === 'tables') v.dineIn = on; else if (id === 'reservations') v.booking.on = on; else if (id === 'loyalty') v.loyalty.active = on;
    else v.off = on ? v.off.filter(x => x !== id) : [...v.off, id];
  },
  /** Is the page in the menu? Reservations stay there until the ones already accepted are over. */
  inMenu(v, page) { const m = MODULES.find(x => x.page === page); return !m || this.on(v, m.id) || m.id === 'reservations' && Bookings.ahead(v).length > 0; },
  /** False when guests can only read the menu, for example in a venue that only takes reservations. */
  takesOrders: v => v.delivery || v.pickup || v.dineIn,
};

/* ---------------- Table reservations ---------------- */
/** auto = confirm at once; seats = guests with a reservation at the same time; hold = minutes a table is kept; max = guests in one reservation; lead = minutes before arrival. */
const newBooking = (d = {}) => ({ on: false, auto: true, seats: 20, hold: 120, max: 8, lead: 60, ...d });
const BOOKING_DAYS = 30, BOOKING_STEP = 30;
const BOOKING_REASONS = ['full', 'closed', 'other'];
const BOOKING_TONE = { pending: 'amber', confirmed: 'green', seated: 'blue', declined: 'red', cancelled: '', noshow: 'red', done: '', expired: '' };
const Bookings = {
  get: id => byId(state.bookings, id),
  of: v => state.bookings.filter(b => b.venueId === v.id).sort((a, b) => a.at - b.at),
  /** Takes up seats: waiting for an answer, confirmed or already here. */
  holds: b => ['pending', 'confirmed', 'seated'].includes(b.status),
  /** The status to show. A reservation nobody touched is simply over. */
  state(b) { const over = b.at + (Venues.get(b.venueId)?.booking.hold || 120) * MIN < Date.now(); return b.status === 'pending' && b.at < Date.now() ? 'expired' : b.status === 'confirmed' && over ? 'done' : b.status; },
  isAhead(b) { return ['pending', 'confirmed'].includes(this.state(b)); },
  ahead(v) { return this.of(v).filter(b => this.isAhead(b)); },
  waiting(v) { return this.of(v).filter(b => this.state(b) === 'pending'); },
  mine: () => state.customerId ? state.bookings.filter(b => b.customerId === state.customerId).sort((a, b) => a.at - b.at) : [],
  missed: id => id ? state.bookings.filter(b => b.customerId === id && b.status === 'noshow').length : 0,

  /** Other reservations that overlap with a time. */
  around(v, at, skip = null, list = state.bookings) { return list.filter(b => b.venueId === v.id && b.id !== skip && this.holds(b) && Math.abs(b.at - at) < v.booking.hold * MIN); },
  fits(v, at, guests, skip = null) { return this.around(v, at, skip).reduce((s, b) => s + b.guests, 0) + guests <= v.booking.seats; },
  /** Half-hour times of a day: from opening until an hour before closing. */
  slots(v, day, guests, staff = false) {
    const h = Venues.hoursOn(v, day), out = [], first = Date.now() + (staff ? 0 : v.booking.lead) * MIN; if (!h) return out;
    const open = toMins(h.open), close = toMins(h.close) > open ? toMins(h.close) : 24 * 60;
    for (let m = Math.ceil(open / BOOKING_STEP) * BOOKING_STEP; m <= close - 60; m += BOOKING_STEP) { const at = new Date(day); at.setHours(0, m, 0, 0); if (at.getTime() > first) out.push({ at: at.getTime(), free: this.fits(v, at.getTime(), guests) }); }
    return out;
  },
  /** Days on which the venue is open and at least one time is left. */
  days(v, staff = false) { return Array.from({ length: BOOKING_DAYS }, (_, i) => addDays(startOfDay(), i)).filter(d => this.slots(v, d, 1, staff).length); },
  most: (v, staff = false) => staff ? Math.min(60, v.booking.seats) : Math.min(v.booking.max, v.booking.seats),
  /** Why a reservation is not possible, as a text key. */
  problem(v, { at, guests, customerId }, staff = false) {
    if (!staff && (!v.booking.on || v.status !== 'active')) return 'book.off';
    if (!(guests >= 1 && guests <= this.most(v, staff))) return 'book.badGuests';
    if (!this.slots(v, startOfDay(at), guests, staff).some(s => s.at === at && s.free)) return 'book.taken';
    return customerId && state.bookings.some(b => b.customerId === customerId && b.venueId === v.id && this.holds(b) && startOfDay(b.at) === startOfDay(at)) ? 'book.already' : '';
  },
  /** Tables nobody has reserved around that time. */
  tables(v, b, list = state.bookings) { const used = this.around(v, b.at, b.id, list).map(x => x.tableId); return v.tables.filter(x => !used.includes(x.id)); },
  /** The smallest free table that is big enough, or none. */
  pickTable(v, b, list) { return this.tables(v, b, list).filter(x => x.seats >= b.guests).sort((x, y) => x.seats - y.seats)[0]?.id || null; },
  add(v, data, staff = false) {
    const now = Date.now(), ok = staff || v.booking.auto, b = { id: newId('r'), venueId: v.id, customerId: null, note: '', ...data, source: staff ? 'staff' : 'app', status: ok ? 'confirmed' : 'pending', createdAt: now, answeredAt: ok ? now : 0 };
    b.tableId = this.pickTable(v, b); state.bookings.push(b); return b;
  },
  set(b, status, extra = {}) { Object.assign(b, { status, answeredAt: Date.now() }, extra); },
  /** A reservation for this table that starts in the next three hours or should have just started. */
  next(v, table) { const now = Date.now(); return this.of(v).find(b => b.tableId === table.id && b.status === 'confirmed' && b.at > now - 30 * MIN && b.at < now + 180 * MIN); },
};
