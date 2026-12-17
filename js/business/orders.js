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
    ['home', 'grid', 'biz.dashboard'], ['orders', 'board', 'biz.orders', myOrders().filter(o => o.status === 'new').length], ['reservations', 'calendar', 'biz.reservations', Bookings.waiting(v).length], ['tables', 'table', 'biz.tables', v.dineIn ? Tables.calls(v).length : 0], ['history', 'history', 'biz.history'],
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
    <div><header class="work-head">${UI.iconBtn('burger', t('nav.menu'), 'navToggle', { cls: 'menu-toggle' })}${biz ? `<select id="venue-pick" aria-label="${t('biz.pick')}" data-change="pickVenue">${UI.options(state.venues.filter(x => x.status !== 'rejected').map(x => [x.id, x.name]), v.id)}</select>${v.status === 'active' ? !Modules.takesOrders(v) ? '' : UI.toggle(t(v.accepting ? 'biz.accepting' : 'biz.paused'), 'accepting', v.accepting) : UI.pill(t('vstatus.' + v.status), venueTone[v.status])}` : `<strong>${t('adm.platform')}</strong>`}<span class="grow"></span>${biz && v.status === 'active' && Modules.takesOrders(v) ? `<a class="btn small ink" href="#business/new">${icon('plus')}${t('entry.title')}</a>` : ''}${biz ? `<a class="link hide-mobile" href="#customer/venue/${v.id}">${t('biz.publicPage')}</a>` : ''}<div class="head-tools">${langSwitch()}${Feed.bell()}${accountMenu()}</div></header><main class="work-body">${biz && v.status === 'pending' ? `<p class="notice amber" style="margin-bottom:16px">${t('biz.pendingNotice')}</p>` : ''}${body}</main></div></div>`;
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
  if (o.scheduled) return `<span class="timer warn">${fmtDay(o.scheduled) === t('day.today') ? '' : fmtDay(o.scheduled) + ' '}${fmtTime(o.scheduled)}</span>`;
  if (!Orders.isLive(o)) return `<span class="muted num">${fmtTime(o.history.at(-1).at)}</span>`;
  return `<span class="timer ${Orders.wait(o)}" data-wait="${o.id}" title="${t('board.waiting', { n: Orders.limit(o) })}">${Orders.waitMins(o)} min</span>`;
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
  return `<article class="ticket from-${o.type} ${Orders.wait(o)} ${Board.fresh.has(o.id) ? 'fresh' : ''} ${focus ? 'focus' : ''}" data-ticket="${o.id}"><div class="row between"><button class="ticket-id" data-act="orderDetail" data-id="${o.id}">${o.id}</button>${timer(o)}</div>
    ${UI.channel(o, 'wide')}<span class="row between nowrap"><span>${esc(shortName(Orders.who(o)))}${o.status === 'completed' ? '' : sourceNote(o)}</span>${Orders.isLive(o) ? UI.iconBtn('printer', `${t('slip.print')}: ${o.id}`, 'ticketPrint', { id: o.id, cls: 'mini' }) : ''}</span>
    ${drive && Orders.isLive(o) ? `<span class="drive">${icon('clock')}${driveText(drive)}</span>` : ''}
    ${o.status === 'completed' ? '' : `${orderNote(o)}<ul>${o.items.map(i => `<li><b>${i.qty} × ${esc(L(i))}</b>${itemExtras(i)}${allergy && allergensOf(i, v) ? `<small>${t('dish.allergens')}: ${allergensOf(i, v)}</small>` : ''}</li>`).join('')}</ul>`}
    <div class="row between wrap" style="gap:4px"><strong class="num">${km(o.total)}</strong>${o.changeFrom && o.status !== 'completed' ? `<small>${t('board.change', { n: km(o.changeFrom - o.total) })}</small>` : ''}${Orders.isUnpaid(o) ? `<button class="pill amber" data-act="tableOpen" data-id="${o.tableId}">${t('table.toPay')}</button>` : ''}</div>
    ${cashButton(o)}${dispatchButtons(o)}
    ${act && !o.failed ? `<div class="actions"><button class="btn ${act[2]}" data-act="${act[1]}" data-id="${o.id}" data-status="${o.status}">${t(act[0])}</button>${second}</div>` : ''}</article>`;
}
/** `tableId` in the address highlights the orders of one table and fades all others. */
Pages.business.orders = tableId => {
  const v = myVenue(), all = myOrders(), today = startOfDay(), columns = BOARD_COLUMNS[v.workflow].filter(k=>k!=='delivering' || v.delivery || all.some(o=>o.status==='delivering')), table = tableId ? Tables.get(v, tableId) : null, mine = new Set(table ? Tables.orders(v, table).map(o => o.id) : []), filter = table ? '' : Board.filter, first = (a, b) => mine.has(b.id) - mine.has(a.id);
  const shown = all.filter(o => Orders.isLive(o) || cashDue(o) || o.status === 'completed' && o.history.at(-1).at >= today), list = shown.filter(o => !filter || o.type === filter);
  const col = s => s === 'inprogress' ? list.filter(o => Orders.isLive(o) && o.status !== 'new') : list.filter(o => o.status === s);
  const live = c => shown.filter(o => Orders.isLive(o) && (!c || o.type === c)).length;
  const filters = [['', t('board.all')], ...CHANNELS.filter(c => entryTypes(v).includes(c) || live(c)).map(c => [c, t('type.' + c), CHANNEL_ICON[c]])];
  return shopShortcuts(v) + workTitle(t('biz.orders'), t('board.sub'), `${UI.iconBtn(state.sound ? 'sound' : 'mute', t(state.sound ? 'board.soundOff' : 'board.soundOn'), 'sound')}${UI.btn(t('sound.title'), 'soundsOpen', { cls: 'light' })}${UI.btn(t('board.simulate'), 'simulate', { ic: 'plus', cls: 'ink' })}`) +
    (table ? `<div class="focus-bar" role="status"><b>${t('table.n', { n: esc(table.name) })}</b><span class="grow">${mine.size ? t('board.focus', { n: plural(mine.size, 'orders') }) : t('board.focusNone')}</span>${UI.btn(t('board.focusTable'), 'tableOpen', { id: table.id, cls: 'light small' })}<a class="btn small ink" href="#business/orders">${t('board.focusOff')}</a></div>` : '') + `<div class="board-tools"><div class="chips" role="group" aria-label="${t('order.type')}">${filters.map(([c, label, ic]) => `<button class="chip ${filter === c ? 'active' : ''}" aria-pressed="${filter === c}" data-act="boardFilter" data-value="${c}">${ic ? icon(ic) : ''}${label} <b class="num">${live(c)}</b></button>`).join('')}</div>
      <div class="row wrap"><span class="sm muted">${t('flow.title')}</span>${UI.segment([['simple', t('flow.simple')], ['full', t('flow.full')]], v.workflow, 'workflow')}</div></div>
    <div class="board ${v.workflow} ${mine.size ? 'focused' : ''}" data-keep-scroll="board" tabindex="0" role="region" aria-label="${t('biz.orders')}">${columns.map(s => { const items = col(s); return `<section class="column col-${s}"><header><span>${t('status.' + s)}</span><span class="num">${items.length}</span></header>${(s === 'completed' ? items.sort((a, b) => first(a, b) || b.history.at(-1).at - a.history.at(-1).at).filter((o,i)=>i<8 || cashDue(o)) : items.sort(first)).map(o => ticket(o, mine.has(o.id))).join('') || `<p class="sm muted" style="text-align:center;padding:20px 0">${t('board.empty')}</p>`}</section>`; }).join('')}</div>`;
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
Actions.sound = () => { state.sound = !state.sound; Store.save(); render(); UI.beep(myVenue().sounds.online); };
Actions.soundsOpen = () => { const v = myVenue(); UI.modal(t('sound.title'), `${state.sound ? '' : `<p class="notice amber">${t('sound.isOff')}</p>`}${SOUND_FOR.map(k => `<div class="sound-row">${UI.select(t('sound.for.' + k), 'sound-' + k, Object.keys(SOUNDS).map(s => [s, t('sound.' + s)]), v.sounds[k], `data-change="soundPick" data-key="${k}"`)}${UI.iconBtn('sound', `${t('sound.play')}: ${t('sound.for.' + k)}`, 'soundPlay', { key: k })}</div>`).join('')}<div class="modal-foot">${UI.btn(t('common.ok'), 'close')}</div>`, { sub: t('sound.sub') }); };
Changes.soundPick = el => { myVenue().sounds[el.dataset.key] = el.value; Store.save(); UI.beep(el.value, 0, true); };
Actions.soundPlay = d => UI.beep(myVenue().sounds[d.key], 0, true);
Actions.simulate = () => { const v = myVenue(); if (!v.items.some(i => i.available)) { UI.toast(t('board.noMenu')); return; } Board.known ||= new Set(myOrders().filter(o => o.status === 'new').map(o => o.id)); if (!Orders.simulate(v)) return UI.toast(t('mix.noSimulation')); Store.save(); Board.announce(); render(); };
/** Moves an order only if it is still in the state the button was drawn for. */
Actions.advance = d => { const o = Orders.get(d.id), next = Orders.next(o); if (!next || o.failed || (d.status && d.status !== o.status) || o.status === 'new') return; Orders.move(o, next); Store.save(); render(); UI.toast(t('board.moved', { id: o.id, s: Orders.label(o).toLowerCase() })); };
Actions.moreTime = d => { const o = Orders.get(d.id); o.prep += 5; Store.save(); render(); UI.toast(t('board.timeAdded', { id: o.id, n: o.prep })); };

Actions.acceptOpen = d => {
  const o = Orders.get(d.id), v = Venues.get(o.venueId), drive = Orders.drive(o), times = [...new Set([10, 15, 20, 30, 45, 60, v.prep])].sort((a, b) => a - b).slice(0, 7);
  UI.modal(t('board.acceptTitle', { id: o.id }), `${orderNote(o)}<p>${t('board.acceptText')}</p>${drive ? `<p class="drive">${icon('clock')}${t('drive.one')}: ${driveText(drive)}. ${t('drive.added', { n: o.zoneMins })}</p>` : ''}<div class="time-choices">${times.map(n => `<button class="btn ${n === v.prep ? 'green' : 'light'}" data-act="accept" data-id="${o.id}" data-mins="${n}">${n} min</button>`).join('')}</div>`, { sub: t('board.usual', { n: v.prep }) });
};
Actions.accept = d => { const o = Orders.get(d.id); UI.closeModal(); if (o.status !== 'new') { render(); UI.toast(t('board.changed')); return; } Orders.move(o, Orders.next(o), { prep: Number(d.mins) }); Store.save(); render(); UI.toast(t('board.accepted', { id: o.id, n: d.mins })); };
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
