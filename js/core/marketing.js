'use strict';
/* Marketing is what Klopa earns from. A venue asks for a package, Admin approves it, and only then it is shown outside the venue's own page.
   This file also holds the alerts for favourite venues and the checks that stop advertising past Klopa. */

/* ---------------- Paid places, approved by Admin ---------------- */
const AD_ROWS = ['brand', 'featured', 'delivery', 'deals'], AD_PLACES = ['banner', ...AD_ROWS], AD_ICON = { banner: 'image', brand: 'store', featured: 'star', delivery: 'bike', deals: 'percent', messages: 'send' };
const AD_KEY = { banner: 'b', brand: 'h', featured: 'f', delivery: 'd', deals: 'l' }; // AD_KEY: 'vf' counts views and 'cf' clicks of a featured place
/* A campaign is an approved request: {id, venueId, kind, pos, days, price, at, want, from, to, pausedAt, stopped, by, note, banner}.
   `pos` is the position in the row of the venue's town (1 = first), `want` the start the venue asked for, `at` decides the month of the bill.
   A banner is the premium place at the top of the home page. `banner` holds its text and picture, and its price depends on the town. */
const Marketing = {
  all: (v, kind) => state.promoRequests.filter(r => r.status === 'approved' && r.kind !== 'messages' && (!v || r.venueId === v.id) && (!kind || r.kind === kind)),
  state: (c, now = Date.now()) => c.stopped ? 'stopped' : c.pausedAt ? 'paused' : c.from > now ? 'scheduled' : c.to > now ? 'active' : 'ended',
  isLive: c => ['active', 'scheduled', 'paused'].includes(Marketing.state(c)),
  /** A venue stopped by Admin loses all its places at once. */
  on: (v, kind) => v.status === 'active' && v.listed!==false && !v.adsBlocked && Marketing.all(v, kind).some(c => Marketing.state(c) === 'active'),
  /** The end of everything this venue has bought for a place; 0 when nothing is running or planned. */
  until: (v, kind) => Math.max(0, ...Marketing.all(v, kind).filter(Marketing.isLive).map(c => c.to)),
  /** Dishes reduced for online orders, the biggest reduction first. */
  deals: v => v.items.filter(i => i.available && !i.daily && Sale.on(i) && worksFor(i.saleIn, 'delivery')).sort((a, b) => b.was / b.price - a.was / a.price),
  /** A place can be bought only for an offer that really exists. */
  fits: (v, kind) => kind === 'delivery' ? Venues.freeFrom(v) != null : kind === 'deals' ? Boolean(Marketing.deals(v).length || Promos.shown(v, 'delivery').length) : true,
  /** The position a venue holds now; 0 when it has none. */
  posOf: (v, kind) => Marketing.all(v, kind).find(c => Marketing.state(c) === 'active')?.pos || 0,
  /** Venues in a home page row by position. When all towns are shown together, the first positions of every town come first. */
  row(kind, venues) {
    const town = v => state.cities.findIndex(c => c.id === v.city);
    return venues.filter(v => this.on(v, kind) && this.fits(v, kind)).map(v => ({ v, pos: this.posOf(v, kind) })).sort((a, b) => a.pos - b.pos || town(a.v) - town(b.v)).map(x => x.v);
  },
  /** What the home page shows for a town. Without a town: only the first venue of every town, so the page stays short. */
  show(kind, city) { const list = this.row(kind, Venues.listed().filter(v => !city || v.city === city)); return city ? list : list.filter((v, i) => list.findIndex(x => x.city === v.city) === i); },
  /** The order of the rows under the banners. A town without its own order uses the general one. */
  order(city) { const { rows, rowTown } = state.settings.ads, list = rowTown[city] || rows; return [...list, ...AD_ROWS.filter(k => !list.includes(k))]; },

  /* ---- Positions: in one town, one position of a row belongs to one venue at a time ----
     x = {city, venueId, kind, days, want, skip, to}. `skip` = campaigns that do not count, `to` = the end of a campaign that already runs. */
  /** A pause moves the end, so a paused campaign keeps its position longer. */
  endOf: (c, now = Date.now()) => c.pausedAt ? c.to + now - c.pausedAt : c.to,
  town: c => Venues.get(c.venueId)?.city,
  /** The campaign in the way: another venue on this position, or the same venue anywhere in this row. */
  clash(x, pos, from, to) { return this.all(null, x.kind).find(c => !x.skip?.includes(c) && this.isLive(c) && c.from < to && this.endOf(c) > from && (c.venueId === x.venueId || c.pos === pos && this.town(c) === x.city)); },
  /** The first moment from `want` on when the position is free for all the days; Infinity when a running campaign cannot get it. */
  freeFrom(x, pos) {
    if (x.to) return this.clash(x, pos, x.want, x.to) ? Infinity : x.want;
    return [x.want, ...this.all(null, x.kind).filter(c => this.isLive(c) && this.endOf(c) > x.want).map(c => this.endOf(c))].sort((a, b) => a - b).find(at => !this.clash(x, pos, at, addDays(at, x.days)));
  },
  count: kind => state.settings.ads.slots[kind],
  /** Price from the list; `n` = which length. Every town has its own price for a banner. */
  price: (kind, n, city) => kind === 'banner' && state.settings.ads.bannerTown[city]?.[n] || state.settings.ads[kind][n],
  /** All positions of a row in one town: {pos, at, free, by}. `free` = on the wanted day, `by` = who is in the way. */
  positions(x) { return Array.from({ length: Math.max(this.count(x.kind), ...(x.skip || []).map(c => c.pos || 0)) }, (_, i) => { const at = this.freeFrom(x, i + 1), free = startOfDay(at) <= startOfDay(x.want); return { pos: i + 1, at, free, by: free ? null : [{ ...x, venueId: null }, x].map(y => this.clash(y, i + 1, x.want, x.to || addDays(x.want, x.days))).find(Boolean) }; }); },
  /** The position that is free first, the lowest number when there are more. */
  best(x) { return this.positions(x).sort((a, b) => (a.free ? 0 : a.at) - (b.free ? 0 : b.at) || a.pos - b.pos)[0].pos; },
  /** Who holds a position at one moment, and who comes after. */
  holder: (city, kind, pos, at) => Marketing.all(null, kind).find(c => Marketing.isLive(c) && c.pos === pos && c.from <= at && Marketing.endOf(c) > at && Marketing.town(c) === city),
  next: (city, kind, pos, at) => Marketing.all(null, kind).filter(c => Marketing.isLive(c) && c.pos === pos && c.from > at && Marketing.town(c) === city).sort((a, b) => a.from - b.from)[0],
  taken(city, kind, at) { return Array.from({ length: this.count(kind) }, (_, i) => this.holder(city, kind, i + 1, at)).filter(Boolean).length; },
  /** Moves a campaign to another position. A venue already there comes to the old one. Returns the campaign in the way, or null when done. */
  move(c, pos, at = Date.now()) {
    const city = this.town(c), other = this.holder(city, c.kind, pos, at), skip = [c, other].filter(Boolean), inWay = (y, p) => this.clash({ city, venueId: y.venueId, kind: y.kind, skip }, p, Math.max(Date.now(), y.from), this.endOf(y));
    const bad = inWay(c, pos) || other && inWay(other, c.pos); if (bad) return bad; if (other) other.pos = c.pos; c.pos = pos; return null;
  },

  waiting: (v, kind) => state.promoRequests.some(r => r.venueId === v.id && r.kind === kind && r.status === 'pending'),
  canAsk(v, kind) { return state.settings.ads.selling[kind] && v.status === 'active' && !v.adsBlocked && !this.waiting(v, kind) && this.fits(v, kind); },
  /** A banner always waits for Admin, because its text and picture must be seen first.
      `pos` = the position the venue chose, `want` = the first day it wants. */
  ask(v, kind, n, pos, want = Date.now(), banner = null) {
    const { days, auto } = state.settings.ads; if (!days[n] || !this.canAsk(v, kind) || !(pos >= 1 && pos <= this.count(kind))) return false;
    const r = { id: newId('q'), venueId: v.id, kind, pos, want, days: days[n], price: this.price(kind, n, v.city), status: 'pending', at: Date.now(), ...(banner ? { banner } : {}) }; state.promoRequests.push(r); if (auto && !banner) this.answer(r, 'approved'); return true;
  },
  asked: r => ({ city: Marketing.town(r), venueId: r.venueId, kind: r.kind, days: r.days, want: Math.max(Date.now(), r.want || 0) }),
  /** When a request would start: from the wanted day, as soon as its position is free. */
  startOf(r) { return this.freeFrom(this.asked(r), r.pos); },
  answer(r, to, reason = '') {
    if (r.status !== 'pending' || !Venues.get(r.venueId)) return false;
    if (to === 'approved') { const from = this.startOf(r); Object.assign(r, { at: Date.now(), from, to: addDays(from, r.days) }); }
    Object.assign(r, { status: to, answeredAt: Date.now() }, reason ? { reason } : {}); return true;
  },
  /** A pause costs the venue nothing: the end moves by the same time. */
  pause(c) { if (this.state(c) === 'active') c.pausedAt = Date.now(); },
  /** If the position was promised to somebody for the added days, the campaign goes to another free one. Returns false when there is none. */
  resume(c) {
    if (!c.pausedAt) return true; const x = { city: this.town(c), venueId: c.venueId, kind: c.kind, want: Date.now(), to: this.endOf(c), skip: [c] };
    if (this.clash(x, c.pos, x.want, x.to)) { const p = this.positions(x).find(y => y.free); if (!p) return false; c.pos = p.pos; }
    c.to = x.to; c.pausedAt = 0; return true;
  },
  stop(c) { if (this.isLive(c)) Object.assign(c, { stopped: Date.now(), pausedAt: 0, to: Math.max(c.from, Date.now()) }); },

  /** What a venue, or all of them, paid between two dates. */
  paid: (from, v = null, kinds = [...AD_PLACES, 'messages'], to = Infinity) => sum(state.promoRequests.filter(r => r.status === 'approved' && r.at >= from && r.at < to && (!v || r.venueId === v.id) && kinds.includes(r.kind)), r => r.price),
  /** Views, clicks and orders of a place between two dates, for one venue or for all. */
  results(kind, from, to, v = null) {
    const list = v ? [v] : state.venues, count = x => sum(list, y => Track.sum(y, from, to, x + AD_KEY[kind])), orders = state.orders.filter(o => o.via === kind && o.status === 'completed' && o.createdAt >= from && o.createdAt < to && (!v || o.venueId === v.id));
    return { views: count('v'), clicks: count('c'), orders: orders.length, value: sum(orders, o => o.total) };
  },
  what: r => r.kind === 'messages' ? plural(r.count, 'messages') : `${plural(r.days, 'days')}${r.pos ? `, ${t('pos.n', { n: r.pos })}` : ''}`,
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
    const to = state.customers.filter(c => c.favorites.includes(v.id) && Town.fits(c, v) && !c.blocked && !c.muted.includes(v.id)).map(c => c.id); if (!to.length) return 0;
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
