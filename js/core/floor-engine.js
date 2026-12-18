'use strict';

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
  return {settings:{lang:state.lang,venueName:v.name},floors,reservations:[]};
}

function floorEngineFrame(mode, v, at = null, enabled = true) {
  return `<iframe class="klopa-floor-frame ${mode}" src="klopa-floor-engine/index.html?embed=${mode==='edit'?'edit':'pick'}"
    title="${esc(t(mode==='edit'?'floor.engineEdit':'floor.title'))}"${data({floorMode:mode,venue:v.id,at,enabled})}></iframe>`;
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

const floorFrameOriginal = new WeakMap();
window.addEventListener('message',event=>{
  const localFile = location.protocol==='file:';
  if (localFile ? !['null','file://'].includes(event.origin) : event.origin!==location.origin) return;
  const frame=$$('.klopa-floor-frame').find(el=>el.contentWindow===event.source);
  if (!frame || frame.closest('dialog:not([open])')) return;
  const v=Venues.get(frame.dataset.venue), mode=frame.dataset.floorMode, message=event.data;
  if (!v) return;
  const at=Number(frame.dataset.at), draft=mode==='pick' ? bookDraft : null;
  const send = (type, values) => frame.contentWindow.postMessage({floorEngine:type,...values}, localFile?'*':location.origin);
  if (message?.floorEngine==='ready') {
    const plan=floorEnginePlan(v);
    if (mode==='edit') floorFrameOriginal.set(frame,JSON.stringify(plan.floors));
    const available = mode==='calendar' && frame.dataset.enabled==='true' || mode==='pick' && draft?.venueId===v.id && draft.at===at;
    send('init',{plan, available:available?Bookings.freeTables(v,{at,id:draft?.edit}).map(table=>table.id):[], selected:draft?.tableIds || []});
  }
  if (message?.floorEngine==='select' && mode==='pick' && draft?.venueId===v.id && draft.at===at) {
    Store.pull();
    Actions.floorSelect({id:message.id});
    send('selection',{selected:draft.tableIds});
  }
  if (message?.floorEngine==='select' && mode==='calendar') {
    Store.pull(); Actions.bookCalendarTable({id:message.id,at});
  }
  if (message?.floorEngine==='save' && mode==='edit') {
    Store.pull();
    const current=myVenue();
    if (current.id!==v.id || floorFrameOriginal.get(frame)!==JSON.stringify(floorEnginePlan(current).floors)) return UI.toast(t('board.changed'));
    const problem=applyFloorEngineLayout(current,message.floors);
    if (problem) return UI.toast(t(problem));
    Store.save(); UI.closeModal(); render(); UI.toast(t('common.saved'));
  }
});
