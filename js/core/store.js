'use strict';
/* Storage. All roles and all open tabs share one state object in localStorage.
   To move to a real backend, replace load/save/pull with API calls. */

const Store = {
  key: 'klopa-demo-v1', revKey: 'klopa-demo-rev', rev: null,

  load() {
    try { state = JSON.parse(localStorage.getItem(this.key)); this.rev = localStorage.getItem(this.revKey); } catch { state = null; }
    if (!state || state.version !== 1) { this.reset(); return; }
    if (this.freshen()) this.save();
  },
  save() {
    this.rev = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    try { localStorage.setItem(this.key, JSON.stringify(state)); localStorage.setItem(this.revKey, this.rev); }
    catch { UI.toast(t('store.full')); }
  },
  reset() { const lang = state?.lang; state = buildSeed(); if (lang) state.lang = lang; this.save(); },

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
      for (const o of state.orders) { o.createdAt = shift(o.createdAt); o.scheduled = shift(o.scheduled); o.history.forEach(h => { h.at = shift(h.at); }); }
      for (const list of [state.reviews, state.complaints, state.promoRequests]) list.forEach(x => { x.at = shift(x.at); });
      state.venues.forEach(v => { v.featuredUntil = shift(v.featuredUntil); });
      state.closings = Object.fromEntries(Object.entries(state.closings).map(([k, c]) => { const [venueId, day] = k.split('|'); return [venueId + '|' + isoDay(shift(new Date(day + 'T12:00').getTime())), c]; }));
      state.seededOn = today; changed = true;
    }
    const now = Date.now(), live = state.orders.filter(o => STATUS[o.status].live && !o.scheduled);
    if (live.some(o => now - o.createdAt > 90 * MIN || o.createdAt > now)) {
      const age = { new: 3, accepted: 9, preparing: 16, ready: 27, delivering: 38 };
      live.forEach((o, i) => { const by = now - (age[o.status] + i % 4) * MIN - o.createdAt; o.createdAt += by; o.history.forEach(h => { h.at = Math.min(now, h.at + by); }); });
      changed = true;
    }
    // A finished order can never lie in the future.
    for (const o of state.orders) if (o.createdAt > now) { const by = o.createdAt - startOfDay(now); o.createdAt -= by; o.history.forEach(h => { h.at -= by; }); changed = true; }
    state.orders.sort((a, b) => a.createdAt - b.createdAt);
    return changed;
  },
};
