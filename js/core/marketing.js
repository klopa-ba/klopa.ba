'use strict';
/* Marketing is what Klopa earns from. A venue asks for a package, Admin approves it, and only then it is shown outside the venue's own page.
   This file also holds the alerts for favourite venues and the checks that stop advertising past Klopa. */

/* ---------------- Paid places, approved by Admin ---------------- */
const AD_PLACES = ['featured', 'delivery', 'deals'], AD_ICON = { featured: 'star', delivery: 'bike', deals: 'percent', messages: 'send' };
const AD_KEY = { featured: 'f', delivery: 'd', deals: 'l' }, AD_ORDERS = ['rotate', 'new', 'rating']; // AD_KEY: 'vf' counts views and 'cf' clicks of a featured place
/* A campaign is an approved request: {id, venueId, kind, days, price, at, from, to, pausedAt, stopped, by, note}. `at` decides the month of the bill. */
const Marketing = {
  all: (v, kind) => state.promoRequests.filter(r => r.status === 'approved' && r.kind !== 'messages' && (!v || r.venueId === v.id) && (!kind || r.kind === kind)),
  state: (c, now = Date.now()) => c.stopped ? 'stopped' : c.pausedAt ? 'paused' : c.from > now ? 'scheduled' : c.to > now ? 'active' : 'ended',
  isLive: c => ['active', 'scheduled', 'paused'].includes(Marketing.state(c)),
  /** A venue stopped by Admin loses all its places at once. */
  on: (v, kind) => v.status === 'active' && !v.adsBlocked && Marketing.all(v, kind).some(c => Marketing.state(c) === 'active'),
  /** The end of everything this venue has bought for a place; 0 when nothing is running or planned. */
  until: (v, kind) => Math.max(0, ...Marketing.all(v, kind).filter(Marketing.isLive).map(c => c.to)),
  /** Dishes reduced for online orders, the biggest reduction first. */
  deals: v => v.items.filter(i => i.available && !i.daily && Sale.on(i) && worksFor(i.saleIn, 'delivery')).sort((a, b) => b.was / b.price - a.was / a.price),
  /** A place can be bought only for an offer that really exists. */
  fits: (v, kind) => kind === 'delivery' ? Venues.freeFrom(v) != null : kind === 'deals' ? Boolean(Marketing.deals(v).length || Promos.shown(v, 'delivery').length) : true,
  /** Venues in a home page row, in the order that Admin chose. 'rotate' moves by one place every day, so everyone who paid gets the first spot. */
  row(kind, venues) {
    const list = venues.filter(v => this.on(v, kind) && this.fits(v, kind)).sort((a, b) => a.id.localeCompare(b.id)), how = state.settings.ads.order, at = list.length ? Math.floor(Date.now() / DAY) % list.length : 0, since = v => Math.max(...this.all(v, kind).map(c => c.from <= Date.now() ? c.from : 0));
    const sorted = how === 'new' ? list.sort((a, b) => since(b) - since(a)) : how === 'rating' ? list.sort((a, b) => Venues.rating(b).avg - Venues.rating(a).avg) : [...list.slice(at), ...list.slice(0, at)];
    return sorted.sort((a, b) => Number(Venues.isOpen(b)) - Number(Venues.isOpen(a)));
  },

  /* ---- Places are limited in every city, so a row stays worth its price ---- */
  /** How many venues hold a place at one moment. `skip` = do not count this venue. */
  taken: (city, kind, at, skip = '') => new Set(Marketing.all(null, kind).filter(c => Marketing.isLive(c) && c.venueId !== skip && c.from <= at && c.to > at && Venues.get(c.venueId)?.city === city).map(c => c.venueId)).size,
  isFull(v, kind, from, to) { const max = state.settings.ads.slots[kind]; return [from, ...this.all(null, kind).filter(c => c.from > from && c.from < to).map(c => c.from)].some(at => this.taken(v.city, kind, at, v.id) >= max); },
  /** The first moment from `want` on with a free place for that many days. */
  freeFrom(v, kind, days, want = Date.now()) { return [want, ...this.all(null, kind).filter(c => c.to > want).map(c => c.to)].sort((a, b) => a - b).find(at => !this.isFull(v, kind, at, addDays(at, days))) ?? want; },

  waiting: (v, kind) => state.promoRequests.some(r => r.venueId === v.id && r.kind === kind && r.status === 'pending'),
  canAsk(v, kind) { return state.settings.ads.selling[kind] && v.status === 'active' && !v.adsBlocked && !this.waiting(v, kind) && this.fits(v, kind); },
  ask(v, kind, n) {
    const { days, [kind]: prices, auto } = state.settings.ads; if (!days[n] || !this.canAsk(v, kind)) return false;
    const r = { id: newId('q'), venueId: v.id, kind, days: days[n], price: prices[n], status: 'pending', at: Date.now() }; state.promoRequests.push(r); if (auto) this.answer(r, 'approved'); return true;
  },
  /** When a request would start: after what the venue already has, and when a place is free. */
  startOf(r) { const v = Venues.get(r.venueId); return this.freeFrom(v, r.kind, r.days, Math.max(Date.now(), this.until(v, r.kind))); },
  answer(r, to, reason = '') {
    if (r.status !== 'pending' || !Venues.get(r.venueId)) return false;
    if (to === 'approved') { const from = this.startOf(r); Object.assign(r, { at: Date.now(), from, to: addDays(from, r.days) }); }
    Object.assign(r, { status: to, answeredAt: Date.now() }, reason ? { reason } : {}); return true;
  },
  /** A pause costs the venue nothing: the end moves by the same time. */
  pause(c) { if (this.state(c) === 'active') c.pausedAt = Date.now(); },
  resume(c) { if (c.pausedAt) { c.to += Date.now() - c.pausedAt; c.pausedAt = 0; } },
  stop(c) { if (this.isLive(c)) Object.assign(c, { stopped: Date.now(), pausedAt: 0, to: Math.max(c.from, Date.now()) }); },

  /** What a venue, or all of them, paid between two dates. */
  paid: (from, v = null, kinds = [...AD_PLACES, 'messages'], to = Infinity) => sum(state.promoRequests.filter(r => r.status === 'approved' && r.at >= from && r.at < to && (!v || r.venueId === v.id) && kinds.includes(r.kind)), r => r.price),
  /** Views, clicks and orders of a place between two dates, for one venue or for all. */
  results(kind, from, to, v = null) {
    const list = v ? [v] : state.venues, count = x => sum(list, y => Track.sum(y, from, to, x + AD_KEY[kind])), orders = state.orders.filter(o => o.via === kind && o.status === 'completed' && o.createdAt >= from && o.createdAt < to && (!v || o.venueId === v.id));
    return { views: count('v'), clicks: count('c'), orders: orders.length, value: sum(orders, o => o.total) };
  },
  what: r => r.kind === 'messages' ? plural(r.count, 'messages') : plural(r.days, 'days'),
};

/* ---------------- Messages are sold by number. The venue sends them whenever it wants; they do not expire. ---------------- */
const MESSAGE_MAX = 1000; // the most in one purchase
const MessageShop = {
  /** Price of one message when buying n. The list starts at 1 and goes up, so the last row that fits counts. */
  unit: n => state.settings.messagePrices.filter(p => p.from <= n).at(-1).price,
  total(n) { return round2(n * this.unit(n)); },
  /** A bigger amount that costs less than n messages, or undefined. */
  better(n) { return state.settings.messagePrices.filter(p => p.from > n && this.total(p.from) < this.total(n)).map(p => p.from).sort((a, b) => this.total(a) - this.total(b) || b - a)[0]; },
  valid: n => Number.isInteger(n) && n >= 1 && n <= MESSAGE_MAX,
  /** Bought at once, without waiting for Admin, and added to the monthly bill. */
  buy(v, n) {
    if (!this.valid(n) || v.status !== 'active' || v.adsBlocked) return false;
    state.promoRequests.push({ id: newId('q'), venueId: v.id, kind: 'messages', count: n, price: this.total(n), status: 'approved', at: Date.now() }); v.messagesLeft += n; return true;
  },
};

/* ---------------- Alerts for favourite venues: free for the venue, but Klopa writes the text ---------------- */
const Alerts = {
  offers(v) { return { free: Venues.freeFrom(v) != null, sale: Marketing.deals(v).filter(i => 1 - i.price / i.was >= state.settings.alertCut / 100 - 1e-6).map(i => i.id) }; },
  /** Call after saving. `before` = offers(v) taken just before the change. Returns how many customers were told. */
  send(v, before) {
    const now = this.offers(v), fresh = now.sale.filter(id => !before.sale.includes(id)), kind = now.free && !before.free ? 'delivery' : fresh.length ? 'sale' : '';
    if (!state.settings.alertsOn || !kind || v.status !== 'active' || v.adsBlocked || state.alerts.some(a => a.venueId === v.id && a.at > Date.now() - state.settings.alertDays * DAY)) return 0;
    const to = state.customers.filter(c => c.favorites.includes(v.id) && !c.blocked && !c.muted.includes(v.id)).map(c => c.id); if (!to.length) return 0;
    state.alerts.push({ id: newId('a'), venueId: v.id, kind, items: kind === 'sale' ? fresh : [], at: Date.now(), to }); return to.length;
  },
  /** The text is read from the menu and the zones, so it can never promise more than the venue gives. Empty when the offer has ended. */
  text(v, a) {
    if (a.kind === 'delivery') { const free = Venues.freeFrom(v); return free != null ? t('alert.deliveryText', { n: km(free) }) : ''; }
    return Marketing.deals(v).filter(i => a.items.includes(i.id)).slice(0, 2).map(i => t('alert.saleText', { n: L(i), a: km(i.price), b: km(i.was) })).join(' ');
  },
};

/* ---------------- Guard: no advertising past Klopa. Admin can add own words (settings.guardWords). ---------------- */
const Guard = {
  contact: /https?:|www\.|[\w-]\.(com|ba|net|org|info|hr|rs|eu|shop)\b|\w@\w|@\w{3}|\b(viber|whats ?app|instagram|facebook|telegram|tik ?tok|messenger)/,
  phone: /(?:(?:\+|\b00)\s*387|\b0[\s\-]*[3-6][\s\-]*\d)(?:[\s\-/.]*\d){5,}/,
  promo: /besplatn|gratis|popust|akcij|snizen|\bfree (delivery|shipping|food|drink)|discount|\d\s*% ?(off|manje|less)|-\s*\d+\s*%/,
  /** Returns the error for the form, or ''. Every stopped attempt is written down for Admin. `name` = also no promotion words (names are seen in lists and search). */
  check(v, where, texts, name = false) {
    const bad = (list, test) => list.filter(Boolean).find(x => test(fold(x))), contact = bad(texts, x => this.contact.test(x) || this.phone.test(x)), promo = !contact && name && bad(texts, x => this.promo.test(x)), word = state.settings.guardWords.find(w => bad(texts, x => x.includes(fold(w))));
    if (!contact && !promo && !word) return ''; const kind = contact ? 'contact' : promo ? 'promo' : 'word';
    this.log(v, kind, where, contact || promo || bad(texts, x => x.includes(fold(word)))); return t('guard.' + kind, { n: word });
  },
  /** The old price of a reduced dish must be a price the dish really had. After a price rise the lower price counts for 30 days. */
  maxWas: i => !i ? 0 : i.raisedAt > Date.now() - 30 * DAY ? i.raisedFrom : i.was || i.price,
  log(v, kind, where, text) {
    const same = state.abuse.find(x => x.venueId === v.id && x.kind === kind && x.where === where && x.status === 'open' && x.at > Date.now() - DAY);
    if (same) Object.assign(same, { text: text.slice(0, 120), times: same.times + 1, at: Date.now() }); else state.abuse.push({ id: newId('g'), venueId: v.id, kind, where, text: text.slice(0, 120), times: 1, status: 'open', at: Date.now() });
    Store.save();
  },
};
