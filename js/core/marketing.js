'use strict';
/* Marketing is what Klopa earns from. A venue asks for a package, Admin approves it, and only then it is shown outside the venue's own page.
   This file also holds the monthly plan, the alerts for favourite venues and the checks that stop advertising past Klopa. */

/* ---------------- Monthly plan: free at the start, then a fixed price ---------------- */
const Plans = {
  freeUntil(from, months = state.settings.freeMonths) { const d = new Date(from); d.setMonth(d.getMonth() + months); return d.getTime(); },
  isFree: v => v.freeUntil > Date.now(),
  /** Subscription for the last n days, without the free months. */
  cost(v, n) { return v.status === 'active' && v.plan.type === 'subscription' ? round2(v.plan.value * Math.min(n, Math.max(0, (Date.now() - (v.freeUntil || 0)) / DAY)) / 30) : 0; },
  text(v) { const later = v.plan.type === 'subscription' ? t('plan.subscriptionN', { n: km(v.plan.value) }) : t('plan.commissionN', { n: num(v.plan.value, v.plan.value % 1 ? 1 : 0) }); return !v.freeUntil ? t('plan.freeMonths', { n: state.settings.freeMonths }) : this.isFree(v) ? t('plan.freeUntil', { n: fmtDate(v.freeUntil) }) : later; },
};

/* ---------------- Paid places, approved by Admin ---------------- */
const AD_PLACES = ['featured', 'delivery', 'deals'], AD_ICON = { featured: 'star', delivery: 'bike', deals: 'percent', messages: 'send' };
const Marketing = {
  /** v.ads[kind] = paid until. A venue stopped by Admin loses all its places at once. */
  on: (v, kind) => v.status === 'active' && !v.adsBlocked && v.ads[kind] > Date.now(),
  /** Dishes reduced for online orders, the biggest reduction first. */
  deals: v => v.items.filter(i => i.available && Sale.on(i) && worksFor(i.saleIn, 'delivery')).sort((a, b) => b.was / b.price - a.was / a.price),
  /** A place can be bought only for an offer that really exists. */
  fits: (v, kind) => kind === 'delivery' ? Venues.freeFrom(v) != null : kind === 'deals' ? Boolean(Marketing.deals(v).length || Promos.shown(v, 'delivery').length) : true,
  /** Venues in a home page row. The order moves by one place every day, so everyone who paid gets the first spot. */
  row(kind, venues) { const list = venues.filter(v => this.on(v, kind) && this.fits(v, kind)).sort((a, b) => a.id.localeCompare(b.id)), at = list.length ? Math.floor(Date.now() / DAY) % list.length : 0; return [...list.slice(at), ...list.slice(0, at)].sort((a, b) => Number(Venues.isOpen(b)) - Number(Venues.isOpen(a))); },

  waiting: (v, kind) => state.promoRequests.some(r => r.venueId === v.id && r.kind === kind && r.status === 'pending'),
  ask(v, kind, n) {
    const { days, [kind]: prices } = state.settings.ads; if (!days[n] || v.status !== 'active' || v.adsBlocked || this.waiting(v, kind) || !this.fits(v, kind)) return false;
    state.promoRequests.push({ id: newId('q'), venueId: v.id, kind, days: days[n], price: prices[n], status: 'pending', at: Date.now() }); return true;
  },
  answer(r, to) {
    const v = Venues.get(r.venueId); if (r.status !== 'pending' || !v) return false;
    r.status = to; r.answeredAt = Date.now();
    if (to === 'approved') { r.at = r.answeredAt; v.ads[r.kind] = addDays(Math.max(Date.now(), v.ads[r.kind] || 0), r.days); }
    return true;
  },
  /** What a venue, or all of them, paid since a date. */
  paid: (from, v = null, kinds = [...AD_PLACES, 'messages']) => sum(state.promoRequests.filter(r => r.status === 'approved' && r.at >= from && (!v || r.venueId === v.id) && kinds.includes(r.kind)), r => r.price),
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
  MIN_CUT: .1, // smaller reductions do not send an alert
  offers(v) { return { free: Venues.freeFrom(v) != null, sale: Marketing.deals(v).filter(i => 1 - i.price / i.was > this.MIN_CUT - 1e-6).map(i => i.id) }; },
  /** Call after saving. `before` = offers(v) taken just before the change. Returns how many customers were told. */
  send(v, before) {
    const now = this.offers(v), fresh = now.sale.filter(id => !before.sale.includes(id)), kind = now.free && !before.free ? 'delivery' : fresh.length ? 'sale' : '';
    if (!kind || v.status !== 'active' || v.adsBlocked || state.alerts.some(a => a.venueId === v.id && a.at > Date.now() - state.settings.alertDays * DAY)) return 0;
    const to = state.customers.filter(c => c.favorites.includes(v.id) && !c.blocked && !c.muted.includes(v.id)).map(c => c.id); if (!to.length) return 0;
    state.alerts.push({ id: newId('a'), venueId: v.id, kind, items: kind === 'sale' ? fresh : [], at: Date.now(), to }); return to.length;
  },
  /** The text is read from the menu and the zones, so it can never promise more than the venue gives. Empty when the offer has ended. */
  text(v, a) {
    if (a.kind === 'delivery') { const free = Venues.freeFrom(v); return free != null ? t('alert.deliveryText', { n: km(free) }) : ''; }
    return Marketing.deals(v).filter(i => a.items.includes(i.id)).slice(0, 2).map(i => t('alert.saleText', { n: L(i), a: km(i.price), b: km(i.was) })).join(' ');
  },
};

/* ---------------- Guard: no advertising past Klopa ---------------- */
const Guard = {
  contact: /https?:|www\.|[\w-]\.(com|ba|net|org|info|hr|rs|eu|shop)\b|\w@\w|@\w{3}|\b(viber|whats ?app|instagram|facebook|telegram|tik ?tok|messenger)/,
  phone: /(?:(?:\+|\b00)\s*387|\b0[\s\-]*[3-6][\s\-]*\d)(?:[\s\-/.]*\d){5,}/,
  promo: /besplatn|gratis|popust|akcij|snizen|\bfree (delivery|shipping|food|drink)|discount|\d\s*% ?(off|manje|less)|-\s*\d+\s*%/,
  /** Returns the error for the form, or ''. Every stopped attempt is written down for Admin. `name` = also no promotion words (names are seen in lists and search). */
  check(v, where, texts, name = false) {
    const bad = (list, test) => list.filter(Boolean).find(x => test(fold(x))), contact = bad(texts, x => this.contact.test(x) || this.phone.test(x)), promo = !contact && name && bad(texts, x => this.promo.test(x));
    if (!contact && !promo) return '';
    this.log(v, contact ? 'contact' : 'promo', where, contact || promo); return t(contact ? 'guard.contact' : 'guard.promo');
  },
  /** The old price of a reduced dish must be a price the dish really had. After a price rise the lower price counts for 30 days. */
  maxWas: i => !i ? 0 : i.raisedAt > Date.now() - 30 * DAY ? i.raisedFrom : i.was || i.price,
  log(v, kind, where, text) {
    const same = state.abuse.find(x => x.venueId === v.id && x.kind === kind && x.where === where && x.status === 'open' && x.at > Date.now() - DAY);
    if (same) Object.assign(same, { text: text.slice(0, 120), times: same.times + 1, at: Date.now() }); else state.abuse.push({ id: newId('g'), venueId: v.id, kind, where, text: text.slice(0, 120), times: 1, status: 'open', at: Date.now() });
    Store.save();
  },
};
