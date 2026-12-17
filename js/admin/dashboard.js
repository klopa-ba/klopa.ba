'use strict';
/* Admin: platform dashboard and all orders. Every figure is calculated from the shared orders. */

/** Package, contact and empty lists of a new venue. Free months start when it is approved. */
function newAccount(pack = 'start', live = false) {
  const p = Subs.pack(pack) || state.settings.packages[0];
  return { freeUntil: live ? Plans.freeUntil(Date.now()) : null, subs: [{ id: newId('s'), kind: 'package', ref: p.id, price: p.price, from: startOfDay(), to: null }], crm: newCrm(), langs: [], google: { link: '', remind: true } };
}

const Admin = {
  days: 30,
  /** Venue object from a registration form (customer side) or from Admin. */
  newVenue(d) {
    const colors = [['#1f6673', '#a8d5d3'], ['#7c1f1f', '#e8b48a'], ['#35603d', '#c5d6a4'], ['#6a4c8c', '#d6c6ea']][state.venues.length % 4], arts = [...d.types.map(x => byId(state.types, x)?.art), ...Foods.suggest(d.types).map(x => byId(state.foods, x).art), 'mixed', 'salad'].filter(Boolean);
    const slug = fold(d.name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'objekat'; let id = slug, n = 2; while (Venues.get(id)) id = `${slug}-${n++}`;
    const open = { open: '08:00', close: '22:00' };
    const v = { id, name: d.name.trim(), city: d.city, types: d.types, foods: d.foods, cuisines: [], halal: false, color: colors[0], cover: colors[1], logo: d.name.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase(), art: [...new Set(arts)].slice(0, 3), owner: d.owner.trim(), phone: d.phone.trim(), address: d.address.trim(), desc: (d.desc || '').trim(), descEn: '',
      status: state.settings.reviewVenues ? 'pending' : 'active', accepting: true, delivery: true, pickup: true, workflow: 'full', dineIn: false, tables: [], loyalty: newLoyalty(), staff: newStaff(d.owner.trim(), d.phone.trim()), prep: 20, limits: { dinein: state.settings.lateMinutes, pickup: state.settings.lateMinutes }, notice: '', noticeEn: '', noticeIn: 'both', sounds: newSounds(), promos: [], hours: Array.from({ length: 7 }, () => ({ ...open })), holidays: [], pos: CityMap.middle(), zones: ZONES.map(n => ({ n, fee: 1 + n, mins: 5 + n * 5, min: 10, free: null })), area: CityMap.rings(CityMap.middle(), ZONE_KM.slice(0, 2)),
      ...newAccount(d.pack, !state.settings.reviewVenues), messagesLeft: 0, adsBlocked: false, off: [], booking: newBooking(), ratingBase: { avg: 0, count: 0 }, joined: Date.now(), categories: [], items: [], optionGroups: buildOptionGroups() };
    if (d.choice) {
      Object.assign(v,{setupNeeded:true, serviceRequest:d.choice, publicMenu:d.choice.keys.includes('menu'), listed:false, delivery:false, pickup:false, subs:[], off:['daily','marketing','messages','google','loyalty','promotions','reports']});
    }
    Subs.apply(v); return v;
  },
};

Pages.admin.home = () => {
  const n = Admin.days, from = addDays(startOfDay(), 1 - n), list = Stats.between(state.orders, from), done = Stats.completed(list), gmv = Stats.revenue(list), today = Stats.onDay(state.orders, startOfDay());
  const subs = round2(sum(Venues.active().filter(v => !Plans.isFree(v)), Subs.monthly) * n / 30), promo = Marketing.paid(from), income = round2(subs + promo), late = state.invoices.filter(i => Billing.status(i) === 'overdue'), last = monthKey(addMonths(monthStart(), -1)), wait = Billing.waiting(last), asks = Asks.waiting(), remind = state.venues.filter(ATTENTION.remind);
  const group = (items, match) => items.map(x => { const o = done.filter(y => { const v = Venues.get(y.venueId); return v && match(v, x); }); return { label: L(x), value: o.length, tip: km(sum(o, y => y.total)) }; }).sort((a, b) => b.value - a.value);
  const per = Stats.perDay(state.orders, n), pending = state.venues.filter(v => v.status === 'pending'), promos = state.promoRequests.filter(r => r.status === 'pending'), open = state.complaints.filter(c => c.status === 'open');
  const top = state.venues.map(v => { const o = done.filter(x => x.venueId === v.id); return { v, n: o.length, gmv: sum(o, x => x.total), ads: Marketing.paid(from, v) }; }).filter(x => x.n).sort((a, b) => b.gmv - a.gmv).slice(0, 8);
  const shop = (id, tab) => `venue/${encodeURIComponent(`${id}~${tab}`)}`;
  const todo = [...pending.map(v => [`${t('adm.newVenue')}: ${v.name}`, 'venues']), ...asks.map(r => [`${Venues.get(r.venueId).name}: ${Asks.text(r)}`, shop(r.venueId, 'package')]), ...(wait.length ? [[`${t('inv.prepare', { n: wait.length })}: ${monthName(last)}`, 'invoices']] : []), ...late.map(i => [`${t('inv.status.overdue')}: ${i.no}, ${Venues.get(i.venueId).name}`, `invoice/${i.id}`]), ...remind.map(v => [`${v.name}: ${v.crm.remind.text}`, shop(v.id, 'crm')]), ...promos.map(r => [`${t('adm.promoAsk')}: ${Venues.get(r.venueId)?.name}`, 'marketing']), ...state.abuse.filter(x => x.status === 'open').map(x => [`${t('feed.abuse')}: ${Venues.get(x.venueId)?.name}`, 'marketing']), ...open.map(c => [`${t('adm.complaintOn')}: ${Venues.get(c.venueId)?.name}`, 'complaints'])];
  return workTitle(t('adm.dashboard'), t('adm.dashboardSub'), UI.segment([[7, t('adm.days7')], [30, t('adm.days30')]], n, 'adminDays')) +
    `<div class="kpis">${UI.kpi('GMV', km(gmv), t('adm.gmvNote'))}${UI.kpi(t('adm.income'), km(income), t('adm.incomeNote'))}${UI.kpi(t('adm.completed'), done.length, t('adm.today', { n: today.length }))}${UI.kpi(t('adm.activeVenues'), Venues.active().length, t('adm.waiting', { n: pending.length }))}${UI.kpi(t('adm.activeCustomers'), new Set(list.map(o => o.customerId).filter(Boolean)).size, t('adm.ofTotal', { n: state.customers.length }))}</div>
    <div class="grid-2 wide-left"><section class="panel"><div class="panel-head"><div><h2>${t('adm.perDay')}</h2><p>${t('adm.perDaySub')}</p></div></div>${UI.bars(per.map(d => ({ value: Stats.completed(d.orders).length, label: fmtDate(d.day).replace('. ', '.'), day: d.day, gmv: Stats.revenue(d.orders) })), { label: t('adm.perDay'), tip: x => `${fmtDate(x.day)}\n${plural(x.value, 'orders')}\n${km(x.gmv)}` })}</section>
      <section class="panel"><h2 style="margin-bottom:8px">${t('adm.todo')} ${UI.count(todo.length)}</h2><div class="todo-list">${todo.slice(0, 9).map(([label, page]) => `<a class="list-line" href="#admin/${page}"><span class="grow">${esc(label)}</span><span class="link">${t('adm.open')}</span></a>`).join('') || `<p class="muted sm">${t('adm.allDone')}</p>`}</div></section></div>
    <div class="grid-2"><section class="panel"><div class="panel-head"><h2>${t('adm.byCity')}</h2></div>${UI.hbars(group(state.cities, (v, c) => v.city === c.id), t('adm.byCity'))}</section><section class="panel"><div class="panel-head"><h2>${t('adm.byType')}</h2></div>${UI.hbars(group(state.types, (v, c) => v.types.includes(c.id)).filter(x => x.value), t('adm.byType'))}</section></div>
    <div class="grid-2 wide-left"><section class="panel"><div class="panel-head"><h2>${t('adm.topVenues')}</h2></div>${UI.table([t('order.venue'), '>' + t('cash.orders'), '>GMV', '>' + t('adm.promoIncome')], top.map(x => `<tr><td><button class="link" data-act="venueManage" data-id="${x.v.id}">${esc(x.v.name)}</button><small>${esc(Venues.cityName(x.v))}</small></td><td class="right num">${x.n}</td><td class="right num">${km(x.gmv)}</td><td class="right num">${x.ads ? km(x.ads) : '–'}</td></tr>`))}</section>
      <section class="panel"><div class="panel-head"><h2>${t('adm.incomeSplit')}</h2></div>${UI.hbars([{ label: t('adm.promoIncome'), value: promo, show: km(promo) }, { label: t('inv.plans'), value: subs, show: km(subs) }], t('adm.incomeSplit'))}<small style="display:block;margin-top:14px">${t('adm.incomeSplitNote')}</small></section></div>`;
};
Actions.adminDays = d => { Admin.days = Number(d.value); render(); };

/* ---------------- All orders ---------------- */
const AdminOrders = { q: '', city: '', venue: '', status: '', from: '', to: '', pageNo: 0 };
Pages.admin.orders = () => {
  const f = AdminOrders, q = fold(f.q.trim()), to = f.to ? addDays(new Date(f.to + 'T00:00').getTime(), 1) : Infinity, from = f.from ? new Date(f.from + 'T00:00').getTime() : 0;
  const list = Stats.between(state.orders, from, to).filter(o => { const v = Venues.get(o.venueId); return (!f.city || v?.city === f.city) && (!f.venue || o.venueId === f.venue) && (!f.status || o.status === f.status) && (!q || fold(`${o.id} ${Orders.who(o)} ${o.phone} ${v?.name}`).includes(q)); }).reverse();
  const size = 20, pages = Math.max(1, Math.ceil(list.length / size)); f.pageNo = Math.min(f.pageNo, pages - 1);
  const sel = (key, label, opts) => `<select class="input" id="ao-${key}" aria-label="${label}" data-change="adminOrders" data-key="${key}">${UI.options([['', label], ...opts], f[key])}</select>`;
  return workTitle(t('adm.orders'), `${plural(list.length, 'orders')}, ${km(Stats.revenue(list))} ${t('adm.completedValue')}`) + `<div class="filter-bar"><input class="input grow" id="ao-q" type="search" data-input="adminOrders" data-key="q" value="${esc(f.q)}" placeholder="${t('adm.searchOrders')}" aria-label="${t('adm.searchOrders')}">${sel('city', t('home.allCities'), state.cities.map(c => [c.id, c.name]))}${sel('venue', t('adm.allVenues'), state.venues.filter(v => !f.city || v.city === f.city).map(v => [v.id, v.name]))}${sel('status', t('adm.allStatuses'), Object.keys(STATUS).map(s => [s, t('status.' + s)]))}
    <label class="row sm">${t('common.fromDate')} <input class="input" id="ao-from" type="date" data-change="adminOrders" data-key="from" value="${f.from}"></label><label class="row sm">${t('common.toDate')} <input class="input" id="ao-to" type="date" data-change="adminOrders" data-key="to" value="${f.to}"></label>${Object.entries(f).some(([k, v]) => k !== 'pageNo' && v) ? `<button class="link" data-act="adminOrdersClear">${t('home.clear')}</button>` : ''}</div>` +
    UI.table([t('order.no'), t('common.date'), t('order.venue'), t('order.customer'), t('order.type'), t('common.status'), '>' + t('cart.total')], list.slice(f.pageNo * size, (f.pageNo + 1) * size).map(o => { const v = Venues.get(o.venueId); return `<tr class="clickable" data-act="orderDetail" data-id="${o.id}"><td><button class="link" data-act="orderDetail" data-id="${o.id}">${o.id}</button></td><td class="num">${fmtWhen(o.createdAt)}</td><td>${esc(v?.name)}<small>${esc(v ? Venues.cityName(v) : '')}</small></td><td>${esc(Orders.who(o))}</td><td>${t('type.' + o.type)}${o.table ? `<small>${t('table.n', { n: esc(o.table) })}</small>` : ''}</td><td>${UI.status(o)}</td><td class="right num">${km(o.total)}</td></tr>`; })) +
    `<div class="pager"><span>${t('common.page', { a: f.pageNo + 1, b: pages })}</span><div class="row">${UI.btn(t('common.prev'), 'adminOrdersPage', { step: -1, cls: 'light small', attrs: f.pageNo ? '' : 'disabled' })}${UI.btn(t('common.next'), 'adminOrdersPage', { step: 1, cls: 'light small', attrs: f.pageNo < pages - 1 ? '' : 'disabled' })}</div></div>`;
};
Changes.adminOrders = Inputs.adminOrders = el => { AdminOrders[el.dataset.key] = el.value; if (el.dataset.key === 'city') AdminOrders.venue = ''; AdminOrders.pageNo = 0; render(); };
Actions.adminOrdersClear = () => { Object.assign(AdminOrders, { q: '', city: '', venue: '', status: '', from: '', to: '', pageNo: 0 }); render(); };
Actions.adminOrdersPage = d => { AdminOrders.pageNo += Number(d.step); render(); };
