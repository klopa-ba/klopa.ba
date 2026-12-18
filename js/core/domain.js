'use strict';
/* Business rules, without any HTML: venues, customers, cart, orders, statistics. */

/** Order statuses. `live` = still being worked on; `tone` = pill colour. */
const STATUS = {
  new: { live: true, tone: 'accent' }, accepted: { live: true, tone: 'amber' }, preparing: { live: true, tone: 'amber' },
  ready: { live: true, tone: 'blue' }, delivering: { live: true, tone: 'blue' }, completed: { tone: 'green' },
  rejected: { tone: 'red' }, cancelled: { tone: '' }, noshow: { tone: 'red' },
};
const REJECT_REASONS = ['missing', 'busy', 'closing', 'zone', 'other'];
/** How an order gets to the guest. Colours are fixed, so a channel looks the same on the board and in reports. */
const CHANNELS = ['delivery', 'dinein', 'pickup'];
const CHANNEL_ICON = { delivery: 'bike', pickup: 'bag', dinein: 'table' };
/** Where a promotion works: 'online' = delivery and pickup, 'venue' = at the table, 'both' = everywhere. */
const PLACES = ['online', 'venue', 'both'];
const worksFor = (place, type) => (place || 'both') === 'both' || place === (type === 'dinein' ? 'venue' : 'online');
/** Reduced dishes. `price` is the reduced price and `was` the normal one; where the reduction does not work, the normal price counts. */
const Sale = {
  on: i => i.was > i.price,
  price: (i, type) => Sale.on(i) && !worksFor(i.saleIn, type) ? i.was : i.price,
};
/** What a guest can win in a loyalty programme. */
const REWARD_KINDS = ['amount', 'percent', 'dish'];
const COMPLAINT_SUBJECTS = ['missing', 'late', 'wrong', 'cash', 'quality', 'outside'];

const sum = (list, fn) => round2(list.reduce((s, x) => s + fn(x), 0));
const byId = (list, id) => list.find(x => x.id === id);
const newId = prefix => prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const toMins = hhmm => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };

/* ---------------- Venues ---------------- */
const Venues = {
  get: id => byId(state.venues, id),
  active: () => state.venues.filter(v => v.status === 'active' && byId(state.cities, v.city)?.active),
  listed: () => Venues.active().filter(v => v.listed !== false),
  cityName: v => byId(state.cities, v.city)?.name || '',
  /** The first two types, in singular: "Pizzerija, Restoran". */
  typeName: v => v.types.map(id => byId(state.types, id)).filter(Boolean).slice(0, 2).map(x => x.one ? L(x, 'one') : L(x)).join(', '),
  isFeatured: v => Marketing.on(v, 'featured'),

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
  isOpen(v) { return (!Modules.takesOrders(v) || v.accepting) && this.withinHours(v, this.clock()); },
  /** Zones that cover at least one field of the map. */
  zones: v => v.zones.filter(z => v.liveDelivery ? v.liveDelivery.zones[z.n]?.length >= 3 : v.area.includes(z.n)),
  delivers: v => v.delivery && Venues.zones(v).length > 0,
  /** Delivery zone of a point on the map; null when the venue does not deliver there. */
  zoneAt(v, pos, limit = state.settings.radius) {
    if (!pos) return null;
    if (v.liveDelivery) {
      if (!GeoDelivery.isPin(pos) || GeoDelivery.distance(v.liveDelivery.shop,pos) > limit) return null;
      return this.zones(v).sort((a,b)=>a.n-b.n).find(z=>GeoDelivery.contains(v.liveDelivery.zones[z.n],pos)) || null;
    }
    return !GeoDelivery.isPin(pos) && CityMap.distance(v.pos,pos) <= limit ? v.zones.find(z=>z.n===Number(v.area[CityMap.cellAt(pos)])) || null : null;
  },
  /** Approximate drive from the venue: streets are about a third longer than a straight line, 25 km/h in town, two minutes to park. */
  drive(v, pos) { const km = (GeoDelivery.isPin(pos) ? GeoDelivery.distance(v.liveDelivery?.shop,pos) : CityMap.distance(v.pos,pos)) * 1.35; return Number.isFinite(km) ? { km: Math.max(.1, Math.round(km * 10) / 10), mins: Math.max(3, Math.round(km / 25 * 60 + 2)) } : null; },
  lowestFee(v) { return this.delivers(v) ? Math.min(...this.zones(v).map(z => z.fee)) : null; },
  lowestMin(v) { return this.delivers(v) ? Math.min(...this.zones(v).map(z => z.min)) : 0; },
  /** Smallest order with free delivery, or null. */
  freeFrom(v) { const list = this.delivers(v) ? this.zones(v).map(z => z.free).filter(Boolean) : []; return list.length ? Math.min(...list) : null; },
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
const digitsOf = phone => String(phone || '').replace(/\D/g, '').replace(/^(00)?387/, '0');
const Customers = {
  /** The signed-in customer, or a guest without a profile. Such a guest can order only at a table in the venue. */
  me: () => byId(state.customers, state.customerId) || state.guest,
  isGuest: () => !byId(state.customers, state.customerId),
  orders: id => state.orders.filter(o => o.customerId && o.customerId === id),
  owns: o => state.customerId ? o.customerId === state.customerId : state.guest.orders.includes(o.id),
  mine: () => state.orders.filter(o => Customers.owns(o)),
  byPhone: phone => state.customers.find(c => digitsOf(c.phone) === digitsOf(phone)),
  byEmail: email => state.customers.find(c => c.email === String(email).trim().toLowerCase()),
  /** A blocked person cannot order without a profile under the same number either. */
  isBlocked: phone => Boolean(Customers.me().blocked || phone && Customers.byPhone(phone)?.blocked),
  signIn(c) {
    for (const id of state.guest.orders) { const o = Orders.get(id); if (o) o.customerId = c.id; } // orders made just before signing in move to the profile
    for (const x of state.cards) if (!x.customerId && x.status !== 'removed' && digitsOf(x.phone) === digitsOf(c.phone) && !Loyalty.card(x.venueId, c.id)) x.customerId = c.id; // a printed card moves into the app
    state.customerId = c.id; state.guest = newGuest();
  },
  /** `login` = 'google' or 'email'. The city follows from the first address. */
  signUp(d) { const c = { id: newId('c'), name: d.name, phone: d.phone, email: d.email, login: d.login, city: this.me().city || Cart.venue?.city || state.cities.find(x => x.active).id, address: '', addressNote: '', pos: null, addresses: [], offers: d.offers, muted: [], photo: null, baseNoShows: 0, blocked: false, favorites: [...state.guest.favorites], joined: Date.now() }; state.customers.push(c); this.signIn(c); return c; },
  signOut() { state.customerId = null; state.guest = newGuest(); },
  noShows: c => c.baseNoShows + state.orders.filter(o => o.customerId === c.id && o.status === 'noshow').length,
  isRisky: c => Customers.noShows(c) >= state.settings.noShowLimit,
};

/* ---------------- Saved addresses: entered once with a pin on the map, then only chosen ---------------- */
const ADDRESS_KINDS = ['home', 'work', 'other'];
const Addresses = {
  /** The address to use in a city: the last one chosen, or the first saved there. */
  current(c, city) { const list = this.inCity(c, city); return byId(list, c.addressId) || list[0] || null; },
  inCity: (c, city) => c.addresses.filter(a => a.city === city),
  title: a => a.kind === 'other' && a.label ? a.label : t('addr.' + a.kind),
  /** Makes an address the current one. The rest of the app reads it straight from the customer. */
  use(c, id) { const a = byId(c.addresses, id); if (a) Object.assign(c, { addressId: a.id, city: a.city, address: a.address, addressNote: a.note, pos: a.pos }); },
  save(c, values, id) { let a = byId(c.addresses, id); if (a) Object.assign(a, values); else c.addresses.push(a = { id: newId('a'), ...values }); this.use(c, a.id); },
  remove(c, id) { c.addresses = c.addresses.filter(a => a.id !== id); if (c.addressId !== id) return; if (c.addresses.length) this.use(c, c.addresses[0].id); else Object.assign(c, { addressId: null, address: '', addressNote: '', pos: null }); },
};

/* ---------------- Town: a signed-in customer sees only the venues of the town of the chosen address ---------------- */
const Town = {
  /** '' = all towns: for guests, and for a profile without an address. */
  id() { const me = Customers.me(); return !Customers.isGuest() && me.addresses.length && byId(state.cities, me.city)?.active ? me.city : ''; },
  name() { return byId(state.cities, this.id())?.name || ''; },
  /** The town on the home page: from the address, or the one a visitor picked. '' = all towns. */
  shown() { return this.id() || Browse.city; },
  /** Paid places always belong to one town. Without a chosen town it is the starting town set by Admin; '' = the first position of every town. */
  ads() { const start = state.settings.ads.guestTown; return this.shown() || (byId(state.cities, start)?.active ? start : ''); },
  /** Every visible town, also a new one without venues. Use this list everywhere. */
  list: () => state.cities.filter(c => c.active),
  has(v) { const id = this.id(); return !id || v.city === id; },
  /** Offers are sent only to customers of the same town. */
  fits: (c, v) => !c.addresses.length || c.city === v.city,
};

/* ---------------- Cart: one venue at a time ---------------- */
const Cart = {
  get venue() { return state.cart.venueId ? Venues.get(state.cart.venueId) : null; },
  count: () => state.cart.lines.reduce((s, l) => s + l.qty, 0),
  clear() { state.cart = { venueId: null, type: 'delivery', code: '', lines: [] }; },

  /** Services this guest can use now. A guest who scanned a table code always orders to that table. */
  services: v => Tables.session(v.id) ? ['dinein'] : ['delivery', 'pickup'].filter(s => s === 'delivery' ? Venues.delivers(v) : v[s]),
  /** Opens an empty cart for a venue with a service it actually offers. */
  start(venue) { state.cart = { venueId: venue.id, type: this.services(venue).find(s => s === venue.preferredOrder) || this.services(venue)[0] || 'pickup', code: '', lines: [] }; },
  /** Where to deliver: the customer's saved address in the venue's city. */
  get address() { return this.venue ? Addresses.current(Customers.me(), this.venue.city) : null; },
  get pos() { return this.address?.pos || null; },
  add(venue, line) { if (state.cart.venueId !== venue.id) this.start(venue); this.put(state.cart.lines, line); },
  /** Adds a line, or raises the quantity when the same dish with the same wishes is already there. */
  put(lines, { itemId, qty, choices = {}, without = [], note = '' }, at = lines.length) {
    const key = itemId + JSON.stringify([choices, without, note]), same = lines.find(l => l.key === key);
    if (same) same.qty = Math.min(20, same.qty + qty); else lines.splice(at, 0, { key, itemId, qty, choices, without, note });
  },
  /** Cart line with current menu prices; null when the dish is gone or unavailable. */
  detail(line, venue = this.venue, type = state.cart.type) {
    const item = venue && byId(venue.items, line.itemId); if (!onMenu(venue, item)) return null;
    if (item.groups.some(id => byId(venue.optionGroups,id)?.type==='single' && line.choices[id]?.length!==1)) return null;
    if (Object.entries(line.choices).some(([id,ids]) => !item.groups.includes(id) || ids.some(k=>!byId(byId(venue.optionGroups,id)?.choices || [],k)))) return null;
    const options = Object.entries(line.choices).flatMap(([gid, ids]) => { const g = byId(venue.optionGroups, gid); return g ? ids.map(id => byId(g.choices, id)).filter(Boolean).map(c => g.type === 'single' ? c : { ...c, extra: true }) : []; });
    return { item, options, without: item.parts.filter(p => line.without?.includes(p.id)), unit: round2(Sale.price(item, type) + options.reduce((s, o) => s + o.price, 0)) };
  },
  /** Drops dishes the venue has removed or switched off. Returns how many were dropped. */
  prune() {
    const before = state.cart.lines.length; if (!before) return 0;
    if (!this.venue || this.venue.status !== 'active' || !this.services(this.venue).length) { this.clear(); return before; }
    state.cart.lines = state.cart.lines.filter(l => this.detail(l));
    const c = state.cart, v = this.venue;
    const services = this.services(v); if (!services.includes(c.type)) c.type = services[0] || 'pickup';
    return before - c.lines.length;
  },
  totals() { const c = state.cart; return this.price(this.venue, c.type, c.lines, this.pos, c.code, Customers.me(), c.reward); },
  /** Everything a total is made of. Used for the customer's cart and for orders that staff enter. */
  price(v, type, lines, pos, code = '', who = {}, reward = false) {
    const delivery = type === 'delivery', zone = delivery && v ? Venues.zoneAt(v, pos) : null, subtotal = v ? sum(lines, l => (this.detail(l, v, type)?.unit || 0) * l.qty) : 0;
    const promo = code && v ? Promos.find(v, code) : null, promoError = code && v ? Promos.problem(v, promo, { subtotal, type, who }) : '', deal = promo && !promoError ? promo : null;
    const freeByTotal = Boolean(zone?.free && subtotal >= zone.free), fee = !zone || freeByTotal || deal?.kind === 'delivery' ? 0 : zone.fee, promoCut = deal ? Promos.cut(deal, subtotal) : 0;
    // At the table the reward is taken off when staff settle the bill, so here it counts only for online orders.
    const ready = Boolean(v && who.id && type !== 'dinein' && Loyalty.isReady(v, who.id, type)), rewardValue = ready ? Loyalty.worth(v, round2(subtotal - promoCut), lines.map(l => ({ itemId: l.itemId, unit: this.detail(l, v, type)?.unit || 0 }))) : 0, discount = reward ? rewardValue : 0;
    return {
      subtotal, zone, fee, promo: deal, promoError, promoCut, ready, rewardValue, discount, total: round2(subtotal + fee - promoCut - discount), min: zone?.min || 0, missing: zone ? Math.max(0, round2(zone.min - subtotal)) : 0,
      toFree: zone?.free && !freeByTotal && deal?.kind !== 'delivery' ? round2(zone.free - subtotal) : 0, isFree: Boolean(zone) && !fee && zone.fee > 0, drive: zone ? Venues.drive(v, pos) : null, noPin: delivery && !pos, outside: delivery && Boolean(pos) && !zone,
    };
  },
};

/* ---------------- Promotion codes: each venue makes its own and pays for the discount ---------------- */
const PROMO_KINDS = ['percent', 'amount', 'delivery'];
const Promos = {
  find: (v, code) => v.promos.find(p => p.code === String(code).trim().toUpperCase()) || null,
  uses: (v, p) => state.orders.filter(o => o.venueId === v.id && o.promo === p.code && !['rejected', 'cancelled'].includes(o.status)),
  status(v, p) { return !p.active || !Modules.on(v, 'promotions') ? 'off' : p.until && p.until < startOfDay() ? 'ended' : p.limit && this.uses(v, p).length >= p.limit ? 'used' : 'on'; },
  /** Codes shown on the venue page, for one service or for all of them. */
  shown: (v, type = '') => v.promos.filter(p => p.open && Promos.status(v, p) === 'on' && (!type || worksFor(p.where, type))),
  /** Why a code does not work here, as a text key; empty when it does. */
  problem(v, p, { subtotal, type, who }) {
    if (!p || this.status(v, p) !== 'on') return 'code.bad';
    if (!worksFor(p.where, type)) return p.where === 'venue' ? 'code.onlyVenue' : 'code.onlyOnline';
    if (p.kind === 'delivery' && type !== 'delivery') return 'code.onlyDelivery';
    if (subtotal < p.min) return 'code.tooSmall';
    if (p.loyal && Loyalty.card(v.id, who.id || who.phone && Customers.byPhone(who.phone)?.id)?.status !== 'active') return 'code.onlyLoyal';
    if (p.once && this.uses(v, p).some(o => who.id && o.customerId === who.id || who.orders?.includes(o.id) || who.phone && digitsOf(o.phone) === digitsOf(who.phone))) return 'code.once';
    return '';
  },
  cut(p, subtotal) { const value = p.kind === 'percent' ? round2(subtotal * p.value / 100) : p.kind === 'amount' ? p.value : 0; return Math.min(subtotal, p.max && p.kind === 'percent' ? Math.min(p.max, value) : value); },
  text(p) { return p.kind === 'percent' ? t('code.textPercent', { n: num(p.value) }) : p.kind === 'amount' ? t('code.textAmount', { n: km(p.value) }) : t('code.textDelivery'); },
  rules(p) { return [p.min ? t('code.ruleMin', { n: km(p.min) }) : '', p.kind === 'percent' && p.max ? t('code.ruleMax', { n: km(p.max) }) : '', p.until ? t('code.ruleUntil', { n: fmtDate(p.until) }) : '', p.once ? t('code.ruleOnce') : '', p.loyal ? t('code.ruleLoyal') : ''].filter(Boolean).join(', '); },
};

/* ---------------- Orders ---------------- */
const Orders = {
  get: id => byId(state.orders, id),
  of: venueId => state.orders.filter(o => o.venueId === venueId),
  isLive: o => Boolean(STATUS[o.status].live),
  /** Staff can decline until the food is ready: sometimes a missing dish is noticed only in the kitchen. */
  canReject: o => ['new', 'accepted', 'preparing'].includes(o.status),
  /** Why an order was declined, as plain text, with the dishes that were not available. */
  reason: o => !o.reason ? '' : (TEXTS['reject.' + o.reason] ? t('reject.' + o.reason) : o.reason) + (o.missing?.length ? ': ' + o.missing.map(i => L(i)).join(', ') : ''),
  hasAllergy: o => [o.note, ...o.items.map(i => i.note)].some(x => /alerg|allerg/i.test(x || '')),
  drive: o => o.type === 'delivery' && o.pos && Venues.get(o.venueId) ? Venues.drive(Venues.get(o.venueId), o.pos) : null,
  statusTime: (o, s) => o.history.find(h => h.s === s)?.at,
  reviewed: o => state.reviews.some(r => r.orderId === o.id),

  add(data) {
    const v = Venues.get(data.venueId);
    const o = { id: 'K-' + state.nextNumber++, source: 'app', zone: null, zoneMins: 0, pos: null, address: null, addressNote: '', note: '', changeFrom: null, scheduled: null, reason: null, fee: 0, discount: 0, promo: null, promoCut: 0, tableId: null, table: null, paidAt: null, ...data, prep: v.prep, createdAt: Date.now(), status: 'new', history: [{ s: 'new', at: Date.now() }] };
    state.orders.push(o); return o;
  },
  /** 'full' = every step, 'simple' = New, In progress, Completed. Each venue chooses; switching is safe at any time. */
  isSimple: o => Venues.get(o.venueId)?.workflow === 'simple' && !Venues.get(o.venueId)?.screens?.some(k => k==='kitchen' || k==='driver'),
  next(o) {
    if (this.isSimple(o)) return o.status === 'new' ? 'preparing' : this.isLive(o) ? 'completed' : undefined;
    return { new: 'accepted', accepted: 'preparing', preparing: 'ready', ready: o.type === 'delivery' ? 'delivering' : 'completed', delivering: 'completed' }[o.status];
  },
  /** Name of the current status; the simple workflow shows everything between New and Completed as "In progress". */
  label(o) { return t(this.isSimple(o) && this.isLive(o) && o.status !== 'new' ? 'status.inprogress' : 'status.' + o.status); },
  who: o => o.name || t('table.guest'),
  /** Served at the table, but the bill is not settled yet. */
  isUnpaid: o => o.type === 'dinein' && o.status === 'completed' && !o.paidAt,
  move(o, status, extra = {}) { Object.assign(o, extra, { status }); if (status !== 'preparing') delete o.autoCompleteAt; o.history.push({ s: status, at: Date.now() }); Loyalty.follow(o); },
  syncTimed() {
    let changed = false;
    for (const o of state.orders) {
      if (o.type === 'dinein' && ['accepted','preparing'].includes(o.status) && !o.autoCompleteAt) {
        o.autoCompleteAt = (this.acceptedAt(o) || o.createdAt) + (o.prep || Venues.get(o.venueId)?.prep || 20) * MIN;
        changed = true;
      }
      if (!o.autoCompleteAt || o.autoCompleteAt > Date.now() || (o.status !== 'preparing' && !(o.type === 'dinein' && o.status === 'accepted'))) continue;
      this.move(o, 'completed', { completedByTimer: true });
      changed = true;
    }
    return changed;
  },

  /** Steps shown to the customer. */
  steps(o) { return this.isSimple(o) ? ['new', 'preparing', 'completed'] : ['new', 'accepted', 'preparing', ...({ delivery: ['delivering'], pickup: ['ready'] }[o.type] || []), 'completed']; },
  stepIndex(o) {
    const steps = this.steps(o), at = steps.indexOf(o.status);
    return at >= 0 ? at : this.isLive(o) ? steps.indexOf('preparing') : -1;
  },
  acceptedAt(o) { return this.statusTime(o, 'accepted') || this.statusTime(o, 'preparing'); },
  eta(o) { return o.scheduled || (this.acceptedAt(o) || o.createdAt) + (o.prep + o.zoneMins) * MIN; },
  waitMins: o => Math.max(0, Math.floor((Date.now() - o.createdAt) / MIN)),
  /** Minutes this order may take: set per service by the venue; for delivery it is the promised time. */
  limit: o => o.type === 'delivery' ? o.prep + o.zoneMins : Venues.get(o.venueId)?.limits[o.type] || 20,
  /** '' = fine, 'warn' = five minutes left, 'late' = over the limit. */
  wait(o) { if (!this.isLive(o) || o.scheduled) return ''; const left = this.limit(o) - this.waitMins(o); return left <= 0 ? 'late' : left <= 5 ? 'warn' : ''; },
  /** Who made the step: the guest, or the venue. */
  by: (o, h) => h.s === 'cancelled' || h.s === 'new' && o.source !== 'staff' ? 'guest' : 'venue',

  /** Random believable order, used by "Simulate new order". */
  simulate(venue) {
    const items = venue.items.filter(i => onMenu(venue, i)); if (!items.length) return null;
    const pick = a => a[Math.floor(Math.random() * a.length)];
    const open = type => venue.accepting && !venue.paused?.includes(type);
    const pool = state.customers.filter(c => c.city === venue.city && c.id !== state.customerId && !c.blocked);
    const nearby = open('delivery') && Venues.delivers(venue) ? pool.filter(c => Venues.zoneAt(venue, c.pos)) : [];
    const pickup = open('pickup') && venue.pickup;
    const table = open('dinein') && venue.dineIn && venue.tables.length && (Math.random() < .4 || !nearby.length && !pickup) ? pick(venue.tables) : null;
    const delivery = !table && nearby.length && (!pickup || Math.random() < .7);
    if (!table && !delivery && !pickup) return null;
    const c = pick(delivery ? nearby : pool.length ? pool : state.customers), noProfile = Boolean(table) && Math.random() < .5;
    const zone = delivery ? Venues.zoneAt(venue, c.pos) : null;
    const chosen = [...items].sort(() => Math.random() - .5).slice(0, 1 + Math.floor(Math.random() * 3));
    const lines = chosen.map(i => {
      const options = i.groups.map(id => byId(venue.optionGroups, id)).filter(g => g?.type === 'single').map(g => { const x = pick(g.choices); return { name: x.name, nameEn: x.nameEn, price: x.price }; });
      return { itemId: i.id, name: i.name, nameEn: i.nameEn, qty: 1 + Math.floor(Math.random() * 2), unit: round2(Sale.price(i, table ? 'dinein' : zone ? 'delivery' : 'pickup') + options.reduce((s, o) => s + o.price, 0)), options, without: i.parts.filter(() => Math.random() < .15).map(p => ({ name: p.name, nameEn: p.nameEn })), note: '' };
    });
    let subtotal = sum(lines, l => l.qty * l.unit);
    if (zone) while (subtotal < zone.min && lines[0].unit > 0) { lines[0].qty++; subtotal = sum(lines, l => l.qty * l.unit); }
    const fee = zone && !(zone.free && subtotal >= zone.free) ? zone.fee : 0, total = round2(subtotal + fee);
    return this.add({ venueId: venue.id, customerId: noProfile ? null : c.id, source: noProfile ? 'guest' : 'app', name: c.name, phone: c.phone, type: table ? 'dinein' : zone ? 'delivery' : 'pickup', tableId: table?.id || null, table: table?.name || null, zone: zone?.n || null, zoneMins: zone?.mins || 0, pos: zone ? c.pos : null, address: zone ? c.address : null, items: lines, subtotal, fee, total, changeFrom: !table && Math.random() < .5 ? [20, 50, 100, 200].find(n => n >= total) || null : null });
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
    return table && table.code === s.code && Date.now() - s.at < (v.qrRules?.session || 180) * MIN ? table : null;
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
  calls: (v, table) => state.calls.filter(c => c.venueId === v.id && (!table || c.tableId === table.id) && (c.status || 'new') !== 'closed'),
  /** What is happening at a table: free, new, cooking, served, waiter or bill. */
  info(v, table) {
    const orders = this.orders(v, table), calls = this.calls(v, table), live = orders.filter(Orders.isLive);
    const status = calls.some(c => c.kind === 'bill') ? 'bill' : calls.length ? 'waiter' : live.some(o => o.status === 'new') ? 'new' : live.length ? 'cooking' : orders.length ? 'served' : 'free';
    return { orders, calls, live, status, total: sum(orders, o => o.total), since: orders.length ? Math.min(...orders.map(o => o.createdAt)) : null,
      oldest: live.reduce((a, b) => a && a.createdAt <= b.createdAt ? a : b, null) }; // the order that has waited longest
  },
  call(v, table, kind, items = [], note = '') {
    const rules = v.qrRules || {}, wait = (kind === 'order' ? rules.orderCooldown ?? 30 : rules.callCooldown ?? 60) * 1000;
    const previous = state.calls.filter(c => c.venueId === v.id && c.tableId === table.id && c.kind === kind).at(-1);
    if (previous && Date.now() - previous.at < wait) return Math.ceil((wait - (Date.now() - previous.at)) / 1000);
    const request = { id: newId('w'), venueId: v.id, tableId: table.id, kind, items, note, at: Date.now(), status: 'new', takenBy: '', takenAt: 0, closedAt: 0 };
    state.calls.push(request);
    return 0;
  },
  answer(id) { const request = state.calls.find(c => c.id === id); if (request) { request.status = 'closed'; request.closedAt = Date.now(); } },
  syncRequests() {
    let changed = false;
    for (const request of state.calls) {
      if ((request.status || 'new') === 'closed') continue;
      const venue = Venues.get(request.venueId), limit = (venue?.qrRules?.autoClose || 30) * MIN;
      const waiting = Date.now() - request.at;
      if (request.kind === 'order' && request.status === 'taken' && !request.dueAt) {
        request.dueAt = (request.takenAt || request.at) + (request.prep || venue?.prep || 20) * MIN; changed = true;
      }
      if ((request.status || 'new') === 'new' && !request.remindedAt && waiting >= (venue?.qrRules?.reminder || 2) * MIN) {
        request.remindedAt = Date.now(); changed = true;
      }
      if ((request.status || 'new') === 'new' && !request.escalatedAt && waiting >= (venue?.qrRules?.escalation || 4) * MIN) {
        request.escalatedAt = Date.now(); changed = true;
      }
      if (request.kind === 'order' && request.status === 'taken' && request.dueAt && Date.now() >= request.dueAt) {
        request.status = 'closed'; request.closedAt = Date.now(); request.completedByTimer = true; changed = true; continue;
      }
      if (request.status === 'taken' && request.kind === 'order') continue;
      if ((request.status || 'new') === 'new' && request.kind === 'order') continue;
      if (Date.now() - request.at < limit) continue;
      request.status = 'closed'; request.missed = !request.takenBy; request.closedAt = Date.now(); changed = true;
    }
    return changed;
  },

  /** Takes the money for a table, applies chosen rewards, adds loyalty visits and frees the table. */
  settle(v, table, rewardIds = [], by = 'auto') {
    const orders = this.orders(v, table); if (!orders.length || orders.some(Orders.isLive)) return null;
    const guests = [...new Set(orders.map(o => o.customerId).filter(Boolean))], stamped = [];
    for (const id of guests) {
      const mine = orders.filter(o => o.customerId === id), spent = sum(mine, o => o.total);
      if (rewardIds.includes(id)) Loyalty.redeem(v, id, mine, by);
      if (Loyalty.earns(v, 'dinein') && Loyalty.visit(v, id, spent, { bill: mine[0].id })) stamped.push(id);
    }
    orders.forEach(o => { o.paidAt = Date.now(); });
    state.calls = state.calls.filter(c => c.venueId !== v.id || c.tableId !== table.id);
    if (state.table?.venueId === v.id && state.table.tableId === table.id) this.leave();
    return { total: sum(orders, o => o.total), stamped };
  },
};

/* ---------------- Statistics ---------------- */
const Stats = {
  completed: list => list.filter(o => o.status === 'completed'),
  between: (list, from, to = Infinity) => list.filter(o => o.createdAt >= from && o.createdAt < to),
  cashOn(list, day) { return this.paid(list).filter(o=>startOfDay(o.paidAt)===startOfDay(day)); },
  onDay(list, day) { return this.between(list, day, addDays(day, 1)); },
  /** Money already in the till: a served table counts once its bill is settled. */
  paid: list => Stats.completed(list).filter(o => o.paidAt),
  revenue: list => sum(Stats.completed(list), o => o.total),
  /** [{day, orders}] for the last n days including today */
  perDay(list, n) { return Array.from({ length: n }, (_, i) => { const day = addDays(startOfDay(), i - n + 1); return { day, orders: this.onDay(list, day) }; }); },
  topItems(list, n = 5) {
    const map = new Map();
    for (const o of this.completed(list)) for (const i of o.items) { const x = map.get(i.itemId) || { name: i.name, nameEn: i.nameEn, qty: 0, value: 0 }; x.qty += i.qty; x.value = round2(x.value + i.qty * i.unit); map.set(i.itemId, x); }
    return [...map.values()].sort((a, b) => b.qty - a.qty).slice(0, n);
  },
};
