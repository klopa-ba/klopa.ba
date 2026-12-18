'use strict';
/* Table reservations: the form for guests (also used by staff for phone calls), the box on the venue page and the guest's own list. */

let bookDraft = null; // {venueId, guests, day, at, staff} while the form is open
const bookingDay = at => [fmtDay(at), fmtDate(at)].filter((x,i,a)=>a.indexOf(x)===i).join(' · ') + ', ' + dayName(new Date(at).getDay()).toLowerCase();
const bookingWhen = b => bookingDay(b.at) + ' · ' + fmtTime(b.at);
const bookingPill = b => { const s = Bookings.state(b); return UI.pill(t('book.status.' + s), BOOKING_TONE[s]); };
function bookingTableLabel(v,b) {
  const names = Bookings.tableIds(b).map(id => Tables.get(v,id)?.name).filter(Boolean);
  return names.length ? t(names.length > 1 ? 'mix.seatingTables' : 'table.n',{n:esc(names.join(', '))}) : '';
}
function bookingFacts(b) {
  const seating = Bookings.state(b) !== 'pending' && bookingTableLabel(Venues.get(b.venueId),b)
    ? bookingTableLabel(Venues.get(b.venueId),b) : Bookings.isAhead(b) ? t('mix.bookingUnassigned') : '';
  return [plural(b.guests,'guests'),seating,b.note ? `„${esc(b.note)}“` : ''].filter(Boolean).join(', ');
}

/* ---------------- Form ---------------- */
function bookTimes() {
  const d = bookDraft, slots = Bookings.slots(Venues.get(d.venueId), d.day, d.guests, d.staff, d.edit); if (!slots.some(s => s.at === d.at && s.free)) d.at = null;
  return slots.some(s => s.free) ? `<div class="time-slots">${slots.map(s => `<label class="chip ${s.free ? '' : 'full'}"><input type="radio" name="at" value="${s.at}" data-change="bookTime" ${s.at === d.at ? 'checked' : ''} ${s.free ? '' : 'disabled'}>${fmtTime(s.at)}</label>`).join('')}</div>${slots.some(s => !s.free) ? `<small>${t('book.fullHint')}</small>` : ''}` : `<p class="notice amber">${t('book.noTimes')}</p>`;
}
function bookOpen(v, staff = false, existing = null, asGuest = false, preferredDay = null, selection = null) {
  if (!v?.tables.length) return UI.toast(t('mix.bookingNoTables'));
  const days = Bookings.days(v, staff, existing?.id); if (!days.length) { UI.toast(t('book.noDays')); return; }
  const me = Customers.me(), most = Bookings.most(v, staff, existing), guests = Math.min(existing?.guests || 2, Tables.get(v,selection?.table)?.seats || most, most); bookDraft = { asGuest: asGuest || !!existing?.guestBooking, venueId: v.id, guests, staff, edit: existing?.id, at: selection?.at || existing?.at || null, day: days.find(d => existing && d === startOfDay(existing.at)) || (days.includes(preferredDay) ? preferredDay : null) || days.find(d => Bookings.slots(v, d, guests, staff, existing?.id).some(s => s.free)) || days[0] };
  bookDraft.tableIds = selection ? [selection.table] : existing ? [...Bookings.tableIds(existing)] : [];
  UI.modal(t(existing ? 'mix.edit' : staff ? 'book.new' : 'book.title'), `<form class="stack" data-form="booking" novalidate>
    <div class="field-row">${UI.select(t('book.guests'), 'guests', Array.from({ length: most }, (_, i) => [i + 1, plural(i + 1, 'guests')]), guests, 'data-change="bookGuests"')}${UI.select(t('book.day'), 'day', days.map(d => [d, bookingDay(d)]), bookDraft.day, 'data-change="bookDay"')}</div>
    ${!existing && bookDraft.day > startOfDay() ? `<small class="notice">${t('mix.firstDay')}</small>` : ''}
    <fieldset class="stack tight"><legend class="label">${t('book.time')}</legend><div id="book-times" class="stack tight">${bookTimes()}</div></fieldset>
    ${staff ? '' : UI.select(t('floor.preference'),'areaPreference',[['',t('floor.any')],...floorAreas(v).map(area=>[area,area])],existing?.areaPreference||'','data-change="bookArea"')}
    <div id="book-seating"></div>
    ${staff || bookDraft.asGuest || Customers.isGuest() ? `<div class="field-row">${UI.field(t('common.name'), 'name', existing?.name || '')}${UI.field(t('common.phone'), 'phone', existing?.phone || '', { type: 'tel' })}</div>` : `<p class="sm muted">${t('book.for', { n: `${esc(me.name)}, ${esc(me.phone)}` })}</p>`}
    ${UI.field(t('book.note'), 'note', existing?.note || '', { attrs: `maxlength="120" placeholder="${t('book.notePh')}"` })}${UI.error()}
    <p class="notice" id="group-booking-hint" aria-live="polite" hidden></p><button id="book-submit" class="btn block" type="submit">${t(existing || staff ? 'book.save' : v.booking.auto ? 'book.submit' : 'book.ask')}</button>${staff ? '' : `<small>${t(v.booking.auto ? 'book.autoHint' : 'book.askHint')} ${t('book.bigger', { n: most, p: esc(v.phone) })}</small>`}</form>`, { sub: esc(v.name) });
  showBookSelection();
}
function seatingPicker(tables, ids) {
  return `<fieldset class="stack tight reservation-seating"><legend>${t('mix.combineTables')}</legend>
    <div class="reservation-table-grid">${tables.map(table=>`<label class="mix-option">
      <input type="checkbox" data-change="seatingSelection" name="bookingTable" value="${esc(table.id)}" data-seats="${table.seats}" ${ids.includes(table.id)?'checked':''}>
      <span><strong>${t('table.n',{n:esc(table.name)})}</strong><br><small>${esc(table.area)} · ${plural(table.seats,'guests')}</small></span>
    </label>`).join('')}</div><p data-seat-total aria-live="polite">${t('mix.selectedSeats',{n:sum(tables.filter(table=>ids.includes(table.id)),table=>table.seats)})}</p></fieldset>`;
}
Changes.seatingSelection = el => {
  const fieldset = el.closest('fieldset');
  const selected = [...fieldset.querySelectorAll('input:checked')];
  fieldset.querySelector('[data-seat-total]').textContent = t('mix.selectedSeats',{n:sum(selected,input=>Number(input.dataset.seats))});
  if (el.form.dataset.form === 'booking') bookDraft.tableIds = selected.map(input=>input.value);
};
function showBookSeating() {
  const container = $('#book-seating');
  if (!container) return;
  const draft = bookDraft, v = Venues.get(draft.venueId);
  if (!draft.staff) {
    const free = draft.at ? Bookings.freeTables(v,{at:draft.at,id:draft.edit}) : [];
    draft.tableIds = draft.tableIds.filter(id=>free.some(table=>table.id===id));
    container.innerHTML = floorPlan(v, draft.at, draft.tableIds, 'guest', draft.edit);
    return;
  }
  if (!draft.at) { container.innerHTML = ''; return; }
  const free = Bookings.freeTables(v,draft);
  draft.tableIds = draft.tableIds.filter(id=>free.some(table=>table.id===id));
  if (!draft.tableIds.length) {
    const table = Bookings.pickTable(v,draft);
    if (table) draft.tableIds = [table];
  }
  container.innerHTML = seatingPicker(free,draft.tableIds);
}
function floorAreas(v) { return [...new Set([...(v.floorAreas || []), ...v.tables.map(table=>table.area || t('floor.default'))])]; }
const floorAreaOf = table => table.area || t('floor.default');
function floorDimensions(v, area) {
  const size = v.floorSizes?.[area] || {};
  const count = v.tables.filter(table => floorAreaOf(table) === area).length;
  const cols = Math.max(2, Math.min(12, size.cols || 6));
  return { cols, rows: Math.max(2, size.rows || 0, Math.ceil(count / cols) + (size.rows ? 0 : 1)) };
}
function floorLayout(v, area) {
  const { cols, rows } = floorDimensions(v, area);
  const tables = v.tables.filter(table => floorAreaOf(table) === area);
  const cells = Array.from({ length: cols * rows }, (_, index) => ({
    x: index % cols + 1, y: Math.floor(index / cols) + 1, table: null
  }));
  const positions = new Map();
  const place = (table, cell) => {
    cell.table = table;
    positions.set(table.id, { x: cell.x, y: cell.y, shape: table.floorPosition?.shape || 'square' });
  };
  for (const table of tables) {
    const p = table.floorPosition;
    const cell = p && cells.find(cell => cell.x === p.x && cell.y === p.y);
    if (cell && !cell.table) place(table, cell);
  }
  for (const table of tables) {
    if (!positions.has(table.id)) place(table, cells.find(cell => !cell.table));
  }
  return { cols, rows, positions, cells };
}
function floorPosition(v, area, table) { return floorLayout(v, area).positions.get(table.id); }
function floorCanvas(v, area, renderTable, renderEmpty = null) {
  const { cols, rows, positions, cells } = floorLayout(v, area);
  const scroll = renderEmpty ? ` data-keep-scroll="floor-${floorAreas(v).indexOf(area)}"` : '';
  return `<div class="floor-canvas-scroll"${scroll}><div class="floor-canvas ${renderEmpty ? 'floor-editable' : ''}" style="--cols:${cols};--rows:${rows}">${cells.map(({x,y,table})=>{
    const shape = table ? positions.get(table.id).shape : '';
    const content = table ? renderTable(table) : renderEmpty?.(x,y);
    return content ? `<div class="floor-position ${shape==='round'?'round':shape==='long'?'long':''}" style="grid-column:${x};grid-row:${y}">${content}</div>` : '';
  }).join('')}</div></div>`;
}
function floorPlan(v, at, selected = [], mode = 'guest', skip = null) {
  const areas = floorAreas(v);
  const free = at ? new Set(Bookings.freeTables(v,{at,id:skip}).map(table=>table.id)) : new Set();
  if (v.floorEngine && mode==='guest') return `<section class="floor-plan stack"><h3>${t('floor.title')}</h3><small>${t('floor.hint')}</small>
    ${floorEngineFrame('pick',v,at)}<small id="floor-engine-selection" aria-live="polite">${floorEngineSelection(v,selected)}</small></section>`;
  return `<section class="floor-plan stack"><h3>${t('floor.title')}</h3><small>${t('floor.hint')}</small>
    ${areas.map(area=>`<details open class="floor-area"><summary>${esc(area)}</summary>${floorCanvas(v,area,table=>{
      const available = free.has(table.id), active=selected.includes(table.id);
      const content=`<strong>${t('table.n',{n:esc(table.name)})}</strong><small>${plural(table.seats,'guests')}</small><small>${t(!at?'floor.pickTime':available?'mix.freeTable':'mix.bookedTable')}</small>`;
      return mode==='guest' ? `<button type="button" class="floor-table ${available?'free':'booked'} ${active?'selected':''}" data-act="floorSelect" data-id="${esc(table.id)}" aria-pressed="${active}" ${available?'':'disabled'}>${content}</button>` : `<div class="floor-table ${at?(available?'free':'booked'):''}">${content}</div>`;
    })}</details>`).join('')}</section>`;
}
function floorEngineSelection(v, ids) {
  return ids.length ? t('floor.engineSelected',{tables:esc(ids.map(id=>Tables.get(v,id)?.name).filter(Boolean).join(', '))}) : '';
}
Actions.floorSelect = (d, button) => {
  if (!bookDraft?.at || bookDraft.staff) return;
  const v=Venues.get(bookDraft.venueId);
  if (!Bookings.freeTables(v,{at:bookDraft.at,id:bookDraft.edit}).some(table=>table.id===d.id)) return;
  bookDraft.tableIds=bookDraft.tableIds.includes(d.id)?bookDraft.tableIds.filter(id=>id!==d.id):[...bookDraft.tableIds,d.id];
  const selected = bookDraft.tableIds.includes(d.id);
  button?.classList.toggle('selected', selected);
  button?.setAttribute('aria-pressed', String(selected));
  const selection=$('#floor-engine-selection');
  if (selection) selection.innerHTML=floorEngineSelection(v,bookDraft.tableIds);
  showBookRequestHint();
};
function showBookSelection() {
  showBookSeating();
  showBookRequestHint();
}
function showBookRequestHint() {
  const draft = bookDraft;
  if (draft.staff) return;
  const v = Venues.get(draft.venueId);
  const needsGroup = draft.at ? !Bookings.pickTable(v,{at:draft.at,guests:draft.guests,id:draft.edit})
    : draft.guests > Math.max(0,...v.tables.map(table=>table.seats));
  const notice = $('#group-booking-hint');
  notice.hidden = !needsGroup;
  notice.textContent = needsGroup ? t('mix.groupBookingRequest') : '';
  $('#book-submit').textContent = t(draft.edit ? 'book.save' : !v.booking.auto || needsGroup || draft.tableIds.length ? 'book.ask' : 'book.submit');
}
const showTimes = () => { $('#book-times').innerHTML = bookTimes(); showBookSelection(); };
Changes.bookGuests = el => { bookDraft.guests = Number(el.value); showTimes(); };
Changes.bookDay = el => { bookDraft.day = Number(el.value); showTimes(); };
Changes.bookTime = el => { bookDraft.at = Number(el.value); showBookSelection(); };
Changes.bookArea = el => { bookDraft.areaPreference=el.value; };
Actions.bookOpen = d => { const v = Venues.get(d.id); if (Customers.isBlocked(Customers.me().phone)) { UI.toast(t('book.blocked')); return; } bookOpen(v); };
Forms.booking = (d, form) => {
  const { venueId, staff, guests, at } = bookDraft, v = Venues.get(venueId), me = Customers.me(); const contact = staff || bookDraft.asGuest || Customers.isGuest(); if (!staff && Customers.isBlocked(contact ? d.phone : me.phone)) return formError(form, t("book.blocked"));
  if (!at) return formError(form, t('book.needTime'));
  if (contact && d.name.trim().length < 2) return formError(form, t('error.name')); if (contact && !phoneOk(d.phone)) return formError(form, t('error.phone'));
  const who = contact ? { name: d.name.trim(), phone: d.phone.trim(), customerId: staff ? Customers.byPhone(d.phone)?.id || null : null } : { name: me.name, phone: me.phone, customerId: me.id };
  const prev = bookDraft.edit ? Bookings.get(bookDraft.edit) : null;
  if (bookDraft.edit && (!Bookings.owns(prev) || !Bookings.isAhead(prev) || prev.venueId !== v.id)) return formError(form, t('book.off'));
  const problem = Bookings.problem(v, { at, guests, ...who }, staff, prev?.id); if (problem) { showTimes(); return formError(form, t(problem)); }
  const values = { ...who, guestBooking: !staff && contact, at, guests, note: d.note.trim(), areaPreference: staff ? (prev?.areaPreference || '') : (d.areaPreference || '') };
  const seating = { ...values, id: prev?.id };
  const chosen = staff ? new FormData(form).getAll('bookingTable') : bookDraft.tableIds.length ? bookDraft.tableIds : Bookings.tableIds(prev);
  if (staff && !Bookings.assignmentFits(v,seating,chosen)) return formError(form,t('mix.fitTables'));
  if (!staff && bookDraft.tableIds.length && !Bookings.assignmentFits(v,seating,chosen)) return formError(form,t('mix.fitTables'));
  const preferred = !chosen.length && values.areaPreference ? Bookings.freeTables(v,seating).filter(table=>(table.area||t('floor.default'))===values.areaPreference && table.seats>=guests).sort((a,b)=>a.seats-b.seats)[0]?.id : null;
  const tableIds = Bookings.assignmentFits(v,seating,chosen) ? chosen : preferred ? [preferred] : Bookings.suggestedTables(v,seating);
  if (!tableIds.length) return formError(form,t('book.taken'));
  const previousTables = Bookings.tableIds(prev);
  const keepConfirmation = prev?.status === 'confirmed' && prev.at === at && prev.guests === guests
    && tableIds.length===previousTables.length && tableIds.every(id=>previousTables.includes(id));
  const requestedTable = !staff && (bookDraft.tableIds.length>0 || !!values.areaPreference);
  const b = prev || Bookings.add(v, { ...values, tableIds, requestedTable }, staff);
  if (prev) {
    Object.assign(b, values);
    Bookings.assign(b,tableIds);
    Bookings.set(b, keepConfirmation || (v.booking.auto && tableIds.length === 1 && !requestedTable) ? 'confirmed' : 'pending', { told: [] });
  } else if (!staff && contact) (state.guestBookings ||= []).push(b.id);
  Store.save(); UI.closeModal();
  if (staff || prev && Route.page === 'bookings') render();
  else {
    go('customer', 'venue', v.id);
    Actions.profileJump({id:'reserve'});
  }
  UI.toast(t(b.status === 'confirmed' ? 'book.done' : 'book.sent', { n: bookingWhen(b) }));
};

/* ---------------- Venue page ---------------- */
function bookingBox(v) {
  if (v.booking.on && !v.tables.length && !Bookings.mine().some(b => b.venueId === v.id && Bookings.isAhead(b))) return `<p id="profile-reserve" tabindex="-1" class="notice">${t('mix.bookingNoTables')}</p>`;
  if (v.booking.on && v.paused?.includes('reservations')) return `<p id="profile-reserve" tabindex="-1" class="notice">${t('biz.reservations')} · ${t('mix.paused')}</p>`;
  const mine = Bookings.mine().filter(b => b.venueId === v.id && Bookings.isAhead(b)); if (!v.booking.on && !mine.length) return '';
  return `<section id="profile-reserve" tabindex="-1" class="panel book-box"><span class="feed-ic green">${icon('calendar')}</span><div class="grow"><h2>${t('book.title')}</h2><p class="sm muted">${t(v.booking.auto ? 'book.autoHint' : 'book.askHint')}</p>${Customers.isGuest() && v.booking.on ? `<small>${t("mix.guest")}</small>` : ""}${mine.map(b => `<p class="book-mine"><strong>${bookingWhen(b)}</strong> ${bookingFacts(b)} ${bookingPill(b)} ${v.booking.on && v.tables.length ? UI.btn(t("mix.edit"), "bookingEdit", {id:b.id,cls:"small light"}) : ""} <button class="link" data-act="bookCancel" data-id="${b.id}">${t('book.cancel')}</button></p>`).join('')}</div>${v.booking.on && v.tables.length && !Customers.isGuest() ? UI.btn(t("mix.noAccount"),"guestReserve",{id:v.id,cls:"light small"}) : ""}${v.booking.on && v.tables.length ? UI.btn(t(mine.length ? 'book.another' : 'book.choose'), 'bookOpen', { id: v.id, cls: mine.length ? 'light' : '' }) : ''}</section>`;
}

/* ---------------- The guest's own reservations, on the page Narudžbe ---------------- */
function myBookings(id = '') {
  const all = Bookings.mine().filter(b => !id || b.venueId === id), ahead = all.filter(b => Bookings.isAhead(b)), past = all.filter(b => !Bookings.isAhead(b)).reverse().slice(0, 5); if (!all.length) return '';
  const card = b => { const v = Venues.get(b.venueId); return `<article class="panel order-card">${UI.venueLogo(v)}<div class="grow" style="min-width:180px"><div class="row wrap"><h3><a href="#customer/venue/${v.id}">${esc(v.name)}</a></h3>${bookingPill(b)}</div><p class="sm"><strong>${bookingWhen(b)}</strong> <span class="muted">${bookingFacts(b)}</span></p>${b.reason ? `<p class="sm muted">${t('book.reason.' + b.reason)}</p>` : ''}<p class="sm muted">${esc(v.address)}, ${esc(v.phone)}</p></div>${Bookings.isAhead(b) && v.booking.on && v.tables.length ? UI.btn(t('mix.edit'), 'bookingEdit', { id: b.id, cls: 'small light' }) : ''}${Bookings.isAhead(b) ? UI.btn(t('book.cancel'), 'bookCancel', { id: b.id, cls: 'light small' }) : ''}</article>`; };
  return `<section class="stack" style="margin-bottom:28px"><h2>${t('book.mine')}</h2>${ahead.map(card).join('') || `<p class="muted sm">${t('book.noneAhead')}</p>`}${past.length ? `<details class="book-past"><summary class="link">${t('book.past')} (${past.length})</summary><div class="stack">${past.map(card).join('')}</div></details>` : ''}</section>`;
}
Actions.bookCancel = d => { const b = Bookings.get(d.id); UI.confirm(t('book.cancelTitle'), `${esc(Venues.get(b.venueId).name)}, ${bookingWhen(b)}, ${plural(b.guests, 'guests')}`, t('book.cancelYes'), 'bookCancelYes', { id: b.id }, 'danger'); };
Actions.bookCancelYes = d => { const b = Bookings.get(d.id); if (Bookings.owns(b) && Bookings.isAhead(b)) { Bookings.set(b, 'cancelled', { by: 'guest' }); Store.save(); } UI.closeModal(); render(); UI.toast(t('book.cancelled')); };
Actions.bookingEdit = d => {
  const b = Bookings.get(d.id);
  if (Bookings.owns(b) && Bookings.isAhead(b)) bookOpen(Venues.get(b.venueId), false, b);
};
Pages.customer.bookings = id => {
  const v = Venues.get(id);
  return `<div class="page narrow">${v ? `<a class="back" href="#customer/venue/${v.id}">${icon('back')}${esc(v.name)}</a>` : ''}${myBookings(id) || UI.empty(t('book.mine'), t('book.noneAhead'))}</div>`;
};
