'use strict';
/* Business: workspace frame (shared with Admin), dashboard and live order board. */

/** The venue that is edited: in Admin the one whose page is open, in Business the chosen one. */
const myVenue = () => Route.role === 'admin' && Route.page === 'venue' && Venues.get(Route.param.split('~')[0]) || Venues.get(state.businessVenueId) || state.venues[0];
const myOrders = () => Orders.of(myVenue().id);

/* ---------------- Workspace frame for Business and Admin ---------------- */
function workspaceLayout(body) {
  const biz = Route.role === 'business', v = biz ? myVenue() : null;
  // A line with one value is a heading of a group.
  const nav = (biz ? [
    ['home', 'grid', 'biz.dashboard'], ['orders', 'board', 'biz.orders', myOrders().filter(o => o.status === 'new').length + Tables.calls(v).filter(c => (c.status||'new')==='new').length], ['reservations', 'calendar', 'biz.reservations', Bookings.waiting(v).length], ['tables', 'table', 'biz.tables'], ['history', 'history', 'biz.history'],
    ['services','grid','mix.setup'], ['waiter','table','mix.waiter'], ['kitchen','menu','mix.kitchen'], ['driver','bike','mix.driver'],
    ['navg.menu'], ['menu', 'menu', 'biz.menu'], ['daily', 'clock', 'biz.daily'], ['languages', 'globe', 'biz.languages'], ['delivery', 'map', 'biz.delivery'],
    ['navg.grow'], ['promotions', 'percent', 'biz.promotions'], ['loyalty', 'gift', 'biz.loyalty', Loyalty.alerts(v).length], ['google', 'star', 'biz.google'], ['reviews', 'heart', 'biz.reviews', state.reviews.filter(r => r.venueId === v.id && !r.reply && !r.seeded).length], ['marketing', 'megaphone', 'mkt.title'], ['messages', 'send', 'msg.title'],
    ['navg.firm'], ['reports', 'chart', 'biz.reports'], ['cash', 'cash', 'biz.cash'], ['billing', 'receipt', 'biz.billing'], ['settings', 'gear', 'biz.settings'],
  ] : [
    ['home', 'grid', 'adm.dashboard'],
    ['navg.shops'], ['venues', 'store', 'adm.venues', state.venues.filter(x => x.status === 'pending').length + Asks.waiting().length], ['invoices', 'receipt', 'adm.invoices', state.invoices.filter(i => Billing.status(i) === 'overdue').length], ['plans', 'tags', 'adm.plans'],
    ['navg.guests'], ['orders', 'board', 'adm.orders'], ['customers', 'users', 'adm.customers'], ['complaints', 'flag', 'adm.complaints', state.complaints.filter(x => x.status === 'open').length],
    ['navg.front'], ['marketing', 'megaphone', 'adm.marketing', [...state.promoRequests, ...state.abuse].filter(x => ['pending', 'open'].includes(x.status)).length], ['catalog', 'menu', 'adm.catalog'],
    ['navg.system'], ['settings', 'gear', 'adm.settings'],
  ]).filter(x => x.length === 1 || !biz || (shopPageVisible(v,x[0]) && Modules.inMenu(v, x[0]))).filter((x, i, all) => x.length > 1 || all[i + 1]?.length > 1), here = { invoice: biz ? 'billing' : 'invoices', venue: 'venues' }[Route.page] || Route.page;
  return `<div class="workspace ${biz && Route.page === 'orders' ? 'rail' : ''}" id="workspace"><button class="scrim" data-act="navToggle" aria-label="${t('common.close')}" tabindex="-1"></button>
    <aside class="sidebar"><a href="#${Route.role}/home">${UI.logo()}</a><nav class="side-nav" aria-label="${t('nav.main')}">${nav.map(([p, ic, label, n]) => !ic ? `<h2 class="nav-group">${t(p)}</h2>` : `<a href="#${Route.role}/${p}" class="${here === p ? 'active' : ''}" ${here === p ? 'aria-current="page"' : ''} title="${t(label)}">${icon(ic)}<span>${t(label)}</span>${UI.count(n)}</a>`).join('')}</nav>
      <div class="side-foot">${biz ? `<strong>${esc(v.owner)}</strong><br><small>${t('biz.owner')}</small>` : `<strong>${t('adm.platform')}</strong><br><small>klopa.ba</small>`}</div></aside>
    <div><header class="work-head">${UI.iconBtn('burger', t('nav.menu'), 'navToggle', { cls: 'menu-toggle' })}${biz ? `<select id="venue-pick" aria-label="${t('biz.pick')}" data-change="pickVenue">${UI.options(state.venues.filter(x => x.status !== 'rejected').map(x => [x.id, x.name]), v.id)}</select>${v.status === 'active' ? !Modules.takesOrders(v) ? '' : UI.toggle(t(v.accepting ? 'biz.accepting' : 'biz.paused'), 'accepting', v.accepting) : UI.pill(t('vstatus.' + v.status), venueTone[v.status])}` : `<strong>${t('adm.platform')}</strong>`}<span class="grow"></span>${biz && v.status === 'active' && (v.pickup || v.delivery) ? `<a class="btn small ink" href="#business/new">${icon('plus')}${t('entry.title')}</a>` : ''}${biz ? `<a class="link hide-mobile" href="#customer/venue/${v.id}">${t('biz.publicPage')}</a>` : ''}<div class="head-tools">${langSwitch()}${Feed.bell()}${accountMenu()}</div></header><main class="work-body">${biz && v.status === 'pending' ? `<p class="notice amber" style="margin-bottom:16px">${t('biz.pendingNotice')}</p>` : ''}${body}</main></div></div>`;
}
const venueTone = { active: 'green', pending: 'amber', suspended: 'red', rejected: '' };
const workTitle = (title, sub = '', actions = '') => `<header class="work-title"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div><div class="row wrap">${actions}</div></header>`;
Actions.navToggle = () => $('#workspace').classList.toggle('nav-open');
Changes.pickVenue = el => { state.businessVenueId = el.value; Store.save(); Board.reset(); go('business','home'); };
Changes.accepting = el => { myVenue().accepting = el.checked; Store.save(); render(); UI.toast(t(el.checked ? 'biz.nowOpen' : 'biz.nowPaused')); };

/* ---------------- Dashboard ---------------- */
Pages.business.home = () => {
  const shop = myVenue();
  if (!Modules.takesOrders(shop)) return shopSummary(shop) + (shop.booking.on ? Pages.business.reservations() : Pages.business.menu());
  if (shop.dineIn && !shop.pickup && !shop.delivery) return shopSummary(shop) + shopShortcuts(shop) + workTitle(t('biz.orders'), esc(shop.name), `<a class="btn light" href="#business/tables">${t('table.tabSetup')}</a>`) + Pages.business.orders();
  const v = myVenue(), all = myOrders(), today = Stats.onDay(all, startOfDay()), done = Stats.completed(today), revenue = Stats.revenue(Stats.cashOn(all,startOfDay())), yesterday = Stats.revenue(Stats.cashOn(all,addDays(startOfDay(),-1)));
  const live = all.filter(Orders.isLive), week = Stats.perDay(all, 14), top = Stats.topItems(Stats.between(all, addDays(startOfDay(), -29)), 6), rating = Venues.rating(v);
  const month = Stats.between(all, addDays(startOfDay(), -29)), hours = Array.from({ length: 24 }, (_, h) => ({ h, value: month.filter(o => new Date(o.createdAt).getHours() === h).length })), used = hours.filter(x => x.value), range = used.length ? hours.slice(used[0].h, used.at(-1).h + 1) : [];
  return shopSummary(v) + shopShortcuts(v) + workTitle(t('biz.hello', { n: esc(v.owner.split(' ')[0]) }), t('biz.helloSub'), `${Modules.on(v, 'reports') ? `<a class="btn light" href="#business/reports">${icon('chart')}${t('biz.reports')}</a>` : ''}<a class="btn" href="#business/orders">${icon('board')}${t('biz.openBoard')}</a>`) +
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
  books: null, // reservations already announced
  shown: '', // table the page has already scrolled to
  reset() { this.known = null; this.calls = null; this.books = null; this.fresh.clear(); },
  /** Alerts about new orders while the presenter is in the Business role. */
  announce() {
    const ids = myOrders().filter(o => o.status === 'new').map(o => o.id);
    const news = this.known ? ids.filter(id => !this.known.has(id)) : [];
    this.known = new Set([...(this.known || []), ...ids]);
    const calls = Tables.calls(myVenue()), ring = this.calls ? calls.filter(c => !this.calls.has(c.id)) : [];
    this.calls = new Set(calls.map(c => c.id));
    const v = myVenue(), booked = Bookings.of(v).filter(b => b.source === 'app'), newest = this.books ? booked.filter(b => !this.books.has(b.id)).at(-1) : null; let wait = 0;
    this.books = new Set(booked.map(b => b.id));
    if (newest) { UI.beep(v.sounds.online); wait = 1.3; UI.toast(`${t('feed.book')}: ${newest.name}, ${fmtWhen(newest.at)}, ${plural(newest.guests, 'guests')}`, true); }
    if (ring.length) { const c = ring.at(-1); UI.beep(v.sounds.call, wait); wait += 1.3; UI.toast(t('table.alert.' + c.kind, { n: Tables.get(myVenue(), c.tableId)?.name }), true); }
    if (!news.length) return ring.length > 0 || Boolean(newest);
    news.forEach(id => { this.fresh.add(id); setTimeout(() => this.fresh.delete(id), 4000); });
    const list = news.map(Orders.get), o = list.at(-1);
    // Online orders and tables sound different, so staff know where to look without reading.
    if (list.some(x => x.type !== 'dinein')) { UI.beep(v.sounds.online, wait); wait += 1.3; } if (list.some(x => x.type === 'dinein')) UI.beep(v.sounds.table, wait);
    UI.toast(t(o.type === 'dinein' ? 'board.alertTable' : 'board.alert', { id: o.id, n: km(o.total), table: o.table }), true);
    return true;
  },
};
const BOARD_COLUMNS = { full: ['new', 'accepted', 'preparing', 'ready', 'delivering', 'completed'], simple: ['new', 'inprogress', 'completed'] };

/** Minutes waiting: yellow five minutes before the limit, red after it. */
function timer(o) {
  if (o.autoCompleteAt && Orders.isLive(o)) return `<span class="timer ${Date.now() >= o.autoCompleteAt ? 'late' : ''}" data-deadline="${o.autoCompleteAt}">${Math.max(0,Math.ceil((o.autoCompleteAt-Date.now())/MIN))} min</span>`;
  if (o.scheduled) return `<span class="timer warn">${fmtDay(o.scheduled) === t('day.today') ? '' : fmtDay(o.scheduled) + ' '}${fmtTime(o.scheduled)}</span>`;
  if (!Orders.isLive(o)) return `<span class="muted num">${fmtTime(o.history.at(-1).at)}</span>`;
  return `<span class="timer ${Orders.wait(o)}" data-wait="${o.id}" title="${t('board.waiting', { n: Orders.limit(o) })}">${Orders.waitMins(o)} min</span>`;
}
function prepTiming(o) {
  if (!Orders.isLive(o) || o.status === 'new') return '';
  const start = Orders.acceptedAt(o) || o.createdAt, due = o.autoCompleteAt || (start ? start + o.prep * MIN : null);
  if (!due) return '';
  return `<small>${t('mix.timedUntil')} ${fmtTime(due)}</small>`;
}
function elapsedTime(at) {
  return `<span class="ticket-time elapsed-time"><small>${t('mix.totalWait')}</small><b data-elapsed="${at}">${Math.max(0,Math.floor((Date.now()-at)/MIN))} min</b></span>`;
}
function remainingTime(due) {
  return due ? `<span class="ticket-time remaining-time ${due<=Date.now()?'late':''}"><small>${t('mix.remaining')}</small><b data-deadline="${due}">${Math.max(0,Math.ceil((due-Date.now())/MIN))} min</b></span>` : '';
}
/** `focus` marks the orders of the table that staff came from. */
function ticket(o, focus = false) {
  const simple = Orders.isSimple(o), table = o.type === 'dinein', drive = Orders.drive(o), v = Venues.get(o.venueId), allergy = Orders.hasAllergy(o);
  const act = !Orders.isLive(o) ? null : o.status === 'new' ? ['board.accept', 'acceptOpen', 'green'] : simple ? [table ? 'board.served' : 'board.finish', 'advance', 'green'] : {
    accepted: ['board.start', 'advance', ''], preparing: ['board.ready', 'advance', ''], delivering: ['board.delivered', 'advance', 'green'],
    ready: { delivery: ['board.out', 'advance', 'ink'], pickup: ['board.picked', 'advance', 'green'], dinein: ['board.served', 'advance', 'green'] }[o.type],
  }[o.status];
  const moreTime = `<button class="btn light" data-act="moreTime" data-id="${o.id}" title="${t('board.moreTime')}">+5 min</button>`, noShow = UI.iconBtn('flag', t('board.noshow'), 'noshowOpen', { id: o.id }), decline = UI.iconBtn('x', t('board.reject'), 'rejectOpen', { id: o.id });
  const second = !act ? '' : o.status === 'new' ? UI.btn(t('board.reject'), 'rejectOpen', { id: o.id, cls: 'danger' }) : simple ? moreTime + (Orders.canReject(o) ? decline : '') + (table ? '' : noShow)
    : Orders.canReject(o) ? moreTime + decline : o.status === 'delivering' || o.type === 'pickup' ? noShow : '';
  const tableNew = table && o.status === 'new';
  const attention = tableNew ? tableAttention(o.createdAt,v) : Orders.wait(o);
  const due = Orders.isLive(o) && o.status !== 'new' ? o.autoCompleteAt || (Orders.acceptedAt(o) || o.createdAt) + o.prep * MIN : null;
  return `<article class="ticket from-${o.type} ${attention} ${tableNew && attention==='late' ? 'qr-overdue' : ''} ${Board.fresh.has(o.id) ? 'fresh' : ''} ${focus ? 'focus' : ''}" data-ticket="${o.id}" ${tableNew ? `data-table-wait="${o.createdAt}"` : ''}><div class="row between ticket-heading"><div class="ticket-heading-name"><button class="ticket-id" data-act="orderDetail" data-id="${o.id}">${o.id}</button>${Orders.isLive(o) ? elapsedTime(o.createdAt) : ''}</div>${Orders.isLive(o) ? remainingTime(due) : timer(o)}</div>
    ${UI.channel(o, 'wide')}<span class="row between nowrap"><span>${esc(shortName(Orders.who(o)))}${o.status === 'completed' ? '' : sourceNote(o)}</span>${Orders.isLive(o) ? UI.iconBtn('printer', `${t('slip.print')}: ${o.id}`, 'ticketPrint', { id: o.id, cls: 'mini' }) : ''}</span>
    ${drive && Orders.isLive(o) ? `<span class="drive">${icon('clock')}${driveText(drive)}</span>` : ''}
    ${o.status === 'completed' ? '' : `${orderNote(o)}<ul>${o.items.map(i => `<li><b>${i.qty} × ${esc(L(i))}</b>${itemExtras(i)}${allergy && allergensOf(i, v) ? `<small>${t('dish.allergens')}: ${allergensOf(i, v)}</small>` : ''}</li>`).join('')}</ul>`}
    <div class="row between wrap" style="gap:4px"><strong class="num">${km(o.total)}</strong>${o.changeFrom && o.status !== 'completed' ? `<small>${t('board.change', { n: km(o.changeFrom - o.total) })}</small>` : ''}</div>
    ${prepTiming(o)}
    ${o.fulfillmentIssue ? `<p class="notice amber">${t('mix.correctOutcome')} · ${esc(o.fulfillmentIssue.reason)}</p>` : ''}
    ${cashButton(o)}${o.status === 'completed' ? UI.btn(t('mix.correctOutcome'),'timedCorrect',{id:o.id,cls:'light small'}) : ''}${dispatchButtons(o)}
    ${act && !o.failed ? `<div class="actions"><button class="btn ${act[2]}" data-act="${act[1]}" data-id="${o.id}" data-status="${o.status}">${t(act[0])}</button>${second}</div>` : ''}</article>`;
}
function tableRequestPanel(v) {
  if (!v.dineIn) return '';
  const requests = Tables.calls(v).sort((a,b) => a.at - b.at);
  return `<section class="panel stack"><div class="row between wrap"><h2>${t('mix.tableRequests')} ${UI.count(requests.length)}</h2><a class="link" href="#business/tables">${t('table.tabSetup')}</a></div>
    <div class="mix-grid">${requests.map(request => tableRequestTicket(request,v)).join('') || `<p class="muted">${t('mix.noRequests')}</p>`}</div>
    <details><summary>${t('mix.requestHistory')}</summary>
      ${state.calls.filter(c=>c.venueId===v.id && c.status==='closed').slice(-20).reverse().map(c=>`<p>${fmtWhen(c.at)} · ${t('table.n',{n:esc(Tables.get(v,c.tableId)?.name||'?')})} · ${t('mix.request.'+c.kind)} · ${t(c.missed?'mix.requestMissed':'mix.requestClosed')}</p>`).join('') || t('mix.noRequests')}</details></section>`;
}
function tableAttention(at, v) {
  const minutes = Math.max(0, Math.floor((Date.now()-at)/MIN));
  return minutes >= (v.qrRules?.escalation ?? 4) ? 'late' : minutes >= (v.qrRules?.reminder ?? 2) ? 'warn' : '';
}
function tableRequestTicket(request, v) {
  const table = Tables.get(v, request.tableId), done = request.status === 'closed', overdue = request.completedByTimer && !request.confirmedAt && !request.outcomeIssue && Date.now() - request.closedAt < 5 * MIN;
  const attention = request.status === 'new' ? tableAttention(request.at,v) : '';
  return `<article class="ticket from-dinein ${attention} ${attention === 'late' || overdue ? 'qr-overdue' : ''}" data-ticket="${request.id}" ${request.status === 'new' ? `data-table-wait="${request.at}"` : ''}><div class="row between ticket-heading"><div class="ticket-heading-name"><strong>${t('table.n',{n:esc(table?.name||'?')})} · ${t('mix.request.'+request.kind)}</strong>${!done ? elapsedTime(request.at) : ''}</div>${done ? fmtTime(request.closedAt||request.at) : remainingTime(request.dueAt)}</div>
    ${request.status === 'taken' && request.dueAt ? `<div class="stack tight"><small>${t('mix.totalWait')} · <b data-elapsed="${request.at}">${Math.max(0,Math.floor((Date.now()-request.at)/MIN))} min</b></small><strong>${t('mix.qrPrep')} · ${request.prep || Math.round((request.dueAt-request.takenAt)/MIN)} min</strong><small>${t('mix.timedUntil')} <b>${fmtTime(request.dueAt)}</b></small></div>` : ''}
    ${table?.area ? `<small>${esc(table.area)}</small>` : ''}
    ${request.items?.length ? `<ul>${request.items.map(item=>`<li>${item.qty} × ${esc(L(item))}${item.note ? ' · '+esc(item.note) : ''}</li>`).join('')}</ul>` : ''}${request.note ? `<p>${esc(request.note)}</p>` : ''}
    ${request.takenBy ? `<small>${esc(Staff.name(v,request.takenBy))}</small>` : ''}
    ${overdue ? `<p class="notice amber">${t('mix.qrTimePassed')}</p>` : ''}${request.rejected ? `<p class="notice red">${t('board.reject')} · ${esc(request.reason||'')}</p>` : ''}${request.outcomeIssue ? `<p class="notice amber">${esc(request.outcomeIssue.reason)}</p>` : ''}
    ${!done && request.status === 'new' ? `<div class="actions">${UI.btn(t('board.accept'),'requestTake',{id:request.id,cls:'green'})}${UI.btn(t('board.reject'),'requestReject',{id:request.id,cls:'danger'})}</div>` : !done ? `<div class="actions">${UI.btn(t('mix.requestDone'),'requestDone',{id:request.id,cls:'green'})}${request.kind === 'order' ? UI.btn(t('board.moreTime'),'requestMoreTime',{id:request.id,cls:'light'}) : ''}</div>` : request.kind === 'order' && !request.rejected ? `<div class="actions">${UI.btn(t('mix.correctOutcome'),'requestCorrect',{id:request.id,cls:'light'})}</div>` : ''}</article>`;
}
Actions.requestTake = d => {
  const request = state.calls.find(c=>c.id===d.id && c.venueId===myVenue().id && (c.status||'new')==='new');
  if (!request) return render();
  const people = Staff.of(myVenue());
  UI.modal(t('mix.requestTake'),`<form class="stack" data-form="requestTake" data-id="${request.id}">
    ${UI.select(t('mix.staffMember'),'staff',people.map(person=>[person.id,person.name]),people[0]?.id)}
    ${request.kind === 'order' ? UI.select(t('mix.qrPrep'),'minutes',[5,10,15,20,30,45,60,90].map(n=>[n,n+' min']),myVenue().prep) : ''}
    ${UI.submit(t('mix.requestTake'))}</form>`);
};
Forms.requestTake = (d,form) => {
  const request = state.calls.find(c=>c.id===form.dataset.id && c.venueId===myVenue().id && (c.status||'new')==='new');
  if (!request || !Staff.of(myVenue()).some(person=>person.id===d.staff)) return formError(form,t('board.changed'));
  const minutes = Number(d.minutes);
  if (request.kind === 'order' && (!Number.isInteger(minutes) || minutes < 1 || minutes > 120)) return formError(form,t('error.date'));
  request.status='taken'; request.takenBy=d.staff; request.takenAt=Date.now();
  if (request.kind === 'order') { request.prep = minutes; request.dueAt = Date.now() + minutes * MIN; }
  Store.save(); UI.closeModal(); render();
};
Actions.requestReject = d => {
  const request = state.calls.find(c=>c.id===d.id && c.venueId===myVenue().id && c.status==='new');
  if (request) UI.modal(t('board.reject'),`<form class="stack" data-form="requestReject" data-id="${request.id}">${UI.area(t('mix.reason'),'reason','',{attrs:'required minlength="3" maxlength="200"'})}${UI.error()}${UI.submit(t('board.reject'),'danger')}</form>`);
};
Forms.requestReject = (d,form) => {
  const request = state.calls.find(c=>c.id===form.dataset.id && c.venueId===myVenue().id && c.status==='new');
  if (!request || d.reason.trim().length < 3) return formError(form,t('error.reason'));
  request.rejected = true; request.reason = d.reason.trim(); Tables.answer(request.id); Store.save(); UI.closeModal(); render();
};
Actions.requestMoreTime = d => {
  const request = state.calls.find(c=>c.id===d.id && c.venueId===myVenue().id && c.kind==='order' && c.status==='taken');
  if (request) { request.dueAt += 5 * MIN; request.prep += 5; Store.save(); render(); }
};
Actions.requestDone = d => {
  const request = state.calls.find(c=>c.id===d.id && c.venueId===myVenue().id && c.status==='taken');
  if (!request) return render();
  Tables.answer(request.id); Store.save(); render();
};
Actions.requestConfirm = d => {
  const request = state.calls.find(c=>c.id===d.id && c.venueId===myVenue().id && c.kind==='order' && c.status==='closed' && !c.rejected);
  if (!request || request.confirmedAt || request.outcomeIssue) return render();
  request.confirmedAt=Date.now(); Store.save(); render();
};
Actions.requestCorrect = d => {
  const request = state.calls.find(c=>c.id===d.id && c.venueId===myVenue().id && c.kind==='order' && c.status==='closed' && c.completedByTimer);
  if (!request) return render();
  UI.modal(t('mix.correctOutcome'),`<form class="stack" data-form="requestCorrect" data-id="${request.id}">
    ${UI.select(t('mix.correctOutcome'),'result',[['progress',t('mix.stillWorking')],['issue',t('mix.qrNotDone')]],'progress')}
    ${UI.area(t('mix.reason'),'reason','',{attrs:'required minlength="3" maxlength="200"'})}
    ${UI.error()}${UI.submit(t('common.save'))}</form>`);
};
Forms.requestCorrect = (d,form) => {
  const request = state.calls.find(c=>c.id===form.dataset.id && c.venueId===myVenue().id && c.kind==='order' && c.status==='closed' && !c.rejected);
  if (!request || !['progress','issue'].includes(d.result) || d.reason.trim().length<3) return formError(form,t('error.reason'));
  const issue={at:Date.now(),result:d.result,reason:d.reason.trim()};
  (request.corrections ||= []).push(issue); request.confirmedAt=0;
  if (d.result==='progress') { request.status='taken'; request.dueAt=Date.now()+5*MIN; request.completedByTimer=false; request.outcomeIssue=null; }
  else request.outcomeIssue=issue;
  Store.save(); UI.closeModal(); render();
};
/** `tableId` in the address highlights the orders of one table and fades all others. */
Pages.business.orders = tableId => {
  const v = myVenue(), all = myOrders(), today = startOfDay(), columns = BOARD_COLUMNS[v.workflow].filter(k=>k!=='delivering' || v.delivery || all.some(o=>o.status==='delivering')), table = tableId ? Tables.get(v, tableId) : null, mine = new Set(table ? Tables.orders(v, table).map(o => o.id) : []), filter = table ? '' : Board.filter, first = (a, b) => mine.has(b.id) - mine.has(a.id);
  const requests = state.calls.filter(c => c.venueId === v.id && (c.status !== 'closed' || c.closedAt >= today));
  const shown = all.filter(o => Orders.isLive(o) || cashDue(o) || o.status === 'completed' && o.history.at(-1).at >= today), list = shown.filter(o => !filter || o.type === filter);
  const col = s => s === 'inprogress' ? list.filter(o => Orders.isLive(o) && o.status !== 'new') : list.filter(o => o.status === s);
  const qrCol = s => (filter && filter !== 'dinein' ? [] : requests.filter(c => s === 'new' ? c.status === 'new' : s === 'inprogress' || s === 'preparing' ? c.status === 'taken' : s === 'completed' ? c.status === 'closed' : false));
  const live = c => shown.filter(o => Orders.isLive(o) && (!c || o.type === c)).length + (!c || c === 'dinein' ? requests.filter(r=>r.status!=='closed').length : 0);
  const filters = [['', t('board.all')], ...CHANNELS.filter(c => entryTypes(v).includes(c) || live(c)).map(c => [c, t('type.' + c), CHANNEL_ICON[c]])];
  return shopShortcuts(v) + workTitle(t('biz.orders'), t('board.sub'), `${UI.iconBtn(state.sound ? 'sound' : 'mute', t(state.sound ? 'board.soundOff' : 'board.soundOn'), 'sound')}${UI.btn(t('sound.title'), 'soundsOpen', { cls: 'light' })}${v.pickup || v.delivery ? UI.btn(t('board.simulate'), 'simulate', { ic: 'plus', cls: 'ink' }) : ''}`) +
    (table ? `<div class="focus-bar" role="status"><b>${t('table.n', { n: esc(table.name) })}</b><span class="grow">${mine.size ? t('board.focus', { n: plural(mine.size, 'orders') }) : t('board.focusNone')}</span>${UI.btn(t('board.focusTable'), 'tableOpen', { id: table.id, cls: 'light small' })}<a class="btn small ink" href="#business/orders">${t('board.focusOff')}</a></div>` : '') + `<div class="board-tools"><div class="chips" role="group" aria-label="${t('order.type')}">${filters.map(([c, label, ic]) => `<button class="chip ${filter === c ? 'active' : ''}" aria-pressed="${filter === c}" data-act="boardFilter" data-value="${c}">${ic ? icon(ic) : ''}${label} <b class="num">${live(c)}</b></button>`).join('')}</div>
      ${v.pickup || v.delivery ? `<div class="row wrap"><span class="sm muted">${t('flow.title')}</span>${UI.segment([['simple', t('flow.simple')], ['full', t('flow.full')]], v.workflow, 'workflow')}</div>${v.workflow === 'simple' ? `<div class="row wrap"><span class="sm muted">${t('mix.timedMode')}</span>${UI.segment([['off',t('mix.timedOff')],['on',t('mix.timedOn')]],v.timedOrders?'on':'off','timedMode')}</div>` : ''}` : ''}</div>
    <div class="board ${v.workflow} ${mine.size ? 'focused' : ''}" data-keep-scroll="board" tabindex="0" role="region" aria-label="${t('biz.orders')}">${columns.map(s => { const items = col(s), qr = qrCol(s); return `<section class="column col-${s}"><header><span>${t('status.' + s)}</span><span class="num">${items.length + qr.length}</span></header>${qr.sort((a,b)=>a.at-b.at).map(c=>tableRequestTicket(c,v)).join('')}${(s === 'completed' ? items.sort((a, b) => first(a, b) || b.history.at(-1).at - a.history.at(-1).at).filter((o,i)=>i<8 || cashDue(o)) : items.sort(first)).map(o => ticket(o, mine.has(o.id))).join('') || (qr.length ? '' : `<p class="sm muted" style="text-align:center;padding:20px 0">${t('board.empty')}</p>`)}</section>`; }).join('')}</div>`;
};
/** Scrolls to the first highlighted order once, also sideways on a small screen. */
Mounted['business/orders'] = () => {
  if (Board.shown === Route.param) return; Board.shown = Route.param;
  if (Route.param) requestAnimationFrame(() => $('.ticket.focus')?.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' }));
};
Actions.boardTable = d => { Board.shown = ''; UI.closeModal(); go('business', 'orders', d.id); };
Actions.boardFilter = d => { Board.filter = d.value; if (Route.param) go('business', 'orders'); else render(); };
/** Same orders, fewer or more steps. Nothing is lost when a venue switches in the middle of the day. */
Actions.workflow = d => { const v = myVenue(); if (v.workflow === d.value) return;
  if (d.value==='simple' && v.screens?.some(k=>['driver','kitchen'].includes(k))) { render(); return UI.toast(t('mix.staffFlow')); }
  v.workflow = d.value; Store.save(); render(); UI.toast(t('flow.now.' + d.value)); };
Actions.timedMode = d => { const v = myVenue(); v.timedOrders = d.value === 'on'; Store.save(); render(); };
Actions.sound = () => { state.sound = !state.sound; Store.save(); render(); UI.beep(myVenue().sounds.online); };
Actions.soundsOpen = () => { const v = myVenue(); UI.modal(t('sound.title'), `${state.sound ? '' : `<p class="notice amber">${t('sound.isOff')}</p>`}${SOUND_FOR.map(k => `<div class="sound-row">${UI.select(t('sound.for.' + k), 'sound-' + k, Object.keys(SOUNDS).map(s => [s, t('sound.' + s)]), v.sounds[k], `data-change="soundPick" data-key="${k}"`)}${UI.iconBtn('sound', `${t('sound.play')}: ${t('sound.for.' + k)}`, 'soundPlay', { key: k })}</div>`).join('')}<div class="modal-foot">${UI.btn(t('common.ok'), 'close')}</div>`, { sub: t('sound.sub') }); };
Changes.soundPick = el => { myVenue().sounds[el.dataset.key] = el.value; Store.save(); UI.beep(el.value, 0, true); };
Actions.soundPlay = d => UI.beep(myVenue().sounds[d.key], 0, true);
Actions.simulate = () => { const v = myVenue(); if (!v.items.some(i => i.available)) { UI.toast(t('board.noMenu')); return; } Board.known ||= new Set(myOrders().filter(o => o.status === 'new').map(o => o.id)); if (!Orders.simulate(v)) return UI.toast(t('mix.noSimulation')); Store.save(); Board.announce(); render(); };
/** Moves an order only if it is still in the state the button was drawn for. */
Actions.advance = d => { const o = Orders.get(d.id), next = Orders.next(o); if (!next || o.failed || (d.status && d.status !== o.status) || o.status === 'new') return; Orders.move(o, next); Store.save(); render(); UI.toast(t('board.moved', { id: o.id, s: Orders.label(o).toLowerCase() })); };
Actions.moreTime = d => { const o = Orders.get(d.id); if (!o || !Orders.isLive(o)) return; const due = o.autoCompleteAt || (Orders.acceptedAt(o) || o.createdAt) + o.prep * MIN; o.prep += 5; if (o.autoCompleteAt || o.type === 'dinein') o.autoCompleteAt = due + 5 * MIN; Store.save(); render(); UI.toast(t('board.timeAdded', { id: o.id, n: o.prep })); };

Actions.acceptOpen = d => {
  const o = Orders.get(d.id), v = Venues.get(o.venueId), drive = Orders.drive(o), times = [...new Set([5, 10, 15, 20, 30, 45, 60, 90, v.prep])].sort((a, b) => a - b);
  UI.modal(t('board.acceptTitle', { id: o.id }), `${orderNote(o)}<p>${t('board.acceptText')}</p>${drive ? `<p class="drive">${icon('clock')}${t('drive.one')}: ${driveText(drive)}. ${t('drive.added', { n: o.zoneMins })}</p>` : ''}${v.timedOrders && o.type !== 'dinein' ? `<p class="notice">${t('mix.timedHint')}</p>` : ''}<div class="time-choices">${times.map(n => `<button class="btn ${n === v.prep ? 'green' : 'light'}" data-act="accept" data-id="${o.id}" data-mins="${n}">${n} min</button>`).join('')}</div>`, { sub: t('board.usual', { n: v.prep }) });
};
Actions.accept = d => { const o = Orders.get(d.id); UI.closeModal(); if (!o || o.status !== 'new') { render(); UI.toast(t('board.changed')); return; } const mins = Number(d.mins), timed = o.type === 'dinein' || (myVenue().timedOrders && Orders.isSimple(o)); if (!Number.isFinite(mins) || mins < 1) return render(); Orders.move(o, timed ? 'preparing' : Orders.next(o), { prep: mins, ...(timed ? { autoCompleteAt: Date.now() + mins * MIN } : {}) }); Store.save(); render(); UI.toast(t('board.accepted', { id: o.id, n: d.mins })); };
Actions.timedCorrect = d => {
  const o = myOrders().find(order => order.id === d.id && order.status === 'completed');
  if (!o) return;
  UI.modal(t('mix.correctOutcome'), `<form class="stack" data-form="timedOutcome" data-id="${o.id}">
    <p>${o.id} · ${esc(Orders.who(o))}</p>
    ${UI.select(t('mix.correctOutcome'),'result',[['preparing',t('mix.stillWorking')],['noshow',t('mix.notReceived')]],'noshow')}
    ${UI.select(t('mix.issueType'),'issueType',['noAnswer','wrongAddress','refused','payment','other'].map(key => [key,t('mix.issue.'+key)]),'noAnswer')}
    ${UI.area(t('mix.reason'),'reason','',{attrs:'required minlength="3" maxlength="200"'})}
    ${UI.error()}${UI.submit(t('common.save'),'danger')}</form>`);
};
Forms.timedOutcome = (d, form) => {
  const o = myOrders().find(order => order.id === form.dataset.id && order.status === 'completed');
  if (!o || !['preparing','noshow'].includes(d.result)) return formError(form,t('board.changed'));
  if (!['noAnswer','wrongAddress','refused','payment','other'].includes(d.issueType)) return formError(form,t('error.reason'));
  if (d.reason.trim().length < 3) return formError(form,t('error.reason'));
  delete o.completedByTimer;
  const reason = d.reason.trim();
  const locked = o.paidAt && o.type !== 'dinein';
  const issue = {at:Date.now(),type:d.issueType,reason,from:'completed',to:locked?'completed':d.result};
  (o.fulfillmentIssues ||= []).push(issue);
  o.fulfillmentIssue = issue;
  (o.notes ||= []).push({at:issue.at,text:t('mix.correctOutcome')+' · '+t('mix.issue.'+d.issueType)+' · '+reason});
  if (!locked) { if (o.type === 'dinein') o.paidAt = null; Orders.move(o,d.result,{reason: d.result === 'noshow' ? reason : null}); }
  UI.closeModal(); Store.save(); render();
};
/** Declining an order. For a dish that ran out, staff tick it: the customer sees which one, and it can leave the menu at once. */
Actions.rejectOpen = d => {
  const o = Orders.get(d.id), v = Venues.get(o.venueId), dishes = [...new Map(o.items.map(i => [i.itemId, i])).values()], gone = i => dishes.length === 1 || !byId(v.items, i.itemId)?.available;
  UI.modal(t('board.rejectTitle', { id: o.id }), `<form data-form="reject" data-id="${o.id}"><div class="stack tight">${REJECT_REASONS.map((r, n) => `<label class="radio-card"><input type="radio" name="reason" value="${r}" ${n ? '' : 'checked'}>${t('reject.' + r)}</label>${r !== 'missing' ? '' : `<fieldset class="missing-box"><legend class="label">${t('reject.which')}</legend>${dishes.map(i => `<label class="check"><input type="checkbox" name="missing" value="${esc(i.itemId)}" ${gone(i) ? 'checked' : ''}>${esc(L(i))}</label>`).join('')}<label class="check"><input type="checkbox" name="switchOff" checked>${t('reject.switchOff')}</label></fieldset>`}`).join('')}</div><div class="other-box">${UI.field(t('board.rejectOther'), 'text', '', { attrs: 'maxlength="120"' })}</div>${UI.error()}<div class="modal-foot">${UI.btn(t('common.back'), 'close', { cls: 'light' })}${UI.submit(t('board.rejectBtn'), 'danger')}</div></form>`, { sub: t('board.rejectSub') });
};
Forms.reject = (d, form) => {
  const o = Orders.get(form.dataset.id), v = Venues.get(o.venueId), ids = d.reason === 'missing' ? new FormData(form).getAll('missing') : [];
  if (d.reason === 'other' && d.text.trim().length < 3) return formError(form, t('error.reason')); if (d.reason === 'missing' && !ids.length) return formError(form, t('error.missing'));
  UI.closeModal(); if (!Orders.canReject(o)) { render(); UI.toast(t('board.changed')); return; }
  const missing = ids.map(id => o.items.find(i => i.itemId === id)).map(i => ({ itemId: i.itemId, name: i.name, nameEn: i.nameEn }));
  if (d.switchOff) for (const id of ids) { const item = byId(v.items, id); if (item) item.available = false; }
  Orders.move(o, 'rejected', { reason: d.reason === 'other' ? d.text.trim() : d.reason, ...(missing.length ? { missing } : {}) }); Store.save(); render(); UI.toast(t(missing.length && d.switchOff ? 'board.rejectedOff' : 'board.rejected', { id: o.id }));
};
Actions.noshowOpen = d => UI.confirm(t('board.noshow'), t('board.noshowText'), t('board.noshow'), 'noshowYes', { id: d.id }, 'danger');
Actions.noshowYes = d => { const o = Orders.get(d.id); UI.closeModal(); if (Orders.isLive(o)) { Orders.move(o, 'noshow'); Store.save(); } render(); UI.toast(t('board.noshowDone')); };
