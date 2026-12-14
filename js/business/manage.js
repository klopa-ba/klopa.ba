'use strict';
/* Business: venue settings, daily cash closing, reviews and paid promotions. */

/* ---------------- Settings ---------------- */
Pages.business.settings = () => {
  const v = myVenue();
  const zoneRow = z => `<div class="zone-edit" data-zone="${z.id}"><div class="field"><label for="zn-${z.id}">${t('set.zoneName')}</label><input id="zn-${z.id}" name="zn" value="${esc(z.name)}"></div><div class="field"><label for="zf-${z.id}">${t('set.zoneFee')}</label><input id="zf-${z.id}" name="zf" inputmode="decimal" value="${num(z.fee, 2)}"></div><div class="field"><label for="zm-${z.id}">${t('set.zoneMins')}</label><input id="zm-${z.id}" name="zm" type="number" min="0" max="120" value="${z.mins}"></div>${UI.iconBtn('trash', `${t('common.delete')}: ${z.name}`, 'zoneDelete', { id: z.id })}</div>`;
  return workTitle(t('biz.settings'), t('set.sub')) + `<div class="grid-2"><div class="stack">
    <form class="panel stack" data-form="venueInfo"><h2>${t('set.info')}</h2><div class="field-row">${UI.field(t('partner.venue'), 'name', v.name)}${UI.field(t('common.phone'), 'phone', v.phone, { type: 'tel' })}</div>${UI.field(t('common.address'), 'address', v.address)}${UI.area(t('menu.descBs'), 'desc', v.desc, { attrs: 'maxlength="160"' })}${UI.field(t('menu.descEn'), 'descEn', v.descEn)}${UI.field(t('set.prep'), 'prep', v.prep, { type: 'number', attrs: 'min="5" max="120"' })}${UI.error()}<div>${UI.submit(t('common.save'))}</div></form>
    <section class="panel stack"><h2>${t('set.holidays')}</h2><div>${v.holidays.slice().sort((a, b) => a.date.localeCompare(b.date)).map(h => `<div class="list-line"><strong class="num">${fmtDate(new Date(h.date + 'T12:00'))}</strong><span class="grow">${esc(h.label)}</span>${UI.iconBtn('trash', t('common.delete'), 'holidayDelete', { date: h.date })}</div>`).join('') || `<p class="muted sm">${t('set.noHolidays')}</p>`}</div><form class="stack tight" data-form="holiday"><div class="field-row">${UI.field(t('common.date'), 'date', '', { type: 'date', attrs: `min="${isoDay(Date.now())}"` })}${UI.field(t('set.holidayName'), 'label')}</div>${UI.error()}<div>${UI.submit(t('set.addHoliday'), 'light')}</div></form></section></div>
  <div class="stack"><form class="panel stack" data-form="hours"><h2>${t('venue.hours')}</h2><div class="hours-edit">${[1, 2, 3, 4, 5, 6, 0].map(d => { const h = v.hours[d]; return `<div><label class="check"><input type="checkbox" name="on${d}" data-change="hoursDay" ${h ? 'checked' : ''}>${dayName(d)}</label><input class="input" type="time" name="open${d}" value="${h?.open || '08:00'}" aria-label="${dayName(d)}, ${t('set.opens')}" ${h ? '' : 'disabled'}><input class="input" type="time" name="close${d}" value="${h?.close || '22:00'}" aria-label="${dayName(d)}, ${t('set.closes')}" ${h ? '' : 'disabled'}></div>`; }).join('')}</div><small>${t('set.hoursHint')}</small>${UI.error()}<div>${UI.submit(t('common.save'))}</div></form>
    <section class="panel"><h2>${t('set.service')}</h2><div class="toggle-line"><p>${t('type.delivery')}</p>${UI.toggle(t('type.delivery'), 'venueService', v.delivery, { key: 'delivery' }, true)}</div><div class="toggle-line"><p>${t('type.pickup')}</p>${UI.toggle(t('type.pickup'), 'venueService', v.pickup, { key: 'pickup' }, true)}</div></section>
    <form class="panel stack" data-form="zones"><h2>${t('venue.zones')}</h2>${UI.money(t('set.min'), 'min', v.minOrder)}${v.zones.map(zoneRow).join('')}${UI.error()}<div class="row wrap">${UI.submit(t('common.save'))}${UI.btn(t('set.addZone'), 'zoneAdd', { cls: 'light', ic: 'plus' })}</div></form></div></div>`;
};
Forms.venueInfo = (d, form) => {
  if (d.name.trim().length < 2) return formError(form, t('error.name')); if (!phoneOk(d.phone)) return formError(form, t('error.phone')); if (d.address.trim().length < 4) return formError(form, t('error.address')); if (!(Number(d.prep) >= 5 && Number(d.prep) <= 120)) return formError(form, t('error.prep'));
  Object.assign(myVenue(), { name: d.name.trim(), phone: d.phone.trim(), address: d.address.trim(), desc: d.desc.trim(), descEn: d.descEn.trim(), prep: Number(d.prep) }); Store.save(); render(); UI.toast(t('common.saved'));
};
Changes.hoursDay = el => $$('input[type=time]', el.closest('div')).forEach(i => { i.disabled = !el.checked; });
Forms.hours = (d, form) => {
  const hours = [0, 1, 2, 3, 4, 5, 6].map(i => d['on' + i] ? { open: d['open' + i], close: d['close' + i] } : null);
  if (hours.some(h => h && (!h.open || !h.close || h.open === h.close))) return formError(form, t('error.hours'));
  myVenue().hours = hours; Store.save(); render(); UI.toast(t('common.saved'));
};
Forms.holiday = (d, form) => { const v = myVenue(); if (!d.date) return formError(form, t('error.date')); v.holidays = [...v.holidays.filter(h => h.date !== d.date), { date: d.date, label: d.label.trim() || t('set.holiday') }]; Store.save(); render(); UI.toast(t('common.saved')); };
Actions.holidayDelete = d => { const v = myVenue(); v.holidays = v.holidays.filter(h => h.date !== d.date); Store.save(); render(); };
Changes.venueService = el => { const v = myVenue(), other = el.dataset.key === 'delivery' ? 'pickup' : 'delivery'; if (!el.checked && !v[other]) { render(); UI.toast(t('set.oneService')); return; } v[el.dataset.key] = el.checked; Store.save(); render(); UI.toast(t('common.saved')); };

/** Reads the zone form; null when something is wrong. */
function readZones(form) {
  const zones = $$('.zone-edit', form).map(r => ({ id: r.dataset.zone, name: $('[name=zn]', r).value.trim(), fee: parseMoney($('[name=zf]', r).value), mins: Number($('[name=zm]', r).value) })), min = parseMoney(form.min.value);
  return zones.some(z => !z.name || !(z.fee >= 0) || !(z.mins >= 0)) || !(min >= 0) ? null : { zones, min };
}
Forms.zones = (_, form) => { const r = readZones(form), v = myVenue(); if (!r) return formError(form, t('error.zones')); if (v.delivery && !r.zones.length) return formError(form, t('error.zoneNeeded')); v.zones = r.zones; v.minOrder = r.min; Store.save(); render(); UI.toast(t('common.saved')); };
Actions.zoneAdd = () => { const form = $('form[data-form=zones]'), r = readZones(form); if (!r) return formError(form, t('error.zones')); const v = myVenue(); v.minOrder = r.min; v.zones = [...r.zones, { id: newId('z'), name: t('set.newZone'), fee: 3, mins: 15 }]; Store.save(); render(); };
Actions.zoneDelete = d => { const v = myVenue(); if (v.zones.length < 2 && v.delivery) { UI.toast(t('error.zoneNeeded')); return; } v.zones = v.zones.filter(z => z.id !== d.id); Store.save(); render(); };

/* ---------------- Cash: daily closing ---------------- */
let cashDay = null;
const closingKey = (venueId, day) => venueId + '|' + isoDay(day);
function cashOf(day) { const list = Stats.onDay(myOrders(), day), done = Stats.completed(list); return { list, done, delivery: done.filter(o => o.type === 'delivery'), pickup: done.filter(o => o.type === 'pickup'), food: sum(done, o => o.subtotal), fees: sum(done, o => o.fee), total: Stats.revenue(list), lost: list.filter(o => ['rejected', 'cancelled', 'noshow'].includes(o.status)).length, live: list.filter(Orders.isLive).length }; }

Pages.business.cash = () => {
  const v = myVenue(), day = cashDay ?? startOfDay(), c = cashOf(day), closed = state.closings[closingKey(v.id, day)], days = Array.from({ length: 14 }, (_, i) => addDays(startOfDay(), -i));
  return workTitle(t('biz.cash'), t('cash.sub'), UI.btn(t('cash.print'), 'print', { cls: 'light', ic: 'receipt' })) + `<div class="grid-2 wide-left"><section class="panel"><div class="panel-head"><h2>${t('cash.days')}</h2></div>${UI.table([t('common.date'), '>' + t('cash.orders'), '>' + t('cash.expected'), '>' + t('cash.counted'), ''], days.map(d => { const x = cashOf(d), k = state.closings[closingKey(v.id, d)]; return `<tr class="clickable" data-act="cashDay" data-day="${d}"><td><button class="link" data-act="cashDay" data-day="${d}" ${d === day ? 'aria-current="date"' : ''}>${d === day ? '▸ ' : ''}${fmtDay(d)}</button></td><td class="right num">${x.done.length}</td><td class="right num">${km(x.total)}</td><td class="right num">${k ? km(k.counted) : '–'}</td><td>${k ? UI.pill(t('cash.closed'), 'green') : UI.pill(t('cash.open'))}</td></tr>`; }))}</section>
    <div class="stack"><div class="receipt-shadow printable"><div class="receipt"><div class="receipt-head"><strong>${esc(v.name)}</strong><small>${t('cash.report')}, ${fmtDate(day)}</small></div>
      <div class="receipt-line"><span>${t('type.delivery')} (${c.delivery.length})</span><span class="num">${km(Stats.revenue(c.delivery))}</span></div><div class="receipt-line"><span>${t('type.pickup')} (${c.pickup.length})</span><span class="num">${km(Stats.revenue(c.pickup))}</span></div><div class="receipt-sep"></div>
      <div class="receipt-line"><span>${t('cash.food')}</span><span class="num">${km(c.food)}</span></div><div class="receipt-line"><span>${t('cash.fees')}</span><span class="num">${km(c.fees)}</span></div><div class="receipt-line"><span>${t('cash.lost')}</span><span class="num">${c.lost}</span></div>
      <div class="receipt-total"><span>${t('cash.expected')}</span><span class="num">${km(c.total)}</span></div>${closed ? `<div class="receipt-line"><span>${t('cash.counted')}</span><span class="num">${km(closed.counted)}</span></div><div class="receipt-line"><strong>${t('cash.diff')}</strong><strong class="num">${km(closed.counted - c.total)}</strong></div>${closed.note ? `<div class="receipt-line"><span>${esc(closed.note)}</span></div>` : ''}` : ''}</div></div>
      ${closed ? `<div class="notice green row between wrap"><span>${t('cash.closedAt', { n: fmtTime(closed.at) })}</span>${UI.btn(t('cash.reopen'), 'cashReopen', { day, cls: 'light small' })}</div>` : `<form class="panel stack" data-form="closeDay" data-day="${day}">${c.live ? `<p class="notice amber">${t('cash.stillLive', { n: plural(c.live, 'orders') })}</p>` : ''}${UI.money(t('cash.countedInput'), 'counted', '')}${UI.field(t('cash.note'), 'note')}${UI.error()}<div>${UI.submit(t('cash.close'))}</div></form>`}</div></div>`;
};
Actions.cashDay = d => { cashDay = Number(d.day); render(); };
Actions.print = () => window.print();
Forms.closeDay = (d, form) => { const counted = parseMoney(d.counted); if (!(counted >= 0) || !d.counted.trim()) return formError(form, t('error.counted')); state.closings[closingKey(myVenue().id, Number(form.dataset.day))] = { counted, note: d.note.trim(), at: Date.now() }; Store.save(); render(); UI.toast(t('cash.done')); };
Actions.cashReopen = d => { delete state.closings[closingKey(myVenue().id, Number(d.day))]; Store.save(); render(); };

/* ---------------- Reviews ---------------- */
Pages.business.reviews = () => {
  const v = myVenue(), list = state.reviews.filter(r => r.venueId === v.id).sort((a, b) => b.at - a.at), rating = Venues.rating(v);
  return workTitle(t('biz.reviews'), `${rating.count ? num(rating.avg, 1) + ' ★, ' : ''}${plural(rating.count, 'reviews')}`) + (list.length ? `<div class="grid-2 wide-left"><section class="panel">${list.map(r => `<article class="review"><div class="row between"><strong>${esc(r.name)}</strong><small>${fmtDay(r.at)}${r.orderId ? ', ' + r.orderId : ''}</small></div>${UI.starRow(r.stars)}<p>${esc(r.text) || `<span class="muted">${t('review.noText')}</span>`}</p>${r.reply ? `<p class="reply"><strong>${t('review.yourReply')}</strong> ${esc(r.reply)}</p>` : `<div>${UI.btn(t('review.reply'), 'replyOpen', { id: r.id, cls: 'light small' })}</div>`}</article>`).join('')}</section>
    <section class="panel"><h2 style="margin-bottom:14px">${t('review.spread')}</h2>${UI.hbars([5, 4, 3, 2, 1].map(n => ({ label: n + ' ★', value: list.filter(r => r.stars === n).length })), t('review.spread'))}<small style="display:block;margin-top:12px">${t('review.spreadNote')}</small></section></div>` : UI.empty(t('venue.noReviews'), t('review.noneText')));
};
Actions.replyOpen = d => { const r = byId(state.reviews, d.id); UI.modal(t('review.reply'), `<div class="reply">${UI.starRow(r.stars)}<p>${esc(r.text)}</p></div><form data-form="reply" data-id="${r.id}">${UI.area(t('review.yourReply'), 'reply', '', { attrs: 'maxlength="300"' })}${UI.error()}<div class="modal-foot">${UI.btn(t('common.back'), 'close', { cls: 'light' })}${UI.submit(t('review.replySend'))}</div></form>`, { sub: esc(r.name) }); };
Forms.reply = (d, form) => { if (d.reply.trim().length < 2) return formError(form, t('error.reply')); byId(state.reviews, form.dataset.id).reply = d.reply.trim(); Store.save(); UI.closeModal(); render(); UI.toast(t('review.replied')); };

/* ---------------- Promotions ---------------- */
const promoTone = { pending: 'amber', approved: 'green', rejected: 'red' };
Pages.business.promotions = () => {
  const v = myVenue(), mine = state.promoRequests.filter(r => r.venueId === v.id).sort((a, b) => b.at - a.at), waiting = mine.some(r => r.status === 'pending');
  return workTitle(t('biz.promotions'), t('promo.sub')) + `<div class="stack">${Venues.isFeatured(v) ? `<p class="notice green">${t('promo.active', { n: fmtDate(v.featuredUntil) })}</p>` : `<p class="notice">${t('promo.inactive')}</p>`}
    <section class="panel"><h2 style="margin-bottom:14px">${t('promo.packages')}</h2><div class="packages">${state.settings.promo.map(([days, price]) => `<div class="package"><span>${plural(days, 'days')}</span><b class="num">${km(price)}</b><small>${t('promo.perDay', { n: km(price / days) })}</small>${UI.btn(t('promo.request'), 'promoRequest', { days, price, cls: 'light', attrs: waiting || v.status !== 'active' ? 'disabled' : '' })}</div>`).join('')}</div><small style="display:block;margin-top:12px">${t('promo.payNote')}</small></section>
    <section class="panel"><h2 style="margin-bottom:8px">${t('promo.history')}</h2>${mine.map(r => `<div class="list-line"><span class="grow">${plural(r.days, 'days')}, ${km(r.price)}</span><small>${fmtDay(r.at)}</small>${UI.pill(t('promo.' + r.status), promoTone[r.status])}</div>`).join('') || `<p class="muted sm">${t('common.nothing')}</p>`}</section></div>`;
};
Actions.promoRequest = d => { const v = myVenue(); if (state.promoRequests.some(r => r.venueId === v.id && r.status === 'pending')) return; state.promoRequests.push({ id: newId('q'), venueId: v.id, days: Number(d.days), price: Number(d.price), status: 'pending', at: Date.now() }); Store.save(); render(); UI.toast(t('promo.sent')); };
