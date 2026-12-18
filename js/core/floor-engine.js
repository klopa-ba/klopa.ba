'use strict';
/* KLOPA side of the floor plan (js/floor/): turns tables and reservations into the plan's data and checks every change the plan asks for. */

function floorEnginePlan(v) {
  const floors = v.floorEngine ? JSON.parse(JSON.stringify(v.floorEngine)) : [];
  const current = new Map(v.tables.map(table=>[table.id,table]));
  for (const floor of floors) {
    floor.tables = floor.tables.filter(table=>current.has(table.id) && floorAreaOf(current.get(table.id))===floor.name.trim());
  }
  const placed = new Map(floors.flatMap(floor=>floor.tables.map(table=>[table.id,table])));
  for (const area of floorAreas(v)) {
    const missing = v.tables.filter(table=>floorAreaOf(table)===area && !placed.has(table.id));
    if (floors.some(floor=>floor.name===area) && !missing.length) continue;
    const { positions } = floorLayout(v,area);
    let floor = floors.find(floor=>floor.name===area);
    const existing = Boolean(floor);
    if (!floor) {
      floor = {id:'area-'+floors.length,name:area,tables:[],sections:[],objects:[]};
      while (floors.some(other=>other.id===floor.id)) floor.id+='-';
      floors.push(floor);
    }
    const nextY = existing ? Math.max(0,...floor.tables.map(table=>table.y + table.h/2),
      ...floor.sections.flatMap(section=>section.points.map(point=>point[1])),
      ...floor.objects.map(object=>object.y + Math.max(object.w,object.h))) : 0;
    for (const table of missing) {
      const {x,y,shape} = positions.get(table.id);
      floor.tables.push({id:table.id,num:table.name,seats:table.seats,reservable:table.reservable!==false,
        shape:shape==='long'?'rect':shape,x:x*130,y:(existing?nextY:0)+y*120,w:shape==='long'?110:72,h:72,rot:0});
    }
  }
  if (!floors.length) floors.push({id:'ground',name:t('floor.default'),tables:[],sections:[],objects:[]});
  for (const table of v.tables) {
    const shape = placed.get(table.id);
    if (shape) Object.assign(shape,{num:table.name,seats:table.seats,reservable:table.reservable!==false});
  }
  const extra=v.floorSettings||{};
  return {settings:{venueName:v.name,soonMinutes:extra.soon??60,gridSize:extra.grid??10},floors,reservations:[]};
}

/** An empty box; js/floor/bridge.js draws the floor plan into it. mode: workspace (Reservations) or pick (guest booking form). */
function floorEngineFrame(mode,v,at=null,view=null) {
  return `<div class="fe-root klopa-floor-frame ${mode==='workspace'?'floor-workspace':'floor-pick'}" role="region" aria-label="${esc(t(mode==='workspace'?'biz.reservations':'floor.title'))}"
    data-embed="${mode}"${data({'floor-mode':mode,venue:v.id,at,view})}></div>`;
}

function floorEngineDay(v,day) {
  const dayEnd=addDays(day,1), date=isoDay(day), hours=Venues.hoursOn(v,day);
  const minute=at=>{
    if (at<day) return 0;
    const time=new Date(at);
    return (at>=dayEnd?1440:0)+time.getHours()*60+time.getMinutes();
  };
  const statusMap={pending:'pending',confirmed:'booked',seated:'seated',done:'done',noshow:'noshow'};
  const reservations=[];
  for (const b of Bookings.of(v)) {
    const status=statusMap[Bookings.state(b)], start=Bookings.occupancyStart(b), end=Bookings.end(v,b);
    if (!status || start>=dayEnd || Bookings.occupancyEnd(v,b)<=day) continue;
    reservations.push({id:b.id, tableIds:Bookings.tableIds(b), name:b.name, phone:b.phone, note:b.note, guests:b.guests,
      date, start:minute(start), duration:Math.max(1,minute(end)-minute(start)), status});
  }
  const blocks=(v.blocks||[]).filter(block=>block.start<dayEnd && block.end>day)
    .map(block=>({start:minute(block.start),end:Math.min(1440,minute(block.end))}));
  const latest = Math.max(0,...reservations.map(b=>b.start+b.duration));
  const closing = hours && toMins(hours.close)>toMins(hours.open) ? toMins(hours.close) : 1440;
  const first = Math.min(hours?toMins(hours.open):0,...reservations.map(b=>b.start));
  const openFrom = `${Math.floor(first/60)}:${String(first%60).padStart(2,'0')}`;
  const endMin = Math.max(closing,latest);
  const openTo = `${Math.floor(endMin/60)}:${String(endMin%60).padStart(2,'0')}`;
  const shown=hours?{from:hours.open,to:hours.close}:null;
  return {date,reservations,blocks,hours:shown,settings:{openFrom,openTo,step:BOOKING_STAFF_STEP,defaultDuration:v.booking.hold}};
}

function floorEngineLayoutValid(floors) {
  const id = value => typeof value==='string' && /^[\w-]{1,80}$/.test(value);
  const label = (value,max) => typeof value==='string' && value.trim().length>0 && value.length<=max;
  const coordinate = value => Number.isFinite(value) && Math.abs(value)<=100000;
  const geometry = item => [item.x,item.y,item.rot].every(coordinate)
    && [item.w,item.h].every(value=>coordinate(value) && value>0);
  if (!Array.isArray(floors) || !floors.length || floors.length>50) return false;
  const floorIds=new Set(), tableIds=new Set(), names=new Set();
  return floors.every(floor=>{
    if (!floor || !id(floor.id) || floorIds.has(floor.id) || !label(floor.name,80)
      || !['tables','sections','objects'].every(key=>Array.isArray(floor[key]) && floor[key].length<=500)) return false;
    floorIds.add(floor.id);
    return floor.tables.every(table=>{
      if (!table || !id(table.id) || tableIds.has(table.id) || !label(table.num,8) || names.has(table.num.trim())
        || !geometry(table) || !['square','rect','round'].includes(table.shape)
        || !Number.isInteger(table.seats) || table.seats<1 || table.seats>30
        || typeof table.reservable!=='boolean') return false;
      tableIds.add(table.id); names.add(table.num.trim()); return true;
    }) && floor.sections.every(section=>section && id(section.id) && label(section.name,80)
      && /^#[\da-f]{6}$/i.test(section.color) && Array.isArray(section.points) && section.points.length>=3
      && section.points.length<=500 && section.points.every(point=>Array.isArray(point) && point.length===2 && point.every(coordinate)))
      && floor.objects.every(object=>object && id(object.id) && geometry(object)
        && ['wall','door','window','bar','plant','text'].includes(object.type) && typeof object.label==='string' && object.label.length<=120);
  });
}

function applyFloorEngineLayout(v,floors) {
  if (!floorEngineLayoutValid(floors)) return 'floor.engineInvalid';
  const entries = floors.flatMap(floor=>floor.tables.map(table=>({table,area:floor.name.trim()})));
  const planned = new Map(entries.map(({table})=>[table.id,table]));
  if (v.tables.some(table=>!planned.has(table.id) && (Tables.orders(v,table).length || Tables.calls(v,table).length))) return 'mix.bookingInUse';
  for (const b of Bookings.of(v).filter(Bookings.holds)) {
    const ids = Bookings.tableIds(b);
    if (ids.length && (ids.some(id=>!planned.get(id)?.reservable) || sum(ids,id=>planned.get(id).seats)<b.guests)) return 'mix.bookingInUse';
  }
  const old = new Map(v.tables.map(table=>[table.id,table]));
  v.tables = entries.map(({table,area})=>{
    const previous = old.get(table.id);
    return {...previous,id:table.id,code:previous?.code || tableCode(),area,name:table.num.trim(),seats:table.seats,reservable:table.reservable};
  });
  for (const order of state.orders.filter(order=>order.venueId===v.id && Orders.isLive(order))) {
    if (planned.has(order.tableId)) order.table=planned.get(order.tableId).num.trim();
  }
  v.floorEngine=floors;
  v.floorAreas=[...new Set(floors.map(floor=>floor.name.trim()))];
  return '';
}

function importFloorEngineLayout(v,floors) {
  if (!floorEngineLayoutValid(floors)) return null;
  const existing=new Map(v.tables.map(table=>[table.name,table]));
  const ids=new Set(v.tables.map(table=>table.id)), matched=new Set();
  for (const floor of floors) for (const table of floor.tables) {
    const previous=existing.get(table.num.trim());
    if (previous) {
      Object.assign(table,{id:previous.id,num:previous.name,seats:previous.seats,reservable:previous.reservable!==false});
      matched.add(previous.id);
    } else {
      while (ids.has(table.id)) table.id=newId('t');
      ids.add(table.id);
    }
  }
  const leftovers=floorEnginePlan(v).floors;
  for (const floor of leftovers) {
    floor.tables=floor.tables.filter(table=>!matched.has(table.id));
    if (!floor.tables.length) continue;
    while (floors.some(other=>other.id===floor.id)) floor.id+='-';
    while (floors.some(other=>other.name===floor.name)) floor.name+=` · ${t('floor.existing')}`;
    floors.push(floor);
  }
  return floorEngineLayoutValid(floors)?floors:null;
}

const floorFrameOriginal = new WeakMap();
/** To the floor plan in this box. Later, like a message, and with a copy of the data. */
function tellFloorFrame(frame,type,values={}) {
  const message=structuredClone({floorEngine:type,...values});
  queueMicrotask(()=>{ if (frame===FE.root && frame.isConnected) FE.receive(message); });
}
/** What the floor plan in this box asks for. */
function floorHost(frame,message) {
  if (!frame?.isConnected || frame.closest('dialog:not([open])')) return;
  const v=Venues.get(frame.dataset.venue), mode=frame.dataset.floorMode;
  if (!v) return;
  const at=Number(frame.dataset.at), draft=mode==='pick' ? bookDraft : null;
  const send = (type, values) => tellFloorFrame(frame,type,values);
  const workspace=mode==='workspace';
  if (message?.floorEngine==='ready') {
    const plan=floorEnginePlan(v);
    if (workspace) floorFrameOriginal.set(frame,JSON.stringify(plan.floors));
    const available = mode==='pick' && draft?.venueId===v.id && draft.at===at;
    const day = workspace ? floorEngineDay(v,at) : null;
    if (day) Object.assign(plan.settings,day.settings);
    if (day) plan.reservations=day.reservations;
    send('init',{plan,day,view:frame.dataset.view,available:available?Bookings.freeTables(v,{at,id:draft?.edit}).map(table=>table.id):[],selected:draft?.tableIds||[]});
  }
  if (message?.floorEngine==='select' && mode==='pick' && draft?.venueId===v.id && draft.at===at) {
    Store.pull();
    Actions.floorSelect({id:message.id});
    send('selection',{selected:draft.tableIds});
  }
  if (message?.floorEngine==='view' && workspace && ['live','edit','timeline'].includes(message.view)) {
    floorWorkspaceTab(message.view);
  }
  if (message?.floorEngine==='day' && workspace && validEngineDay(message.date)) {
    bookingDate=floorEngineDate(message.date);
    frame.dataset.at=bookingDate;
    send('refresh',{day:floorEngineDay(v,bookingDate)});
  }
  if (message?.floorEngine==='booking-hours' && workspace && validEngineDay(message.date)) {
    const hours=Venues.hoursOn(v,floorEngineDate(message.date));
    const from=hours?toMins(hours.open):0;
    const close=hours?toMins(hours.close):0;
    send('reply',{request:message.request,range:{from,to:hours && close<=from?1440:close}});
  }
  if (message?.floorEngine==='booking' && workspace) {
    Store.pull();
    const current=myVenue();
    if (current.id!==v.id || !Number.isFinite(at)) return;
    const error=handleFloorBooking(current,at,message);
    if (message.request != null) send('reply',{request:message.request,error:error?t(error):''});
    else if (error) UI.toast(t(error));
    if (!error) {
      const savedDate=message.action==='saveReservation' && message.reservation?.date;
      const day=validEngineDay(savedDate)?floorEngineDate(savedDate):at;
      if (day!==at) { frame.dataset.at=day; bookingDate=day; }
      send('refresh',{day:floorEngineDay(current,day),changeDate:day!==at});
    }
  }
  if (message?.floorEngine==='dirty' && workspace) frame.dataset.dirty='';
  if (message?.floorEngine==='import' && workspace) {
    Store.pull();
    const current=myVenue();
    if (current.id!==v.id || floorFrameOriginal.get(frame)!==JSON.stringify(floorEnginePlan(current).floors)) {
      return send('layout-import',{error:t('floor.changedElsewhere')});
    }
    const floors=importFloorEngineLayout(current,message.floors);
    send('layout-import',floors?{floors}:{error:t('floor.engineInvalid')});
  }
  if (message?.floorEngine==='save' && workspace) {
    Store.pull();
    const current=myVenue();
    const result=key=>send('layout-result',{request:message.request,error:key?t(key):'',notice:key?'':t('common.saved')});
    if (current.id!==v.id || floorFrameOriginal.get(frame)!==JSON.stringify(floorEnginePlan(current).floors)) return result('floor.changedElsewhere');
    const backup={tables:current.tables,floorEngine:current.floorEngine,floorAreas:current.floorAreas};
    const orders=state.orders.filter(order=>order.venueId===v.id).map(order=>[order,order.table]);
    const problem=applyFloorEngineLayout(current,message.floors);
    if (problem) return result(problem);
    if (!Store.save()) {
      Object.assign(current,backup);
      for (const [order,name] of orders) order.table=name;
      return result('store.full');
    }
    delete frame.dataset.dirty;
    floorFrameOriginal.set(frame,JSON.stringify(floorEnginePlan(current).floors));
    result('');
    send('refresh',{day:floorEngineDay(current,at)});
  }
  if (message?.floorEngine==='settings' && workspace) {
    Store.pull();
    const current=myVenue(), reply=error=>send('reply',{request:message.request,error:error?t(error):''});
    const hold=Number(message.hold), soon=Number(message.soon), grid=Number(message.grid);
    if (current.id!==v.id) return reply('board.changed');
    if (![60,90,120,150,180,240].includes(hold) || ![0,15,30,45,60,90,120].includes(soon) || ![5,10,20,25].includes(grid)) return reply('fe.settingsInvalid');
    const backup={hold:current.booking.hold,floorSettings:current.floorSettings};
    current.booking.hold=hold; current.floorSettings={soon,grid};
    if (!Store.save()) { current.booking.hold=backup.hold; current.floorSettings=backup.floorSettings; return reply('store.full'); }
    reply('');
    send('settings-result',{settings:{defaultDuration:hold,soonMinutes:soon,gridSize:grid}});
    send('refresh',{day:floorEngineDay(current,at)});
    UI.toast(t('fe.settingsSaved'));
  }
}

const floorEngineDate = date => startOfDay(new Date(date+'T12:00'));
function validEngineDay(date) {
  if (typeof date!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const day=floorEngineDate(date);
  return Number.isFinite(day) && isoDay(day)===date;
}
