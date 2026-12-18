'use strict';
/* Business: table reservations. Requests, the list by day and the rules. */

let bookTab = 'list', bookView = 'today', bookingDate = null, bookingCalendarTime = null;

function bookingRow(v, b) {
  const s = Bookings.state(b), now = Date.now(), missed = Bookings.missed(b.customerId), act = (label, name, cls) => UI.btn(t(label), name, { id: b.id, cls: cls + ' small' });
  const seating = bookingTableLabel(v,b);
  const canAssign = ['pending','confirmed','seated'].includes(s);
  const pick = `<div class="stack tight"><strong>${seating || t('mix.bookingUnassigned')}</strong>
    ${canAssign ? act(seating?'mix.bookingChangeTable':'mix.bookingAssign','bookingAssign','light') : ''}</div>`;
  const actions = s === 'pending' ? act('book.confirm', 'bookingYes', 'green') + act('book.decline', 'bookingNo', 'light') : s === 'confirmed' ? (b.at - now < 60 * MIN ? act('book.arrived', 'bookingHere', 'green') : '') + (b.at < now ? act('book.noshow', 'bookingMissed', 'light') : act('book.cancel', 'bookingNo', 'light')) : s === 'done' ? act('book.arrived', 'bookingHere', 'light') + act('book.noshow', 'bookingMissed', 'light') : '';
  return `<div class="book-row"><b class="book-time num">${fmtTime(b.at)}<small>${fmtTime(b.at+v.booking.hold*MIN)}</small></b><div class="grow"><strong>${esc(b.name)}</strong> <span class="book-size">${icon('users')}${plural(b.guests, 'guests')}</span>${s === 'pending' && Bookings.tableIds(b).length > 1 ? ` ${UI.pill(t('mix.groupBookingPending'),'amber')}` : ''}${missed ? ` ${UI.pill(t('book.missed', { n: missed }), 'red')}` : ''}${b.guestBooking ? UI.pill(t('mix.bookingGuest'),'blue') : ''}${b.source === 'staff' ? ` ${UI.pill(t('order.byStaff'), 'blue')}` : ''}<small>${esc(b.phone)}${b.areaPreference ? ` · ${esc(b.areaPreference)}` : ''}${b.note ? ` <span class="mod say">„${esc(b.note)}“</span>` : ''}${b.reason ? ` ${t('book.reason.' + b.reason)}` : ''}${b.told?.length ? ` ${t('book.told', { n: b.told.map(k => t('book.by.' + k)).join(', ') })}` : ''}</small></div>${pick}${bookingPill(b)}<div class="row wrap">${actions}</div></div>`;
}
function bookingCalendar(v) {
  const day = bookingDate ?? startOfDay(), end = addDays(day,1);
  const bookings = Bookings.of(v).filter(b => b.at >= day && b.at < end);
  const groups = v.tables.map(table => [t('table.n',{n:esc(table.name)}), table, bookings.filter(b => Bookings.tableIds(b).includes(table.id))]);
  const unassigned = bookings.filter(b => !bookingTableLabel(v,b));
  if (unassigned.length) groups.unshift([t('mix.bookingUnassigned'), null, unassigned]);
  return `<div class="reservation-calendar stack">
    <div class="panel row wrap">
      ${UI.btn(t('mix.bookingPrevDay'),'bookingDateStep',{value:-1,cls:'light'})}
      ${UI.field(t('book.day'),'date',isoDay(day),{type:'date',attrs:'data-change="bookingDate"'})}
      ${UI.btn(t('mix.bookingNextDay'),'bookingDateStep',{value:1,cls:'light'})}
      ${UI.btn(t('day.today'),'bookingDateToday',{cls:'light'})}
    </div>
    ${calendarAvailability(v,day)}
    <h2>${bookingDay(day)}</h2>
    ${groups.map(([label,table,rows])=>`<section class="panel book-list"><h3>${label}${table ? ` <small>${esc(table.area)} · ${plural(table.seats,'guests')}</small>` : ''}</h3>
      ${rows.length ? rows.map(b=>bookingRow(v,b)).join('') : `<p class="sm muted">${t('mix.bookingEmptyTable')}</p>`}</section>`).join('')}
  </div>`;
}
function calendarAvailability(v, day) {
  const slots = Bookings.slots(v,day,1,true,null,true);
  const slot = slots.find(slot=>slot.at===bookingCalendarTime)
    || slots.find(slot=>slot.at>=Date.now() && slot.free)
    || slots.find(slot=>slot.at>=Date.now())
    || slots[0];
  if (!slot) return `<p class="notice">${t('book.noTimes')}</p>`;
  const at = slot.at;
  const overlaps = Bookings.around(v,at);
  const canBook = v.booking.on && at >= Date.now() && slot.free;
  return `<section class="panel stack">
    ${UI.select(t('book.time'),'calendar-time',slots.map(slot=>[slot.at,fmtTime(slot.at)]),at,'data-change="bookingCalendarTime"')}
    ${v.floorEngine ? floorEngineFrame('calendar',v,at,canBook) : floorAreas(v).map(area=>`<section class="floor-area stack"><h3>${esc(area)}</h3>${floorCanvas(v,area,table=>{
      const booking = overlaps.find(b=>Bookings.tableIds(b).includes(table.id));
      const label = t('table.n',{n:esc(table.name)});
      const description = `<strong>${label}</strong><small>${plural(table.seats,'guests')}</small>`;
      if (booking) return `<div class="floor-table booked">${description}<small>${fmtTime(booking.at)}</small></div>`;
      if (!canBook) return `<div class="floor-table">${description}<small>${t('mix.unavailableTable')}</small></div>`;
      return `<button type="button" class="floor-table free" data-act="bookCalendarTable" data-at="${at}" data-id="${esc(table.id)}">${description}<small>${t('mix.freeTable')}</small></button>`;
    })}</section>`).join('')}</section>`;
}
function bookingTimeline(v) {
  const day=bookingDate ?? startOfDay(), end=addDays(day,1), bookings=Bookings.of(v).filter(b=>b.at<end && b.at+v.booking.hold*MIN>day && Bookings.holds(b));
  const now=Date.now(), pct=at=>Math.max(0,Math.min(100,(at-day)/(end-day)*100));
  return `<section class="panel stack"><div class="row wrap">${UI.btn(t('mix.bookingPrevDay'),'bookingDateStep',{value:-1,cls:'light'})}${UI.field(t('book.day'),'timeline-date',isoDay(day),{type:'date',attrs:'data-change="bookingDate"'})}${UI.btn(t('mix.bookingNextDay'),'bookingDateStep',{value:1,cls:'light'})}${UI.btn(t('day.today'),'bookingDateToday',{cls:'light'})}</div>
    <div class="timeline-scroll"><div class="timeline-board"><div class="timeline-row timeline-head"><strong>${t('table.one')}</strong><div class="timeline-track">${Array.from({length:24},(_,h)=>`<span style="left:${h/24*100}%">${String(h).padStart(2,'0')}:00</span>`).join('')}</div></div>
    ${floorAreas(v).map(area=>`<h3>${esc(area)}</h3>${v.tables.filter(table=>(table.area||t('floor.default'))===area).map(table=>`<div class="timeline-row"><strong>${t('table.n',{n:esc(table.name)})} · ${table.seats}</strong><div class="timeline-track">${now>=day && now<end ? `<i class="timeline-now" style="left:${pct(now)}%"></i>` : ''}
    ${bookings.filter(b=>Bookings.tableIds(b).includes(table.id)).map(b=>`<button class="timeline-booking ${b.status==='pending'?'pending':b.status==='seated'?'seated':''}" data-act="timelineBooking" data-id="${esc(b.id)}" style="left:${pct(b.at)}%;width:${Math.max(1,pct(b.at+v.booking.hold*MIN)-pct(b.at))}%" title="${esc(b.name)} · ${fmtTime(b.at)}">${esc(shortName(b.name))} · ${fmtTime(b.at)}</button>`).join('')}</div></div>`).join('')}`).join('')}
    </div></div></section>`;
}
Actions.timelineBooking = d => {
  const b=Bookings.get(d.id);
  if (b?.venueId===myVenue().id) UI.modal(t('biz.reservations'),bookingRow(myVenue(),b));
};
Changes.bookingCalendarTime = el => { bookingCalendarTime=Number(el.value); render(); };
Actions.bookCalendarTable = d => {
  const v = myVenue(), at = Number(d.at), day = startOfDay(at);
  if (!v.booking.on || !Bookings.slots(v,day,1,true).some(slot=>slot.at===at && slot.free)
    || !Bookings.freeTables(v,{at}).some(table=>table.id===d.id)) return UI.toast(t('mix.slotConflict'));
  bookingCalendarTime = at;
  bookOpen(v,true,null,false,day,{at,table:d.id});
};
Actions.bookingDateStep = d => { bookingDate=addDays(bookingDate ?? startOfDay(),Number(d.value)); render(); };
Actions.bookingDateToday = () => { bookingDate=null; render(); };
Changes.bookingDate = el => {
  if (!el.value) return;
  bookingDate=startOfDay(new Date(el.value+'T12:00'));
  render();
};
let movingFloorTable = null;
function reservationTables(v) {
  const editor = `<section class="panel stack"><h2>${t('floor.engineEdit')}</h2><p>${t('floor.engineHint')}</p><div>${UI.btn(t('floor.engineEdit'),'floorEngineOpen',{cls:'green',ic:'table'})}</div></section>`;
  if (v.floorEngine) return editor;
  const areas=floorAreas(v);
  const moving = Tables.get(v, movingFloorTable);
  return `<div class="stack">${editor}<section class="panel stack"><div class="row between wrap"><h2>${t('floor.title')}</h2>${UI.btn(t('floor.addArea'),'floorAreaAdd',{cls:'light'})}</div>
    ${moving ? `<div class="notice row between wrap"><span>${t('floor.moveHint',{n:esc(moving.name)})}</span>${UI.btn(t('common.back'),'floorMoveCancel',{cls:'light small'})}</div>` : `<p class="sm muted">${t('floor.ownerHint')}</p>`}
    ${areas.map(area=>`<section class="floor-area stack"><div class="row between"><h3>${esc(area)}</h3>${UI.btn(t('floor.resize'),'floorResize',{area,cls:'light small'})}</div>
      ${floorCanvas(v,area,table=>`<button type="button" class="floor-table ${moving===table?'selected':''}" data-act="floorPlace" data-floor-drag${data({id:table.id,venue:v.id})}><strong>${t('table.n',{n:esc(table.name)})}</strong><small>${plural(table.seats,'guests')}</small></button>`,
      (x,y)=>`<button type="button" class="floor-empty" data-act="floorCell"${data({area,x,y})} aria-label="${esc(t(moving?'floor.moveCell':'floor.addCell',{x,y}))}">${moving?'→':'+'}</button>`)}
    </section>`).join('')}
    </section>${tableAddForm(v,true)}</div>`;
}
Actions.floorEngineOpen = () => {
  const v=myVenue();
  UI.modal(t('floor.engineEdit'),floorEngineFrame('edit',v),{wide:true,sub:esc(v.name)});
  $('#modal').classList.add('floor-engine-dialog');
};
Actions.floorResize = d => {
  const size=floorDimensions(myVenue(),d.area);
  UI.modal(t('floor.resize'),`<form class="stack" data-form="floorResize" data-area="${esc(d.area)}">${UI.field(t('floor.cols'),'cols',size.cols,{type:'number',attrs:'min="2" max="12" required'})}${UI.field(t('floor.rows'),'rows',size.rows,{type:'number',attrs:'min="2" max="12" required'})}${UI.error()}${UI.submit(t('common.save'))}</form>`);
};
Forms.floorResize = (d,form) => {
  const v=myVenue(), area=form.dataset.area, cols=Number(d.cols), rows=Number(d.rows);
  if (![cols,rows].every(n=>Number.isInteger(n)&&n>=2&&n<=12)) return formError(form,t('error.tables'));
  const tables=v.tables.filter(x=>(x.area||t('floor.default'))===area);
  const { positions } = floorLayout(v, area);
  if ([...positions.values()].some(p=>p.x>cols||p.y>rows)) return formError(form,t('floor.outside'));
  v.floorSizes = { ...v.floorSizes, [area]: { cols, rows } };
  tables.forEach(table=>table.floorPosition=positions.get(table.id)); Store.save(); UI.closeModal(); render();
};
Actions.floorMoveStart = d => {
  if (!Tables.get(myVenue(),d.id)) return;
  movingFloorTable = d.id;
  UI.closeModal(); render();
};
Actions.floorMoveCancel = () => { movingFloorTable = null; render(); };

function vacantFloorSlot(v, area, x, y) {
  if (!floorAreas(v).includes(area)) return false;
  return floorLayout(v,area).cells.some(cell=>cell.x===x && cell.y===y && !cell.table);
}
function saveFloorPositions(v, area) {
  const { cells, positions } = floorLayout(v, area);
  for (const { table } of cells) if (table) table.floorPosition = positions.get(table.id);
}
function moveFloorTable(v, table, destination) {
  const { area } = destination, x = Number(destination.x), y = Number(destination.y);
  if (!vacantFloorSlot(v,area,x,y)) return UI.toast(t('floor.occupiedCell'));
  const originalArea = floorAreaOf(table);
  const shape = floorPosition(v,originalArea,table).shape;
  saveFloorPositions(v, originalArea);
  if (originalArea !== area) {
    saveFloorPositions(v, area);
    table.area = area;
  }
  table.floorPosition = { x, y, shape };
  movingFloorTable = null;
  Store.save(); render(); UI.toast(t('common.saved'));
}
Actions.floorCell = d => {
  const v = myVenue(), { area } = d, x = Number(d.x), y = Number(d.y);
  const table = Tables.get(v,movingFloorTable);
  if (table) return moveFloorTable(v,table,d);
  if (!vacantFloorSlot(v,area,x,y)) return UI.toast(t('floor.occupiedCell'));
  const next = Math.max(0, ...v.tables.map(table=>Number(table.name)||0)) + 1;
  UI.modal(t('table.add'), `<form class="stack" data-form="floorNewTable"${data({venue:v.id,area,x,y})}>
    ${UI.field(t('table.number'),'name',next,{attrs:'required maxlength="8"'})}
    ${UI.field(t('table.seatsEach'),'seats',4,{type:'number',attrs:'required min="1" max="30"'})}
    ${UI.select(t('floor.shape'),'shape',['square','round','long'].map(key=>[key,t('floor.'+key)]),'square')}
    ${UI.error()}${UI.submit(t('common.save'))}</form>`, { sub: esc(area) });
};

let floorDrag = null, suppressFloorClick = false;
document.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0 || floorDrag) return;
  suppressFloorClick = false;
  const source = event.target.closest('[data-floor-drag]');
  if (!source) return;
  const rect = source.getBoundingClientRect();
  floorDrag = { source, rect, pointer: event.pointerId, x: event.clientX, y: event.clientY };
});
function floorDropTarget(event) {
  return document.elementFromPoint(event.clientX,event.clientY)
    ?.closest('.floor-editable .floor-position')?.querySelector('[data-act="floorCell"]');
}
document.addEventListener('pointermove', event => {
  const drag = floorDrag;
  if (!drag || drag.pointer !== event.pointerId) return;
  if (!drag.source.isConnected) return clearFloorDrag();
  const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
  if (!drag.preview) {
    if (Math.hypot(dx,dy) < 7) return;
    drag.source.setPointerCapture(event.pointerId);
    drag.preview = document.createElement('div');
    drag.preview.className = 'floor-drag-preview';
    drag.preview.style.width = drag.rect.width + 'px';
    drag.preview.style.height = drag.rect.height + 'px';
    drag.preview.style.borderRadius = getComputedStyle(drag.source).borderRadius;
    drag.preview.textContent = drag.source.querySelector('strong').textContent;
    drag.preview.setAttribute('aria-hidden','true');
    document.body.append(drag.preview);
    drag.source.classList.add('floor-drag-source');
  }
  drag.preview.style.transform = `translate(${drag.rect.left+dx}px,${drag.rect.top+dy}px)`;
  drag.target?.classList.remove('floor-drop-target');
  drag.target = floorDropTarget(event);
  drag.target?.classList.add('floor-drop-target');
});
function clearFloorDrag() {
  const drag = floorDrag;
  floorDrag = null;
  if (!drag) return;
  drag.source.classList.remove('floor-drag-source');
  drag.target?.classList.remove('floor-drop-target');
  drag.preview?.remove();
}
document.addEventListener('pointerup', event => {
  const drag = floorDrag;
  if (!drag || drag.pointer !== event.pointerId) return;
  const destination = drag.preview && floorDropTarget(event)?.dataset;
  suppressFloorClick = Boolean(drag.preview);
  clearFloorDrag();
  if (!destination) return;
  Store.pull();
  const v = myVenue(), table = Tables.get(v,drag.source.dataset.id);
  if (table && v.id === drag.source.dataset.venue) moveFloorTable(v,table,destination);
});
for (const type of ['pointercancel','lostpointercapture']) {
  document.addEventListener(type, event => {
    if (floorDrag?.pointer === event.pointerId) clearFloorDrag();
  });
}
document.addEventListener('click', event => {
  if (!suppressFloorClick || event.detail === 0) return;
  suppressFloorClick = false;
  event.preventDefault();
  event.stopImmediatePropagation();
}, true);
Forms.floorNewTable = (d,form) => {
  const v = myVenue(), { venue, area } = form.dataset, x = Number(form.dataset.x), y = Number(form.dataset.y);
  const name = d.name.trim(), seats = Number(d.seats);
  if (v.id !== venue || !vacantFloorSlot(v,area,x,y)) return formError(form,t('floor.occupiedCell'));
  if (!name || name.length>8 || !Number.isInteger(seats) || seats<1 || seats>30 || !['square','round','long'].includes(d.shape)) return formError(form,t('error.tables'));
  if (v.tables.some(table=>table.name===name)) return formError(form,t('error.tableExists',{n:esc(name)}));
  saveFloorPositions(v,area);
  v.tables.push({ id:newId('t'), name, area, seats, code:tableCode(), floorPosition:{ x,y,shape:d.shape } });
  Store.save(); UI.closeModal(); render(); UI.toast(t('common.saved'));
};
Actions.floorPlace = d => {
  const v=myVenue(), table=Tables.get(v,d.id); if (!table) return;
  const area=table.area||t('floor.default'), size=floorDimensions(v,area), p=floorPosition(v,area,table);
  UI.modal(t('table.n',{n:esc(table.name)}),`<form class="stack" data-form="floorPlace" data-id="${esc(table.id)}">
    ${UI.select(t('floor.col'),'x',Array.from({length:size.cols},(_,i)=>[i+1,i+1]),p.x)}${UI.select(t('floor.row'),'y',Array.from({length:size.rows},(_,i)=>[i+1,i+1]),p.y)}
    ${UI.select(t('floor.shape'),'shape',['square','round','long'].map(k=>[k,t('floor.'+k)]),p.shape)}${UI.error()}<div class="row wrap">${UI.submit(t('common.save'))}${UI.btn(t('floor.move'),'floorMoveStart',{id:table.id,cls:'light'})}${UI.btn(t('common.edit'),'reservationTableEdit',{id:table.id,cls:'light'})}</div></form>`);
};
Forms.floorPlace = (d,form) => {
  const v=myVenue(), table=Tables.get(v,form.dataset.id); if (!table) return;
  const area=table.area||t('floor.default'), size=floorDimensions(v,area), x=Number(d.x), y=Number(d.y);
  if (!Number.isInteger(x)||!Number.isInteger(y)||x<1||y<1||x>size.cols||y>size.rows||!['square','round','long'].includes(d.shape)) return formError(form,t('floor.outside'));
  if (floorLayout(v,area).cells.some(cell=>cell.x===x && cell.y===y && cell.table && cell.table!==table)) return formError(form,t('floor.occupiedCell'));
  saveFloorPositions(v,area);
  table.floorPosition={x,y,shape:d.shape}; Store.save(); UI.closeModal(); render();
};
Actions.floorAreaAdd = () => UI.modal(t('floor.addArea'),`<form class="stack" data-form="floorAreaAdd">${UI.field(t('table.area'),'area','',{attrs:'required maxlength="30"'})}${UI.error()}${UI.submit(t('common.save'))}</form>`);
Forms.floorAreaAdd = (d,form) => {
  const v=myVenue(), area=d.area.trim();
  if (!area || floorAreas(v).some(x=>x.toLowerCase()===area.toLowerCase())) return formError(form,t('error.exists'));
  (v.floorAreas ||= []).push(area); Store.save(); UI.closeModal(); render();
};
Actions.reservationTableEdit = d => {
  const table=Tables.get(myVenue(),d.id);
  if (!table) return;
  UI.modal(t('mix.bookingTables'),`<form class="stack" data-form="tableEdit" data-id="${table.id}">
    ${UI.field(t('table.number'),'name',table.name,{attrs:'required maxlength="8"'})}
    ${UI.field(t('table.area'),'area',table.area,{attrs:'maxlength="30"'})}
    ${UI.field(t('table.seatsEach'),'seats',table.seats,{type:'number',attrs:'required min="1" max="30"'})}
    ${UI.error()}<div class="row wrap">${UI.submit(t('common.save'))}${UI.btn(t('common.delete'),'tableDelete',{id:table.id,cls:'danger'})}</div></form>`);
};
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
  const now = views.today.filter(b => ['confirmed', 'seated', 'done'].includes(Bookings.state(b))), next = Bookings.ahead(v).find(b => b.status === 'confirmed' && b.at > Date.now()), missed = all.filter(b => b.status === 'noshow' && b.at > today - 30 * DAY).length;
  const list = views[bookView], days = [...new Set(list.map(b => startOfDay(b.at)))], size = l => l.filter(Bookings.holds).reduce((s, b) => s + b.guests, 0);
  return `${v.booking.on ? approvalBar(v) : ''}<div class="kpis">${UI.kpi(t('book.waiting'), waiting.length, t(v.booking.auto && !waiting.length ? 'book.waitingAuto' : 'book.waitingNote'))}${UI.kpi(t('day.today'), now.length, plural(size(now), 'guests'))}${UI.kpi(t('book.nextOne'), next ? fmtTime(next.at) : '–', next ? `${fmtDay(next.at)}, ${esc(shortName(next.name))}` : waiting.length ? t('mix.pendingCount') : t('book.noneAhead'))}${UI.kpi(t('book.status.noshow'), missed, t('common.last30'))}</div>
    ${waiting.length ? `<section class="panel spaced book-list"><h2>${t('book.waiting')} ${UI.count(waiting.length)}</h2>${[...new Set(waiting.map(b => startOfDay(b.at)))].map(d => `<h3>${bookingDay(d)}</h3>${waiting.filter(b => startOfDay(b.at) === d).map(b => bookingRow(v, b)).join('')}`).join('')}</section>` : ''}
    <div class="filter-bar">${UI.segment([['today', `${t('day.today')} (${views.today.length})`], ['next', `${t('book.next')} (${views.next.length})`], ['past', t('book.past')]], bookView, 'bookView')}</div>
    ${list.length ? `<section class="panel book-list">${days.map(d => { const part = list.filter(b => startOfDay(b.at) === d).sort((a, b) => a.at - b.at); return `<h3>${bookingDay(d)} <small>${plural(size(part), 'guests')}</small></h3>${part.map(b => bookingRow(v, b)).join('')}`; }).join('')}</section>` : waiting.length ? '' : UI.empty(t('book.emptyTitle'), t('book.emptyText'), '', 'coffee')}`;
}
function bookingSetup(v) {
  const b = v.booking, seats = v.tables.reduce((s, x) => s + x.seats, 0);
  return `<form class="panel stack book-setup" data-form="bookingRules" novalidate><h2>${t('book.rules')}</h2><fieldset class="stack tight"><legend class="label">${t('book.how')}</legend><div class="radio-cards">${[['1', 'auto'], ['', 'manual']].map(([value, k]) => `<label class="radio-card"><input type="radio" name="auto" value="${value}" ${Boolean(value) === b.auto ? 'checked' : ''}><span><strong>${t('book.how.' + k)}</strong><br><small>${t('book.how.hint.' + k)}</small></span></label>`).join('')}</div></fieldset>
    <div class="field-row">${UI.field(t('book.seats'), 'seats', b.seats, { type: 'number', attrs: 'min="1" max="500"', hint: seats ? t('book.seatsHint', { n: seats }) : t('book.seatsHint0') })}${UI.field(t('book.max'), 'max', b.max, { type: 'number', attrs: 'min="1" max="50"', hint: t('book.maxHint') })}</div>
    <div class="field-row">${UI.select(t('book.hold'), 'hold', [60, 90, 120, 150, 180, 240].map(n => [n, `${num(n / 60, n % 60 ? 1 : 0)} h`]), b.hold)}${UI.select(t('book.lead'), 'lead', [[30, '30 min'], [60, '1 h'], [120, '2 h'], [240, '4 h'], [1440, '24 h']], b.lead)}</div><fieldset class="stack tight"><legend class="label">${t('book.tell')}</legend><div class="checks"><label class="check"><input type="checkbox" checked disabled>${t('book.tell.app')}</label>${['email', 'sms'].map(k => `<label class="check"><input type="checkbox" name="${k}" ${b[k] ? 'checked' : ''}>${t('book.tell.' + k)}</label>`).join('')}</div><small>${t('book.tellHint')}</small></fieldset><p class="sm muted">${t('book.hoursHint')} <a class="link" href="#business/settings">${t('biz.settings')}</a></p>${UI.error()}<div>${UI.submit(t('common.save'))}</div></form>`;
}
Pages.business.reservations = () => {
  const v = myVenue(), on = v.booking.on, list = on || Bookings.ahead(v).length, toggle = moduleSwitch(v, 'reservations');
  const tab = !list && !['tables','rules'].includes(bookTab) ? 'tables' : bookTab;
  return workTitle(t('biz.reservations'), t('book.sub'), toggle + (on && v.tables.length ? UI.btn(t('book.new'), 'bookingNew', { ic: 'plus' }) : '')) + (on ? '' : `<p class="notice amber spaced">${t('book.offNote')}</p>`) + (!v.tables.length ? `<p class="notice amber">${t('mix.bookingNoTables')}</p>` : '') + `<div class="filter-bar">${UI.segment([...(list ? [['list', t('book.tabList')], ['calendar',t('mix.bookingCalendar'),'calendar'], ['timeline',t('floor.timeline'),'clock']] : []), ['tables',t('mix.bookingTables'),'table'], ['rules', t('book.tabRules'), 'gear']], tab, 'bookTab')}</div>` +
    (tab === 'rules' ? blockedTimes(v) + bookingSetup(v) : tab === 'tables' ? reservationTables(v) : tab === 'calendar' ? bookingCalendar(v) : tab === 'timeline' ? bookingTimeline(v) : bookingList(v));
};
Actions.bookTab = d => { bookTab = d.value; render(); };
Actions.bookView = d => { bookView = d.value; render(); };
Actions.bookingNew = () => bookOpen(myVenue(), true, null, false, bookTab==='calendar' ? bookingDate : null);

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
Actions.bookingHere = d => bookingSet(d.id, ['confirmed', 'done'], 'seated', 'book.nowHere');
Actions.bookingMissed = d => bookingSet(d.id, ['confirmed', 'done'], 'noshow', 'book.nowMissed');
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
