'use strict';
/* Business: every order ever made, so staff can answer "what about my order from last week?". */

const OrderHistory = { q: '', days: 30, from: '', to: '', type: '', status: '', pageNo: 0, clear() { Object.assign(this, { q: '', days: 30, from: '', to: '', type: '', status: '', pageNo: 0 }); } };
const HISTORY_DAYS = [1, 7, 30, 0]; // 0 = all

/** Finds by number, name, phone, table, address, dish or promotion code. A phone number works with or without spaces. */
function historyMatch(o, q, digits) {
  return fold([o.id, Orders.who(o), o.address || '', o.promo || '', o.table ? t('table.n', { n: o.table }) : '', ...o.items.map(i => i.name + ' ' + i.nameEn)].join(' ')).includes(q) || digits.length > 2 && digitsOf(o.phone).includes(digits);
}
Pages.business.history = () => {
  const f = OrderHistory, q = fold(f.q.trim()), digits = /^[\d\s+/-]+$/.test(f.q.trim()) ? digitsOf(f.q) : '';
  // A search looks through all orders, unless the user picked exact dates.
  const from = f.from ? new Date(f.from + 'T00:00').getTime() : q || !f.days ? 0 : addDays(startOfDay(), 1 - f.days), to = f.to ? addDays(new Date(f.to + 'T00:00').getTime(), 1) : Infinity;
  const list = Stats.between(myOrders(), from, to).filter(o => (!f.type || o.type === f.type) && (!f.status || (f.status === 'live' ? Orders.isLive(o) : f.status === 'unpaid' ? Orders.isUnpaid(o) : o.status === f.status)) && (!q || historyMatch(o, q, digits))).reverse();
  const size = 25, pages = Math.max(1, Math.ceil(list.length / size)); f.pageNo = Math.min(f.pageNo, pages - 1);
  const pick = (key, label, opts) => `<select class="input" id="oh-${key}" aria-label="${label}" data-change="history" data-key="${key}">${UI.options([['', label], ...opts], f[key])}</select>`;
  const changed = f.q || f.from || f.to || f.type || f.status || f.days !== 30;
  return workTitle(t('biz.history'), `${plural(list.length, 'orders')}, ${km(Stats.revenue(list))} ${t('adm.completedValue')}`) + `<div class="filter-bar history-bar"><input class="input grow" id="oh-q" type="search" data-input="history" data-key="q" value="${esc(f.q)}" placeholder="${t('hist.search')}" aria-label="${t('hist.search')}">${UI.segment(HISTORY_DAYS.map(d => [d, t('hist.days' + d)]), f.from || f.to || q ? null : f.days, 'historyDays')}
    ${pick('type', t('rep.allChannels'), CHANNELS.map(c => [c, t('type.' + c)]))}${pick('status', t('adm.allStatuses'), [['live', t('hist.live')], ['unpaid', t('table.toPay')], ...['completed', 'rejected', 'cancelled', 'noshow'].map(s => [s, t('status.' + s)])])}
    <label class="row sm">${t('common.fromDate')} <input class="input" id="oh-from" type="date" data-change="history" data-key="from" value="${f.from}"></label><label class="row sm">${t('common.toDate')} <input class="input" id="oh-to" type="date" data-change="history" data-key="to" value="${f.to}"></label>${changed ? `<button class="link" data-act="historyClear">${t('home.clear')}</button>` : ''}</div>` +
    (q && !f.from && !f.to ? `<p class="sm muted" style="margin-bottom:10px">${t('hist.allTime')}</p>` : '') +
    UI.table([t('order.no'), t('common.date'), t('order.customer'), t('order.type'), t('hist.items'), t('common.status'), '>' + t('cart.total')], list.slice(f.pageNo * size, (f.pageNo + 1) * size).map(o => `<tr class="clickable" data-act="historyOpen" data-id="${o.id}"><td><button class="link" data-act="historyOpen" data-id="${o.id}">${o.id}</button></td><td class="num">${fmtWhen(o.createdAt)}</td><td>${esc(Orders.who(o))}${o.phone ? `<small class="num">${esc(o.phone)}</small>` : ''}</td><td>${UI.channel(o)}</td><td class="hist-items">${o.items.map(i => `${i.qty} × ${esc(L(i))}`).join(', ')}${o.notes?.length ? `<small>${icon('edit')} ${esc(o.notes.at(-1).text)}</small>` : ''}</td><td>${UI.status(o)}${Orders.isUnpaid(o) ? ' ' + UI.pill(t('table.toPay'), 'amber') : ''}</td><td class="right num">${km(o.total)}</td></tr>`), t('hist.none')) +
    `<div class="pager"><span>${t('common.page', { a: f.pageNo + 1, b: pages })}</span><div class="row">${UI.btn(t('common.prev'), 'historyPage', { step: -1, cls: 'light small', attrs: f.pageNo ? '' : 'disabled' })}${UI.btn(t('common.next'), 'historyPage', { step: 1, cls: 'light small', attrs: f.pageNo < pages - 1 ? '' : 'disabled' })}</div></div>`;
};
Changes.history = Inputs.history = el => { OrderHistory[el.dataset.key] = el.value; OrderHistory.pageNo = 0; render(); };
Actions.historyDays = d => { Object.assign(OrderHistory, { days: Number(d.value), from: '', to: '', q: '', pageNo: 0 }); render(); };
Actions.historyPage = d => { OrderHistory.pageNo += Number(d.step); render(); };
Actions.historyClear = () => { OrderHistory.clear(); render(); };

/** Full order: what, who, when, internal notes, other orders of the same person, and a copy of the receipt. */
Actions.historyOpen = d => {
  const o = Orders.get(d.id); if (!o) return;
  const same = o.customerId || o.phone ? myOrders().filter(x => x !== o && (o.customerId ? x.customerId === o.customerId : digitsOf(x.phone) === digitsOf(o.phone))).reverse() : [];
  orderModal(o.id, UI.btn(t('common.close'), 'close', { cls: 'light' }) + (Orders.canReject(o) ? UI.btn(t('board.rejectBtn'), 'rejectOpen', { id: o.id, cls: 'danger' }) : '') + UI.btn(t('hist.print'), 'receiptPrint', { id: o.id, ic: 'receipt', cls: 'ink' }), `
    <div class="stack tight"><p class="label">${t('hist.notes')}</p>${(o.notes || []).map(n => `<p class="reply">${esc(n.text)} <small>${fmtWhen(n.at)}</small></p>`).join('')}<form class="row" data-form="staffNote" data-id="${o.id}"><input class="input grow" name="text" maxlength="200" aria-label="${t('hist.noteAdd')}" placeholder="${t('hist.noteAdd')}">${UI.submit(t('common.add'), 'light')}</form></div>
    ${same.length ? `<div><p class="label">${t('hist.same', { n: plural(same.length, 'orders') })}</p>${same.slice(0, 4).map(x => `<div class="receipt-line"><button class="link" data-act="historyOpen" data-id="${x.id}">${x.id}</button><span class="muted">${fmtDay(x.createdAt)}</span><span class="num">${km(x.total)}</span></div>`).join('')}</div>` : ''}`);
};
Actions.orderDetail = d => Route.role === 'business' ? Actions.historyOpen(d) : orderModal(d.id);
Forms.staffNote = (d, form) => { const o = Orders.get(form.dataset.id), text = d.text.trim(); if (!text) return; (o.notes ||= []).push({ text, at: Date.now() }); Store.save(); render(); Actions.historyOpen({ id: o.id }); };
/** Prints one receipt. It is a copy for the guest or the kitchen, not a fiscal receipt. */
Actions.receiptPrint = d => {
  const o = Orders.get(d.id), el = document.createElement('div'); el.className = 'print-receipt';
  el.innerHTML = `${orderReceipt(o)}<p>${t('type.' + o.type)}${o.table ? `, ${t('table.n', { n: esc(o.table) })}` : ''}<br>${esc(Orders.who(o))}${o.phone ? `, ${esc(o.phone)}` : ''}${o.address ? `<br>${esc(o.address)}${o.addressNote ? `, ${esc(o.addressNote)}` : ''}` : ''}${o.note ? `<br>„${esc(o.note)}“` : ''}</p><p>${t('hist.notFiscal')}</p>`;
  UI.closeModal(); document.body.append(el); document.body.classList.add('printing'); window.print(); document.body.classList.remove('printing'); el.remove();
};
