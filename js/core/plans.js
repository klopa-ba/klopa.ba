'use strict';
/* Subscriptions, invoices, visit counters and the history of each venue. No HTML here.
   A venue pays a monthly price for a package or for single services. Klopa takes no commission on orders. */

/* ---------------- Services a venue can have ---------------- */
/** Prices and packages are in state.settings and can be changed in Admin. Standalone reservations do not require a menu. */
const SERVICES = [
  { id: 'menu', icon: 'menu' }, { id: 'languages', icon: 'globe' }, { id: 'orders', icon: 'bike' }, { id: 'tables', icon: 'qr' }, { id: 'reservations', icon: 'calendar' },
  { id: 'loyalty', icon: 'gift' }, { id: 'campaigns', icon: 'percent' }, { id: 'reviews', icon: 'star' }, { id: 'reports', icon: 'chart' },
];
const newServicePrices = () => ({ menu: 9, languages: 9, orders: 25, tables: 19, reservations: 12, loyalty: 15, campaigns: 12, reviews: 12, reports: 12 });
const newPackages = () => [
  { id: 'start', name: 'Start', nameEn: 'Start', price: 17, services: ['menu', 'languages'] },
  { id: 'sales', name: 'Prodaja', nameEn: 'Sales', price: 59, services: ['menu', 'languages', 'orders', 'tables', 'reservations'] },
  { id: 'all', name: 'Sve', nameEn: 'Everything', price: 99, services: SERVICES.map(s => s.id) },
];

/* ---------------- Months ---------------- */
const monthStart = (ts = Date.now()) => { const d = new Date(startOfDay(ts)); d.setDate(1); return d.getTime(); };
const addMonths = (ts, n) => { const d = new Date(ts); d.setMonth(d.getMonth() + n); return d.getTime(); };
const monthKey = ts => isoDay(ts).slice(0, 7);
const keyStart = key => new Date(key + '-01T00:00').getTime();
const daysFrom = (a, b) => Math.max(0, Math.round((b - a) / DAY));

/* ---------------- Subscriptions ----------------
   v.subs = [{id, kind: 'package' | 'service', ref, price, from, to}]. `to` is the first day that is not paid any more.
   A line keeps its own price, so a later change of the price list does not touch venues that already pay. */
const Subs = {
  pack: id => byId(state.settings.packages, id),
  price: (kind, ref) => kind === 'package' ? Subs.pack(ref).price : state.settings.services[ref],
  covers: s => s.kind === 'package' ? Subs.pack(s.ref).services : [s.ref],
  active: (v, at = Date.now()) => v.subs.filter(s => s.from <= at && (!s.to || s.to > at)),
  /** Lines that continue next month. */
  open: v => v.subs.filter(s => !s.to),
  services: v => new Set(Subs.active(v).flatMap(Subs.covers)),
  has: (v, id) => Subs.active(v).some(s => Subs.covers(s).includes(id)),
  package: v => Subs.open(v).find(s => s.kind === 'package')?.ref || '',
  /** Single services paid on top of the package. */
  extras: v => Subs.open(v).filter(s => s.kind === 'service' && s.ref !== 'menu').map(s => s.ref),
  monthly: v => sum(Subs.open(v), s => s.price),
  /** A service that still works, but only until the end of the month. */
  endsAt(v, id) { const lines = Subs.active(v).filter(s => Subs.covers(s).includes(id)); return lines.length && lines.every(s => s.to) ? Math.max(...lines.map(s => s.to)) : 0; },
  nextMonth: (ts = Date.now()) => addMonths(monthStart(ts), 1),

  /** Changes what a venue pays for. The new line starts today; the old one works and is charged until the end of the month.
      A line that started today is simply removed, and going back to an old line continues it, so nobody pays twice by mistake. */
  change(v, pack, extras = []) {
    const today = startOfDay(), end = Subs.nextMonth(), inside = pack ? Subs.pack(pack).services : ['menu'];
    const menu = pack || v.publicMenu !== false || extras.some(k=>['orders','tables'].includes(k)) || !extras.includes('reservations');
    const want = [...(pack ? [['package',pack]] : menu ? [['service','menu']] : []), ...extras.filter(x => !inside.includes(x)).map(x => ['service', x])], same = (s, [kind, ref]) => s.kind === kind && s.ref === ref;
    v.subs = v.subs.filter(s => s.to || s.from < today || want.some(w => same(s, w)));
    for (const s of Subs.open(v)) if (!want.some(w => same(s, w))) s.to = end;
    for (const w of want) { const old = Subs.active(v).find(s => same(s, w)); if (old) old.to = null; else v.subs.push({ id: newId('s'), kind: w[0], ref: w[1], price: Subs.price(...w), from: today, to: null }); }
  },
  /** Keeps newly purchased services off until joint setup and switches off the ones that are no longer paid for. */
  apply(v, before = null) {
    for (const m of MODULES) if (m.sub) {
      const has = Subs.has(v, m.sub); if (before && has && !before.has(m.sub) && !(m.id==='tables' && Modules.problem(v,m.id))) Modules.set(v, m.id, false);
      if (!has && m.flag && Modules.flag(v, m.id) && !(m.id === 'tables' && v.tables.some(x => Tables.orders(v, x).length))) Modules.set(v, m.id, false);
    }
  },
  /** Change + apply + a line in the history. */
  update(v, pack, extras) { const before = Subs.services(v); Subs.change(v, pack, extras); Subs.apply(v, before); Crm.log(v, 'plan', Subs.text(v)); },
  /** Runs at the start and every few seconds: services that ended last month stop working. */
  sync() { for (const v of state.venues) Subs.apply(v); },

  /** Approval: the free months and the first line start today. */
  start(v) { v.freeUntil ||= Plans.freeUntil(Date.now()); if (!v.subs.length) Subs.change(v, 'start'); for (const s of v.subs) if (!s.to && v.status === 'pending') s.from = startOfDay(); },
  /** A suspended venue pays until the end of the month. When it comes back, the same lines continue. */
  stop(v) { for (const s of Subs.open(v)) Object.assign(s, { to: Subs.nextMonth(), stopped: true }); },
  resume(v) { for (const s of v.subs.filter(x => x.stopped)) { delete s.stopped; if (s.to > Date.now()) s.to = null; else v.subs.push({ id: newId('s'), kind: s.kind, ref: s.ref, price: s.price, from: startOfDay(), to: null }); } },

  name: (kind, ref) => kind === 'package' ? `${t('sub.package')} ${L(Subs.pack(ref))}` : t('svc.' + ref),
  /** "Prodaja + Loyalty" or "Po izboru (3)" */
  text(v) { const p = Subs.package(v), x = Subs.extras(v); return p ? L(Subs.pack(p)) + x.map(id => ` + ${t('svc.' + id)}`).join('') : Subs.open(v).length ? `${t('sub.custom')}: ${[...(Subs.has(v,'menu') ? ['menu'] : []), ...x].map(id => t('svc.' + id)).join(', ')}` : t('sub.none'); },
};

/* ---------------- Free months ---------------- */
const Plans = {
  freeUntil: (from, months = state.settings.freeMonths) => addMonths(from, months),
  isFree: v => v.freeUntil > Date.now(),
  /** First day that is charged: the day after the free period. */
  payFrom: v => v.status === 'pending' ? Infinity : v.freeUntil ? addDays(startOfDay(v.freeUntil), 1) : 0,
  text: v => v.status === 'pending' ? t('plan.freeMonths', { n: state.settings.freeMonths }) : Plans.isFree(v) ? t('plan.freeUntil', { n: fmtDate(v.freeUntil) }) : '',
};

/* ---------------- Monthly bill and invoices ----------------
   state.invoices = [{id, no, venueId, month: '2026-11', lines, status: 'draft' | 'sent' | 'paid', ...}]. A number is given when the invoice is sent, so there are no gaps. */
const INVOICE_TONE = { draft: '', sent: 'blue', overdue: 'red', paid: 'green' };
const Billing = {
  rate: () => state.settings.vat.on ? state.settings.vat.rate : 0,
  /** One subscription line in one month: all days it worked, the paid days and the amount. */
  charge(v, s, from) {
    const next = addMonths(from, 1), of = daysFrom(from, next), start = Math.max(s.from, from), stop = Math.min(s.to || Infinity, next), days = daysFrom(start, stop), paid = daysFrom(Math.max(start, Plans.payFrom(v)), stop);
    return days ? { start, stop, days, paid, of, amount: round2(s.price * paid / of) } : null;
  },
  /** Everything a venue pays for a month: subscription, home page places and messages. */
  lines(v, key) {
    const from = keyStart(key), to = addMonths(from, 1);
    return [
      ...v.subs.map(s => ({ s, c: this.charge(v, s, from) })).filter(x => x.c).sort((a, b) => a.s.from - b.s.from).map(({ s, c }) => ({ k: s.kind, ref: s.ref, price: s.price, ...c })),
      ...state.promoRequests.filter(r => r.venueId === v.id && r.status === 'approved' && r.at >= from && r.at < to && r.price > 0 && !r.invoiceId).sort((a, b) => a.at - b.at).map(r => ({ k: 'ad', ref: r.id, kind: r.kind, days: r.days, count: r.count, at: r.at, amount: r.price })),
    ];
  },
  totals(lines, rate = this.rate()) { const net = sum(lines, x => x.amount), vat = round2(net * rate / 100); return { net, rate, vat, total: round2(net + vat) }; },
  /** This month until its last day, if nothing changes. */
  month(v, key = monthKey(Date.now())) { return this.totals(this.lines(v, key)); },

  get: id => byId(state.invoices, id),
  of: v => state.invoices.filter(i => i.venueId === v.id).sort((a, b) => b.month.localeCompare(a.month)),
  find: (v, key) => state.invoices.find(i => i.venueId === v.id && i.month === key),
  status: i => i.status === 'sent' && i.due < startOfDay() ? 'overdue' : i.status,
  sum(i) { return this.totals(i.lines, i.status === 'draft' ? this.rate() : i.rate); },
  owed(v) { return sum(this.of(v).filter(i => i.status === 'sent'), i => this.sum(i).total); },
  late(v) { return this.of(v).some(i => this.status(i) === 'overdue'); },
  /** Venues with something to pay for a finished month and no invoice yet. */
  waiting(key) { return keyStart(key) >= monthStart() ? [] : state.venues.filter(v => !['pending', 'rejected'].includes(v.status) && !this.find(v, key) && this.month(v, key).net > 0); },
  prepare(key) { const list = this.waiting(key); for (const v of list) { const i = { id: newId('f') + v.id.slice(0, 3), no: '', venueId: v.id, month: key, lines: this.lines(v, key), status: 'draft', at: Date.now() }; state.invoices.push(i); for (const x of i.lines) if (x.k === 'ad') byId(state.promoRequests, x.ref).invoiceId = i.id; } return list.length; },
  /** Freezes the rate, the number and both companies. */
  send(i, at = Date.now()) { const year = new Date(at).getFullYear(), v = Venues.get(i.venueId); state.invoiceNo[year] = (state.invoiceNo[year] || 0) + 1; Object.assign(i, { status: 'sent', no: `${String(state.invoiceNo[year]).padStart(3, '0')}/${year}`, sentAt: at, due: addDays(startOfDay(at), state.settings.dueDays), rate: this.rate(), seller: { ...state.settings.company }, buyer: this.buyer(v) }); },
  pay(i, at = Date.now()) { Object.assign(i, { status: 'paid', paidAt: at }); },
  remove(i) { state.promoRequests.forEach(r => { if (r.invoiceId === i.id) delete r.invoiceId; }); state.invoices = state.invoices.filter(x => x !== i); },
  buyer: v => ({ name: v.crm.company || v.name, address: v.crm.address || `${v.address}, ${Venues.cityName(v)}`, jib: v.crm.jib, vatNo: v.crm.vatNo, email: v.crm.email }),
};

/* ---------------- Visit counters: only numbers per day, no data about people ----------------
   n = menu opened, q = opened from a QR code at a table, g = went to Google, r = review page opened, v + c with a letter from AD_KEY = views and clicks of a paid place */
const Track = {
  add(v, key, at = Date.now(), n = 1) { const day = (state.visits[v.id] ||= {})[isoDay(at)] ||= {}; day[key] = (day[key] || 0) + n; },
  sum(v, from, to, key) { let n = 0; const a = isoDay(from), b = isoDay(to); for (const [day, x] of Object.entries(state.visits[v.id] || {})) if (day >= a && day < b) n += x[key] || 0; return n; },
};

/* ---------------- History and use of each venue (CRM) ---------------- */
const NOTE_KINDS = ['call', 'email', 'visit', 'note'], NOTE_ICON = { call: 'phone', email: 'send', visit: 'store', note: 'edit' };
const newCrm = (d = {}) => ({ person: '', email: '', company: '', address: '', jib: '', vatNo: '', notes: [], remind: null, ...d });
const Crm = {
  log(v, what, text, at = Date.now()) { state.log.push({ id: newId('l'), venueId: v.id, at, what, text, by: Route.role === 'business' ? 'venue' : 'admin' }); },
  /** Everything that happened with a venue, the newest first. */
  of(v) {
    const out = [{ at: v.joined, ic: 'store', tone: 'green', title: t('hist2.joined'), text: '' }], add = (at, ic, tone, title, text = '', note = null) => out.push({ at, ic, tone, title, text, note });
    for (const s of v.subs) { add(s.from, 'tags', 'green', t('hist2.start', { n: Subs.name(s.kind, s.ref) }), `${km(s.price)} / ${t('common.month')}`); if (s.to) add(s.to, 'tags', '', t(s.to > Date.now() ? 'hist2.ends' : 'hist2.ended', { n: Subs.name(s.kind, s.ref) })); }
    for (const x of state.log) if (x.venueId === v.id && x.what !== 'plan') add(x.at, 'modules', '', t(x.what === 'on' ? 'hist2.on' : 'hist2.off', { n: t(MODULES.find(m => m.id === x.text)?.label || x.text) }), t('hist2.by.' + x.by));
    for (const r of state.promoRequests) if (r.venueId === v.id && r.status !== 'pending') add(r.answeredAt || r.at, AD_ICON[r.kind], r.status === 'approved' ? 'amber' : 'red', `${t('mkt.kind.' + r.kind)}: ${Marketing.what(r)}`, r.status === 'approved' ? km(r.price) : t('promo.rejected'));
    for (const i of this.invoices(v)) { const total = km(Billing.sum(i).total); add(i.sentAt, 'receipt', 'blue', t('hist2.sent', { n: i.no }), total); if (i.paidAt) add(i.paidAt, 'check', 'green', t('hist2.paid', { n: i.no }), total); }
    for (const m of Messages.of(v)) add(m.at, 'send', 'blue', t('hist2.message', { n: plural(m.to.length, 'customers') }), L(m, 'title'));
    for (const n of v.crm.notes) add(n.at, NOTE_ICON[n.kind], 'amber', t('crm.kind.' + n.kind), n.text, n.id);
    return out.sort((a, b) => b.at - a.at);
  },
  invoices: v => Billing.of(v).filter(i => i.sentAt),
  /** The last time the venue did something: an order, a message or a change. */
  last(v) { const o = state.orders.findLast(x => x.venueId === v.id)?.createdAt || 0, x = state.log.findLast(y => y.venueId === v.id && y.by === 'venue')?.at || 0, m = Messages.of(v)[0]?.at || 0; return Math.max(o, x, m); },

  /** How much each service was used between two dates: [service, count, unit text, last use]. */
  use(v, from, to) {
    const inside = at => at >= from && at < to, orders = state.orders.filter(o => o.venueId === v.id), now = orders.filter(o => inside(o.createdAt)), count = (id, list, at = x => x.at) => [id, list.length, list.length ? Math.max(...list.map(at)) : 0], made = x => x.createdAt, days = Object.keys(state.visits[v.id] || {}).filter(d => d >= isoDay(from) && d < isoDay(to) && state.visits[v.id][d].n);
    return [
      ['menu', Track.sum(v, from, to, 'n'), days.length ? keyDay(days.sort().at(-1)) : 0], ['languages', v.langs.length, 0], count('orders', now.filter(o => o.type !== 'dinein'), made), count('tables', now.filter(o => o.type === 'dinein'), made),
      count('reservations', state.bookings.filter(b => b.venueId === v.id && inside(b.createdAt)), made), count('loyalty', state.cards.filter(c => c.venueId === v.id && c.lastAt && inside(c.lastAt)), c => c.lastAt), count('campaigns', now.filter(o => o.promo), made),
      ['reviews', Track.sum(v, from, to, 'g'), 0], ['messages', Messages.of(v).filter(m => inside(m.at)).length, Messages.of(v).find(m => inside(m.at))?.at || 0],
    ];
  },
};
const keyDay = key => new Date(key + 'T00:00').getTime();

/* ---------------- Requests from venues ---------------- */
const Asks = {
  waiting: v => state.planRequests.filter(r => r.status === 'pending' && (!v || r.venueId === v.id)),
  /** kind: 'package' = another package, 'on' = add one service, 'off' = stop one service, 'module' = switch on something that is already paid */
  add(v, kind, ref) { if (Asks.waiting(v).some(r => r.kind === kind && r.ref === ref)) return false; state.planRequests.push({ id: newId('z'), venueId: v.id, kind, ref, at: Date.now(), status: 'pending' }); return true; },
  text: r => r.kind === 'module' ? t('ask.module', { n: t(Modules.get(r.ref).label) }) : r.kind === 'package' ? Subs.name('package', r.ref) : t(r.kind === 'on' ? 'ask.on' : 'ask.off', { n: t('svc.' + r.ref) }),
  answer(r, ok) {
    Object.assign(r, { status: ok ? 'approved' : 'rejected', answeredAt: Date.now() }); if (!ok) return;
    const v = Venues.get(r.venueId), x = Subs.extras(v); if (r.kind === 'module') { if (Modules.paid(v, r.ref)) { Modules.set(v, r.ref, true); Crm.log(v, 'on', r.ref); } return; } Subs.update(v, r.kind === 'package' ? r.ref : Subs.package(v), r.kind === 'on' ? [...x, r.ref] : r.kind === 'off' ? x.filter(id => id !== r.ref) : x);
  },
};
