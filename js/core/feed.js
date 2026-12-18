'use strict';
/* Notifications: the bell, the timeline and messages from venues to their customers. Also the account picture in the header.
   The timeline is read from orders, reviews and other records, so nothing is stored twice. Only "last seen" is saved. */

/* ---------------- Messages from a venue to its customers. The venue buys them by number and sends them when it wants. ---------------- */
const AUDIENCES = ['all', 'regular', 'away'];
const Messages = {
  /** Who would get a message. Only customers who allowed offers and did not mute this venue. */
  audience(v, kind, { customers, orders } = state, now = Date.now()) {
    const last = {}, recent = {};
    for (const o of orders) if (o.venueId === v.id && o.customerId && o.status === 'completed' && o.createdAt <= now) { last[o.customerId] = Math.max(last[o.customerId] || 0, o.createdAt); if (o.createdAt > now - 30 * DAY) recent[o.customerId] = (recent[o.customerId] || 0) + 1; }
    return customers.filter(c => c.offers && !c.blocked && Town.fits(c, v) && !c.muted.includes(v.id) && (kind === 'regular' ? recent[c.id] >= 3 : kind === 'away' ? last[c.id] && last[c.id] < now - 21 * DAY : last[c.id] || c.favorites.includes(v.id)));
  },
  of: v => state.messages.filter(m => m.venueId === v.id).sort((a, b) => b.at - a.at),
  left: v => v.status === 'active' && !v.adsBlocked ? v.messagesLeft : 0,
  /** How many of the people who got it ordered from the venue in the next 3 days. */
  ordered: m => new Set(state.orders.filter(o => o.venueId === m.venueId && m.to.includes(o.customerId) && o.createdAt > m.at && o.createdAt < m.at + 3 * DAY).map(o => o.customerId)).size,
  /** Did this order follow from the message? A receiver who ordered in the next 3 days. */
  led: (m, o) => o.venueId === m.venueId && m.to.includes(o.customerId) && o.createdAt > m.at && o.createdAt < m.at + 3 * DAY && !['rejected', 'cancelled'].includes(o.status),
  sales: m => sum(state.orders.filter(o => Messages.led(m, o) && o.status === 'completed'), o => o.total),
  send(v, data) { const m = { id: newId('m'), venueId: v.id, at: Date.now(), ...data, to: this.audience(v, data.who).map(c => c.id), read: [] }; state.messages.push(m); v.messagesLeft--; return m; },
};

/* ---------------- Timeline ---------------- */
const FEED_CATS = { customer: ['orders', 'offers'], business: ['orders', 'guests', 'messages'], admin: ['venues', 'guests', 'messages'] };
const Feed = {
  filter: '', size: 30, from: null, last: null, // from = what was already seen when the page was opened

  key: () => Route.role === 'customer' ? state.customerId || 'guest' : Route.role === 'business' ? 'b:' + myVenue().id : 'admin',
  seen() { return state.seen[this.key()] ?? state.feedFrom; },
  unread() { const seen = this.seen(); return this.list().filter(n => n.at > seen).length; },
  list() { const now = Date.now(); return this[Route.role](now - (Route.role === 'customer' ? 30 : 14) * DAY).filter(n => n.at <= now).sort((a, b) => b.at - a.at); },

  customer(from) {
    const out = [], me = Customers.me();
    for (const o of Customers.mine()) if (o.history.at(-1).at > from) {
      const name = Venues.get(o.venueId)?.name || '', quick = !o.history.some(h => h.s === 'accepted');
      const v = Venues.get(o.venueId), end = o.status === 'completed' ? o.history.at(-1).at + 60 * MIN : 0; if (end && v?.google.remind && v.google.link && Modules.on(v, 'google')) out.push({ id: o.id + 'g', at: end, cat: 'orders', ic: 'star', tone: 'amber', title: t('feed.rate', { n: name }), text: t('feed.rateText'), href: `#customer/rate/${o.venueId}` });
      for (const h of o.history) {
        const s = h.s === 'preparing' && quick ? 'accepted' : h.s; if (!['accepted', 'ready', 'delivering', 'completed', 'rejected', 'noshow'].includes(s) || s === 'ready' && o.type === 'delivery') continue;
        out.push({ id: o.id + s, at: h.at, cat: 'orders', ic: { rejected: 'x', noshow: 'x', completed: 'check', delivering: 'bike', ready: 'bag' }[s] || 'receipt', tone: s === 'rejected' || s === 'noshow' ? 'red' : 'green', title: s === 'completed' ? t('feed.done.' + o.type) : t('track.now.' + s + (s === 'ready' && o.type === 'dinein' ? 'Table' : '')), text: `${name}, ${o.id}${s === 'rejected' && o.reason ? `. ${Orders.reason(o)}` : ''}`, href: `#customer/order/${o.id}` });
      }
    }
    if (!me.id) return out;
    for (const m of state.messages) if (!m.hidden && m.to.includes(me.id)) { const v = Venues.get(m.venueId); if (v?.status === 'active') out.push({ id: m.id, at: m.at, cat: 'offers', venue: v, code: m.code, title: L(m, 'title'), text: L(m, 'text'), href: `#customer/venue/${v.id}`, message: m }); }
    for (const a of state.alerts) if (a.to.includes(me.id)) { const v = Venues.get(a.venueId), text = v?.status === 'active' && !me.muted.includes(v.id) && Alerts.text(v, a); if (text) out.push({ id: a.id, at: a.at, cat: 'offers', venue: v, title: t('alert.' + a.kind), text, href: `#customer/venue/${v.id}` }); }
    for (const c of state.cards) { const v = Venues.get(c.venueId); if (c.customerId === me.id && c.status === 'active' && v?.loyalty.active && c.stamps >= v.loyalty.goal) out.push({ id: 'card' + v.id, at: c.lastAt, cat: 'offers', ic: 'gift', tone: 'amber', title: t('feed.cardFull'), text: `${v.name}: ${Loyalty.rewardText(v)}`, href: `#customer/venue/${v.id}` }); }
    for (const b of Bookings.mine()) {
      const text = `${Venues.get(b.venueId)?.name}: ${fmtWhen(b.at)}, ${plural(b.guests, 'guests')}${b.reason ? `. ${t('book.reason.' + b.reason)}` : ''}`, add = (id, at, key, ic, tone) => out.push({ id: b.id + id, at, cat: 'orders', ic, tone, title: t(key), text, href: '#customer/orders' });
      if (b.status === 'confirmed' && b.answeredAt) add('y', b.answeredAt, 'feed.bookYes', 'calendar', 'green'); else if (['declined', 'cancelled'].includes(b.status) && b.by === 'venue') add('n', b.answeredAt, 'feed.bookNo', 'x', 'red');
      if (b.status === 'confirmed' && b.at - 120 * MIN > b.createdAt) add('r', b.at - 120 * MIN, 'feed.bookSoon', 'clock', 'amber');
    }
    for (const r of state.reviews) if (r.customerId === me.id && r.repliedAt) out.push({ id: r.id, at: r.repliedAt, cat: 'orders', ic: 'star', tone: 'amber', title: t('feed.reply', { n: Venues.get(r.venueId)?.name }), text: r.reply, href: `#customer/venue/${r.venueId}` });
    for (const c of state.complaints) if (c.customerId === me.id && c.answeredAt) out.push({ id: c.id, at: c.answeredAt, cat: 'orders', ic: 'flag', tone: 'blue', title: t('feed.complaintDone'), text: c.resolution, href: `#customer/order/${c.orderId}` });
    return out;
  },
  business(from) {
    const v = myVenue(), out = [];
    for (const o of Orders.of(v.id)) if (o.createdAt > from) {
      const open = { act: 'orderDetail', ref: o.id }, text = `${o.id}, ${Orders.who(o)}, ${km(o.total)}`;
      if (o.source !== 'staff') out.push({ id: o.id, at: o.createdAt, cat: 'orders', ic: CHANNEL_ICON[o.type], tone: 'green', title: o.type === 'dinein' ? t('feed.orderTable', { n: o.table }) : t('feed.order.' + o.type), text, ...open });
      const off = o.history.find(h => h.s === 'cancelled'); if (off) out.push({ id: o.id + 'x', at: off.at, cat: 'orders', ic: 'x', tone: 'red', title: t('feed.cancelled'), text, ...open });
    }
    for (const c of Tables.calls(v)) out.push({ id: c.id, at: c.at, cat: 'guests', ic: 'bell', tone: 'red', title: t('table.alert.' + c.kind, { n: Tables.get(v, c.tableId)?.name }), text: c.items?.length ? c.items.map(item=>item.qty+' × '+L(item)).join(', ') : t('feed.callText'), href: '#business/orders' });
    for (const b of Bookings.of(v)) {
      const text = `${b.name}, ${fmtWhen(b.at)}, ${plural(b.guests, 'guests')}`;
      if (b.source === 'app' && b.createdAt > from) out.push({ id: b.id, at: b.createdAt, cat: 'guests', ic: 'calendar', tone: 'green', title: t('feed.book'), text, href: '#business/reservations' });
      if (b.status === 'cancelled' && b.by === 'guest' && b.answeredAt > from) out.push({ id: b.id + 'x', at: b.answeredAt, cat: 'guests', ic: 'x', tone: 'red', title: t('feed.bookOff'), text, href: '#business/reservations' });
    }
    for (const r of state.reviews) if (r.venueId === v.id && r.at > from) out.push({ id: r.id, at: r.at, cat: 'guests', ic: 'star', tone: r.stars < 4 ? 'red' : 'amber', title: t('feed.review', { n: r.stars }), text: `${r.name}${r.text ? `: ${r.text}` : ''}`, href: '#business/reviews' });
    for (const x of state.feedback) if (x.venueId === v.id && x.at > from) out.push({ id: x.id, at: x.at, cat: 'guests', ic: 'edit', tone: 'amber', title: t('feed.feedback'), text: x.text, href: '#business/google' });
    for (const a of Loyalty.alerts(v)) if (a.at > from) out.push({ id: a.id, at: a.at, cat: 'guests', ic: 'flag', tone: 'red', title: t('feed.loyalty'), text: t('loy.alert.' + a.kind, { w: Staff.name(v, a.by), n: a.n }), href: '#business/loyalty' });
    for (const i of Crm.invoices(v)) if (i.sentAt > from) out.push({ id: i.id, at: i.sentAt, cat: 'messages', ic: 'receipt', tone: 'blue', title: t('feed.invoice', { n: i.no }), text: `${monthName(i.month)}, ${km(Billing.sum(i).total)}`, href: `#business/invoice/${i.id}` });
    for (const r of state.planRequests) if (r.venueId === v.id && r.answeredAt > from) out.push({ id: r.id, at: r.answeredAt, cat: 'messages', ic: 'tags', tone: r.status === 'approved' ? 'green' : 'red', title: t('feed.ask.' + r.status), text: Asks.text(r), href: '#business/billing' });
    for (const c of state.complaints) if (c.venueId === v.id && c.at > from) out.push({ id: c.id, at: c.at, cat: 'guests', ic: 'flag', tone: 'red', title: t('feed.complaint'), text: `${c.orderId}. ${c.text}`, act: 'orderDetail', ref: c.orderId });
    for (const r of state.promoRequests) if (r.venueId === v.id && r.kind !== 'messages' && r.answeredAt > from) out.push({ id: r.id, at: r.answeredAt, cat: 'messages', ic: 'megaphone', tone: r.status === 'approved' ? 'green' : 'red', title: t('feed.promo.' + r.status), text: `${t('mkt.kind.' + r.kind)}: ${Marketing.what(r)}${r.reason ? `. ${r.reason}` : ''}`, href: '#business/marketing' });
    for (const a of state.alerts) if (a.venueId === v.id && a.at > from) out.push({ id: a.id, at: a.at, cat: 'messages', ic: 'heart', tone: 'green', title: t('feed.alert'), text: `${t('alert.' + a.kind)}: ${plural(a.to.length, 'customers')}`, href: '#business/marketing' });
    for (const x of state.abuse) if (x.venueId === v.id && x.answeredAt > from && x.status !== 'ignored') out.push({ id: x.id, at: x.answeredAt, cat: 'messages', ic: 'flag', tone: 'red', title: t('feed.abuse.' + x.status), text: `${t('guard.kind.' + x.kind)}: „${x.text}“`, href: '#business/marketing' });
    for (const m of Messages.of(v)) if (m.at > from) out.push({ id: m.id, at: m.at, cat: 'messages', ic: 'send', tone: 'blue', title: t('feed.sent', { n: plural(m.to.length, 'customers') }), text: L(m, 'title'), href: '#business/messages' });
    return out;
  },
  admin(from) {
    const out = [], name = id => Venues.get(id)?.name || '';
    for (const v of state.venues) if (v.joined > from) out.push({ id: v.id, at: v.joined, cat: 'venues', ic: 'store', tone: 'green', title: t('adm.newVenue'), text: `${v.name}, ${Venues.cityName(v)}`, href: `#admin/venue/${v.id}` });
    for (const r of state.planRequests) if (r.at > from) out.push({ id: r.id, at: r.at, cat: 'venues', ic: 'tags', tone: 'amber', title: t('feed.planAsk'), text: `${name(r.venueId)}: ${Asks.text(r)}`, href: `#admin/venue/${encodeURIComponent(r.venueId + '~package')}` });
    for (const v of state.venues) if (v.crm.remind?.at > from && v.crm.remind.at < Date.now()) out.push({ id: v.id + 'rem', at: v.crm.remind.at, cat: 'venues', ic: 'bell', tone: 'amber', title: t('feed.remind', { n: v.name }), text: v.crm.remind.text, href: `#admin/venue/${encodeURIComponent(v.id + '~crm')}` });
    for (const r of state.promoRequests) if (r.at > from && r.status === 'pending') out.push({ id: r.id, at: r.at, cat: 'venues', ic: 'megaphone', tone: 'amber', title: t('adm.promoAsk'), text: `${name(r.venueId)}, ${t('mkt.kind.' + r.kind)}, ${km(r.price)}`, href: '#admin/marketing' });
    for (const r of state.promoRequests) if (r.at > from && r.kind === 'messages') out.push({ id: r.id, at: r.at, cat: 'messages', ic: 'cash', tone: 'green', title: t('feed.bought'), text: `${name(r.venueId)}, ${Marketing.what(r)}, ${km(r.price)}`, href: '#admin/marketing' });
    for (const x of state.abuse) if (x.at > from) out.push({ id: x.id, at: x.at, cat: 'venues', ic: 'flag', tone: 'red', title: t('feed.abuse'), text: `${name(x.venueId)}, ${t('guard.kind.' + x.kind)}: „${x.text}“`, href: '#admin/marketing' });
    for (const c of state.complaints) if (c.at > from) out.push({ id: c.id, at: c.at, cat: 'guests', ic: 'flag', tone: 'red', title: t('feed.complaint'), text: `${name(c.venueId)}, ${c.orderId}. ${c.text}`, href: '#admin/complaints' });
    for (const r of state.reviews) if (r.at > from && r.stars < 3) out.push({ id: r.id, at: r.at, cat: 'guests', ic: 'star', tone: 'red', title: t('feed.review', { n: r.stars }), text: `${name(r.venueId)}. ${r.text}`, href: '#admin/venues' });
    for (const c of state.customers) if (c.joined > from) out.push({ id: c.id, at: c.joined, cat: 'guests', ic: 'user', tone: 'green', title: t('feed.newCustomer'), text: c.name, href: '#admin/customers' });
    for (const m of state.messages) if (m.at > from) out.push({ id: m.id, at: m.at, cat: 'messages', ic: 'send', tone: 'blue', title: t('feed.sentBy', { n: name(m.venueId) }), text: `${L(m, 'title')} (${plural(m.to.length, 'customers')})`, href: '#admin/marketing' });
    return out;
  },

  /** The bell in the header. Leaving the page also ends the "new" marks. */
  bell() {
    const here = Route.page === 'notifications'; if (!here) Object.assign(this, { from: null, filter: '', size: 30 });
    const n = here ? 0 : this.unread(), label = n ? t('feed.bellNew', { n }) : t('feed.title');
    return `<a class="icon-btn bell ${here ? 'active' : ''}" href="#${Route.role}/notifications" aria-label="${label}" title="${label}" ${here ? 'aria-current="page"' : ''}>${icon('bell')}${UI.count(n)}</a>`;
  },
  /** Shows a short line when something arrives from another window. Venues have their own sound alert. */
  announce() {
    const key = this.key(), top = this.list()[0]; if (this.last?.key === key && top?.at > this.last.at) UI.toast(`${top.title}. ${top.text}`, true);
    this.last = { key, at: top?.at || 0 };
  },

  row(n) {
    const main = `<span class="feed-ic ${n.tone || ''}">${n.venue ? UI.venueLogo(n.venue) : icon(n.ic)}</span><span class="grow"><strong>${esc(n.title)}</strong>${n.at > this.from ? ` ${UI.pill(t('feed.new'), 'accent')}` : ''}<span class="feed-text">${n.venue ? `${esc(n.venue.name)}: ` : ''}${esc(n.text)}</span>${n.code ? `<span class="pill amber">${t('code.one')}: ${esc(n.code)}</span>` : ''}</span><time class="num">${fmtTime(n.at)}</time>`;
    const muted = n.venue && Customers.me().muted?.includes(n.venue.id);
    return `<li class="${n.at > this.from ? 'new' : ''}">${n.act ? `<button type="button" class="feed-main" data-act="${n.act}" data-id="${esc(n.ref)}">${main}</button>` : `<a class="feed-main" href="${n.href}">${main}</a>`}${n.venue ? `<button type="button" class="link feed-mute" data-act="venueMute" data-id="${n.venue.id}">${t(muted ? 'msg.unmute' : 'msg.mute')}</button>` : ''}</li>`;
  },
  page() {
    const key = this.key(); if (this.from === null || this.fromKey !== key) { this.from = this.seen(); this.fromKey = key; }
    const all = this.list(), me = Route.role === 'customer' ? state.customerId : null; let save = all[0]?.at > this.seen();
    if (me) for (const n of all) if (n.message && !n.message.read.includes(me)) { n.message.read.push(me); save = true; }
    if (save) { state.seen[key] = Date.now(); Store.save(); } // opening the page clears the badge
    const list = all.filter(n => !this.filter || n.cat === this.filter), shown = list.slice(0, this.size), days = [...new Set(shown.map(n => startOfDay(n.at)))];
    return `<div class="filter-bar">${UI.segment([['', t('feed.cat.all')], ...FEED_CATS[Route.role].map(c => [c, t(`feed.cat.${c === 'messages' && Route.role === 'business' ? 'own' : c}`)])], this.filter, 'feedFilter')}</div>${shown.length ? `<section class="panel feed">${days.map(d => `<h2>${fmtDay(d)}</h2><ul>${shown.filter(n => startOfDay(n.at) === d).map(n => this.row(n)).join('')}</ul>`).join('')}</section>${list.length > shown.length ? `<div style="text-align:center;margin-top:16px">${UI.btn(t('feed.more'), 'feedMore', { cls: 'light' })}</div>` : ''}` : UI.empty(t('feed.noneTitle'), t('feed.noneText'))}`;
  },
};
Actions.feedFilter = d => { Feed.filter = d.value; Feed.size = 30; render(); };
Actions.feedMore = () => { Feed.size += 30; render(); };
Actions.venueMute = d => { const me = Customers.me(), off = me.muted.includes(d.id); me.muted = off ? me.muted.filter(x => x !== d.id) : [...me.muted, d.id]; Store.save(); render(); UI.toast(t(off ? 'msg.unmuted' : 'msg.muted', { n: Venues.get(d.id).name })); };
Pages.customer.notifications = () => `<div class="page narrow"><h1 class="page-title">${t('feed.title')}</h1>${Feed.page()}</div>`;
Pages.business.notifications = () => workTitle(t('feed.title'), t('feed.sub.business')) + Feed.page();
Pages.admin.notifications = () => workTitle(t('feed.title'), t('feed.sub.admin')) + Feed.page();

/* ---------------- Account picture: initials or a photo, with a green dot while signed in ---------------- */
const AVATAR_COLORS = ['#7c1f4b', '#1f6673', '#35603d', '#6a4c8c', '#8a4b12', '#2f5279'];
const avatar = (c, cls = '') => `<span class="avatar ${cls}" style="background:${AVATAR_COLORS[[...(c.id || c.name)].reduce((s, x) => s + x.charCodeAt(0), 0) % AVATAR_COLORS.length]}" aria-hidden="true">${c.photo ? `<img src="${esc(c.photo)}" alt="">` : esc(c.name.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase())}</span>`;
/** Picture in the header that opens a small menu. A guest sees the sign-in button instead. */
function accountMenu() {
  const menu = (face, name, sub, links) => `<details class="account"><summary aria-label="${esc(t('account.menu', { n: name }))}" title="${esc(name)}">${face}</summary><div class="account-box"><div class="row">${face}<div><strong>${esc(name)}</strong><br><small>${sub}</small></div></div>${links}</div></details>`;
  const link = (href, ic, label) => `<a href="${href}">${icon(ic)}${t(label)}</a>`;
  if (Route.role === 'business') { const v = myVenue(); return menu(avatar({ name: v.owner }), v.owner, `${t('biz.owner')}, ${esc(v.name)}`, link('#business/settings', 'gear', 'biz.settings')); }
  if (Route.role === 'admin') return menu(avatar({ name: 'Klopa Admin' }), 'Klopa', t('adm.platform'), link('#admin/settings', 'gear', 'adm.settings'));
  const me = Customers.me(); if (Customers.isGuest()) return `<button type="button" class="btn small light sign-in" data-act="signInOpen">${icon('user')}${t('guest.signIn')}</button>`;
  return menu(avatar(me, 'on'), me.name, `<span class="signed">${t('account.on')}</span><br>${esc(me.email)}`, link('#customer/profile', 'user', 'nav.profile') + link('#customer/orders', 'receipt', 'nav.orders') + `<button type="button" data-act="googleOpen">${icon('users')}${t('account.other')}</button><button type="button" data-act="signOut">${icon('out')}${t('guest.signOut')}</button>`);
}
const closeAccount = keep => $$('details.account[open]').forEach(d => { if (!keep || !d.contains(keep)) d.open = false; });
document.addEventListener('click', e => closeAccount(e.target));
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAccount(); });
