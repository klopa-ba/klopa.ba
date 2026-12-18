'use strict';
/* Business: table reservations. Requests, the list by day and the rules. */

let bookTab = 'list', bookView = 'today', bookingDate = null;

function bookingRow(v, b) {
  const s = Bookings.state(b), now = Date.now(), missed = Bookings.missed(b.customerId), act = (label, name, cls) => UI.btn(t(label), name, { id: b.id, cls: cls + ' small' });
  const seating = bookingTableLabel(v,b);
  const canAssign = ['pending','confirmed','seated'].includes(s);
  const pick = `<div class="stack tight"><strong>${seating || t('mix.bookingUnassigned')}</strong>
    ${canAssign ? act(seating?'mix.bookingChangeTable':'mix.bookingAssign','bookingAssign','light') : ''}</div>`;
  const actions = s === 'pending' ? act('book.confirm', 'bookingYes', 'green') + act('book.decline', 'bookingNo', 'light') : s === 'confirmed' ? (b.at - now < 60 * MIN ? act('book.arrived', 'bookingHere', 'green') : '') + (b.at < now ? act('book.noshow', 'bookingMissed', 'light') : act('book.cancel', 'bookingNo', 'light')) : s === 'seated' ? act('floor.finishVisit','bookingFinish','green') : s === 'done' && b.status==='confirmed' ? act('book.noshow', 'bookingMissed', 'light') : '';
  return `<div class="book-row"><b class="book-time num">${fmtTime(b.at)}<small>${fmtTime(Bookings.end(v,b))}</small></b><div class="grow"><strong>${esc(b.name)}</strong> <span class="book-size">${icon('users')}${plural(b.guests, 'guests')}</span>${s === 'pending' && Bookings.tableIds(b).length > 1 ? ` ${UI.pill(t('mix.groupBookingPending'),'amber')}` : ''}${missed ? ` ${UI.pill(t('book.missed', { n: missed }), 'red')}` : ''}${b.guestBooking ? UI.pill(t('mix.bookingGuest'),'blue') : ''}${b.source === 'staff' ? ` ${UI.pill(t('order.byStaff'), 'blue')}` : ''}<small>${esc(b.phone)}${b.areaPreference ? ` · ${esc(b.areaPreference)}` : ''}${b.note ? ` <span class="mod say">„${esc(b.note)}“</span>` : ''}${b.reason ? ` ${t('book.reason.' + b.reason)}` : ''}${b.told?.length ? ` ${t('book.told', { n: b.told.map(k => t('book.by.' + k)).join(', ') })}` : ''}</small></div>${pick}${bookingPill(b)}<div class="row wrap">${actions}</div></div>`;
}
const reservationViews={tables:'edit',live:'live',calendar:'timeline'};
function floorWorkspaceTab(view) {
  bookTab=Object.keys(reservationViews).find(tab=>reservationViews[tab]===view) || bookTab;
  for (const button of $$('[data-act="bookTab"]')) {
    const active=button.dataset.value===bookTab;
    button.classList.toggle('active',active);
    button.setAttribute('aria-pressed',String(active));
  }
}
function handleFloorBooking(v,day,message) {
  const { action,id }=message, today=startOfDay();
  if (action==='saveReservation') return saveFloorReservation(v,message.reservation,message.expected);
  if (action==='cancelReservation') {
    const current=Bookings.get(id);
    if (current?.venueId!==v.id || !['pending','confirmed'].includes(Bookings.state(current))) return 'board.changed';
    const backup={...current};
    Bookings.set(current,current.status==='pending'?'declined':'cancelled',{by:'venue'});
    return persistFloorBooking(current,backup);
  }
  if (action==='walkin') return floorWalkIn(v,day,id,message.guests);
  const b=Bookings.get(id);
  if (b?.venueId!==v.id) return 'board.changed';
  if (action==='reschedule' || action==='move') {
    const shown=floorEngineDay(v,day).reservations.find(row=>row.id===id);
    const expected=message.expected;
    if (!shown || !expected || shown.start!==expected.start || shown.duration!==expected.duration
      || shown.status!==expected.status || JSON.stringify(shown.tableIds)!==JSON.stringify(expected.tableIds)) return 'board.changed';
    if (!(action==='move' ? Bookings.holds(b) : ['pending','confirmed'].includes(Bookings.state(b)))) return 'board.changed';
    const ids=message.tableIds;
    if (!Array.isArray(ids) || ids.length!==Bookings.tableIds(b).length || new Set(ids).size!==ids.length) return 'mix.fitTables';
    const backup={...b};
    if (action==='reschedule') {
      const { start,duration }=message;
      if (!Number.isInteger(start) || start<0 || start>=1440 || !Number.isInteger(duration) || duration<BOOKING_STAFF_STEP || duration>480) return 'mix.slotConflict';
      const at=new Date(day).setHours(0,start,0,0);
      if (!Bookings.slots(v,day,b.guests,true,b.id,at===b.at,duration).some(s=>s.at===at && s.free)) return 'mix.slotConflict';
      const proposed={...b,at,duration};
      const problem=Bookings.problem(v,proposed,true,b.id,duration);
      if (problem) return problem;
      if (!Bookings.assignmentFits(v,proposed,ids)) return 'mix.fitTables';
      if (b.at===at && Bookings.duration(v,b)===duration && ids.every(table=>Bookings.tableIds(b).includes(table))) return '';
      Object.assign(b,{at,duration});
    } else {
      const at=b.status==='seated'?Date.now():b.at;
      const duration=Math.max(1,Math.ceil((Bookings.end(v,b)-at)/MIN));
      if (!Bookings.assignmentFits(v,{...b,at,duration},ids)) return 'mix.fitTables';
    }
    Bookings.assign(b,ids);
    Bookings.tell(b);
    return persistFloorBooking(b,backup,true);
  }
  return updateFloorVisit(v,b,action,today===day);
}

function saveFloorReservation(v,input,expected) {
  if (!input || !validEngineDay(input.date) || !Number.isInteger(input.start) || input.start<0 || input.start>=1440
    || !Number.isInteger(input.duration) || input.duration<BOOKING_STAFF_STEP || input.duration>480
    || !['name','phone','note'].every(key=>typeof input[key]==='string')) return 'mix.slotConflict';
  const b=expected ? Bookings.get(expected.id) : null, day=floorEngineDate(input.date);
  const at=new Date(day).setHours(0,input.start,0,0);
  const values={at,guests:input.guests,duration:input.duration,name:input.name.trim(),phone:input.phone.trim(),note:input.note.trim().slice(0,120)};
  if (!v.booking.on) return 'book.off';
  if (values.name.length<2 || values.name.length>80) return 'error.name';
  if (values.phone && !phoneOk(values.phone)) return 'error.phone';
  if (expected) {
    if (b?.venueId!==v.id || !validEngineDay(expected.date) || !['pending','confirmed'].includes(Bookings.state(b))) return 'board.changed';
    const current=floorEngineDay(v,floorEngineDate(expected.date)).reservations.find(row=>row.id===b.id);
    if (!sameFloorBooking(current,expected)) return 'board.changed';
  }
  const ids=input.tableIds;
  if (!Array.isArray(ids) || !ids.length || new Set(ids).size!==ids.length || ids.some(id=>typeof id!=='string')) return 'mix.fitTables';
  if (b?.at!==at && (day<startOfDay() || day>=addDays(startOfDay(),BOOKING_DAYS))) return 'mix.slotConflict';
  const problem=Bookings.problem(v,{...values,customerId:b?.customerId},true,b?.id,values.duration);
  if (problem) return problem;
  if (!Bookings.assignmentFits(v,{...values,id:b?.id},ids)) return 'mix.fitTables';
  const backup=b && {...b};
  let created;
  if (b) {
    Object.assign(b,values); Bookings.assign(b,ids);
    if (b.status==='pending' && input.status==='booked') Bookings.set(b,'confirmed');
    else Bookings.tell(b);
  } else {
    const customerId=values.phone?Customers.byPhone(values.phone)?.id || null:null;
    created=Bookings.add(v,{...values,customerId,tableIds:ids},true);
  }
  return persistFloorBooking(b || created,backup);
}

function persistFloorBooking(booking,backup,notify=false) {
  if (Store.save()) {
    if (notify) UI.toast(t('common.saved'));
    return '';
  }
  if (backup) {
    for (const key of Object.keys(booking)) if (!Object.hasOwn(backup,key)) delete booking[key];
    Object.assign(booking,backup);
  } else state.bookings=state.bookings.filter(row=>row!==booking);
  return 'store.full';
}

function sameFloorBooking(current,expected) {
  return Boolean(current && ['start','duration','status','name','guests','phone','note'].every(key=>current[key]===expected[key])
    && JSON.stringify(current.tableIds)===JSON.stringify(expected.tableIds));
}

function updateFloorVisit(v,b,action,isToday) {
  const now=Date.now(), status=Bookings.state(b);
  const backup={...b};
  if (action==='finish' && status==='seated') Bookings.set(b,'done',{completedAt:now});
  else if (action==='noshow' && b.status==='confirmed' && b.at<=now) Bookings.set(b,'noshow');
  else if (action==='seat' && isToday && status==='confirmed' && b.at-now<=60*MIN) {
    const at=Math.min(b.at,now), duration=Math.max(1,Math.ceil((Bookings.end(v,b)-at)/MIN));
    const ids=Bookings.tableIds(b);
    if (!Bookings.assignmentFits(v,{...b,at,duration},ids) || !Bookings.fits(v,at,b.guests,b.id,duration)
      || (v.blocks||[]).some(block=>at<block.end && Bookings.end(v,b)>block.start)) return 'mix.slotConflict';
    Bookings.set(b,'seated',{seatedAt:now});
  } else return 'board.changed';
  return persistFloorBooking(b,backup,true);
}

function floorWalkIn(v,day,id,guests) {
  const table=Tables.get(v,id), hours=Venues.hoursOn(v,day);
  const at=Math.floor(Date.now()/MIN)*MIN;
  if (!v.booking.on || day!==startOfDay() || !hours || !table || !Number.isInteger(guests) || guests<1 || guests>table.seats) return 'mix.slotConflict';
  const open=new Date(day).setHours(0,toMins(hours.open),0,0);
  const close=new Date(day).setHours(0,toMins(hours.close)>toMins(hours.open)?toMins(hours.close):1440,0,0);
  const next=Bookings.of(v).find(b=>Bookings.holds(b) && b.at>at && Bookings.tableIds(b).includes(id));
  const nextBlock=(v.blocks||[]).filter(block=>block.end>at).map(block=>block.start);
  const duration=Math.floor((Math.min(at+v.booking.hold*MIN,close,next?.at??Infinity,...nextBlock)-at)/MIN);
  if (at<open || duration<BOOKING_STEP || !Bookings.assignmentFits(v,{at,duration,guests},[id]) || !Bookings.fits(v,at,guests,null,duration)) return 'mix.slotConflict';
  const b=Bookings.add(v,{at,duration,guests,name:t('floor.walkIn'),phone:'',tableIds:[id]},true);
  Bookings.set(b,'seated',{seatedAt:at});
  return persistFloorBooking(b,null,true);
}
Actions.bookingTables = () => {
  bookTab='tables';
  if (Route.role==='admin') go('admin','venue',myVenue().id+'~reservations');
  else go('business','reservations');
};
function approvalBar(v) {
  return `<section class="panel row between wrap spaced"><div class="grow"><h3>${t('mix.approval')}</h3>
    <p class="sm">${t('book.how.hint.'+(v.booking.auto?'auto':'manual'))} ${t('mix.keepBookings')}</p></div>
    ${UI.segment([['manual',t('mix.manualMode')],['auto',t('mix.autoMode')]],v.booking.auto?'auto':'manual','approvalMode')}</section>`;
}
Actions.approvalMode = d => {
  const v=myVenue();
  if (v.booking.auto === (d.value==='auto')) return;
  v.booking.auto=d.value==='auto';
  v.setupRevision=(v.setupRevision||0)+1;
  if (v.serviceRequest) delete v.serviceRequest.auto;
  Store.save(); render(); UI.toast(t('common.saved'));
};
function bookingList(v) {
  const all = Bookings.of(v), today = startOfDay(), tomorrow = addDays(today, 1), waiting = Bookings.waiting(v), rest = all.filter(b => Bookings.state(b) !== 'pending'), views = { today: rest.filter(b => b.at >= today && b.at < tomorrow), next: rest.filter(b => b.at >= tomorrow), past: rest.filter(b => b.at < today).reverse().slice(0, 60) };
  const now = views.today.filter(b => ['confirmed','seated','done'].includes(Bookings.state(b)));
  const next = all.find(b=>Bookings.state(b)==='confirmed' && b.at>Date.now());
  const missed = all.filter(b=>b.status==='noshow' && b.at>=addDays(today,-29) && b.at<tomorrow);
  const list = views[bookView], days = [...new Set(list.map(b => startOfDay(b.at)))];
  const activeGuests = rows=>sum(rows.filter(b=>['confirmed','seated','done'].includes(Bookings.state(b))),b=>b.guests);
  return `<div class="kpis">${UI.kpi(t('book.waiting'), waiting.length, plural(sum(waiting,b=>b.guests),'guests'))}${UI.kpi(t('floor.todayBookings'),now.length,plural(activeGuests(now),'guests'))}${UI.kpi(t('book.nextOne'), next ? fmtTime(next.at) : '–', next ? `${fmtDay(next.at)}, ${esc(shortName(next.name))} · ${plural(next.guests,'guests')}` : t('book.noneAhead'))}${UI.kpi(t('book.status.noshow'),sum(missed,b=>b.guests),t('floor.noShowBookings',{n:missed.length}))}</div>
    <section class="panel spaced book-list"><h2>${t('floor.newRequests')} ${UI.count(waiting.length)}</h2>${waiting.length ? [...new Set(waiting.map(b => startOfDay(b.at)))].map(d => `<h3>${bookingDay(d)}</h3>${waiting.filter(b => startOfDay(b.at) === d).map(b => bookingRow(v, b)).join('')}`).join('') : `<p class="sm muted">${t('floor.noRequests')}</p>`}</section>
    <div class="filter-bar">${UI.segment([['today', `${t('day.today')} (${views.today.length})`], ['next', `${t('book.next')} (${views.next.length})`], ['past', t('book.past')]], bookView, 'bookView')}</div>
    ${list.length ? `<section class="panel book-list">${days.map(d => { const part = list.filter(b => startOfDay(b.at) === d).sort((a, b) => a.at - b.at); return `<h3>${bookingDay(d)} <small>${plural(activeGuests(part), 'guests')}</small></h3>${part.map(b => bookingRow(v, b)).join('')}`; }).join('')}</section>` : waiting.length ? '' : UI.empty(t('book.emptyTitle'), t('book.emptyText'), '', 'coffee')}
    <details class="panel spaced"><summary>${t('book.rules')}</summary>${v.booking.on?approvalBar(v):''}${blockedTimes(v)}${bookingSetup(v)}</details>`;
}
function bookingSetup(v) {
  const b = v.booking, seats = v.tables.reduce((s, x) => s + x.seats, 0);
  return `<form class="panel stack book-setup" data-form="bookingRules" novalidate><h2>${t('book.rules')}</h2><fieldset class="stack tight"><legend class="label">${t('book.how')}</legend><div class="radio-cards">${[['1', 'auto'], ['', 'manual']].map(([value, k]) => `<label class="radio-card"><input type="radio" name="auto" value="${value}" ${Boolean(value) === b.auto ? 'checked' : ''}><span><strong>${t('book.how.' + k)}</strong><br><small>${t('book.how.hint.' + k)}</small></span></label>`).join('')}</div></fieldset>
    <div class="field-row">${UI.field(t('book.seats'), 'seats', b.seats, { type: 'number', attrs: 'min="1" max="500"', hint: seats ? t('book.seatsHint', { n: seats }) : t('book.seatsHint0') })}${UI.field(t('book.max'), 'max', b.max, { type: 'number', attrs: 'min="1" max="50"', hint: t('book.maxHint') })}</div>
    <div class="field-row">${UI.select(t('book.hold'), 'hold', [60, 90, 120, 150, 180, 240].map(n => [n, `${num(n / 60, n % 60 ? 1 : 0)} h`]), b.hold)}${UI.select(t('book.lead'), 'lead', [[30, '30 min'], [60, '1 h'], [120, '2 h'], [240, '4 h'], [1440, '24 h']], b.lead)}</div><fieldset class="stack tight"><legend class="label">${t('book.tell')}</legend><div class="checks"><label class="check"><input type="checkbox" checked disabled>${t('book.tell.app')}</label>${['email', 'sms'].map(k => `<label class="check"><input type="checkbox" name="${k}" ${b[k] ? 'checked' : ''}>${t('book.tell.' + k)}</label>`).join('')}</div><small>${t('book.tellHint')}</small></fieldset><p class="sm muted">${t('book.hoursHint')} <a class="link" href="#business/settings">${t('biz.settings')}</a></p>${UI.error()}<div>${UI.submit(t('common.save'))}</div></form>`;
}
Pages.business.reservations = () => {
  const v = myVenue(), on = v.booking.on, toggle = moduleSwitch(v, 'reservations');
  return `<div class="reservation-workspace">` + workTitle(t('biz.reservations'), t('book.sub'), toggle + (on && v.tables.length ? UI.btn(t('book.new'), 'bookingNew', { ic: 'plus' }) : '')) + (on ? '' : `<p class="notice amber spaced">${t('book.offNote')}</p>`) + (!v.tables.length ? `<p class="notice amber">${t('mix.bookingNoTables')}</p>` : '') + `<div class="filter-bar">${UI.segment([['list',t('book.tabList')],['live',t('floor.live'),'table'],['calendar',t('mix.bookingCalendar'),'calendar'],['tables',t('mix.bookingTables'),'table']],bookTab,'bookTab')}</div>` +
    (bookTab==='list' ? bookingList(v) : floorEngineFrame('workspace',v,bookingDate??startOfDay(),reservationViews[bookTab])) + '</div>';
};
Actions.bookTab = d => {
  const frame=$('.klopa-floor-frame.floor-workspace'), view=reservationViews[d.value];
  if (frame && view) { floorWorkspaceTab(view); tellFloorFrame(frame,'mode',{view}); return; }
  bookTab=d.value; render();
};
Actions.bookView = d => { bookView = d.value; render(); };
Actions.bookingNew = () => {
  const frame=$('.klopa-floor-frame.floor-workspace');
  if (frame) tellFloorFrame(frame,'new-dialog');
  else bookOpen(myVenue(),true);
};

/** Finds a reservation of this venue that is still in one of the given states. */
const myBooking = (id, states) => { const b = Bookings.get(id); return b?.venueId === myVenue().id && states.includes(Bookings.state(b)) ? b : null; };
const bookingSet = (id, states, status, text) => { const b = myBooking(id, states); if (b) { Bookings.set(b, status); Store.save(); } render(); if (b) UI.toast(t(text, { n: b.name })); };
Actions.bookingYes = d => {
  const b = myBooking(d.id,['pending']);
  if (!b) return render();
  if (!Bookings.slots(myVenue(), startOfDay(b.at), b.guests, true, b.id).some(s=>s.at===b.at && s.free)) return UI.toast(t('mix.slotConflict'));
  Actions.bookingAssign({id:b.id,confirm:true});
};
function confirmAssignedBooking(b) {
  bookView = b.at >= addDays(startOfDay(),1) ? 'next' : 'today';
  bookingSet(b.id,['pending'],'confirmed','book.nowConfirmed');
}
function changeVisitFromList(d,action) {
  const v=myVenue(), b=Bookings.get(d.id);
  if (b?.venueId!==v.id) return;
  const problem=updateFloorVisit(v,b,action,startOfDay(b.at)===startOfDay());
  if (problem) UI.toast(t(problem));
  else { UI.closeModal(); render(); }
}
Actions.bookingHere = d => changeVisitFromList(d,'seat');
Actions.bookingFinish = d => changeVisitFromList(d,'finish');
Actions.bookingMissed = d => changeVisitFromList(d,'noshow');
Actions.bookingNo = d => {
  const b = myBooking(d.id, ['pending', 'confirmed']); if (!b) { render(); return; }
  UI.modal(t(b.status === 'pending' ? 'book.declineTitle' : 'book.cancelTitle'), `<form data-form="bookingNo" data-id="${b.id}"><p>${esc(b.name)}, ${bookingWhen(b)}, ${plural(b.guests, 'guests')}</p>${UI.select(t('order.reason'), 'reason', BOOKING_REASONS.map(k => [k, t('book.reason.' + k)]), 'full')}<p class="sm muted">${t(b.customerId ? 'book.guestTold' : 'book.callGuest', { n: esc(b.phone) })}</p><div class="modal-foot">${UI.btn(t('common.back'), 'close', { cls: 'light' })}${UI.submit(t(b.status === 'pending' ? 'book.decline' : 'book.cancelYes'), 'danger')}</div></form>`);
};
Forms.bookingNo = (d, form) => { const b = myBooking(form.dataset.id, ['pending', 'confirmed']); if (b) { Bookings.set(b, b.status === 'pending' ? 'declined' : 'cancelled', { by: 'venue', reason: d.reason }); Store.save(); } UI.closeModal(); render(); UI.toast(t('common.saved')); };
Actions.bookingAssign = d => {
  const v=myVenue(), b=myBooking(d.id,['pending','confirmed','seated']);
  if (!b) return;
  const free=Bookings.freeTables(v,b);
  if (!free.length) return UI.toast(t(v.tables.length?'mix.slotConflict':'mix.bookingNoTables'));
  const previous=Bookings.tableIds(b);
  const selected=previous.length ? previous : [Bookings.pickTable(v,b)].filter(Boolean);
  UI.modal(t('mix.bookingAssign'),`<form class="stack" data-form="bookingAssign" data-id="${b.id}" data-confirm="${d.confirm?'yes':''}">
    <p>${esc(b.name)} · ${bookingWhen(b)} · ${plural(b.guests,'guests')}</p>
    ${seatingPicker(free,selected)}${UI.error()}${UI.submit(t(d.confirm?'book.confirm':'common.save'))}</form>`);
};
Forms.bookingAssign = (d,form) => {
  const v=myVenue(), b=myBooking(form.dataset.id,['pending','confirmed','seated']);
  const ids = new FormData(form).getAll('bookingTable');
  if (!b || !Bookings.assignmentFits(v,b,ids)) return formError(form,t('mix.fitTables'));
  if (form.dataset.confirm && (Bookings.state(b)!=='pending' || !Bookings.slots(v,startOfDay(b.at),b.guests,true,b.id).some(slot=>slot.at===b.at && slot.free))) return formError(form,t('mix.slotConflict'));
  Bookings.assign(b,ids);
  UI.closeModal();
  if (form.dataset.confirm) return confirmAssignedBooking(b);
  Store.save(); render(); UI.toast(t('common.saved'));
};
Forms.bookingRules = (d, form) => {
  const seats = Number(d.seats), max = Number(d.max); if (!(Number.isInteger(seats) && seats >= 1 && seats <= 500) || !(Number.isInteger(max) && max >= 1 && max <= 50 && max <= seats)) return formError(form, t('error.booking'));
  const v=myVenue();
  if (v.booking.auto !== Boolean(d.auto)) { v.setupRevision=(v.setupRevision||0)+1; if (v.serviceRequest) delete v.serviceRequest.auto; }
  Object.assign(v.booking, { auto: Boolean(d.auto), email: Boolean(d.email), sms: Boolean(d.sms), seats, max, hold: Number(d.hold), lead: Number(d.lead) }); Store.save(); render(); UI.toast(t('common.saved'));
};
