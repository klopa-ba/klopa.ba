'use strict';
/* Modules a venue can switch on or off, and the rules for table reservations. No HTML here. */

/* ---------------- Modules ----------------
   `page` = page in the Business menu, hidden while the module is off.
   `setup` = that page stays reachable from Moduli while the module is off, so it can be prepared first.
   `sub` = the service from the subscription it belongs to; without it the module is there for every venue. `flag` = switched with a field of the venue, not with v.off. */
const MODULES = [
  { id: 'delivery', sub: 'orders', flag: true, group: 'guests', icon: 'bike', label: 'type.delivery', page: 'delivery', setup: true },
  { id: 'pickup', sub: 'orders', flag: true, group: 'guests', icon: 'bag', label: 'type.pickup' },
  { id: 'tables', sub: 'tables', flag: true, group: 'guests', icon: 'table', label: 'biz.tables', page: 'tables', setup: true },
  { id: 'reservations', sub: 'reservations', flag: true, group: 'guests', icon: 'calendar', label: 'biz.reservations', page: 'reservations', setup: true },
  { id: 'daily', sub: 'menu', group: 'menu', icon: 'clock', label: 'biz.daily', page: 'daily', setup: true },
  { id: 'languages', sub: 'languages', group: 'menu', icon: 'globe', label: 'biz.languages', page: 'languages', setup: true },
  { id: 'google', sub: 'reviews', group: 'grow', icon: 'star', label: 'biz.google', page: 'google', setup: true },
  { id: 'loyalty', sub: 'loyalty', flag: true, group: 'grow', icon: 'gift', label: 'biz.loyalty', page: 'loyalty', setup: true },
  { id: 'promotions', sub: 'campaigns', group: 'grow', icon: 'percent', label: 'biz.promotions', page: 'promotions' },
  { id: 'marketing', group: 'grow', icon: 'megaphone', label: 'mkt.title', page: 'marketing' },
  { id: 'messages', group: 'grow', icon: 'send', label: 'msg.title', page: 'messages' },
  { id: 'reports', sub: 'reports', group: 'money', icon: 'chart', label: 'biz.reports', page: 'reports' },
  { id: 'cash', group: 'money', icon: 'cash', label: 'biz.cash', page: 'cash' },
];
const MODULE_GROUPS = ['menu', 'guests', 'grow', 'money'];
const Modules = {
  get: id => MODULES.find(m => m.id === id),
  /** The switch of the venue, without looking at the subscription. */
  flag(v, id) {
    if (id === 'delivery' || id === 'pickup') return v[id];
    return id === 'tables' ? v.dineIn : id === 'reservations' ? v.booking.on : id === 'loyalty' ? v.loyalty.active : !v.off.includes(id);
  },
  /** Is the service in the venue's subscription? */
  paid(v, id) { const m = this.get(id); return !m?.sub || Subs.has(v, m.sub); },
  on(v, id) { return this.flag(v, id) && this.paid(v, id); },
  /** Why a module cannot be switched off now, as a text key; empty when it can. */
  problem(v, id) {
    return id === 'tables' && v.tables.some(x => Tables.orders(v, x).length) ? 'mod.tablesBusy' : '';
  },
  set(v, id, on) {
    if (this.flag(v, id) === on) return;
    if (id === 'delivery' || id === 'pickup') v[id] = on; else if (id === 'tables') v.dineIn = on; else if (id === 'reservations') v.booking.on = on; else if (id === 'loyalty') v.loyalty.active = on;
    else v.off = on ? v.off.filter(x => x !== id) : [...v.off, id];
  },
  /** Is the page in the menu? Reservations stay there until the ones already accepted are over. */
  inMenu(v, page) { const m = MODULES.find(x => x.page === page); return !m || this.on(v, m.id) || m.id === 'reservations' && Bookings.ahead(v).length > 0; },
  /** False when guests can only read the menu, for example in a venue that only takes reservations. */
  takesOrders: v => v.delivery || v.pickup || v.dineIn,
};

/* ---------------- Table reservations ---------------- */
/** auto = confirm at once; email, sms = how the guest is told besides the notification in the app; seats = guests with a reservation at the same time; hold = minutes a table is kept; max = guests in one reservation; lead = minutes before arrival. */
const newBooking = (d = {}) => ({ on: false, auto: false, email: true, sms: false, seats: 20, hold: 120, max: 8, lead: 60, ...d });
const BOOKING_DAYS = 30, BOOKING_STEP = 30;
const BOOKING_STAFF_STEP = 15;
const BOOKING_REASONS = ['full', 'closed', 'other'];
const BOOKING_TONE = { pending: 'amber', confirmed: 'green', seated: 'blue', declined: 'red', cancelled: '', noshow: 'red', done: '', expired: '' };
const Bookings = {
  get: id => id && state ? byId(state.bookings, id) : null,
  of: v => state.bookings.filter(b => b.venueId === v.id).sort((a, b) => a.at - b.at),
  /** Takes up seats: waiting for an answer, confirmed or already here. */
  holds: b => ['pending', 'confirmed', 'seated'].includes(state ? Bookings.state(b) : b.status),
  /** The status to show. A reservation nobody touched is simply over. */
  duration(v,b) { return b?.duration ?? v?.booking?.hold ?? 120; },
  end(v,b) { return b.completedAt ?? b.at + this.duration(v,b) * MIN; },
  occupancyStart(b) { return Math.min(b.at,b.seatedAt ?? b.at); },
  occupancyEnd(v,b) { return Math.max(this.end(v,b), b.status==='seated' && !this.stale(v,b) ? Date.now()+MIN : 0); },
  /** Guests marked as seated long ago and never finished: the visit is over. */
  stale(v,b) { return b.status==='seated' && this.end(v,b) + 12*60*MIN <= Date.now(); },
  state(b) { const v = Venues.get(b.venueId), over = this.end(v,b) <= Date.now(); return b.status === 'pending' && b.at < Date.now() ? 'expired' : (b.status === 'confirmed' && over) || this.stale(v,b) ? 'done' : b.status; },
  isAhead(b) { return ['pending', 'confirmed'].includes(this.state(b)); },
  ahead(v) { return this.of(v).filter(b => this.isAhead(b)); },
  waiting(v) { return this.of(v).filter(b => this.state(b) === 'pending'); },
  owns: b => Boolean(b && ((state.customerId && b.customerId === state.customerId) || state.guestBookings?.includes(b.id))),
  mine: () => state.bookings.filter(b => Bookings.owns(b)).sort((a, b) => a.at - b.at),
  missed: id => id ? state.bookings.filter(b => b.customerId === id && b.status === 'noshow').length : 0,

  /** Other reservations that overlap with a time. */
  around(v, at, skip = null, list = state.bookings, duration = this.duration(v,this.get(skip))) {
    return list.filter(b=>b.venueId===v.id && b.id!==skip && this.holds(b)
      && this.occupancyStart(b)<at+duration*MIN && this.occupancyEnd(v,b)>at);
  },
  fits(v, at, guests, skip = null, duration = this.duration(v,this.get(skip))) {
    const overlapping = this.around(v,at,skip,state.bookings,duration);
    // Load only rises at a party's start. Back-to-back parties can share seats.
    const starts = [at, ...overlapping.map(b=>this.occupancyStart(b)).filter(time=>time>at)];
    return starts.every(time => guests + sum(overlapping.filter(b => this.occupancyStart(b)<=time && time<this.occupancyEnd(v,b)), b=>b.guests) <= v.booking.seats);
  },
  /** Half-hour starts that leave enough time for the entire visit. */
  slots(v, day, guests, staff = false, skip = null, includePast = false, duration = this.duration(v,this.get(skip))) {
    const h = Venues.hoursOn(v, day), out = [], first = Date.now() + (staff ? 0 : v.booking.lead) * MIN; if (!h) return out;
    const open = toMins(h.open), close = toMins(h.close) > open ? toMins(h.close) : 24 * 60;
    const step=staff?BOOKING_STAFF_STEP:BOOKING_STEP;
    for (let m=Math.ceil(open/step)*step; m<=close-duration; m+=step) {
      const date=new Date(day), at=date.setHours(0,m,0,0);
      if (includePast || at>=first) out.push({ at, free: this.fits(v,at,guests,skip,duration)
        && sum(this.freeTables(v,{id:skip,at,duration}),table=>table.seats)>=guests
        && !(v.blocks||[]).some(block=>at<block.end && at+duration*MIN>block.start) });
    }
    return out;
  },
  /** Days on which the venue is open and at least one time is left. */
  days(v, staff = false, skip = null) { return Array.from({ length: BOOKING_DAYS }, (_, i) => addDays(startOfDay(), i)).filter(d => this.slots(v, d, 1, staff, skip).some(s => s.free)); },
  most(v, staff = false, existing = null) {
    const capacity = sum(v.tables, table => table.seats);
    return Math.min(staff ? 60 : Math.max(v.booking.max, existing?.guests || 0), v.booking.seats, capacity);
  },
  /** Why a reservation is not possible, as a text key. */
  problem(v, { at, guests, customerId, phone }, staff = false, skip = null, duration = this.duration(v,this.get(skip))) {
    if (!staff && (!v.booking.on || v.paused?.includes('reservations') || v.status !== 'active')) return 'book.off';
    if (!(Number.isInteger(guests) && guests >= 1 && guests <= this.most(v, staff, this.get(skip)))) return 'book.badGuests';
    if (!this.slots(v,startOfDay(at),guests,staff,skip,staff && this.get(skip)?.at===at,duration).some(s=>s.at===at && s.free)) return 'book.taken';
    return state.bookings.some(b => b.id !== skip && (customerId ? b.customerId === customerId : phone && digitsOf(b.phone) === digitsOf(phone)) && b.venueId === v.id && this.holds(b) && startOfDay(b.at) === startOfDay(at)) ? 'book.already' : '';
  },
  /** Tables nobody has reserved around that time. */
  tableIds(b) { return b?.tableIds?.length ? b.tableIds : b?.tableId ? [b.tableId] : []; },
  assign(b, ids) {
    b.tableId = ids[0] || null;
    if (ids.length > 1) b.tableIds = ids;
    else delete b.tableIds;
  },
  freeTables(v, b, list = state.bookings) {
    const used = new Set(this.around(v,b.at,b.id,list,b.duration ?? this.duration(v,this.get(b.id))).flatMap(booking=>this.tableIds(booking)));
    return v.tables.filter(table => table.reservable !== false && !used.has(table.id));
  },
  tables(v, b, list = state.bookings) { return this.freeTables(v,b,list).filter(table => table.seats >= b.guests); },
  assignmentFits(v, b, ids) {
    const tables = this.freeTables(v,b).filter(table => ids.includes(table.id));
    return ids.length > 0 && tables.length === ids.length && sum(tables,table=>table.seats) >= b.guests;
  },
  suggestedTables(v, b) {
    const single = this.pickTable(v,b);
    if (single) return [single];
    // Hold whole tables for a pending group so another request cannot claim them.
    const ids = [];
    let capacity = 0;
    const free = this.freeTables(v,b).sort((a, other) => other.seats - a.seats);
    for (const table of free) {
      ids.push(table.id);
      capacity += table.seats;
      if (capacity >= b.guests) return ids;
    }
    return [];
  },
  /** The smallest free table that is big enough, or none. */
  pickTable(v, b, list) { return this.tables(v, b, list).filter(x => x.seats >= b.guests).sort((x, y) => x.seats - y.seats)[0]?.id || null; },
  add(v, data, staff = false) {
    const ids = data.tableIds?.length ? data.tableIds : this.suggestedTables(v,data);
    const now = Date.now(), ok = staff || (v.booking.auto && ids.length === 1 && !data.requestedTable), b = { id: newId('r'), venueId: v.id, customerId: null, note: '', ...data, source: staff ? 'staff' : 'app', status: ok ? 'confirmed' : 'pending', createdAt: now, answeredAt: ok ? now : 0 };
    this.assign(b, ids); state.bookings.push(b); this.tell(b); return b;
  },
  set(b, status, extra = {}) { Object.assign(b, { status, answeredAt: Date.now() }, extra); this.tell(b); },
  /** Confirmation or refusal by email and SMS. In the demo it is only written down, nothing is sent. */
  tell(b) { const v = Venues.get(b.venueId); if (b.by !== 'guest' && ['confirmed', 'declined', 'cancelled'].includes(b.status)) b.told = [v.booking.email && byId(state.customers, b.customerId)?.email ? 'email' : '', v.booking.sms && b.phone ? 'sms' : ''].filter(Boolean); },
  /** A reservation for this table that starts in the next three hours or should have just started. */
  next(v, table) { const now = Date.now(); return this.of(v).find(b => this.tableIds(b).includes(table.id) && b.status === 'confirmed' && b.at > now - 30 * MIN && b.at < now + 180 * MIN); },
};
