'use strict';
/* Storage. All roles and all open tabs share one state object in localStorage.
   To move to a real backend, replace load/save/pull with API calls. */

const Store = {
  key: 'klopa-demo-v1', revKey: 'klopa-demo-rev', rev: null, first: false, // first = this browser has never opened the demo

  load() {
    try { state = JSON.parse(localStorage.getItem(this.key)); this.rev = localStorage.getItem(this.revKey); } catch { state = null; }
    if ([17,18].includes(state?.version)) { installExamples(state.version === 17); this.save(); }
    if (state?.version === 19) { installReservationTables(); this.save(); }
    if (!state || state.version !== 23) { this.first = !state; this.reset(); return; }
    if (this.freshen()) this.save(); Subs.sync();
  },
  save() {
    const rev = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    // Empty fields are skipped: browsers allow about 5 MB.
    try { localStorage.setItem(this.key, JSON.stringify(state, (key, value) => value === null && key && !/^\d+$/.test(key) ? undefined : value)); localStorage.setItem(this.revKey, rev); this.rev=rev; return true; }
    catch { UI.toast(t('store.full')); return false; }
  },
  reset() { const lang = state?.lang; state = buildSeed(); seedBusiness(); installExamples(true); if (lang) state.lang = lang; this.save(); },

  /** Takes over changes made in another tab. Returns true when something changed. */
  pull() {
    let rev; try { rev = localStorage.getItem(this.revKey); } catch { return false; }
    if (!rev || rev === this.rev) return false;
    try { const next = JSON.parse(localStorage.getItem(this.key)); if (!next) return false; state = next; this.rev = rev; return true; } catch { return false; }
  },

  /** Keeps the demo current: moves dates forward when it is opened on a later day,
      and re-times live orders that were left open for hours. */
  freshen() {
    let changed = false;
    const today = startOfDay(), days = Math.round((today - state.seededOn) / DAY);
    if (days > 0) {
      const shift = ts => ts ? addDays(ts, days) : ts;
      for (const o of state.orders) { o.createdAt = shift(o.createdAt); o.scheduled = shift(o.scheduled); o.paidAt = shift(o.paidAt); o.history.forEach(h => { h.at = shift(h.at); }); o.notes?.forEach(n => { n.at = shift(n.at); }); }
      for (const list of [state.reviews, state.complaints, state.promoRequests, state.calls, state.messages, state.alerts, state.abuse]) list.forEach(x => { x.at = shift(x.at); });
      state.reviews.forEach(r => { r.repliedAt = shift(r.repliedAt); }); for (const x of [...state.complaints, ...state.promoRequests, ...state.abuse]) x.answeredAt = shift(x.answeredAt);
      for (const r of state.promoRequests) for (const k of ['from', 'to', 'pausedAt', 'stopped', 'want']) if (r[k]) r[k] = shift(r[k]);
      for (const b of state.bookings) { b.at = shift(b.at); b.createdAt = shift(b.createdAt); b.answeredAt = shift(b.answeredAt); if (b.seatedAt) b.seatedAt=shift(b.seatedAt); if (b.completedAt) b.completedAt=shift(b.completedAt); }
      state.feedFrom = shift(state.feedFrom); for (const k in state.seen) state.seen[k] = shift(state.seen[k]);
      for (const x of state.customers) x.joined = shift(x.joined);
      for (const x of state.feedback) x.at = shift(x.at);
      for (const id in state.visits) state.visits[id] = Object.fromEntries(Object.entries(state.visits[id]).map(([day, x]) => [isoDay(shift(new Date(day + 'T12:00').getTime())), x]));
      // Subscriptions, invoices and notes keep their real dates, because money belongs to a calendar month.
      state.cards.forEach(c => { c.lastAt = shift(c.lastAt); c.joined = shift(c.joined); }); state.cardLog.forEach(e => { e.at = shift(e.at); if (e.was > 0) e.was = shift(e.was); });
      state.venues.forEach(v => { v.items.forEach(i => { i.raisedAt = shift(i.raisedAt); }); v.promos.forEach(p => { p.until = shift(p.until); }); });
      state.closings = Object.fromEntries(Object.entries(state.closings).map(([k, c]) => { const [venueId, day] = k.split('|'); return [venueId + '|' + isoDay(shift(new Date(day + 'T12:00').getTime())), c]; }));
      state.seededOn = today; changed = true;
    }
    const now = Date.now(), live = state.orders.filter(o => (STATUS[o.status].live || Orders.isUnpaid(o)) && !o.scheduled);
    if (live.some(o => now - o.createdAt > 90 * MIN || o.createdAt > now)) {
      const age = { new: 3, accepted: 9, preparing: 16, ready: 27, delivering: 38, completed: 48 };
      live.forEach((o, i) => { const by = now - (age[o.status] + i % 4) * MIN - o.createdAt; o.createdAt += by; o.history.forEach(h => { h.at = Math.min(now, h.at + by); }); });
      state.calls.forEach(c => { c.at = now - 2 * MIN; });
      changed = true;
    }
    // A finished order can never lie in the future.
    for (const o of state.orders) if (o.createdAt > now) { const by = o.createdAt - startOfDay(now); o.createdAt -= by; if (o.paidAt) o.paidAt -= by; o.history.forEach(h => { h.at -= by; }); changed = true; }
    state.orders.sort((a, b) => a.createdAt - b.createdAt);
    return changed;
  },
};
