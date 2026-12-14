'use strict';
/* Business: workspace frame (shared with Admin), dashboard and live order board. */

const myVenue = () => Venues.get(state.businessVenueId) || state.venues[0];
const myOrders = () => Orders.of(myVenue().id);

/* ---------------- Workspace frame for Business and Admin ---------------- */
function workspaceLayout(body) {
  const biz = Route.role === 'business', v = biz ? myVenue() : null;
  const nav = biz ? [
    ['home', 'grid', 'biz.dashboard'], ['orders', 'board', 'biz.orders', myOrders().filter(o => o.status === 'new').length], ['menu', 'menu', 'biz.menu'], ['cash', 'cash', 'biz.cash'],
    ['reviews', 'star', 'biz.reviews', state.reviews.filter(r => r.venueId === v.id && !r.reply && !r.seeded).length], ['promotions', 'megaphone', 'biz.promotions'], ['settings', 'gear', 'biz.settings'],
  ] : [
    ['home', 'grid', 'adm.dashboard'], ['venues', 'store', 'adm.venues', state.venues.filter(x => x.status === 'pending').length], ['orders', 'receipt', 'adm.orders'], ['customers', 'users', 'adm.customers'],
    ['catalog', 'tags', 'adm.catalog'], ['promotions', 'image', 'adm.promotions', state.promoRequests.filter(x => x.status === 'pending').length], ['complaints', 'flag', 'adm.complaints', state.complaints.filter(x => x.status === 'open').length], ['settings', 'gear', 'adm.settings'],
  ];
  return `<div class="workspace ${biz && Route.page === 'orders' ? 'rail' : ''}" id="workspace"><button class="scrim" data-act="navToggle" aria-label="${t('common.close')}" tabindex="-1"></button>
    <aside class="sidebar"><a href="#${Route.role}/home">${UI.logo()}</a><nav class="side-nav" aria-label="${t('nav.main')}">${nav.map(([p, ic, label, n]) => `<a href="#${Route.role}/${p}" class="${Route.page === p ? 'active' : ''}" ${Route.page === p ? 'aria-current="page"' : ''} title="${t(label)}">${icon(ic)}<span>${t(label)}</span>${UI.count(n)}</a>`).join('')}</nav>
      <div class="side-foot">${biz ? `<strong>${esc(v.owner)}</strong><br><small>${t('biz.owner')}</small>` : `<strong>${t('adm.platform')}</strong><br><small>klopa.ba</small>`}</div></aside>
    <div><header class="work-head">${UI.iconBtn('burger', t('nav.menu'), 'navToggle', { cls: 'menu-toggle' })}${biz ? `<select id="venue-pick" aria-label="${t('biz.pick')}" data-change="pickVenue">${UI.options(state.venues.filter(x => x.status !== 'rejected').map(x => [x.id, x.name]), v.id)}</select>${v.status === 'active' ? UI.toggle(t(v.accepting ? 'biz.accepting' : 'biz.paused'), 'accepting', v.accepting) : UI.pill(t('vstatus.' + v.status), venueTone[v.status])}` : `<strong>${t('adm.platform')}</strong>`}<span class="grow"></span>${biz ? `<a class="link hide-mobile" href="#customer/venue/${v.id}">${t('biz.publicPage')}</a>` : ''}${langSwitch()}</header><main class="work-body">${biz && v.status === 'pending' ? `<p class="notice amber" style="margin-bottom:16px">${t('biz.pendingNotice')}</p>` : ''}${body}</main></div></div>`;
}
const venueTone = { active: 'green', pending: 'amber', suspended: 'red', rejected: '' };
const workTitle = (title, sub = '', actions = '') => `<header class="work-title"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div><div class="row wrap">${actions}</div></header>`;
Actions.navToggle = () => $('#workspace').classList.toggle('nav-open');
Changes.pickVenue = el => { state.businessVenueId = el.value; Store.save(); Board.reset(); render(); };
Changes.accepting = el => { myVenue().accepting = el.checked; Store.save(); render(); UI.toast(t(el.checked ? 'biz.nowOpen' : 'biz.nowPaused')); };

/* ---------------- Dashboard ---------------- */
Pages.business.home = () => {
  const v = myVenue(), all = myOrders(), today = Stats.onDay(all, startOfDay()), done = Stats.completed(today), revenue = Stats.revenue(today), yesterday = Stats.revenue(Stats.onDay(all, addDays(startOfDay(), -1)));
  const live = all.filter(Orders.isLive), week = Stats.perDay(all, 14), top = Stats.topItems(Stats.between(all, addDays(startOfDay(), -29)), 6), rating = Venues.rating(v);
  const month = Stats.between(all, addDays(startOfDay(), -29)), hours = Array.from({ length: 24 }, (_, h) => ({ h, value: month.filter(o => new Date(o.createdAt).getHours() === h).length })), used = hours.filter(x => x.value), range = used.length ? hours.slice(used[0].h, used.at(-1).h + 1) : [];
  return workTitle(t('biz.hello', { n: esc(v.owner.split(' ')[0]) }), t('biz.helloSub'), `<a class="btn" href="#business/orders">${icon('board')}${t('biz.openBoard')}</a>`) +
    `<div class="kpis">${UI.kpi(t('biz.todayOrders'), today.length, t('biz.liveNow', { n: live.length }))}${UI.kpi(t('biz.todayCash'), km(revenue), t('biz.yesterday', { n: km(yesterday) }))}${UI.kpi(t('biz.average'), km(done.length ? revenue / done.length : 0), t('biz.completedToday', { n: done.length }))}${UI.kpi(t('biz.rating'), rating.count ? num(rating.avg, 1) + ' ★' : '–', plural(rating.count, 'reviews'))}</div>
    <div class="grid-2 wide-left"><section class="panel"><div class="panel-head"><div><h2>${t('biz.chartRevenue')}</h2><p>${t('biz.chartRevenueSub')}</p></div></div>${UI.bars(week.map(d => { const value = Stats.revenue(d.orders); return { value, show: km(value), label: fmtDate(d.day).replace('. ', '.'), day: d.day, n: Stats.completed(d.orders).length }; }), { label: t('biz.chartRevenue'), tip: x => `${fmtDate(x.day)}\n${x.show}\n${plural(x.n, 'orders')}` })}</section>
      <section class="panel"><div class="panel-head"><div><h2>${t('biz.topItems')}</h2><p>${t('common.last30')}</p></div></div>${top.length ? UI.hbars(top.map(x => ({ label: L(x), value: x.qty, tip: km(x.value) })), t('biz.topItems')) : `<p class="muted sm">${t('common.nothing')}</p>`}</section></div>
    <div class="grid-2 wide-left"><section class="panel"><div class="panel-head"><div><h2>${t('biz.hoursChart')}</h2><p>${t('common.last30')}</p></div></div>${range.length ? UI.bars(range.map(x => ({ ...x, label: x.h + 'h' })), { label: t('biz.hoursChart'), tip: x => `${x.h}:00–${x.h + 1}:00\n${plural(x.value, 'orders')}` }) : `<p class="muted sm">${t('common.nothing')}</p>`}</section>
      <section class="panel"><div class="panel-head"><h2>${t('biz.liveList')}</h2><a class="link" href="#business/orders">${t('biz.openBoard')}</a></div>${live.slice(0, 5).map(o => `<div class="list-line"><button class="ticket-id" data-act="orderDetail" data-id="${o.id}">${o.id}</button><span class="grow">${esc(shortName(o.name))}</span>${UI.status(o.status)}<span class="num">${km(o.total)}</span></div>`).join('') || `<p class="muted sm">${t('biz.noLive')}</p>`}</section></div>`;
};

/* ---------------- Live order board ---------------- */
const Board = {
  known: null, // order ids already announced, so each new order alerts once
  fresh: new Set(),
  reset() { this.known = null; this.fresh.clear(); },
  /** Alerts about new orders while the presenter is in the Business role. */
  announce() {
    const ids = myOrders().filter(o => o.status === 'new').map(o => o.id);
    const news = this.known ? ids.filter(id => !this.known.has(id)) : [];
    this.known = new Set([...(this.known || []), ...ids]);
    if (!news.length) return false;
    news.forEach(id => { this.fresh.add(id); setTimeout(() => this.fresh.delete(id), 4000); });
    const o = Orders.get(news.at(-1)); UI.beep(); UI.toast(t('board.alert', { id: o.id, n: km(o.total) }), true);
    return true;
  },
};
const BOARD_COLUMNS = ['new', 'accepted', 'preparing', 'ready', 'delivering', 'completed'];

/** Minutes waiting; red from 20 minutes (limit is set in Admin). */
function timer(o) {
  if (o.scheduled) return `<span class="timer warn">${fmtDay(o.scheduled) === t('day.today') ? '' : fmtDay(o.scheduled) + ' '}${fmtTime(o.scheduled)}</span>`;
  if (!Orders.isLive(o)) return `<span class="muted num">${fmtTime(o.history.at(-1).at)}</span>`;
  const m = Orders.waitMins(o), limit = state.settings.lateMinutes;
  return `<span class="timer ${m >= limit ? 'late' : m >= limit * .6 ? 'warn' : ''}" data-wait="${o.id}" title="${t('board.waiting')}">${m} min</span>`;
}
function ticket(o) {
  const act = { new: ['board.accept', 'acceptOpen', 'green'], accepted: ['board.start', 'advance', ''], preparing: ['board.ready', 'advance', ''], ready: o.type === 'delivery' ? ['board.out', 'advance', 'ink'] : ['board.picked', 'advance', 'green'], delivering: ['board.delivered', 'advance', 'green'] }[o.status];
  const second = o.status === 'new' ? UI.iconBtn('x', t('board.reject'), 'rejectOpen', { id: o.id }) : o.status === 'preparing' || o.status === 'accepted' ? `<button class="btn light" data-act="moreTime" data-id="${o.id}" title="${t('board.moreTime')}">+5 min</button>` : o.status === 'delivering' || o.status === 'ready' && o.type === 'pickup' ? UI.iconBtn('flag', t('board.noshow'), 'noshowOpen', { id: o.id }) : '';
  return `<article class="ticket ${Orders.isLate(o) ? 'late' : ''} ${Board.fresh.has(o.id) ? 'fresh' : ''}" data-ticket="${o.id}"><div class="row between"><button class="ticket-id" data-act="orderDetail" data-id="${o.id}">${o.id}</button>${timer(o)}</div>
    <div class="row between" style="gap:6px"><span>${esc(shortName(o.name))}</span><span class="pill">${icon(o.type === 'delivery' ? 'bike' : 'bag').replace('class="icon"', 'class="icon" style="width:14px;height:14px"')}${o.type === 'delivery' ? esc(o.zone) : t('type.pickup')}</span></div>
    ${o.status === 'completed' ? '' : `<ul>${o.items.map(i => `<li>${i.qty} × ${esc(L(i))}${i.options.length || i.note ? `<br><small>${i.options.map(x => esc(L(x))).join(', ')}${i.note ? ` „${esc(i.note)}“` : ''}</small>` : ''}</li>`).join('')}</ul>${o.note ? `<p class="note">${esc(o.note)}</p>` : ''}`}
    <div class="row between wrap" style="gap:4px"><strong class="num">${km(o.total)}</strong>${o.changeFrom && o.status !== 'completed' ? `<small>${t('board.change', { n: km(o.changeFrom - o.total) })}</small>` : ''}</div>
    ${act ? `<div class="actions"><button class="btn ${act[2]}" data-act="${act[1]}" data-id="${o.id}">${t(act[0])}</button>${second}</div>` : ''}</article>`;
}
Pages.business.orders = () => {
  const list = myOrders(), today = startOfDay();
  const col = s => list.filter(o => o.status === s && (s !== 'completed' || o.history.at(-1).at >= today));
  return workTitle(t('biz.orders'), t('board.sub', { n: state.settings.lateMinutes }), `${UI.iconBtn(state.sound ? 'sound' : 'mute', t(state.sound ? 'board.soundOff' : 'board.soundOn'), 'sound')}${UI.btn(t('board.simulate'), 'simulate', { ic: 'plus', cls: 'ink' })}`) +
    `<div class="board" data-keep-scroll="board" tabindex="0" role="region" aria-label="${t('biz.orders')}">${BOARD_COLUMNS.map(s => { const items = col(s); return `<section class="column col-${s}"><header><span>${t('status.' + s)}</span><span class="num">${items.length}</span></header>${(s === 'completed' ? items.sort((a, b) => b.history.at(-1).at - a.history.at(-1).at).slice(0, 8) : items).map(ticket).join('') || `<p class="sm muted" style="text-align:center;padding:20px 0">${t('board.empty')}</p>`}</section>`; }).join('')}</div>`;
};
Actions.sound = () => { state.sound = !state.sound; Store.save(); render(); UI.beep(); };
Actions.simulate = () => { const v = myVenue(); if (!v.items.some(i => i.available)) { UI.toast(t('board.noMenu')); return; } Board.known ||= new Set(myOrders().filter(o => o.status === 'new').map(o => o.id)); Orders.simulate(v); Store.save(); Board.announce(); render(); };
/** Moves an order only if it is still in the state the button was drawn for. */
Actions.advance = d => { const o = Orders.get(d.id), next = Orders.next(o); if (!next || o.status === 'new') return; Orders.move(o, next); Store.save(); render(); UI.toast(t('board.moved', { id: o.id, s: t('status.' + next).toLowerCase() })); };
Actions.moreTime = d => { const o = Orders.get(d.id); o.prep += 5; Store.save(); render(); UI.toast(t('board.timeAdded', { id: o.id, n: o.prep })); };
Actions.orderDetail = d => orderModal(d.id);

Actions.acceptOpen = d => {
  const o = Orders.get(d.id), v = Venues.get(o.venueId), times = [...new Set([10, 15, 20, 30, 45, 60, v.prep])].sort((a, b) => a - b).slice(0, 7);
  UI.modal(t('board.acceptTitle', { id: o.id }), `<p>${t('board.acceptText')}</p><div class="time-choices">${times.map(n => `<button class="btn ${n === v.prep ? 'green' : 'light'}" data-act="accept" data-id="${o.id}" data-mins="${n}">${n} min</button>`).join('')}</div>`, { sub: t('board.usual', { n: v.prep }) });
};
Actions.accept = d => { const o = Orders.get(d.id); UI.closeModal(); if (o.status !== 'new') { render(); UI.toast(t('board.changed')); return; } Orders.move(o, 'accepted', { prep: Number(d.mins) }); Store.save(); render(); UI.toast(t('board.accepted', { id: o.id, n: d.mins })); };
Actions.rejectOpen = d => UI.modal(t('board.rejectTitle', { id: d.id }), `<form data-form="reject" data-id="${d.id}"><div class="stack tight">${REJECT_REASONS.map((r, i) => `<label class="radio-card"><input type="radio" name="reason" value="${r}" ${i ? '' : 'checked'}>${t('reject.' + r)}</label>`).join('')}</div>${UI.field(t('board.rejectOther'), 'text', '', { attrs: 'maxlength="120"' })}${UI.error()}<div class="modal-foot">${UI.btn(t('common.back'), 'close', { cls: 'light' })}${UI.submit(t('board.reject'), 'danger')}</div></form>`, { sub: t('board.rejectSub') });
Forms.reject = (d, form) => {
  const o = Orders.get(form.dataset.id); if (d.reason === 'other' && d.text.trim().length < 3) return formError(form, t('error.reason'));
  UI.closeModal(); if (o.status !== 'new') { render(); UI.toast(t('board.changed')); return; }
  Orders.move(o, 'rejected', { reason: d.reason === 'other' ? d.text.trim() : d.reason }); Store.save(); render(); UI.toast(t('board.rejected', { id: o.id }));
};
Actions.noshowOpen = d => UI.confirm(t('board.noshow'), t('board.noshowText'), t('board.noshow'), 'noshowYes', { id: d.id }, 'danger');
Actions.noshowYes = d => { const o = Orders.get(d.id); UI.closeModal(); if (Orders.isLive(o)) { Orders.move(o, 'noshow'); Store.save(); } render(); UI.toast(t('board.noshowDone')); };
