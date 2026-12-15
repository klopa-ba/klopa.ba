'use strict';
/* Business: reports. Every figure comes from the same orders as the live board and the cash page.
   Periods end yesterday, so a half-finished day never distorts a comparison. */

const Report = { days: 30, channel: '' };
const REPORT_DAYS = [1, 7, 14, 30];
const dayInText = d => isEnglish() ? dayName(d) : dayName(d).toLowerCase(); // Bosnian writes days in lower case
const WEEK = [1, 2, 3, 4, 5, 6, 0];

/** Orders of the chosen period and of the period it is compared with. */
function reportData(v = myVenue()) {
  const n = Report.days, to = startOfDay(), from = addDays(to, -n), shift = n === 1 ? 7 : n; // yesterday is compared with the same weekday a week earlier
  const all = Orders.of(v.id).filter(o => !Report.channel || o.type === Report.channel);
  const pick = (a, b) => { const list = Stats.between(all, a, b), done = Stats.completed(list), revenue = Stats.revenue(list); return { list, done, revenue, n: done.length, average: done.length ? revenue / done.length : 0, lost: list.filter(o => ['rejected', 'cancelled', 'noshow'].includes(o.status)) }; };
  const now = pick(from, to), before = pick(addDays(from, -shift), addDays(to, -shift));
  const slot = (list, label, title, was) => ({ label, title, list, was: Stats.revenue(was), value: Stats.revenue(list), by: CHANNELS.map(c => Stats.revenue(list.filter(o => o.type === c))) });
  const hourOf = o => new Date(o.createdAt).getHours(), hours = [...now.done, ...before.done].map(hourOf), first = Math.min(...hours), last = Math.max(...hours);
  const slots = n > 1
    ? Array.from({ length: n }, (_, i) => { const day = addDays(from, i); return { ...slot(Stats.onDay(now.done, day), fmtDate(day).replace('. ', '.'), `${dayName(new Date(day).getDay())}, ${fmtDate(day)}`, Stats.onDay(before.done, addDays(day, -shift))), day }; })
    : hours.length ? Array.from({ length: last - first + 1 }, (_, i) => { const h = first + i; return { ...slot(now.done.filter(o => hourOf(o) === h), h + 'h', `${h}:00–${h + 1}:00`, before.done.filter(o => hourOf(o) === h)), hour: h }; }) : [];
  return { v, n, from, to, now, before, slots, hourOf };
}

/* ---------------- Small drawing helpers ---------------- */
const percent = (a, b, digits = 0) => (b ? num(a / b * 100, digits) : '0') + ' %';
const average = list => list.length ? list.reduce((s, x) => s + x, 0) / list.length : 0;
const change = (a, b) => b ? (a - b) / b * 100 : null;
function delta(a, b, goodWhenUp = true) {
  const c = change(a, b); if (c === null) return `<span class="delta">${t('rep.noCompare')}</span>`;
  const flat = Math.abs(c) < .5, up = c > 0;
  return `<span class="delta ${flat ? '' : up === goodWhenUp ? 'good' : 'bad'}">${flat ? '=' : up ? '▲' : '▼'} ${num(Math.abs(c), 1)} %</span> <span>${t('rep.vs')}</span>`;
}
/** Round upper limit for an axis: 1, 2, 2.5 or 5 times a power of ten. */
function niceMax(x) { const p = 10 ** Math.floor(Math.log10(x || 1)); return [1, 2, 2.5, 5, 10].map(m => m * p).find(m => m >= x) || x; }
function spark(values) {
  if (values.length < 3) return ''; const max = Math.max(...values, 1), pts = values.map((x, i) => `${(i / (values.length - 1) * 100).toFixed(1)},${(26 - x / max * 23).toFixed(1)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,28 ${pts} 100,28"/><polyline points="${pts}"/></svg>`;
}
const legend = extra => `<div class="legend">${CHANNELS.filter(c => !Report.channel || c === Report.channel).map(c => `<span><i class="key ${c}"></i>${t('type.' + c)}</span>`).join('')}${extra}</div>`;

/** Revenue stacked by channel; the pale bar behind it shows the compared period. */
function stackedBars(slots, n) {
  const max = niceMax(Math.max(1, ...slots.map(s => Math.max(s.value, s.was)))), every = Math.ceil(slots.length / 10), top = slots.reduce((a, b) => b.value > a.value ? b : a, slots[0]);
  return `<div class="stacked-wrap"><div class="y-axis" aria-hidden="true">${[1, .5, 0].map(f => `<span>${num(max * f, 0).replace(/\B(?=(\d{3})+$)/g, '.')}</span>`).join('')}</div><div class="stacked" role="group" aria-label="${t('rep.revenue')}">${slots.map((s, i) => {
    const tip = [s.title, km(s.value) + ', ' + plural(s.list.length, 'orders'), ...CHANNELS.map((c, k) => s.by[k] ? `${t('type.' + c)}: ${km(s.by[k])}` : '').filter(Boolean), `${t('rep.before')}: ${km(s.was)}`].join('\n');
    const weekend = s.day && [5, 6].includes(new Date(s.day).getDay());
    return `<div class="stack-col ${i >= slots.length / 2 ? 'flip' : ''}" tabindex="0" data-tip="${esc(tip)}" aria-label="${esc(tip)}"><div class="plot">${s.was ? `<b class="was" style="height:${s.was / max * 100}%"></b>` : ''}${s === top && s.value ? `<span class="direct" style="bottom:${s.value / max * 100}%">${km(s.value)}</span>` : ''}<div class="pile" style="height:${s.value / max * 100}%">${CHANNELS.map((c, k) => s.by[k] ? `<i class="key ${c}" style="flex:${s.by[k]}"></i>` : '').join('')}</div></div><span class="axis ${weekend ? 'weekend' : ''}">${(slots.length - 1 - i) % every ? '' : s.label}</span></div>`;
  }).join('')}</div></div>${legend(`<span><i class="key was-key"></i>${t('rep.before')}</span>${n > 1 ? `<span>${t('rep.weekend')}</span>` : ''}`)}`;
}

/** Weekday by hour: darker = more orders. */
function heatmap(r) {
  const count = {}; r.now.done.forEach(o => { const k = new Date(o.createdAt).getDay() + '-' + r.hourOf(o); count[k] = (count[k] || 0) + 1; });
  const hours = r.now.done.map(r.hourOf), first = Math.min(...hours), last = Math.max(...hours), cols = Array.from({ length: last - first + 1 }, (_, i) => first + i), max = Math.max(...Object.values(count), 1);
  return `<div class="heat-scroll" tabindex="0" role="region" aria-label="${t('rep.when')}" data-keep-scroll="heat"><div class="heat" style="--cols:${cols.length}"><span></span>${cols.map(h => `<span>${h}</span>`).join('')}${WEEK.map(d => `<span class="day">${dayName(d).slice(0, 3)}</span>${cols.map(h => { const x = count[d + '-' + h] || 0, tip = `${dayName(d)} ${h}–${h + 1}h\n${plural(x, 'orders')}`; return `<i data-tip="${esc(tip)}" style="--v:${Math.round(x / max * 100)}%"></i>`; }).join('')}`).join('')}</div></div>
    <div class="legend"><span>0</span><span class="heat-scale" aria-hidden="true"></span><span>${t('rep.moreOrders', { n: max })}</span></div>`;
}

/** Dishes sold in a list of orders: id -> {name, qty, value}. */
function soldItems(list) {
  const map = new Map();
  for (const o of list) for (const i of o.items) { const x = map.get(i.itemId) || { id: i.itemId, name: i.name, nameEn: i.nameEn, qty: 0, value: 0 }; x.qty += i.qty; x.value = round2(x.value + i.qty * i.unit); map.set(i.itemId, x); }
  return map;
}

/* ---------------- Plain-language findings ---------------- */
function findings(r, items, was) {
  const out = [], hours = {}; r.now.done.forEach(o => { const h = r.hourOf(o); hours[h] = (hours[h] || 0) + 1; });
  const peak = Object.keys(hours).map(Number).sort((a, b) => (hours[b] + (hours[b + 1] || 0)) - (hours[a] + (hours[a + 1] || 0)))[0];
  if (peak != null) out.push(['clock', t('rep.find.peak', { a: peak, b: peak + 2, p: percent(hours[peak] + (hours[peak + 1] || 0), r.now.n) })]);
  if (r.n > 1) { const per = WEEK.map(d => ({ d, v: average(r.slots.filter(s => new Date(s.day).getDay() === d).map(s => s.value)) })).sort((a, b) => b.v - a.v); out.push(['chart', t('rep.find.days', { a: dayInText(per[0].d), av: km(per[0].v), b: dayInText(per.at(-1).d), bv: km(per.at(-1).v) })]); }
  if (!Report.channel) { const moves = CHANNELS.map(c => { const now = Stats.revenue(r.now.done.filter(o => o.type === c)), old = Stats.revenue(r.before.done.filter(o => o.type === c)); return { c, d: now - old }; }).sort((a, b) => Math.abs(b.d) - Math.abs(a.d))[0]; if (r.before.n && Math.abs(moves.d) >= 1) out.push([CHANNEL_ICON[moves.c], t(moves.d > 0 ? 'rep.find.up' : 'rep.find.down', { c: t('type.' + moves.c), n: km(Math.abs(moves.d)) })]); }
  const rise = [...items.values()].map(x => ({ x, d: x.qty - (was.get(x.id)?.qty || 0) })).sort((a, b) => b.d - a.d)[0];
  if (r.n > 1 && r.before.n && rise?.d > 1) out.push(['star', t('rep.find.dish', { n: L(rise.x), d: rise.d })]);
  return out.map(([ic, text]) => `<li>${icon(ic)}<span>${esc(text)}</span></li>`).join('');
}

/* ---------------- Page ---------------- */
Pages.business.reports = () => {
  const r = reportData(), { v, n, now, before, slots } = r, label = t('rep.period' + n);
  const filters = `<div class="filter-bar">${UI.segment(REPORT_DAYS.map(d => [d, t('rep.days' + d)]), n, 'reportDays')}<select class="input" id="rep-channel" aria-label="${t('order.type')}" data-change="reportChannel">${UI.options([['', t('rep.allChannels')], ...CHANNELS.map(c => [c, t('type.' + c)])], Report.channel)}</select><span class="grow"></span>${UI.btn(t('rep.csv'), 'reportCsv', { ic: 'download', cls: 'light small', attrs: now.n ? '' : 'disabled' })}</div>`;
  const range = n === 1 ? `${dayName(new Date(r.from).getDay())}, ${fmtDate(r.from)}` : `${fmtDate(r.from)} – ${fmtDate(addDays(r.to, -1))}`;
  if (!now.n) return workTitle(t('biz.reports'), range) + filters + UI.empty(t('rep.noneTitle'), t('rep.noneText'), '', 'coffee');

  const c = change(now.revenue, before.revenue), items = soldItems(now.done), was = soldItems(before.done), ranked = [...items.values()].sort((a, b) => b.value - a.value), food = sum(ranked, x => x.value);
  const guests = new Map(); now.done.forEach(o => { if (o.customerId) guests.set(o.customerId, (guests.get(o.customerId) || 0) + 1); });
  const headline = c === null ? t('rep.headPlain', { p: label, n: km(now.revenue) }) : t(Math.abs(c) < .5 ? 'rep.headSame' : c > 0 ? 'rep.headUp' : 'rep.headDown', { p: label, n: km(now.revenue), c: num(Math.abs(c), 1) });
  const kpi = (title, value, note, values) => `<div class="kpi rep-kpi"><span>${title}</span><b class="num">${value}</b><small>${note}</small>${values ? spark(values) : ''}</div>`, many = n > 1 ? slots : null;

  // Channels
  const channels = CHANNELS.map(ch => { const list = now.done.filter(o => o.type === ch), revenue = Stats.revenue(list); return { ch, list, revenue, old: Stats.revenue(before.done.filter(o => o.type === ch)) }; }).filter(x => x.revenue || x.old);
  const channelRows = channels.map(x => `<div class="channel-row"><div class="row between"><strong>${t('type.' + x.ch)}</strong><strong class="num">${km(x.revenue)}</strong></div><div class="track"><i class="key ${x.ch}" style="width:${x.revenue / now.revenue * 100}%"></i></div><div class="row between wrap"><small>${plural(x.list.length, 'orders')}, ${percent(x.revenue, now.revenue)}</small><small>${t('rep.avgN', { n: km(x.list.length ? x.revenue / x.list.length : 0) })}</small><small>${delta(x.revenue, x.old)}</small></div></div>`).join('');
  // Categories
  const cats = v.categories.map(k => ({ label: L(k), value: sum(ranked.filter(x => byId(v.items, x.id)?.cat === k.id), x => x.value) })).filter(x => x.value).sort((a, b) => b.value - a.value);
  // Dishes
  const dishRows = ranked.slice(0, 10).map((x, i) => `<tr><td class="num muted">${i + 1}</td><td><strong>${esc(L(x))}</strong></td><td class="right num">${x.qty}</td><td class="right num">${km(x.value)}</td><td class="right num">${percent(x.value, food, 1)}</td><td class="right">${trend(x.qty, was.get(x.id)?.qty || 0)}</td></tr>`);
  const slow = v.items.filter(i => i.available && !i.daily).map(i => ({ i, qty: items.get(i.id)?.qty || 0 })).sort((a, b) => a.qty - b.qty).slice(0, 5);
  // Speed
  const took = now.done.filter(o => !o.scheduled && Orders.acceptedAt(o)), minutes = (a, b) => (b - a) / MIN, kitchen = took.filter(o => Orders.statusTime(o, 'ready')), fromKitchen = kitchen.length > 0;
  const prep = (fromKitchen ? kitchen : took).map(o => ({ h: r.hourOf(o), m: minutes(Orders.acceptedAt(o), fromKitchen ? Orders.statusTime(o, 'ready') : Orders.statusTime(o, 'completed')) })).sort((a, b) => a.m - b.m), mins = x => x.length ? Math.round(average(x.map(y => y.m))) + ' min' : '–';
  const speed = [[t('rep.speed.accept'), took.length ? num(average(took.map(o => minutes(o.createdAt, Orders.acceptedAt(o)))), 1) + ' min' : '–'], [t(fromKitchen ? 'rep.speed.prep' : 'rep.speed.total'), mins(prep)], [t('rep.speed.p90'), prep.length ? Math.round(prep[Math.ceil(prep.length * .9) - 1].m) + ' min' : '–'], [t('rep.speed.lunch'), mins(prep.filter(x => x.h >= 11 && x.h < 15))], [t('rep.speed.dinner'), mins(prep.filter(x => x.h >= 17 && x.h < 22))]];
  // Delivery areas
  const rides = took.filter(o => o.type === 'delivery'), onTime = o => Orders.statusTime(o, 'completed') <= Orders.eta(o) + 5 * MIN;
  const zones = [...new Set(rides.map(o => o.zone))].map(z => { const x = rides.filter(o => o.zone === z); return { z, n: x.length, mins: average(x.map(o => minutes(o.createdAt, Orders.statusTime(o, 'completed')))), ok: x.filter(onTime).length, revenue: Stats.revenue(x) }; }).sort((a, b) => a.z - b.z);
  // Tables
  const seated = now.done.filter(o => o.type === 'dinein'), names = [...new Set(seated.map(o => o.table))], stays = seated.filter(o => o.paidAt).map(o => minutes(o.createdAt, o.paidAt));
  const tables = names.map(x => { const list = seated.filter(o => o.table === x); return { label: t('table.n', { n: x }), value: Stats.revenue(list), n: list.length }; }).sort((a, b) => b.value - a.value);
  // Lost orders and money
  const lost = {}; now.lost.forEach(o => { const k = o.status === 'rejected' ? (TEXTS['reject.' + o.reason] ? t('reject.' + o.reason) : o.reason || t('reject.other')) : t('status.' + o.status); (lost[k] ||= { n: 0, v: 0 }).n++; lost[k].v += o.total; });
  const fees = sum(now.done, o => o.fee), discounts = sum(now.done, o => o.discount || 0), codes = sum(now.done, o => o.promoCut || 0), plan = round2(sum(Subs.open(v), s => s.price) * (Plans.isFree(v) ? 0 : n / 30)), ads = Marketing.paid(r.from, v);
  // Menu visits and what promotion brought. Estimates: orders are counted when they follow a visit from a paid row, a message or a code.
  const visits = Track.sum(v, r.from, r.to, 'n'), scans = Track.sum(v, r.from, r.to, 'q'), self = now.list.filter(o => o.source !== 'staff').length, returns = promoReturn(v, r.from, r.to);
  const line = (a, b, strong = false) => `<div class="list-line"><span class="grow">${strong ? `<strong>${a}</strong>` : a}</span>${strong ? `<strong class="num">${b}</strong>` : `<span class="num">${b}</span>`}</div>`;
  const often = [['rep.once', x => x === 1], ['rep.twice', x => x === 2 || x === 3], ['rep.often', x => x > 3]].map(([k, test]) => ({ label: t(k), value: [...guests.values()].filter(test).length }));
  const panel = (title, sub, body, cls = '') => `<section class="panel ${cls}"><div class="panel-head"><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div></div>${body}</section>`;

  return workTitle(t('biz.reports'), `${range}. ${t('rep.compare' + (n === 1 ? 'Day' : ''), { n })}`) + filters + `<p class="rep-head">${headline}</p>
    <div class="kpis">${kpi(t('rep.revenue'), km(now.revenue), delta(now.revenue, before.revenue), many?.map(s => s.value))}${kpi(t('cash.orders'), now.n, delta(now.n, before.n), many?.map(s => s.list.length))}${kpi(t('biz.average'), km(now.average), delta(now.average, before.average), many?.map(s => s.list.length ? s.value / s.list.length : 0))}${kpi(t('rep.lost'), now.lost.length, t('rep.lostNote', { p: percent(now.lost.length, now.list.length, 1), n: km(sum(now.lost, o => o.total)) }))}</div>
    ${panel(t(n > 1 ? 'rep.byDay' : 'rep.byHour'), t('rep.byDaySub'), stackedBars(slots, n), 'spaced')}
    <div class="grid-2 wide-left">${panel(t('rep.channels'), '', channelRows)}<section class="panel insight"><h2>${t('rep.findTitle')}</h2><ul>${findings(r, items, was)}</ul></section></div>
    ${n > 1 ? `<div class="grid-2 wide-left">${panel(t('rep.when'), t('rep.whenSub'), heatmap(r))}${panel(t('rep.guests'), t('rep.guestsSub', { n: guests.size }), UI.hbars(often, t('rep.guests')) + `<small style="display:block;margin-top:12px">${t('rep.guestsNote')}</small>`)}</div>` : ''}
    <div class="grid-2 wide-left">${panel(t('rep.top'), '', UI.table(['#', t('rep.dish'), '>' + t('rep.qty'), '>' + t('rep.revenue'), '>' + t('rep.share'), '>' + t('rep.trend')], dishRows))}
      <div class="stack">${panel(t('rep.cats'), '', UI.hbars(cats.map(x => ({ ...x, show: km(x.value), tip: percent(x.value, food, 1) })), t('rep.cats')))}${n > 1 ? panel(t('rep.slow'), t('rep.slowSub'), slow.map(x => line(esc(L(x.i)), t('rep.pcs', { n: x.qty }))).join('')) : ''}</div></div>
    <div class="grid-2 wide-left">${panel(t('roi.title'), t('roi.sub'), UI.table([t('roi.what'), '>' + t('roi.cost'), '>' + t('cash.orders'), '>' + t('rep.revenue'), '>' + t('roi.back')], returns.map(x => `<tr><td><strong>${t(x.id === 'codes' ? 'code.title' : 'mkt.kind.' + x.id)}</strong></td><td class="right num">${km(x.cost)}</td><td class="right num">${x.n}</td><td class="right num">${km(x.value)}</td><td class="right num">${x.cost ? `${num(x.value / x.cost, 1)} ×` : '–'}</td></tr>`), t('roi.none')) + `<small class="under">${t('roi.note')}</small>`)}${Report.channel ? '' : panel(t('visit.title'), t('visit.sub'), line(t('visit.all'), visits) + line(t('visit.qr'), scans) + line(t('visit.orders'), self) + line(t('visit.rate'), visits ? percent(Math.min(self, visits), visits, 1) : '–', true))}</div>
    <div class="grid-3">${panel(t('rep.speed'), t('rep.speedSub'), speed.map(x => line(...x)).join(''))}
      ${!Report.channel || Report.channel === 'delivery' ? panel(t('rep.zones'), t('rep.zonesSub'), UI.table([t('zone.one'), '>' + t('rep.qtyShort'), '>' + t('rep.avgTime'), '>' + t('rep.onTime')], zones.map(z => `<tr><td>${zoneName(z.z)}</td><td class="right num">${z.n}</td><td class="right num">${Math.round(z.mins)} min</td><td class="right num">${percent(z.ok, z.n)}</td></tr>`))) : ''}
      ${seated.length ? panel(t('rep.tables'), t('rep.tablesSub', { n: Math.round(average(stays)), a: km(Stats.revenue(seated) / seated.length) }), UI.hbars(tables.slice(0, 6).map(x => ({ ...x, show: km(x.value), tip: plural(x.n, 'orders') })), t('rep.tables'))) : ''}
      ${panel(t('rep.money'), '', line(t('cash.food'), km(sum(now.done, o => o.subtotal))) + line(t('cash.fees'), km(fees)) + (discounts ? line(t('loy.receipt'), km(-discounts)) : '') + (codes ? line(t('code.title'), km(-codes)) : '') + (plan ? line(t('rep.plan'), km(-plan)) : '') + (ads ? line(t('mkt.ads'), km(-ads)) : '') + line(t('rep.left'), km(now.revenue - plan - ads), true))}
      ${panel(t('rep.lostWhy'), '', Object.entries(lost).sort((a, b) => b[1].n - a[1].n).map(([k, x]) => line(`${esc(k)} (${x.n})`, km(x.v))).join('') || `<p class="muted sm">${t('rep.lostNone')}</p>`)}</div>
    <details class="panel rep-table"><summary>${t(n > 1 ? 'rep.tableDays' : 'rep.tableHours')}</summary>${UI.table([t(n > 1 ? 'common.date' : 'rep.hour'), '>' + t('cash.orders'), ...CHANNELS.map(x => '>' + t('type.' + x)), '>' + t('cart.total'), '>' + t('rep.before')], slots.map(s => `<tr><td>${s.title}</td><td class="right num">${s.list.length}</td>${s.by.map(x => `<td class="right num">${km(x)}</td>`).join('')}<td class="right num"><strong>${km(s.value)}</strong></td><td class="right num">${km(s.was)}</td></tr>`))}</details>`;
};
/** Change in pieces sold; a dish with no earlier sales is new in the ranking. */
const trend = (a, b) => a === b ? '<span class="delta">=</span>' : `<span class="delta ${a > b ? 'good' : 'bad'}">${a > b ? '▲' : '▼'} ${Math.abs(a - b)}</span>`;

Actions.reportDays = d => { Report.days = Number(d.value); render(); };
Changes.reportChannel = el => { Report.channel = el.value; render(); };
/** Excel with Bosnian settings expects semicolons and decimal commas. */
Actions.reportCsv = () => {
  const { v, n, from, to, slots } = reportData(), money = x => num(x, 2);
  const rows = [[t(n > 1 ? 'common.date' : 'rep.hour'), t('cash.orders'), ...CHANNELS.map(c => `${t('type.' + c)} (KM)`), `${t('rep.discounts')} (KM)`, `${t('cart.total')} (KM)`], ...slots.map(s => [s.day ? isoDay(s.day) : s.title, s.list.length, ...s.by.map(money), money(sum(s.list, o => (o.discount || 0) + (o.promoCut || 0))), money(s.value)])];
  saveCsv(`klopa-${v.id}-${isoDay(from)}-${isoDay(addDays(to, -1))}.csv`, rows);
};
/** Saves rows as a file that Excel opens directly. */
function saveCsv(name, rows) {
  const cell = x => `"${String(x).replace(/"/g, '""')}"`, a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + rows.map(r => r.map(cell).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); UI.toast(t('rep.csvDone'));
}
