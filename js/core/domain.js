'use strict';
/* Business rules, without any HTML: venues, customers, cart, orders, statistics. */

/** Order statuses. `live` = still being worked on; `tone` = pill colour. */
const STATUS = {
  new: { live: true, tone: 'accent' }, accepted: { live: true, tone: 'amber' }, preparing: { live: true, tone: 'amber' },
  ready: { live: true, tone: 'blue' }, delivering: { live: true, tone: 'blue' }, completed: { tone: 'green' },
  rejected: { tone: 'red' }, cancelled: { tone: '' }, noshow: { tone: 'red' },
};
const REJECT_REASONS = ['busy', 'missing', 'closing', 'zone', 'other'];
/** How an order gets to the guest. Colours are fixed, so a channel looks the same on the board and in reports. */
const CHANNELS = ['delivery', 'dinein', 'pickup'];
const CHANNEL_ICON = { delivery: 'bike', pickup: 'bag', dinein: 'table' };
/** What a guest can win in a loyalty programme. */
const REWARD_KINDS = ['amount', 'percent', 'dish'];
const COMPLAINT_SUBJECTS = ['missing', 'late', 'wrong', 'cash', 'quality'];

const sum = (list, fn) => round2(list.reduce((s, x) => s + fn(x), 0));
const byId = (list, id) => list.find(x => x.id === id);
const newId = prefix => prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const toMins = hhmm => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };

/* ---------------- Venues ---------------- */
const Venues = {
  get: id => byId(state.venues, id),
  active: () => state.venues.filter(v => v.status === 'active' && byId(state.cities, v.city)?.active),
  cityName: v => byId(state.cities, v.city)?.name || '',
  typeName: v => { const x = byId(state.types, v.type); return x?.one ? L(x, 'one') : L(x); },
  isFeatured: v => v.status === 'active' && v.featuredUntil > Date.now(),

  rating(v) {
    const fresh = state.reviews.filter(r => r.venueId === v.id && !r.seeded), count = v.ratingBase.count + fresh.length;
    return { count, avg: count ? (v.ratingBase.avg * v.ratingBase.count + fresh.reduce((s, r) => s + r.stars, 0)) / count : 0 };
  },
  /** Demo clock: outside 9:00-21:00 opening hours are checked as if it were 12:30, so evening demos still work. */
  clock() {
    const d = new Date(); if (state.settings.demoClock && (d.getHours() < 9 || d.getHours() >= 21)) d.setHours(12, 30, 0, 0); return d;
  },
  /** Opening hours for a date, with holidays applied. */
  hoursOn: (v, date) => v.holidays.some(h => h.date === isoDay(date)) ? null : v.hours[new Date(date).getDay()],
  withinHours(v, date) {
    const mins = date.getHours() * 60 + date.getMinutes(), today = this.hoursOn(v, date), before = this.hoursOn(v, addDays(date, -1));
    const inside = h => h && (toMins(h.close) > toMins(h.open) ? mins >= toMins(h.open) && mins < toMins(h.close) : mins >= toMins(h.open));
    const late = before && toMins(before.close) <= toMins(before.open) && mins < toMins(before.close);
    return Boolean(inside(today) || late);
  },
  isOpen(v) { return v.accepting && this.withinHours(v, this.clock()); },
  lowestFee: v => v.delivery && v.zones.length ? Math.min(...v.zones.map(z => z.fee)) : null,
  /** Half-hour slots for scheduled orders: today and the next two days. */
  slots(v) {
    const out = [], first = Date.now() + (v.prep + 20) * MIN;
    for (let d = 0; d < 3; d++) {
      const day = addDays(startOfDay(), d), h = this.hoursOn(v, day); if (!h) continue;
      const open = toMins(h.open) + 30, close = toMins(h.close) > toMins(h.open) ? toMins(h.close) : 24 * 60;
      for (let m = open; m < close; m += 30) { const at = new Date(day); at.setMinutes(m); if (at.getTime() > first) out.push(at.getTime()); }
    }
    return out;
  },
};

/* ---------------- Customers ---------------- */
const Customers = {
  me: () => byId(state.customers, state.customerId),
  orders: id => state.orders.filter(o => o.customerId === id),
  noShows: c => c.baseNoShows + state.orders.filter(o => o.customerId === c.id && o.status === 'noshow').length,
  isRisky: c => Customers.noShows(c) >= state.settings.noShowLimit,
};

/* ---------------- Cart: one venue at a time ---------------- */
const Cart = {
  get venue() { return state.cart.venueId ? Venues.get(state.cart.venueId) : null; },
  count: () => state.cart.lines.reduce((s, l) => s + l.qty, 0),
  clear() { state.cart = { venueId: null, type: 'delivery', zoneId: null, lines: [] }; },

  /** Services this guest can use now. A guest who scanned a table code always orders to that table. */
  services: v => Tables.session(v.id) ? ['dinein'] : ['delivery', 'pickup'].filter(s => v[s]),
  /** Opens an empty cart for a venue with a service it actually offers. */
  start(venue) { state.cart = { venueId: venue.id, type: this.services(venue)[0] || 'pickup', zoneId: venue.zones[0]?.id || null, lines: [] }; },
  add(venue, item, qty, choices, note) {
    if (state.cart.venueId !== venue.id) this.start(venue);
    const key = item.id + JSON.stringify(choices) + note, same = state.cart.lines.find(l => l.key === key);
    if (same) same.qty += qty; else state.cart.lines.push({ key, itemId: item.id, qty, choices, note });
  },
  /** Cart line with current menu prices; null when the dish is gone or unavailable. */
  detail(line, venue = this.venue) {
    const item = venue && byId(venue.items, line.itemId); if (!item || !item.available) return null;
    const options = Object.entries(line.choices).flatMap(([gid, ids]) => { const g = byId(venue.optionGroups, gid); return g ? ids.map(id => byId(g.choices, id)).filter(Boolean) : []; });
    return { item, options, unit: round2(item.price + options.reduce((s, o) => s + o.price, 0)) };
  },
  /** Drops dishes the venue has removed or switched off. Returns how many were dropped. */
  prune() {
    const before = state.cart.lines.length; if (!before) return 0;
    if (!this.venue || this.venue.status !== 'active') { this.clear(); return before; }
    state.cart.lines = state.cart.lines.filter(l => this.detail(l));
    const c = state.cart, v = this.venue;
    const services = this.services(v); if (!services.includes(c.type)) c.type = services[0] || 'pickup';
    if (!byId(v.zones, c.zoneId)) c.zoneId = v.zones[0]?.id || null;
    return before - c.lines.length;
  },
  totals() {
    const v = this.venue, zone = v && byId(v.zones, state.cart.zoneId), delivery = state.cart.type === 'delivery';
    const subtotal = sum(state.cart.lines, l => (this.detail(l)?.unit || 0) * l.qty), fee = delivery && zone ? zone.fee : 0;
    const missing = delivery && v ? Math.max(0, round2(v.minOrder - subtotal)) : 0;
    return { subtotal, fee, total: round2(subtotal + fee), missing, min: v?.minOrder || 0, zone };
  },
};

/* ---------------- Orders ---------------- */
const Orders = {
  get: id => byId(state.orders, id),
  of: venueId => state.orders.filter(o => o.venueId === venueId),
  isLive: o => Boolean(STATUS[o.status].live),
  statusTime: (o, s) => o.history.find(h => h.s === s)?.at,
  reviewed: o => state.reviews.some(r => r.orderId === o.id),

  /** Orders at the table have their own commission, set in Admin. */
  planFor: (v, type) => type === 'dinein' && v.plan.type === 'commission' ? { type: 'commission', value: state.settings.dineCommission } : { ...v.plan },
  add(data) {
    const v = Venues.get(data.venueId);
    const o = { id: 'K-' + state.nextNumber++, zone: null, zoneMins: 0, address: null, addressNote: '', note: '', changeFrom: null, scheduled: null, reason: null, fee: 0, discount: 0, tableId: null, table: null, paidAt: null, ...data, prep: v.prep, plan: this.planFor(v, data.type), createdAt: Date.now(), status: 'new', history: [{ s: 'new', at: Date.now() }] };
    state.orders.push(o); return o;
  },
  /** 'full' = every step, 'simple' = New, In progress, Completed. Each venue chooses; switching is safe at any time. */
  isSimple: o => Venues.get(o.venueId)?.workflow === 'simple',
  next(o) {
    if (this.isSimple(o)) return o.status === 'new' ? 'preparing' : this.isLive(o) ? 'completed' : undefined;
    return { new: 'accepted', accepted: 'preparing', preparing: 'ready', ready: o.type === 'delivery' ? 'delivering' : 'completed', delivering: 'completed' }[o.status];
  },
  /** Name of the current status; the simple workflow shows everything between New and Completed as "In progress". */
  label(o) { return t(this.isSimple(o) && this.isLive(o) && o.status !== 'new' ? 'status.inprogress' : 'status.' + o.status); },
  who: o => o.name || t('table.guest'),
  /** Served at the table, but the bill is not settled yet. */
  isUnpaid: o => o.type === 'dinein' && o.status === 'completed' && !o.paidAt,
  move(o, status, extra = {}) { Object.assign(o, extra, { status }); o.history.push({ s: status, at: Date.now() }); },

  /** Steps shown to the customer. */
  steps(o) { return this.isSimple(o) ? ['new', 'preparing', 'completed'] : ['new', 'accepted', 'preparing', ...({ delivery: ['delivering'], pickup: ['ready'] }[o.type] || []), 'completed']; },
  stepIndex(o) {
    const steps = this.steps(o), at = steps.indexOf(o.status);
    return at >= 0 ? at : this.isLive(o) ? steps.indexOf('preparing') : -1;
  },
  acceptedAt(o) { return this.statusTime(o, 'accepted') || this.statusTime(o, 'preparing'); },
  eta(o) { return o.scheduled || (this.acceptedAt(o) || o.createdAt) + (o.prep + o.zoneMins) * MIN; },
  waitMins: o => Math.max(0, Math.floor((Date.now() - o.createdAt) / MIN)),
  isLate(o) { return this.isLive(o) && !o.scheduled && this.waitMins(o) >= state.settings.lateMinutes; },

  /** Commission is charged on food, not on the delivery fee. Subscription venues pay no commission. */
  commission: o => o.status === 'completed' && o.plan.type === 'commission' ? round2(o.subtotal * o.plan.value / 100) : 0,

  /** Random believable order, used by "Simulate new order". */
  simulate(venue) {
    const items = venue.items.filter(i => i.available); if (!items.length) return null;
    const pick = a => a[Math.floor(Math.random() * a.length)];
    const pool = state.customers.filter(c => c.city === venue.city && c.id !== state.customerId && !c.blocked), c = pick(pool.length ? pool : state.customers);
    const chosen = [...items].sort(() => Math.random() - .5).slice(0, 1 + Math.floor(Math.random() * 3));
    const lines = chosen.map(i => {
      const options = i.groups.map(id => byId(venue.optionGroups, id)).filter(g => g?.type === 'single').map(g => { const x = pick(g.choices); return { name: x.name, nameEn: x.nameEn, price: x.price }; });
      return { itemId: i.id, name: i.name, nameEn: i.nameEn, qty: 1 + Math.floor(Math.random() * 2), unit: round2(i.price + options.reduce((s, o) => s + o.price, 0)), options, note: '' };
    });
    const table = venue.dineIn && venue.tables.length && (Math.random() < .4 || !venue.delivery && !venue.pickup) ? pick(venue.tables) : null;
    const delivery = !table && venue.delivery && venue.zones.length && (!venue.pickup || Math.random() < .7), zone = delivery ? pick(venue.zones) : null;
    let subtotal = sum(lines, l => l.qty * l.unit);
    if (delivery) while (subtotal < venue.minOrder && lines[0].unit > 0) { lines[0].qty++; subtotal = sum(lines, l => l.qty * l.unit); }
    const total = round2(subtotal + (zone?.fee || 0));
    return this.add({ venueId: venue.id, customerId: c.id, name: c.name, phone: c.phone, type: table ? 'dinein' : delivery ? 'delivery' : 'pickup', tableId: table?.id || null, table: table?.name || null, zone: zone?.name || null, zoneMins: zone?.mins || 0, address: delivery ? c.address : null, items: lines, subtotal, fee: zone?.fee || 0, total, changeFrom: !table && Math.random() < .5 ? [20, 50, 100, 200].find(n => n >= total) || null : null });
  },
};

/* ---------------- Tables: QR codes, guests in the venue, bills ---------------- */
const tableCode = () => Math.random().toString(36).slice(2, 8).padEnd(6, 'k');
const Tables = {
  get: (v, id) => byId(v?.tables || [], id),
  /** Address inside the QR code. The random code stops people from guessing other tables. */
  url(v, table) {
    const base = location.protocol.startsWith('http') ? location.origin + location.pathname : 'https://klopa.ba/';
    return `${base}?venue=${v.id}&t=${table.code}`;
  },
  /** The table this guest is sitting at, or null. */
  session(venueId) {
    const s = state.table, v = s && s.venueId === venueId && Venues.get(venueId), table = v && v.dineIn ? this.get(v, s.tableId) : null;
    return table && table.code === s.code ? table : null;
  },
  /** Opens the menu for a table. Returns false when the code is no longer valid. */
  enter(v, code) {
    const table = v?.dineIn && v.tables.find(x => x.code === code); if (!table) return false;
    state.table = { venueId: v.id, tableId: table.id, code, at: Date.now() };
    if (state.cart.venueId === v.id) state.cart.type = 'dinein';
    return true;
  },
  leave() { state.table = null; },
  orders: (v, table) => state.orders.filter(o => o.type === 'dinein' && o.venueId === v.id && o.tableId === table.id && (Orders.isLive(o) || Orders.isUnpaid(o))),
  calls: (v, table) => state.calls.filter(c => c.venueId === v.id && (!table || c.tableId === table.id)),
  /** What is happening at a table: free, new, cooking, served, waiter or bill. */
  info(v, table) {
    const orders = this.orders(v, table), calls = this.calls(v, table), live = orders.filter(Orders.isLive);
    const status = calls.some(c => c.kind === 'bill') ? 'bill' : calls.length ? 'waiter' : live.some(o => o.status === 'new') ? 'new' : live.length ? 'cooking' : orders.length ? 'served' : 'free';
    return { orders, calls, live, status, total: sum(orders, o => o.total), since: orders.length ? Math.min(...orders.map(o => o.createdAt)) : null };
  },
  call(v, table, kind) { if (!this.calls(v, table).some(c => c.kind === kind)) state.calls.push({ id: newId('w'), venueId: v.id, tableId: table.id, kind, at: Date.now() }); },
  answer(id) { state.calls = state.calls.filter(c => c.id !== id); },

  /** Takes the money for a table, applies chosen rewards, adds loyalty visits and frees the table. */
  settle(v, table, rewardIds = []) {
    const orders = this.orders(v, table); if (!orders.length || orders.some(Orders.isLive)) return null;
    const guests = [...new Set(orders.map(o => o.customerId).filter(Boolean))], stamped = [];
    for (const id of guests) {
      const mine = orders.filter(o => o.customerId === id), spent = sum(mine, o => o.total);
      if (rewardIds.includes(id)) Loyalty.redeem(v, id, mine);
      if (Loyalty.visit(v, id, spent)) stamped.push(id);
    }
    orders.forEach(o => { o.paidAt = Date.now(); });
    state.calls = state.calls.filter(c => c.venueId !== v.id || c.tableId !== table.id);
    if (state.table?.venueId === v.id && state.table.tableId === table.id) this.leave();
    return { total: sum(orders, o => o.total), stamped };
  },
};

/* ---------------- Loyalty: one stamp per visit, only for guests who eat in the venue ---------------- */
const Loyalty = {
  isOn: v => Boolean(v.dineIn && v.loyalty.active),
  card: (venueId, customerId) => state.cards.find(c => c.venueId === venueId && c.customerId === customerId),
  stamps(v, customerId) { return this.card(v.id, customerId)?.stamps || 0; },
  isReady(v, customerId) { return this.isOn(v) && this.stamps(v, customerId) >= v.loyalty.goal; },
  /** Adds a stamp. At most one per day, and only above the minimum bill. */
  visit(v, customerId, spent, at = Date.now()) {
    if (!this.isOn(v) || spent < v.loyalty.minSpend) return false;
    let c = this.card(v.id, customerId);
    if (c?.lastAt && startOfDay(c.lastAt) === startOfDay(at)) return false;
    if (!c) { c = { venueId: v.id, customerId, stamps: 0, visits: 0, redeemed: 0, saved: 0, lastAt: null, joined: at }; state.cards.push(c); }
    c.stamps++; c.visits++; c.lastAt = at; return true;
  },
  /** Value of the reward on these orders; 0 when the free dish is not on the bill. */
  value(v, orders) {
    const r = v.loyalty, total = sum(orders, o => o.total);
    if (r.kind === 'percent') return round2(total * r.value / 100);
    if (r.kind === 'amount') return Math.min(total, r.value);
    const prices = orders.flatMap(o => o.items).filter(i => i.itemId === r.dishId).map(i => i.unit);
    return prices.length ? Math.min(total, Math.max(...prices)) : 0;
  },
  redeem(v, customerId, orders) {
    const c = this.card(v.id, customerId), value = this.value(v, orders); if (!c || c.stamps < v.loyalty.goal || !value) return 0;
    let left = value; for (const o of orders) { const cut = Math.min(left, o.total); o.discount = round2((o.discount || 0) + cut); o.total = round2(o.total - cut); left = round2(left - cut); }
    c.stamps -= v.loyalty.goal; c.redeemed++; c.saved = round2(c.saved + value); return value;
  },
  rewardText(v) { const r = v.loyalty; return r.kind === 'percent' ? t('loy.rewardPercent', { n: num(r.value) }) : r.kind === 'amount' ? t('loy.rewardAmount', { n: km(r.value) }) : t('loy.rewardDish', { n: L(byId(v.items, r.dishId) || { name: '–' }) }); },
};

/* ---------------- Statistics ---------------- */
const Stats = {
  completed: list => list.filter(o => o.status === 'completed'),
  between: (list, from, to = Infinity) => list.filter(o => o.createdAt >= from && o.createdAt < to),
  onDay(list, day) { return this.between(list, day, addDays(day, 1)); },
  /** Money already in the till: a served table counts once its bill is settled. */
  paid: list => Stats.completed(list).filter(o => !Orders.isUnpaid(o)),
  revenue: list => sum(Stats.completed(list), o => o.total),
  /** [{day, orders}] for the last n days including today */
  perDay(list, n) { return Array.from({ length: n }, (_, i) => { const day = addDays(startOfDay(), i - n + 1); return { day, orders: this.onDay(list, day) }; }); },
  topItems(list, n = 5) {
    const map = new Map();
    for (const o of this.completed(list)) for (const i of o.items) { const x = map.get(i.itemId) || { name: i.name, nameEn: i.nameEn, qty: 0, value: 0 }; x.qty += i.qty; x.value = round2(x.value + i.qty * i.unit); map.set(i.itemId, x); }
    return [...map.values()].sort((a, b) => b.qty - a.qty).slice(0, n);
  },
  /** Monthly subscription income of all active venues. */
  subscriptions: () => sum(state.venues.filter(v => v.status === 'active' && v.plan.type === 'subscription'), v => v.plan.value),
};
