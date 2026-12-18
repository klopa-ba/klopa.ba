'use strict';
// Publishing a channel is distinct from paying for the capability.
const channels = ['menu','reservations','tables','pickup','delivery'];
const serviceTitle = key => t(({menu:'mix.menu',reservations:'biz.reservations',tables:'venue.tableOrder',pickup:'type.pickup',delivery:'type.delivery'})[key] || 'mix.'+key);
const selectedChannels = v => channels.filter(k=>k==='menu' ? v.publicMenu!==false : Modules.flag(v,k));
const setupPresets = [
  ['menu','Kafe Lipa',['menu']],
  ['booking','Bistro Bašta',['reservations']],
  ['profile','Bistro Park',['menu','reservations']],
  ['tables','Kafe Most',['tables']],
  ['pickup','Pekara Sunce',['pickup']],
  ['delivery','Pizza Park',['delivery','pickup']],
  ['team','Restoran Una',channels],
];
function setupLines(v,keys,pack='') {
  const onlyBookings = keys.length===1 && keys[0]==='reservations';
  const services = new Set(keys.map(k=>['pickup','delivery'].includes(k)?'orders':k));
  if (!onlyBookings) services.add('menu');
  for (const k of Subs.extras(v)) if (!['orders','tables','reservations'].includes(k)) services.add(k);
  const want = [];
  if (pack) {
    want.push(['package',pack]);
    for (const k of Subs.pack(pack).services) services.delete(k);
  }
  for (const k of services) want.push(['service',k]);
  return want.map(([kind,ref])=>{
    const previous = Subs.open(v).find(s=>s.kind===kind && s.ref===ref);
    return previous || {kind,ref,price:Subs.price(kind,ref),from:startOfDay(),to:null};
  });
}
function publishSetup(v,choice,seed=false) {
  const {keys,listed,screens,pack} = choice, lines = setupLines(v,keys,pack);
  const today = startOfDay(), previous = Subs.monthly(v);
  // Preserve past days, stop superseded lines at today's boundary and avoid overlapping charges.
  const past = v.subs.filter(s=>!lines.includes(s) && s.from<today);
  for (const s of past) if (!s.to || s.to>today) { s.to=today; delete s.stopped; }
  v.subs = [...past,...lines.map(s=>s.id?s:{...s,id:newId('s')})];
  if (keys.includes('reservations') && typeof choice.auto==='boolean') v.booking.auto=choice.auto;
  v.publicMenu = keys.includes('menu'); v.listed = listed;
  for (const k of channels.slice(1)) Modules.set(v,k,keys.includes(k));
  v.screens = screens.filter(k=>screenAllowed(v,k));
  if (v.screens.some(k=>k==='driver'||k==='kitchen')) v.workflow='full';
  v.paused = (v.paused||[]).filter(k=>keys.includes(k==='dinein'?'tables':k));
  // Visibility does not change the moderation flag or the subscription.
  if (!v.screens.includes('driver')) for (const o of Orders.of(v.id).filter(Orders.isLive)) delete o.driver;
  v.setupRevision=(v.setupRevision||0)+1;
  delete v.serviceRequest; delete v.setupNeeded;
  if (seed) return;
  const monthly = Subs.monthly(v);
  (v.setupHistory ||= []).unshift({...choice,at:Date.now(),previous,monthly});
  Crm.log(v,'plan',keys.map(serviceTitle).join(', ')+' · '+km(monthly));
  Board.reset(); Board.filter=''; Entry.clear();
}
function installExamples(importHistory = false) {
  // Imported v17 history used completion as an implicit cash receipt for online orders.
  if (importHistory) {
    for (const o of state.orders) if (cashDue(o)) o.paidAt=o.history.at(-1).at;
  }
  for (const [kind,name,keys] of setupPresets) {
    const id='demo-'+kind;
    if (Venues.get(id)) continue;
    const source=Venues.get(({menu:'kafe-panonika',tables:'kafe-panonika',pickup:'pekara-zrno',booking:'soni-han'})[kind] || 'pizzeria-roma');
    if (!source) continue;
    const v=structuredClone(source);
    Object.assign(v,{id,name,art:[...v.art],logo:name.split(' ').map(x=>x[0]).join(''),desc:'',descEn:'',status:'active',accepting:true,
      freeUntil:null,joined:Date.now(),subs:[],crm:newCrm(),off:['marketing','messages','loyalty','daily','promotions','google','reports'],
      ratingBase:{avg:0,count:0},promos:[],loyalty:newLoyalty(),notice:'',noticeEn:'',booking:newBooking(),holidays:[],tables:buildTables(v,[['A',6,4]])});
    if (kind==='booking') { v.items=[]; v.categories=[]; v.types=['restaurant']; v.foods=[]; }
    if (kind==='pickup') { v.city='tuzla'; v.address='Slatina 8'; v.pos=[362,250]; }
    if (kind==='profile') {
      v.desc='Pogledajte naš meni i rezervišite sto u Tuzli.';
      v.descEn='Explore our menu and reserve a table in Tuzla.';
    }
    if (kind==='team' || kind==='profile') v.types=['restaurant'];
    v.items=v.items.filter(i=>!i.daily);
    v.hours=Array.from({length:7},()=>({open:'08:00',close:'23:00'}));
    state.venues.push(v);
    publishSetup(v,{keys,listed:['pickup','delivery','profile'].includes(kind),screens:kind==='team'?[...staffViews]:[],pack:kind==='team'?'sales':''},true);
  }
  installReservationTables();
}
function installReservationTables() {
  // Upgrade only the fictional preset venues whose table inventory is empty.
  for (const v of state.venues) {
    if (!BOOKING_SEED[v.id] || !v.booking.on || v.tables.length) continue;
    v.tables = buildTables(v, reservationSeedTables);
    for (const b of Bookings.ahead(v)) {
      if (!b.tableId) b.tableId = Bookings.pickTable(v,b);
    }
  }
  state.version=Math.max(state.version||0,20);
}
