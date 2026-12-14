'use strict';
/* Table reservations: the form for guests (also used by staff for phone calls), the box on the venue page and the guest's own list. */

let bookDraft = null; // {venueId, guests, day, at, staff} while the form is open
const bookingWhen = b => fmtWhen(b.at);
const bookingPill = b => { const s = Bookings.state(b); return UI.pill(t('book.status.' + s), BOOKING_TONE[s]); };
const bookingFacts = b => [plural(b.guests, 'guests'), Tables.get(Venues.get(b.venueId), b.tableId) ? t('table.n', { n: esc(Tables.get(Venues.get(b.venueId), b.tableId).name) }) : '', b.note ? `„${esc(b.note)}“` : ''].filter(Boolean).join(', ');

/* ---------------- Form ---------------- */
function bookTimes() {
  const d = bookDraft, slots = Bookings.slots(Venues.get(d.venueId), d.day, d.guests, d.staff); if (!slots.some(s => s.at === d.at && s.free)) d.at = null;
  return slots.some(s => s.free) ? `<div class="time-slots">${slots.map(s => `<label class="chip ${s.free ? '' : 'full'}"><input type="radio" name="at" value="${s.at}" data-change="bookTime" ${s.at === d.at ? 'checked' : ''} ${s.free ? '' : 'disabled'}>${fmtTime(s.at)}</label>`).join('')}</div>${slots.some(s => !s.free) ? `<small>${t('book.fullHint')}</small>` : ''}` : `<p class="notice amber">${t('book.noTimes')}</p>`;
}
function bookOpen(v, staff = false) {
  const days = Bookings.days(v, staff); if (!days.length) { UI.toast(t('book.noDays')); return; }
  const me = Customers.me(), most = Bookings.most(v, staff), guests = Math.min(2, most); bookDraft = { venueId: v.id, guests, staff, at: null, day: days.find(d => Bookings.slots(v, d, guests, staff).some(s => s.free)) || days[0] };
  UI.modal(t(staff ? 'book.new' : 'book.title'), `<form class="stack" data-form="booking" novalidate>
    <div class="field-row">${UI.select(t('book.guests'), 'guests', Array.from({ length: most }, (_, i) => [i + 1, plural(i + 1, 'guests')]), guests, 'data-change="bookGuests"')}${UI.select(t('book.day'), 'day', days.map(d => [d, `${fmtDay(d)}, ${dayName(new Date(d).getDay()).toLowerCase()}`]), bookDraft.day, 'data-change="bookDay"')}</div>
    <fieldset class="stack tight"><legend class="label">${t('book.time')}</legend><div id="book-times" class="stack tight">${bookTimes()}</div></fieldset>
    ${staff ? `<div class="field-row">${UI.field(t('common.name'), 'name')}${UI.field(t('common.phone'), 'phone', '', { type: 'tel' })}</div>` : `<p class="sm muted">${t('book.for', { n: `${esc(me.name)}, ${esc(me.phone)}` })}</p>`}
    ${UI.field(t('book.note'), 'note', '', { attrs: `maxlength="120" placeholder="${t('book.notePh')}"` })}${UI.error()}
    <button class="btn block" type="submit">${t(staff ? 'book.save' : v.booking.auto ? 'book.submit' : 'book.ask')}</button>${staff ? '' : `<small>${t(v.booking.auto ? 'book.autoHint' : 'book.askHint')} ${t('book.bigger', { n: most, p: esc(v.phone) })}</small>`}</form>`, { sub: esc(v.name) });
}
const showTimes = () => { $('#book-times').innerHTML = bookTimes(); };
Changes.bookGuests = el => { bookDraft.guests = Number(el.value); showTimes(); };
Changes.bookDay = el => { bookDraft.day = Number(el.value); showTimes(); };
Changes.bookTime = el => { bookDraft.at = Number(el.value); };
Actions.bookOpen = d => { const v = Venues.get(d.id); if (Customers.isGuest()) { Actions.signInOpen(); return; } if (Customers.isBlocked(Customers.me().phone)) { UI.toast(t('book.blocked')); return; } bookOpen(v); };
Forms.booking = (d, form) => {
  const { venueId, staff, guests, at } = bookDraft, v = Venues.get(venueId), me = Customers.me(); if (!staff && (Customers.isGuest() || Customers.isBlocked(me.phone))) { UI.closeModal(); render(); return; }
  if (!at) return formError(form, t('book.needTime'));
  if (staff && d.name.trim().length < 2) return formError(form, t('error.name')); if (staff && !phoneOk(d.phone)) return formError(form, t('error.phone'));
  const who = staff ? { name: d.name.trim(), phone: d.phone.trim(), customerId: Customers.byPhone(d.phone)?.id || null } : { name: me.name, phone: me.phone, customerId: me.id };
  const problem = Bookings.problem(v, { at, guests, customerId: who.customerId }, staff); if (problem) { showTimes(); return formError(form, t(problem)); }
  const b = Bookings.add(v, { ...who, at, guests, note: d.note.trim() }, staff); Store.save(); UI.closeModal();
  if (staff) render(); else go('customer', 'orders'); UI.toast(t(b.status === 'confirmed' ? 'book.done' : 'book.sent', { n: bookingWhen(b) }));
};

/* ---------------- Venue page ---------------- */
function bookingBox(v) {
  const mine = Bookings.mine().filter(b => b.venueId === v.id && Bookings.isAhead(b)); if (!v.booking.on && !mine.length) return '';
  return `<section class="panel book-box"><span class="feed-ic green">${icon('calendar')}</span><div class="grow"><h2>${t('book.title')}</h2><p class="sm muted">${t(v.booking.auto ? 'book.autoHint' : 'book.askHint')}</p>${mine.map(b => `<p class="book-mine"><strong>${bookingWhen(b)}</strong> ${bookingFacts(b)} ${bookingPill(b)} <button class="link" data-act="bookCancel" data-id="${b.id}">${t('book.cancel')}</button></p>`).join('')}</div>${v.booking.on ? UI.btn(t(mine.length ? 'book.another' : 'book.choose'), 'bookOpen', { id: v.id, cls: mine.length ? 'light' : '' }) : ''}</section>`;
}

/* ---------------- The guest's own reservations, on the page Narudžbe ---------------- */
function myBookings() {
  const all = Bookings.mine(), ahead = all.filter(b => Bookings.isAhead(b)), past = all.filter(b => !Bookings.isAhead(b)).reverse().slice(0, 5); if (!all.length) return '';
  const card = b => { const v = Venues.get(b.venueId); return `<article class="panel order-card">${UI.venueLogo(v)}<div class="grow" style="min-width:180px"><div class="row wrap"><h3><a href="#customer/venue/${v.id}">${esc(v.name)}</a></h3>${bookingPill(b)}</div><p class="sm"><strong>${bookingWhen(b)}</strong> <span class="muted">${bookingFacts(b)}</span></p>${b.reason ? `<p class="sm muted">${t('book.reason.' + b.reason)}</p>` : ''}<p class="sm muted">${esc(v.address)}, ${esc(v.phone)}</p></div>${Bookings.isAhead(b) ? UI.btn(t('book.cancel'), 'bookCancel', { id: b.id, cls: 'light small' }) : ''}</article>`; };
  return `<section class="stack" style="margin-bottom:28px"><h2>${t('book.mine')}</h2>${ahead.map(card).join('') || `<p class="muted sm">${t('book.noneAhead')}</p>`}${past.length ? `<details class="book-past"><summary class="link">${t('book.past')} (${past.length})</summary><div class="stack">${past.map(card).join('')}</div></details>` : ''}</section>`;
}
Actions.bookCancel = d => { const b = Bookings.get(d.id); UI.confirm(t('book.cancelTitle'), `${esc(Venues.get(b.venueId).name)}, ${bookingWhen(b)}, ${plural(b.guests, 'guests')}`, t('book.cancelYes'), 'bookCancelYes', { id: b.id }, 'danger'); };
Actions.bookCancelYes = d => { const b = Bookings.get(d.id); if (b && b.customerId === state.customerId && Bookings.isAhead(b)) { Bookings.set(b, 'cancelled', { by: 'guest' }); Store.save(); } UI.closeModal(); render(); UI.toast(t('book.cancelled')); };
