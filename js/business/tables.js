'use strict';
/* Business: live table overview, bills, table setup and printable QR codes. */

let tablesTab = 'live';
const tableTone = { free: '', new: 'accent', cooking: 'amber', served: 'blue', waiter: 'red', bill: 'red' };

Pages.business.tables = () => {
  const v = myVenue();
  if (!v.dineIn && Route.role==='admin') return tablesSetup(v);
  if (!v.dineIn) return workTitle(t('biz.tables'), t('table.sub')) + UI.empty(t('table.offTitle'), t('table.offText'), UI.btn(t('table.turnOn'), 'moduleOn', { id: 'tables' }), 'cevapi');
  return workTitle(t('biz.tables'), t('table.sub'), moduleSwitch(v, 'tables')) + tablesSetup(v) + qrRulesForm(v);
};
function qrRulesForm(v) {
  const rules = v.qrRules || {};
  const field = (key,value,min,max) => UI.field(t('mix.qr.'+key),key,rules[key] ?? value,{type:'number',attrs:`min="${min}" max="${max}"`});
  return `<form class="panel stack" data-form="qrRules"><h2>${t('mix.qrSettings')}</h2>
    <div class="field-row">${field('session',180,5,720)}${field('callCooldown',60,0,600)}${field('orderCooldown',30,0,600)}${field('reminder',2,1,120)}${field('escalation',4,1,120)}${field('autoClose',30,1,240)}</div>
    ${UI.error()}${UI.submit(t('common.save'))}</form>`;
}
Forms.qrRules = (data,form) => {
  const values = Object.fromEntries(['session','callCooldown','orderCooldown','reminder','escalation','autoClose'].map(key=>[key,Number(data[key])]));
  if (!Number.isInteger(values.session) || values.session<5 || values.session>720
    || !Number.isInteger(values.callCooldown) || values.callCooldown<0 || values.callCooldown>600
    || !Number.isInteger(values.orderCooldown) || values.orderCooldown<0 || values.orderCooldown>600
    || !Number.isInteger(values.reminder) || values.reminder<1 || values.reminder>120
    || !Number.isInteger(values.escalation) || values.escalation<values.reminder || values.escalation>120
    || !Number.isInteger(values.autoClose) || values.autoClose<values.escalation || values.autoClose>240) return formError(form,t('error.date'));
  myVenue().qrRules=values; Store.save(); render(); UI.toast(t('common.saved'));
};
Actions.tablesTab = d => { tablesTab = d.value; render(); };
const areasOf = v => [...new Set(v.tables.map(x => x.area))];

/* ---------------- Live overview ---------------- */
function tablesLive(v) {
  const all = v.tables.map(x => ({ x, i: Tables.info(v, x) })), busy = all.filter(a => a.i.orders.length), seats = sum(v.tables, x => x.seats);
  const late = all.filter(a => a.i.oldest && Orders.wait(a.i.oldest) === 'late').length, mins = at => Math.max(0, Math.floor((Date.now() - at) / MIN));
  const card = ({ x, i }) => `<button class="table-card is-${i.status} ${i.oldest ? Orders.wait(i.oldest) : ''}" data-act="tableOpen" data-id="${x.id}"><span class="row between"><b>${esc(x.name)}</b>${UI.pill(t('table.status.' + i.status), tableTone[i.status])}</span>
    ${i.orders.length ? `<span class="num total">${km(i.total)}</span><small>${t('table.sitting', { n: mins(i.since) })}</small>${i.oldest ? `<span class="row between table-wait"><small>${t('table.waitsFood')}</small>${timer(i.oldest)}</span>` : ''}${i.calls.length ? `<span class="row between table-wait"><small>${t('table.waitsCall')}</small><span class="timer ${mins(i.calls[0].at) >= 5 ? 'late' : 'warn'}">${mins(i.calls[0].at)} min</span></span>` : ''}` : `<span class="total muted">–</span><small>${t('table.seats', { n: x.seats })}</small>`}${(b => b ? `<small class="table-book">${icon('calendar')}${t('book.atTable', { n: fmtTime(b.at), g: esc(shortName(b.name)) })}</small>` : '')(Bookings.next(v, x))}</button>`;
  return `<div class="kpis">${UI.kpi(t('table.busy'), `${busy.length}/${all.length}`, t('table.seatsAll', { n: seats }))}${UI.kpi(t('table.openBills'), km(sum(busy, a => a.i.total)), t('table.openBillsNote'))}${UI.kpi(t('table.calls'), Tables.calls(v).length, t('table.callsNote'))}${UI.kpi(t('table.late'), late, t('table.lateNote', { n: v.limits.dinein }))}${UI.kpi(t('table.todayOrders'), Stats.onDay(myOrders(), startOfDay()).filter(o => o.type === 'dinein').length, t('type.dinein'))}</div>
    ${areasOf(v).map(area => `<section class="table-area"><h2>${esc(area) || t('table.noArea')}</h2><div class="table-grid">${all.filter(a => a.x.area === area).map(card).join('')}</div></section>`).join('')}`;
}

Actions.tableOpen = d => {
  const v = myVenue(), table = Tables.get(v, d.id); if (!table) return;
  const i = Tables.info(v, table), guests = [...new Set(i.orders.map(o => o.customerId).filter(Boolean))].filter(id => Loyalty.isReady(v, id, 'dinein')), reward = id => Loyalty.value(v, i.orders.filter(o => o.customerId === id));
  UI.modal(`${t('table.n', { n: esc(table.name) })} ${UI.pill(t('table.status.' + i.status), tableTone[i.status])}`, `
    ${i.calls.map(c => `<div class="notice red row between"><span>${t('table.alert.' + c.kind, { n: esc(table.name) })}, ${fmtTime(c.at)}</span>${UI.btn(t('table.answered'), 'callDone', { id: c.id, table: table.id, cls: 'light small' })}</div>`).join('')}
    ${i.orders.length ? `<div class="receipt-shadow"><div class="receipt">${i.orders.map(o => `<div class="receipt-line"><strong>${o.id}, ${esc(shortName(Orders.who(o)))}</strong>${UI.status(o)}</div>${orderNote(o)}${o.items.map(x => orderLine(x, v)).join('')}${o.promo ? `<div class="receipt-line"><span>${t('code.one')} ${esc(o.promo)}</span><span class="num">${km(-o.promoCut)}</span></div>` : ''}<div class="receipt-sep"></div>`).join('')}<div class="receipt-total" style="border:0;margin:0;padding:0"><span>${t('table.toCollect')}</span><span class="num" id="table-total" data-total="${i.total}">${km(i.total)}</span></div></div></div>` : `<p class="muted">${t('table.empty')}</p>`}
    <form data-form="settle" data-id="${table.id}">${guests.map(id => { const value = reward(id); return `<label class="radio-card reward-line"><input type="checkbox" name="reward" value="${id}" data-value="${value}" data-change="rewardPick" ${value ? '' : 'disabled'}>${icon('gift')}<span class="grow"><strong>${t('loy.readyFor', { n: esc(shortName(byId(state.customers, id)?.name)) })}</strong><br><small>${Loyalty.rewardText(v)}${value ? '' : '. ' + t('loy.dishMissing')}</small></span>${value ? `<b class="num">${km(-value)}</b>` : ''}</label>`; }).join('')}
      ${guests.length ? `<div id="reward-pin" hidden>${pinField()}</div>` : ''}${UI.error()}${i.live.length ? `<p class="notice amber">${t('table.stillLive', { n: plural(i.live.length, 'orders') })} </p>` : ''}
      ${i.orders.length ? UI.btn(t('board.show'), 'boardTable', { id: table.id, ic: 'board', cls: 'ink block' }) : ''}
      <div class="modal-foot">${i.orders.length && !i.live.length ? '' : `${UI.btn(t('table.openMenu'), 'scanTable', { venue: v.id, code: table.code, ic: 'qr', cls: 'light' })}${UI.btn(t('entry.title'), 'entryFor', { id: table.id, ic: 'plus', cls: 'light' })}`}${i.orders.length ? `<button type="submit" class="btn green" ${i.live.length ? 'disabled' : ''}>${t('table.settle')}</button>` : ''}</div></form>`, { sub: `${esc(table.area)}${table.area ? ', ' : ''}${t('table.seats', { n: table.seats })}` });
};
Actions.entryFor = d => { Entry.clear('dinein'); UI.closeModal(); go('business', 'new', d.id); };
Changes.rewardPick = () => { const el = $('#table-total'), box = $('#reward-pin'); if (box) box.hidden = !$('input[name=reward]:checked'); el.textContent = km(Number(el.dataset.total) - $$('input[name=reward]:checked').reduce((s, x) => s + Number(x.dataset.value), 0)); };
Actions.callDone = d => { Tables.answer(d.id); Store.save(); render(); Actions.tableOpen({ id: d.table }); };
Forms.settle = (d, form) => {
  const v = myVenue(), table = Tables.get(v, form.dataset.id), rewards = new FormData(form).getAll('reward'), who = rewards.length ? signer(form, d.pin) : { id: 'auto' }; if (!who) return; // a worker signs for every reward
  const own = rewards.map(id => Loyalty.card(v.id, id)).find(c => c && Loyalty.isOwn(who, c)); if (own) return formError(form, t(Loyalty.refuse(v, own, who, 'loy.no.own')));
  const r = Tables.settle(v, table, rewards, who.id);
  if (!r) { Actions.tableOpen({ id: form.dataset.id }); return; }
  Store.save(); UI.closeModal(); render(); UI.toast(t(r.stamped.length ? 'table.settledStamp' : 'table.settled', { n: table.name, km: km(r.total), g: plural(r.stamped.length, 'guests') }));
};

/* ---------------- Setup and QR codes ---------------- */
const tableAddForm = (v, reservations = false) => `<form class="panel stack" data-form="tablesAdd"><div><h2>${t('table.add')}</h2><p class="sm muted">${t(reservations ? 'mix.bookingTablesHint' : 'table.addSub')}</p></div><div class="field-row">${UI.field(t('table.from'), 'from', Math.max(0, ...v.tables.map(x => Number(x.name) || 0)) + 1, { type: 'number', attrs: 'min="1" max="999"' })}${UI.field(t('table.count'), 'count', v.tables.length ? 1 : 10, { type: 'number', attrs: 'min="1" max="60"' })}${UI.field(t('table.seatsEach'), 'seats', 4, { type: 'number', attrs: 'min="1" max="30"' })}</div>${UI.field(t('table.area'), 'area', (v.floorAreas || []).at(-1) ?? areasOf(v).at(-1) ?? t('table.areaDefault'), { hint: t('table.areaHint'), attrs: 'maxlength="30" list="table-area-options"' })}<datalist id="table-area-options">${floorAreas(v).map(area=>`<option value="${esc(area)}"></option>`).join('')}</datalist>${UI.error()}<div>${UI.submit(t('table.addBtn'))}</div></form>`;

function tablesSetup(v) {
  return `<div class="grid-2 wide-left"><section class="panel"><div class="panel-head"><div><h2>${t('table.codes')}</h2><p>${t('table.codesSub')}</p></div>${UI.btn(t('table.printAll'), 'printCodes', { ic: 'receipt', cls: 'ink' })}</div>
      <div class="qr-grid">${v.tables.map(x => `<button class="qr-tile" data-act="codeOpen" data-id="${x.id}" aria-label="${t('table.codeFor', { n: esc(x.name) })}">${QR.svg(Tables.url(v, x), '')}<b>${esc(x.name)}</b><small>${esc(x.area)}</small></button>`).join('')}</div></section>
    <div class="stack">${tableAddForm(v)}<section class="panel"><h2>${t('table.stepsTitle')}</h2><ol class="steps">${[1, 2, 3].map(n => `<li>${t('table.step' + n)}</li>`).join('')}</ol></section></div></div>
    <div class="qr-print printable" aria-hidden="true">${v.tables.map(x => qrCard(v, x)).join('')}</div>`;
}
/** Card for the table: the guest sees the venue, the table number and one instruction. */
const qrCard = (v, x) => `<div class="qr-card" style="--card:${esc(v.color)}"><header><strong>${esc(v.name)}</strong></header>${QR.svg(Tables.url(v, x), t('table.codeFor', { n: esc(x.name) }))}<b>${t('table.n', { n: esc(x.name) })}</b><p>${t('table.cardText')}</p>${Loyalty.earns(v, 'dinein') ? `<small>${t('table.cardLoyalty', { n: v.loyalty.goal })} ${Loyalty.rewardText(v)}</small>` : ''}${UI.logo()}</div>`;

Forms.tablesAdd = (d, form) => {
  const v = myVenue(), from = Number(d.from), count = Number(d.count), seats = Number(d.seats);
  if (!(Number.isInteger(from) && from > 0 && Number.isInteger(count) && count >= 1 && count <= 60 && Number.isInteger(seats) && seats >= 1 && seats <= 30)) return formError(form, t('error.tables'));
  const names = Array.from({ length: count }, (_, i) => String(from + i)), taken = names.filter(n => v.tables.some(x => x.name === n));
  if (taken.length) return formError(form, t('error.tableExists', { n: taken.slice(0, 4).join(', ') }));
  names.forEach(name => v.tables.push({ id: newId('t'), name, area: d.area.trim(), seats, code: tableCode() }));
  tablesTab = 'setup'; Store.save(); render(); UI.toast(t('table.added', { n: plural(count, 'tables') }));
};
Actions.codeOpen = d => {
  const v = myVenue(), x = Tables.get(v, d.id), url = Tables.url(v, x);
  UI.modal(t('table.n', { n: esc(x.name) }), `<div class="code-view">${qrCard(v, x)}<form data-form="tableEdit" data-id="${x.id}">${UI.field(t('table.number'), 'name', x.name, { attrs: 'maxlength="8"' })}${UI.field(t('table.area'), 'area', x.area, { attrs: 'maxlength="30"' })}${UI.field(t('table.seatsEach'), 'seats', x.seats, { type: 'number', attrs: 'min="1" max="30"' })}${UI.error()}${UI.submit(t('common.save'))}${UI.btn(t('table.openMenu'), 'scanTable', { venue: v.id, code: x.code, ic: 'qr', cls: 'light' })}</form></div>
    <p class="sm muted" style="overflow-wrap:anywhere">${esc(url)}</p><div class="modal-foot">${UI.btn(t('common.delete'), 'tableDelete', { id: x.id, cls: 'danger' })}${UI.btn(t('table.newCode'), 'codeAsk', { id: x.id, cls: 'light' })}</div>`, { wide: true });
};
Forms.tableEdit = (d, form) => {
  const v = myVenue(), x = Tables.get(v, form.dataset.id), name = d.name.trim(), seats = Number(d.seats);
  if (!x || !name || !(Number.isInteger(seats) && seats >= 1 && seats <= 30)) return formError(form, t('error.tables')); if (v.tables.some(y => y !== x && y.name === name)) return formError(form, t('error.tableExists', { n: name }));
  if (Bookings.of(v).some(b => Bookings.tableIds(b).includes(x.id) && Bookings.holds(b) && b.guests > seats + sum(v.tables.filter(table => table.id !== x.id && Bookings.tableIds(b).includes(table.id)), table=>table.seats))) return formError(form,t('mix.bookingInUse'));
  Tables.orders(v, x).forEach(o => { o.table = name; }); Object.assign(x, { name, area: d.area.trim(), seats }); Store.save(); UI.closeModal(); render(); UI.toast(t('common.saved'));
};
const tableInUse = (v, x) => { const busy = Tables.orders(v, x).length > 0 || Tables.calls(v,x).length > 0 || Bookings.of(v).some(b => Bookings.tableIds(b).includes(x.id) && Bookings.holds(b)); if (busy) UI.toast(t('mix.bookingInUse')); return busy; };
Actions.tableDelete = d => { const v = myVenue(), x = Tables.get(v, d.id); if (x && !tableInUse(v, x)) UI.confirm(t('table.deleteTitle', { n: esc(x.name) }), t('table.deleteText'), t('common.delete'), 'tableDeleteYes', { id: x.id }, 'danger'); };
Actions.tableDeleteYes = d => { const v = myVenue(), x = Tables.get(v, d.id); UI.closeModal(); if (x && !tableInUse(v, x)) { state.calls = state.calls.filter(c => c.tableId !== x.id || c.venueId !== v.id); v.tables = v.tables.filter(y => y !== x); Store.save(); } render(); };
Actions.codeAsk = d => { const v = myVenue(), x = Tables.get(v, d.id); if (x && Tables.orders(v,x).length) return UI.toast(t('table.inUse')); if (x) UI.confirm(t('table.newCode'), t('table.newCodeText'), t('table.newCode'), 'codeNew', { id: x.id }); };
Actions.codeNew = d => { const x = Tables.get(myVenue(), d.id); x.code = tableCode(); Store.save(); render(); Actions.codeOpen(d); UI.toast(t('table.newCodeDone')); };
Actions.printCodes = () => window.print();
