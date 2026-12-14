'use strict';
/* Business: workspace frame (shared with Admin), dashboard and live order board. */

const myVenue = () => Venues.get(state.businessVenueId) || state.venues[0];
const myOrders = () => Orders.of(myVenue().id);

/* ---------------- Workspace frame for Business and Admin ---------------- */
function workspaceLayout(body) {
  const biz = Route.role === 'business', v = biz ? myVenue() : null;
  const nav = biz ? [
    ['home', 'grid', 'biz.dashboard'], ['orders', 'board', 'biz.orders', myOrders().filter(o => o.status === 'new').length], ['tables', 'table', 'biz.tables', v.dineIn ? Tables.calls(v).length : 0], ['menu', 'menu', 'biz.menu'], ['reports', 'chart', 'biz.reports'], ['loyalty', 'gift', 'biz.loyalty'], ['cash', 'cash', 'biz.cash'],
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
  const v = myVenue(), all = myOrders(), today = Stats.onDay(all, startOfDay()), done = Stats.completed(today), revenue = sum(Stats.paid(today), o => o.total), yesterday = Stats.revenue(Stats.onDay(all, addDays(startOfDay(), -1)));
  const live = all.filter(Orders.isLive), week = Stats.perDay(all, 14), top = Stats.topItems(Stats.between(all, addDays(startOfDay(), -29)), 6), rating = Venues.rating(v);
  const month = Stats.between(all, addDays(startOfDay(), -29)), hours = Array.from({ length: 24 }, (_, h) => ({ h, value: month.filter(o => new Date(o.createdAt).getHours() === h).length })), used = hours.filter(x => x.value), range = used.length ? hours.slice(used[0].h, used.at(-1).h + 1) : [];
  return workTitle(t('biz.hello', { n: esc(v.owner.split(' ')[0]) }), t('biz.helloSub'), `<a class="btn light" href="#business/reports">${icon('chart')}${t('biz.reports')}</a><a class="btn" href="#business/orders">${icon('board')}${t('biz.openBoard')}</a>`) +
    `<div class="kpis">${UI.kpi(t('biz.todayOrders'), today.length, t('biz.liveNow', { n: live.length }))}${UI.kpi(t('biz.todayCash'), km(revenue), t('biz.yesterday', { n: km(yesterday) }))}${UI.kpi(t('biz.average'), km(done.length ? Stats.revenue(today) / done.length : 0), t('biz.completedToday', { n: done.length }))}${UI.kpi(t('biz.rating'), rating.count ? num(rating.avg, 1) + ' ★' : '–', plural(rating.count, 'reviews'))}</div>
    <div class="grid-2 wide-left"><section class="panel"><div class="panel-head"><div><h2>${t('biz.chartRevenue')}</h2><p>${t('biz.chartRevenueSub')}</p></div></div>${UI.bars(week.map(d => { const value = Stats.revenue(d.orders); return { value, show: km(value), label: fmtDate(d.day).replace('. ', '.'), day: d.day, n: Stats.completed(d.orders).length }; }), { label: t('biz.chartRevenue'), tip: x => `${fmtDate(x.day)}\n${x.show}\n${plural(x.n, 'orders')}` })}</section>
      <section class="panel"><div class="panel-head"><div><h2>${t('biz.topItems')}</h2><p>${t('common.last30')}</p></div></div>${top.length ? UI.hbars(top.map(x => ({ label: L(x), value: x.qty, tip: km(x.value) })), t('biz.topItems')) : `<p class="muted sm">${t('common.nothing')}</p>`}</section></div>
    <div class="grid-2 wide-left"><section class="panel"><div class="panel-head"><div><h2>${t('biz.hoursChart')}</h2><p>${t('common.last30')}</p></div></div>${range.length ? UI.bars(range.map(x => ({ ...x, label: x.h + 'h' })), { label: t('biz.hoursChart'), tip: x => `${x.h}:00–${x.h + 1}:00\n${plural(x.value, 'orders')}` }) : `<p class="muted sm">${t('common.nothing')}</p>`}</section>
      <section class="panel"><div class="panel-head"><h2>${t('biz.liveList')}</h2><a class="link" href="#business/orders">${t('biz.openBoard')}</a></div>${live.slice(0, 5).map(o => `<div class="list-line"><button class="ticket-id" data-act="orderDetail" data-id="${o.id}">${o.id}</button><span class="grow">${esc(shortName(Orders.who(o)))}</span>${UI.channel(o)}${UI.status(o)}<span class="num">${km(o.total)}</span></div>`).join('') || `<p class="muted sm">${t('biz.noLive')}</p>`}</section></div>`;
};

/* ---------------- Live order board ---------------- */
const Board = {
  known: null, // order ids already announced, so each new order alerts once
  fresh: new Set(),
  filter: '', // '' = all, or one of CHANNELS
  calls: null, // table calls already announced
  reset() { this.known = null; this.calls = null; this.fresh.clear(); },
  /** Alerts about new orders while the presenter is in the Business role. */
  announce() {
    const ids = myOrders().filter(o => o.status === 'new').map(o => o.id);
    const news = this.known ? ids.filter(id => !this.known.has(id)) : [];
    this.known = new Set([...(this.known || []), ...ids]);
    const calls = Tables.calls(myVenue()), ring = this.calls ? calls.filter(c => !this.calls.has(c.id)) : [];
    this.calls = new Set(calls.map(c => c.id));
    if (ring.length) { const c = ring.at(-1); UI.beep(); UI.toast(t('table.alert.' + c.kind, { n: Tables.get(myVenue(), c.tableId)?.name }), true); }
    if (!news.length) return ring.length > 0;
    news.forEach(id => { this.fresh.add(id); setTimeout(() => this.fresh.delete(id), 4000); });
    const o = Orders.get(news.at(-1)); UI.beep(); UI.toast(t(o.type === 'dinein' ? 'board.alertTable' : 'board.alert', { id: o.id, n: km(o.total), table: o.table }), true);
    return true;
  },
};
const BOARD_COLUMNS = { full: ['new', 'accepted', 'preparing', 'ready', 'delivering', 'completed'], simple: ['new', 'inprogress', 'completed'] };

/** Minutes waiting; red from 20 minutes (limit is set in Admin). */
function timer(o) {
  if (o.scheduled) return `<span class="timer warn">${fmtDay(o.scheduled) === t('day.today') ? '' : fmtDay(o.scheduled) + ' '}${fmtTime(o.scheduled)}</span>`;
  if (!Orders.isLive(o)) return `<span class="muted num">${fmtTime(o.history.at(-1).at)}</span>`;
  const m = Orders.waitMins(o), limit = state.settings.lateMinutes;
  return `<span class="timer ${m >= limit ? 'late' : m >= limit * .6 ? 'warn' : ''}" data-wait="${o.id}" title="${t('board.waiting')}">${m} min</span>`;
}
function ticket(o) {
  const simple = Orders.isSimple(o), table = o.type === 'dinein';
  const act = !Orders.isLive(o) ? null : o.status === 'new' ? ['board.accept', 'acceptOpen', 'green'] : simple ? [table ? 'board.served' : 'board.finish', 'advance', 'green'] : {
    accepted: ['board.start', 'advance', ''], preparing: ['board.ready', 'advance', ''], delivering: ['board.delivered', 'advance', 'green'],
    ready: { delivery: ['board.out', 'advance', 'ink'], pickup: ['board.picked', 'advance', 'green'], dinein: ['board.served', 'advance', 'green'] }[o.type],
  }[o.status];
  const moreTime = `<button class="btn light" data-act="moreTime" data-id="${o.id}" title="${t('board.moreTime')}">+5 min</button>`, noShow = UI.iconBtn('flag', t('board.noshow'), 'noshowOpen', { id: o.id });
  const second = !act ? '' : o.status === 'new' ? UI.iconBtn('x', t('board.reject'), 'rejectOpen', { id: o.id }) : simple ? moreTime + (table ? '' : noShow)
    : ['accepted', 'preparing'].includes(o.status) ? moreTime : o.status === 'delivering' || o.type === 'pickup' ? noShow : '';
  return `<article class="ticket from-${o.type} ${Orders.isLate(o) ? 'late' : ''} ${Board.fresh.has(o.id) ? 'fresh' : ''}" data-ticket="${o.id}"><div class="row between"><button class="ticket-id" data-act="orderDetail" data-id="${o.id}">${o.id}</button>${timer(o)}</div>
    ${UI.channel(o, 'wide')}<span>${esc(shortName(Orders.who(o)))}</span>
    ${o.status === 'completed' ? '' : `<ul>${o.items.map(i => `<li>${i.qty} × ${esc(L(i))}${i.options.length || i.note ? `<br><small>${i.options.map(x => esc(L(x))).join(', ')}${i.note ? ` „${esc(i.note)}“` : ''}</small>` : ''}</li>`).join('')}</ul>${o.note ? `<p class="note">${esc(o.note)}</p>` : ''}`}
    <div class="row between wrap" style="gap:4px"><strong class="num">${km(o.total)}</strong>${o.changeFrom && o.status !== 'completed' ? `<small>${t('board.change', { n: km(o.changeFrom - o.total) })}</small>` : ''}${Orders.isUnpaid(o) ? `<button class="pill amber" data-act="tableOpen" data-id="${o.tableId}">${t('table.toPay')}</button>` : ''}</div>
    ${act ? `<div class="actions"><button class="btn ${act[2]}" data-act="${act[1]}" data-id="${o.id}">${t(act[0])}</button>${second}</div>` : ''}</article>`;
}
Pages.business.orders = () => {
  const v = myVenue(), all = myOrders(), today = startOfDay(), columns = BOARD_COLUMNS[v.workflow];
  const shown = all.filter(o => Orders.isLive(o) || o.status === 'completed' && o.history.at(-1).at >= today), list = shown.filter(o => !Board.filter || o.type === Board.filter);
  const col = s => s === 'inprogress' ? list.filter(o => Orders.isLive(o) && o.status !== 'new') : list.filter(o => o.status === s);
  const live = c => shown.filter(o => Orders.isLive(o) && (!c || o.type === c)).length;
  const filters = [['', t('board.all')], ...CHANNELS.filter(c => c !== 'dinein' || v.dineIn).map(c => [c, t('type.' + c), CHANNEL_ICON[c]])];
  return workTitle(t('biz.orders'), t('board.sub', { n: state.settings.lateMinutes }), `${UI.iconBtn(state.sound ? 'sound' : 'mute', t(state.sound ? 'board.soundOff' : 'board.soundOn'), 'sound')}${UI.btn(t('board.simulate'), 'simulate', { ic: 'plus', cls: 'ink' })}`) +
    `<div class="board-tools"><div class="chips" role="group" aria-label="${t('order.type')}">${filters.map(([c, label, ic]) => `<button class="chip ${Board.filter === c ? 'active' : ''}" aria-pressed="${Board.filter === c}" data-act="boardFilter" data-value="${c}">${ic ? icon(ic) : ''}${label} <b class="num">${live(c)}</b></button>`).join('')}</div>
      <div class="row wrap"><span class="sm muted">${t('flow.title')}</span>${UI.segment([['simple', t('flow.simple')], ['full', t('flow.full')]], v.workflow, 'workflow')}</div></div>
    <div class="board ${v.workflow}" data-keep-scroll="board" tabindex="0" role="region" aria-label="${t('biz.orders')}">${columns.map(s => { const items = col(s); return `<section class="column col-${s}"><header><span>${t('status.' + s)}</span><span class="num">${items.length}</span></header>${(s === 'completed' ? items.sort((a, b) => b.history.at(-1).at - a.history.at(-1).at).slice(0, 8) : items).map(ticket).join('') || `<p class="sm muted" style="text-align:center;padding:20px 0">${t('board.empty')}</p>`}</section>`; }).join('')}</div>`;
};
Actions.boardFilter = d => { Board.filter = d.value; render(); };
/** Same orders, fewer or more steps. Nothing is lost when a venue switches in the middle of the day. */
Actions.workflow = d => { const v = myVenue(); if (v.workflow === d.value) return; v.workflow = d.value; Store.save(); render(); UI.toast(t('flow.now.' + d.value)); };
Actions.sound = () => { state.sound = !state.sound; Store.save(); render(); UI.beep(); };
Actions.simulate = () => { const v = myVenue(); if (!v.items.some(i => i.available)) { UI.toast(t('board.noMenu')); return; } Board.known ||= new Set(myOrders().filter(o => o.status === 'new').map(o => o.id)); Orders.simulate(v); Store.save(); Board.announce(); render(); };
/** Moves an order only if it is still in the state the button was drawn for. */
Actions.advance = d => { const o = Orders.get(d.id), next = Orders.next(o); if (!next || o.status === 'new') return; Orders.move(o, next); Store.save(); render(); UI.toast(t('board.moved', { id: o.id, s: Orders.label(o).toLowerCase() })); };
Actions.moreTime = d => { const o = Orders.get(d.id); o.prep += 5; Store.save(); render(); UI.toast(t('board.timeAdded', { id: o.id, n: o.prep })); };
Actions.orderDetail = d => orderModal(d.id);

Actions.acceptOpen = d => {
  const o = Orders.get(d.id), v = Venues.get(o.venueId), times = [...new Set([10, 15, 20, 30, 45, 60, v.prep])].sort((a, b) => a - b).slice(0, 7);
  UI.modal(t('board.acceptTitle', { id: o.id }), `<p>${t('board.acceptText')}</p><div class="time-choices">${times.map(n => `<button class="btn ${n === v.prep ? 'green' : 'light'}" data-act="accept" data-id="${o.id}" data-mins="${n}">${n} min</button>`).join('')}</div>`, { sub: t('board.usual', { n: v.prep }) });
};
Actions.accept = d => { const o = Orders.get(d.id); UI.closeModal(); if (o.status !== 'new') { render(); UI.toast(t('board.changed')); return; } Orders.move(o, Orders.next(o), { prep: Number(d.mins) }); Store.save(); render(); UI.toast(t('board.accepted', { id: o.id, n: d.mins })); };
Actions.rejectOpen = d => UI.modal(t('board.rejectTitle', { id: d.id }), `<form data-form="reject" data-id="${d.id}"><div class="stack tight">${REJECT_REASONS.map((r, i) => `<label class="radio-card"><input type="radio" name="reason" value="${r}" ${i ? '' : 'checked'}>${t('reject.' + r)}</label>`).join('')}</div>${UI.field(t('board.rejectOther'), 'text', '', { attrs: 'maxlength="120"' })}${UI.error()}<div class="modal-foot">${UI.btn(t('common.back'), 'close', { cls: 'light' })}${UI.submit(t('board.reject'), 'danger')}</div></form>`, { sub: t('board.rejectSub') });
Forms.reject = (d, form) => {
  const o = Orders.get(form.dataset.id); if (d.reason === 'other' && d.text.trim().length < 3) return formError(form, t('error.reason'));
  UI.closeModal(); if (o.status !== 'new') { render(); UI.toast(t('board.changed')); return; }
  Orders.move(o, 'rejected', { reason: d.reason === 'other' ? d.text.trim() : d.reason }); Store.save(); render(); UI.toast(t('board.rejected', { id: o.id }));
};
Actions.noshowOpen = d => UI.confirm(t('board.noshow'), t('board.noshowText'), t('board.noshow'), 'noshowYes', { id: d.id }, 'danger');
Actions.noshowYes = d => { const o = Orders.get(d.id); UI.closeModal(); if (Orders.isLive(o)) { Orders.move(o, 'noshow'); Store.save(); } render(); UI.toast(t('board.noshowDone')); };
