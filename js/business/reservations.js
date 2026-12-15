'use strict';
/* Business: table reservations. Requests, the list by day and the rules. */

let bookTab = 'list', bookView = 'today';

function bookingRow(v, b) {
  const s = Bookings.state(b), now = Date.now(), missed = Bookings.missed(b.customerId), free = Bookings.tables(v, b), act = (label, name, cls) => UI.btn(t(label), name, { id: b.id, cls: cls + ' small' });
  const pick = v.tables.length && ['pending', 'confirmed', 'seated'].includes(s) ? `<select data-change="bookingTable" data-id="${b.id}" aria-label="${t('table.one')}: ${esc(b.name)}">${UI.options([['', t('book.noTable')], ...free.map(x => [x.id, `${t('table.n', { n: x.name })} (${x.seats})`])], b.tableId || '')}</select>` : Tables.get(v, b.tableId) ? `<small>${t('table.n', { n: esc(Tables.get(v, b.tableId).name) })}</small>` : '';
  const actions = s === 'pending' ? act('book.confirm', 'bookingYes', 'green') + act('book.decline', 'bookingNo', 'light') : s === 'confirmed' ? (b.at - now < 60 * MIN ? act('book.arrived', 'bookingHere', 'green') : '') + (b.at < now ? act('book.noshow', 'bookingMissed', 'light') : act('book.cancel', 'bookingNo', 'light')) : s === 'done' ? act('book.arrived', 'bookingHere', 'light') + act('book.noshow', 'bookingMissed', 'light') : '';
  return `<div class="book-row"><b class="book-time num">${fmtTime(b.at)}</b><div class="grow"><strong>${esc(b.name)}</strong> <span class="book-size">${icon('users')}${plural(b.guests, 'guests')}</span>${missed ? ` ${UI.pill(t('book.missed', { n: missed }), 'red')}` : ''}${b.source === 'staff' ? ` ${UI.pill(t('order.byStaff'), 'blue')}` : ''}<small>${esc(b.phone)}${b.note ? ` <span class="mod say">„${esc(b.note)}“</span>` : ''}${b.reason ? ` ${t('book.reason.' + b.reason)}` : ''}${b.told?.length ? ` ${t('book.told', { n: b.told.map(k => t('book.by.' + k)).join(', ') })}` : ''}</small></div>${pick}${s === 'confirmed' && actions ? '' : bookingPill(b)}<div class="row wrap">${actions}</div></div>`;
}
function bookingList(v) {
  const all = Bookings.of(v), today = startOfDay(), tomorrow = addDays(today, 1), waiting = Bookings.waiting(v), rest = all.filter(b => Bookings.state(b) !== 'pending'), views = { today: rest.filter(b => b.at >= today && b.at < tomorrow), next: rest.filter(b => b.at >= tomorrow), past: rest.filter(b => b.at < today).reverse().slice(0, 60) };
  const now = views.today.filter(b => ['confirmed', 'seated', 'done'].includes(Bookings.state(b))), next = Bookings.ahead(v).find(b => b.status === 'confirmed' && b.at > Date.now()), missed = all.filter(b => b.status === 'noshow' && b.at > today - 30 * DAY).length;
  const list = views[bookView], days = [...new Set(list.map(b => startOfDay(b.at)))], size = l => l.filter(Bookings.holds).reduce((s, b) => s + b.guests, 0);
  return `<div class="kpis">${UI.kpi(t('book.waiting'), waiting.length, t(v.booking.auto ? 'book.waitingAuto' : 'book.waitingNote'))}${UI.kpi(t('day.today'), now.length, plural(size(now), 'guests'))}${UI.kpi(t('book.nextOne'), next ? fmtTime(next.at) : '–', next ? `${fmtDay(next.at)}, ${esc(shortName(next.name))}` : t('book.noneAhead'))}${UI.kpi(t('book.status.noshow'), missed, t('common.last30'))}</div>
    ${waiting.length ? `<section class="panel spaced book-list"><h2>${t('book.waiting')} ${UI.count(waiting.length)}</h2>${[...new Set(waiting.map(b => startOfDay(b.at)))].map(d => `<h3>${fmtDay(d)}, ${dayName(new Date(d).getDay()).toLowerCase()}</h3>${waiting.filter(b => startOfDay(b.at) === d).map(b => bookingRow(v, b)).join('')}`).join('')}</section>` : ''}
    <div class="filter-bar">${UI.segment([['today', `${t('day.today')} (${views.today.length})`], ['next', `${t('book.next')} (${views.next.length})`], ['past', t('book.past')]], bookView, 'bookView')}</div>
    ${list.length ? `<section class="panel book-list">${days.map(d => { const part = list.filter(b => startOfDay(b.at) === d).sort((a, b) => a.at - b.at); return `<h3>${fmtDay(d)}, ${dayName(new Date(d).getDay()).toLowerCase()} <small>${plural(size(part), 'guests')}</small></h3>${part.map(b => bookingRow(v, b)).join('')}`; }).join('')}</section>` : UI.empty(t('book.emptyTitle'), t('book.emptyText'), '', 'coffee')}`;
}
function bookingSetup(v) {
  const b = v.booking, seats = v.tables.reduce((s, x) => s + x.seats, 0);
  return `<form class="panel stack book-setup" data-form="bookingRules" novalidate><h2>${t('book.rules')}</h2><fieldset class="stack tight"><legend class="label">${t('book.how')}</legend><div class="radio-cards">${[['1', 'auto'], ['', 'manual']].map(([value, k]) => `<label class="radio-card"><input type="radio" name="auto" value="${value}" ${Boolean(value) === b.auto ? 'checked' : ''}><span><strong>${t('book.how.' + k)}</strong><br><small>${t('book.how.hint.' + k)}</small></span></label>`).join('')}</div></fieldset>
    <div class="field-row">${UI.field(t('book.seats'), 'seats', b.seats, { type: 'number', attrs: 'min="1" max="500"', hint: seats ? t('book.seatsHint', { n: seats }) : t('book.seatsHint0') })}${UI.field(t('book.max'), 'max', b.max, { type: 'number', attrs: 'min="1" max="50"', hint: t('book.maxHint') })}</div>
    <div class="field-row">${UI.select(t('book.hold'), 'hold', [60, 90, 120, 150, 180, 240].map(n => [n, `${num(n / 60, n % 60 ? 1 : 0)} h`]), b.hold)}${UI.select(t('book.lead'), 'lead', [[30, '30 min'], [60, '1 h'], [120, '2 h'], [240, '4 h'], [1440, '24 h']], b.lead)}</div><fieldset class="stack tight"><legend class="label">${t('book.tell')}</legend><div class="checks"><label class="check"><input type="checkbox" checked disabled>${t('book.tell.app')}</label>${['email', 'sms'].map(k => `<label class="check"><input type="checkbox" name="${k}" ${b[k] ? 'checked' : ''}>${t('book.tell.' + k)}</label>`).join('')}</div><small>${t('book.tellHint')}</small></fieldset><p class="sm muted">${t('book.hoursHint')} <a class="link" href="#business/settings">${t('biz.settings')}</a></p>${UI.error()}<div>${UI.submit(t('common.save'))}</div></form>`;
}
Pages.business.reservations = () => {
  const v = myVenue(), on = v.booking.on, list = on || Bookings.ahead(v).length, toggle = moduleSwitch(v, 'reservations');
  return workTitle(t('biz.reservations'), t('book.sub'), toggle + (on ? UI.btn(t('book.new'), 'bookingNew', { ic: 'plus' }) : '')) + (on ? '' : `<p class="notice amber spaced">${t('book.offNote')}</p>`) + (list ? `<div class="filter-bar">${UI.segment([['list', t('book.tabList'), 'calendar'], ['rules', t('book.tabRules'), 'gear']], bookTab, 'bookTab')}</div>` : '') + (list && bookTab === 'list' ? bookingList(v) : bookingSetup(v));
};
Actions.bookTab = d => { bookTab = d.value; render(); };
Actions.bookView = d => { bookView = d.value; render(); };
Actions.bookingNew = () => bookOpen(myVenue(), true);

/** Finds a reservation of this venue that is still in one of the given states. */
const myBooking = (id, states) => { const b = Bookings.get(id); return b?.venueId === myVenue().id && states.includes(Bookings.state(b)) ? b : null; };
const bookingSet = (id, states, status, text) => { const b = myBooking(id, states); if (b) { Bookings.set(b, status); Store.save(); } render(); if (b) UI.toast(t(text, { n: b.name })); };
Actions.bookingYes = d => bookingSet(d.id, ['pending'], 'confirmed', 'book.nowConfirmed');
Actions.bookingHere = d => bookingSet(d.id, ['confirmed', 'done'], 'seated', 'book.nowHere');
Actions.bookingMissed = d => bookingSet(d.id, ['confirmed', 'done'], 'noshow', 'book.nowMissed');
Actions.bookingNo = d => {
  const b = myBooking(d.id, ['pending', 'confirmed']); if (!b) { render(); return; }
  UI.modal(t(b.status === 'pending' ? 'book.declineTitle' : 'book.cancelTitle'), `<form data-form="bookingNo" data-id="${b.id}"><p>${esc(b.name)}, ${bookingWhen(b)}, ${plural(b.guests, 'guests')}</p>${UI.select(t('order.reason'), 'reason', BOOKING_REASONS.map(k => [k, t('book.reason.' + k)]), 'full')}<p class="sm muted">${t(b.customerId ? 'book.guestTold' : 'book.callGuest', { n: esc(b.phone) })}</p><div class="modal-foot">${UI.btn(t('common.back'), 'close', { cls: 'light' })}${UI.submit(t(b.status === 'pending' ? 'book.decline' : 'book.cancelYes'), 'danger')}</div></form>`);
};
Forms.bookingNo = (d, form) => { const b = myBooking(form.dataset.id, ['pending', 'confirmed']); if (b) { Bookings.set(b, b.status === 'pending' ? 'declined' : 'cancelled', { by: 'venue', reason: d.reason }); Store.save(); } UI.closeModal(); render(); UI.toast(t('common.saved')); };
Changes.bookingTable = el => { const v = myVenue(), b = Bookings.get(el.dataset.id); if (!el.value || Bookings.tables(v, b).some(x => x.id === el.value)) { b.tableId = el.value || null; Store.save(); } render(); UI.toast(t('common.saved')); };
Forms.bookingRules = (d, form) => {
  const seats = Number(d.seats), max = Number(d.max); if (!(Number.isInteger(seats) && seats >= 1 && seats <= 500) || !(Number.isInteger(max) && max >= 1 && max <= 50 && max <= seats)) return formError(form, t('error.booking'));
  Object.assign(myVenue().booking, { auto: Boolean(d.auto), email: Boolean(d.email), sms: Boolean(d.sms), seats, max, hold: Number(d.hold), lead: Number(d.lead) }); Store.save(); render(); UI.toast(t('common.saved'));
};
