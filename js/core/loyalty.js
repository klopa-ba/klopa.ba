'use strict';
/* Loyalty cards, workers with a PIN and the activity log. No HTML here.
   Rules against abuse: every card has its own number, the guest's phone shows a code that changes every minute, one bill gives one stamp,
   a worker has a daily limit and signs with a PIN, and everything (also what was refused) is written in a log that nobody can delete. */

/* ---------------- Workers ----------------
   v.staff = [{id, name, phone, role: 'owner' | 'waiter', pin, gone}]. A removed worker stays in the list as `gone`, so the log keeps the name. */
const STAFF_ROLES = ['waiter', 'owner'], PIN_TRIES = 5, PIN_LOCK = 2; // minutes
const newStaff = (name, phone) => [{ id: newId('u'), name, phone, role: 'owner', pin: '1111' }];
const Staff = {
  of: v => v.staff.filter(s => !s.gone),
  name: (v, id) => ({ auto: t('staff.auto'), guest: t('staff.guest'), klopa: 'Klopa' }[id] || v.staff.find(s => s.id === id)?.name || '–'),
  /** Who is doing this? In the venue the PIN says it; Admin signs as Klopa. Returns {who} or {error}. */
  check(v, pin, owner = false) {
    if (Route.role === 'admin') return { who: { id: 'klopa', role: 'owner', phone: '' } };
    const lock = v.pinLock ||= { n: 0, until: 0 }, text = String(pin || '').trim(); if (!text) return { error: t('pin.need') };
    if (lock.until > Date.now()) return { error: t('pin.locked', { n: PIN_LOCK }) };
    const who = Staff.of(v).find(s => s.pin === text);
    if (!who) { if (++lock.n >= PIN_TRIES) { Object.assign(lock, { n: 0, until: Date.now() + PIN_LOCK * MIN }); Loyalty.log(v, null, 'pin', 'auto'); } Store.save(); return { error: t('pin.bad') }; }
    lock.n = 0; return owner && who.role !== 'owner' ? { error: t('pin.owner') } : { who };
  },
};

/* ---------------- Cards ----------------
   state.cards = [{id, no, secret, venueId, customerId, name, phone, status: 'active' | 'blocked' | 'removed', stamps, visits, redeemed, saved, lastAt, joined, old}]
   `id` never changes. `no` is the number on the card; it changes when a lost card is replaced. A printed card has no customerId. */
const Loyalty = {
  /* ---- Number and code ---- */
  luhn: digits => (10 - [...digits].reverse().reduce((s, d, i) => { const n = i % 2 ? Number(d) : d * 2; return s + (n > 9 ? n - 9 : n); }, 0) % 10) % 10,
  /** Seven random digits and a check digit, so a typing mistake never finds another guest. */
  newNo(rnd = Math.random, cards = state.cards) { for (;;) { const n = String(1e6 + Math.floor(rnd() * 9e6)), no = n + this.luhn(n); if (!cards.some(c => c.no === no || c.old?.includes(no))) return no; } },
  show: no => no ? `KL-${no.slice(0, 4)}-${no.slice(4)}` : '–',
  /** Reads "KL-4821-7736" or "48217736"; '' when it cannot be a card number. */
  read(text) { const d = String(text || '').replace(/\D/g, ''); return d.length === 8 && this.luhn(d.slice(0, 7)) === Number(d[7]) ? d : ''; },
  /** The code on the guest's phone. It changes every minute; the one before still works. */
  code(c, at = Date.now()) { let h = 2166136261; for (const x of c.secret + Math.floor(at / MIN)) h = Math.imul(h ^ x.charCodeAt(0), 16777619); return String((h >>> 0) % 10000).padStart(4, '0'); },
  codeOk(c, text) { const x = String(text || '').trim(); return x === this.code(c) || x === this.code(c, Date.now() - MIN); },
  blank: (v, d) => ({ id: newId('k'), no: Loyalty.newNo(), secret: newId('x'), venueId: v.id, customerId: null, name: '', phone: '', status: 'active', stamps: 0, visits: 0, redeemed: 0, saved: 0, lastAt: null, joined: Date.now(), ...d }),

  /* ---- Reading ---- */
  /** True when the venue offers this service at all. */
  serves: (v, type) => type === 'dinein' ? v.dineIn : v.delivery || v.pickup,
  earns(v, type) { return Boolean(v.loyalty.active && this.serves(v, type) && worksFor(v.loyalty.earnIn, type)); },
  uses(v, type) { return Boolean(v.loyalty.active && this.serves(v, type) && worksFor(v.loyalty.useIn, type)); },
  /** The card is worth showing here: a stamp or the reward is possible. */
  shows(v, type) { return this.earns(v, type) || this.uses(v, type); },
  isOn(v) { return this.earns(v, 'dinein') || this.earns(v, 'delivery'); },
  of: v => state.cards.filter(c => c.venueId === v.id),
  get: id => byId(state.cards, id),
  card: (venueId, customerId) => customerId ? state.cards.find(c => c.venueId === venueId && c.customerId === customerId && c.status !== 'removed') : undefined,
  byNo: (v, no) => no ? state.cards.find(c => c.venueId === v.id && c.no === no && c.status !== 'removed') : undefined,
  owner: c => byId(state.customers, c.customerId) || c,
  stamps(v, customerId) { return this.card(v.id, customerId)?.stamps || 0; },
  isFull(v, customerId) { const c = this.card(v.id, customerId); return c?.status === 'active' && c.stamps >= v.loyalty.goal; },
  isReady(v, customerId, type) { return this.uses(v, type) && this.isFull(v, customerId); },

  /* ---- The log: [{id, n, venueId, card, no, at, what, by, left, d, bill, spent, value, why, late, undone}] ----
     n = running number in the venue, so a missing line would be noticed. `by` = worker, 'auto', 'guest' or 'klopa'. */
  log(v, c, what, by, x = {}) { const e = { id: newId('y'), n: v.logNo = (v.logNo || 0) + 1, venueId: v.id, card: c?.id || '', no: c?.no || '', at: Date.now(), what, by, ...(c ? { left: c.stamps } : {}), ...x }; state.cardLog.push(e); return e; },
  logOf: v => state.cardLog.filter(e => e.venueId === v.id),

  /* ---- Stamps from orders: nobody has to do anything ---- */
  /** Adds a stamp. At most one per day, and only above the minimum bill. */
  visit(v, customerId, spent, { bill = '' } = {}) {
    if (!v.loyalty.active || spent < v.loyalty.minSpend) return false;
    let c = this.card(v.id, customerId); if (c && (c.status !== 'active' || this.today(c))) return false;
    if (bill && this.billUsed(v, bill, ['manual', 'stamp'])) return false;
    if (!c) { state.cards.push(c = this.blank(v, { customerId })); this.log(v, c, 'new', 'auto'); }
    this.add(c); this.log(v, c, 'stamp', 'auto', { d: 1, bill, spent }); return true;
  },
  today: c => Boolean(c.lastAt) && startOfDay(c.lastAt) === startOfDay(),
  add(c) { c.stamps++; c.visits++; c.lastAt = Date.now(); },
  /** Did this bill already bring a stamp (or a reward) in the last 60 days? */
  billUsed(v, bill, kinds) { const same = x => fold(String(x)).replace(/[^a-z0-9]/g, ''), key = same(bill); return state.cardLog.some(e => e.venueId === v.id && e.bill && !e.undone && kinds.includes(e.what) && e.at > Date.now() - 60 * DAY && same(e.bill) === key); },

  /** Value of the reward on a bill; 0 when the free dish is not on it. Delivery is never part of the reward. */
  worth(v, total, items) {
    const r = v.loyalty; if (r.kind === 'percent') return round2(total * r.value / 100); if (r.kind === 'amount') return Math.min(total, r.value);
    const prices = items.filter(i => i.itemId === r.dishId).map(i => i.unit); return prices.length ? Math.min(total, Math.max(...prices)) : 0;
  },
  value(v, orders) { return this.worth(v, sum(orders, o => o.total), orders.flatMap(o => o.items)); },
  /** Takes the stamps for one reward off the card. */
  take(v, c, value, by, x = {}) { const n = v.loyalty.goal; c.stamps -= n; c.redeemed++; c.saved = round2(c.saved + value); this.log(v, c, 'reward', by, { d: -n, value, ...x }); return n; },
  /** At the table: lowers the bills when staff settle. */
  redeem(v, customerId, orders, by) {
    const value = this.value(v, orders); if (!this.isReady(v, customerId, 'dinein') || !value) return 0;
    let left = value; for (const o of orders) { const cut = Math.min(left, o.total); o.discount = round2((o.discount || 0) + cut); o.total = round2(o.total - cut); left = round2(left - cut); }
    this.take(v, this.card(v.id, customerId), value, by, { bill: orders[0].id }); return value;
  },
  /** Online: a delivered or picked-up order earns a stamp; a declined or cancelled one returns the reward that was used. */
  follow(o) {
    const v = Venues.get(o.venueId); if (!v || o.type === 'dinein' || !o.customerId) return;
    if (o.status === 'completed' && o.paidAt && !o.stamped && this.earns(v, o.type)) o.stamped = this.visit(v, o.customerId, round2(o.subtotal - (o.promoCut || 0)), { bill: o.id });
    if (['rejected', 'cancelled'].includes(o.status) && o.rewardStamps) { const c = this.card(v.id, o.customerId), n = o.rewardStamps; if (c) { c.stamps += n; c.redeemed--; c.saved = round2(c.saved - o.discount); this.log(v, c, 'back', 'auto', { d: n, bill: o.id }); } o.rewardStamps = 0; o.rewardBack = true; }
  },

  /* ---- By hand: each returns the key of an error, or '' ---- */
  /** A refused try is written down too, because that is what abuse looks like. */
  refuse(v, c, who, why, x = {}) { this.log(v, c, 'refused', who.id, { why, ...x }); Store.save(); return why; },
  isOwn: (who, c) => Boolean(who.phone) && digitsOf(who.phone) === digitsOf(Loyalty.owner(c).phone),
  /** Checks that are the same for a stamp and for a reward. `kinds` = log lines in which the same bill may not appear again. */
  guard(v, c, who, { bill, code }, kinds) {
    const r = v.loyalty, x = { bill };
    if (!r.active) return 'loy.off'; if (c.status !== 'active') return this.refuse(v, c, who, 'loy.no.blocked', x);
    if (this.isOwn(who, c)) return this.refuse(v, c, who, 'loy.no.own', x);
    if (r.needBill && bill.replace(/\W/g, '').length < 2) return 'loy.no.noBill';
    if (r.needCode && c.customerId && !this.codeOk(c, code)) return this.refuse(v, c, who, 'loy.no.code', x);
    if (bill && this.billUsed(v, bill, kinds)) return this.refuse(v, c, who, 'loy.no.bill', x);
    return '';
  },
  /** Stamps a worker added by hand today. */
  byHand: (v, who) => state.cardLog.filter(e => e.venueId === v.id && e.what === 'manual' && e.by === who.id && !e.undone && e.at >= startOfDay()).length,
  stampBy(v, c, who, { bill = '', spent = 0, code = '' }) {
    if (!(spent >= v.loyalty.minSpend)) return 'error.minSpend';
    const bad = this.guard(v, c, who, { bill, code }, ['manual', 'stamp']); if (bad) return bad;
    if (this.today(c)) return this.refuse(v, c, who, 'loy.no.today', { bill });
    if (who.role !== 'owner' && this.byHand(v, who) >= v.loyalty.dayLimit) return this.refuse(v, c, who, 'loy.no.limit', { bill });
    const was = c.lastAt; this.add(c); this.log(v, c, 'manual', who.id, { d: 1, bill, spent, was, ...(Venues.isOpen(v) ? {} : { late: true }) }); return '';
  },
  useBy(v, c, who, { bill = '', spent = 0, code = '' }) {
    const r = v.loyalty, dish = r.kind === 'dish' ? byId(v.items, r.dishId) : null; if (!worksFor(r.useIn, 'dinein')) return 'loy.no.place'; if (c.stamps < r.goal) return 'loy.no.stamps'; if (!(spent > 0)) return 'loy.no.spent';
    const bad = this.guard(v, c, who, { bill, code }, ['reward']); if (bad) return bad;
    this.take(v, c, dish ? Math.min(spent, dish.price) : this.worth(v, spent, []), who.id, { bill, spent, hand: true }); return '';
  },
  /** The owner corrects the number of stamps and says why. */
  fix(v, c, who, d, why) { c.stamps += d; if (d > 0) c.visits += d; this.log(v, c, d > 0 ? 'plus' : 'minus', who.id, { d, why }); },
  issue(v, who, { name, phone }) {
    const u = Customers.byPhone(phone); if (this.of(v).some(c => c.status !== 'removed' && digitsOf(this.owner(c).phone) === digitsOf(phone))) return { error: 'loy.no.has' };
    const c = this.blank(v, u ? { customerId: u.id } : { name, phone }); state.cards.push(c); this.log(v, c, 'new', who.id); return { c };
  },
  /** A lost or copied card: the guest keeps the stamps, the old number stops working. */
  swap(v, c, who) { const old = c.no; (c.old ||= []).push(old); c.no = this.newNo(); c.secret = newId('x'); this.log(v, c, 'swap', who.id, { was: this.show(old) }); },
  set(v, c, who, status, why) { c.status = status; this.log(v, c, { active: 'open', blocked: 'block', removed: 'remove' }[status], who.id, { why }); },
  /** Takes back one line of the log. The line stays, crossed out, and a new one says who did it. */
  canUndo: e => !e.undone && (e.what === 'manual' || e.what === 'reward' && Boolean(e.hand)),
  undo(v, e, who) {
    const c = this.get(e.card); if (!c || !this.canUndo(e)) return; e.undone = true;
    if (e.what === 'manual') { c.stamps = Math.max(0, c.stamps - 1); c.visits--; if (c.lastAt === e.at || startOfDay(c.lastAt || 0) === startOfDay(e.at)) c.lastAt = e.was || null; } else { c.stamps -= e.d; c.redeemed--; c.saved = round2(c.saved - e.value); }
    this.log(v, c, 'undo', who.id, { d: -e.d, ref: e.n });
  },

  /* ---- Things the owner should look at, from the last 14 days ---- */
  alerts(v) {
    const from = Date.now() - 14 * DAY, all = this.logOf(v), list = all.filter(e => e.at > from && !e.undone), out = [], goal = v.loyalty.goal;
    const add = (kind, e, n = 1) => out.push({ id: kind + e.id, kind, at: e.at, by: e.by, card: e.card, n }), groups = (what, key) => Object.values(list.filter(e => e.what === what && e.by !== 'klopa').reduce((s, e) => ((s[key(e)] ||= []).push(e), s), {}));
    for (const g of groups('manual', e => e.by + e.card)) if (g.length >= 3) add('same', g.at(-1), g.length);
    for (const g of groups('refused', e => e.by)) if (g.length >= 3) add('refused', g.at(-1), g.length);
    for (const e of list) {
      if (e.what === 'manual' && e.late) add('late', e); if (e.what === 'pin') add('pin', e); if (e.what === 'refused' && e.why === 'loy.no.own') add('own', e);
      if (e.what === 'reward' && !['auto', 'guest', 'klopa'].includes(e.by)) { const n = all.filter(x => x.card === e.card && x.at < e.at && !x.undone && ['stamp', 'manual'].includes(x.what)).slice(-goal).filter(x => x.what === 'manual' && x.by === e.by).length; if (n >= goal / 2) add('reward', e, n); }
    }
    return out.filter(a => !v.loyOk?.includes(a.id)).sort((a, b) => b.at - a.at);
  },

  rewardText(v) { const r = v.loyalty; return r.kind === 'percent' ? t('loy.rewardPercent', { n: num(r.value) }) : r.kind === 'amount' ? t('loy.rewardAmount', { n: km(r.value) }) : t('loy.rewardDish', { n: L(byId(v.items, r.dishId) || { name: '–' }) }); },
};
