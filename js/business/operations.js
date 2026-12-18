'use strict';
const staffViews = ['waiter','kitchen','driver'];
const screenAllowed = (v, key) => key === 'driver' ? v.delivery : key === 'waiter' ? v.dineIn : Modules.takesOrders(v);
const hasScreen = (v,key) => screenAllowed(v,key) && v.screens?.includes(key);
const cashDue = o => o.type !== 'dinein' && o.status === 'completed' && !o.paidAt;
function shopPageVisible(v,page) {
  if (v.listed===false && page==='marketing') return false;
  if (staffViews.includes(page)) return hasScreen(v,page);
  if (['orders','history','cash'].includes(page)) return Modules.takesOrders(v) || myOrders().some(o => Orders.isLive(o) || cashDue(o));
  if (['menu','daily','languages'].includes(page) && !venueHasMenu(v)) return false;
  if (page === 'reviews' && !Modules.takesOrders(v)) return false;
  if (!Modules.takesOrders(v) && ['marketing','messages','loyalty','promotions','delivery','tables'].includes(page)) return false;
  return true;
}
function shopShortcuts(v) {
  const calls = Tables.calls(v);
  return `<div class="row wrap mix-links">${staffViews.filter(k=>hasScreen(v,k)).map(k=>`<a class="btn light small" href="#business/${k}">${t('mix.'+k)}</a>`).join('')}
    ${calls.length ? `<a class="btn small" href="#business/orders">${t('mix.calls')} (${calls.length})</a>` : ''}
    ${v.booking.on ? `<a class="btn light small" href="#business/reservations">${t('biz.reservations')} (${Bookings.waiting(v).length})</a>` : ''}</div>`;
}
function cashButton(o) {
  if (o.type === 'dinein' || o.status !== 'completed') return '';
  return o.paidAt ? UI.pill(t('mix.collected'),'green') : UI.btn(t('mix.collect'),'collectCash',{id:o.id,cls:'green small'});
}
const boardOrder = id => myOrders().find(o=>o.id===id);
Actions.collectCash = d => {
  const o = boardOrder(d.id);
  if (o && cashDue(o)) UI.confirm(t('mix.collect'), `${o.id} · ${km(o.total)}`, t('mix.collect'), 'cashReceived', {id:o.id}, 'green');
};
Actions.cashReceived = d => {
  const o = boardOrder(d.id); UI.closeModal();
  if (o && cashDue(o)) { o.paidAt = Date.now(); Loyalty.follow(o); Store.save(); }
  render();
};
function dispatchButtons(o) {
  if (o.type !== 'delivery' || !['ready','delivering'].includes(o.status)) return '';
  return `<div class="row wrap">${hasScreen(myVenue(),'driver') ? UI.btn(o.driver ? esc(o.driver) : t('mix.assign'),'driverEdit',{id:o.id,cls:'small light'}) : ''}
    ${o.status === 'delivering' ? UI.btn(t(o.failed ? 'mix.retry' : 'mix.failed'), 'attemptEdit', {id:o.id,cls:'small light'}) : ''}</div>
    ${o.failed ? `<p class="notice red">${esc(o.failed)}</p>` : ''}`;
}
Actions.driverEdit = d => deliveryNote(d.id, 'driver');
Actions.attemptEdit = d => deliveryNote(d.id, 'failed');
function deliveryNote(id,key) {
  const o = boardOrder(id); if (!o || o.type !== 'delivery' || !Orders.isLive(o)) return;
  if (key==='failed' && o.failed) { o.failed=''; Store.save(); render(); return; }
  const label = t(key==='driver'?'mix.driverName':'mix.reason');
  UI.modal(label,`<form class="stack" data-form="deliveryNote" data-key="${key}" data-id="${o.id}">${UI.field(label,'value',o[key] || '',{attrs:'required maxlength="120"'})}${UI.submit(t('common.save'))}</form>`);
}
Forms.deliveryNote = (d,form) => {
  const {id,key} = form.dataset, o = boardOrder(id);
  if (!o || !Orders.isLive(o) || !['driver','failed'].includes(key) || !d.value.trim()) return;
  o[key]=d.value.trim();
  (o.notes ||= []).push({at:Date.now(),text:t(key==='driver'?'mix.driver':'mix.failed')+' · '+o[key]});
  Store.save(); UI.closeModal(); render();
};
function staffQueue(key) {
  const v = myVenue();
  if (!hasScreen(v,key)) return UI.empty(t('mix.noSetup'),t('mix.solo'),`<a class="btn" href="#business/services">${t('mix.setup')}</a>`);
  const title = workTitle(t('mix.'+key),esc(v.name),`<a class="btn light" href="#business/orders">${t('biz.orders')}</a>`);
  if (key==='waiter') return title + tableRequestPanel(v);
  const kitchen = key==='kitchen';
  const orders = myOrders().filter(o => kitchen ? ['accepted','preparing'].includes(o.status) : o.type==='delivery' && (['ready','delivering'].includes(o.status) || cashDue(o)));
  return title + (orders.length ? `<div class="mix-grid">${orders.map(o=>`<article class="panel stack">
    <div class="row between"><h2>${o.id}</h2>${timer(o)}</div>${UI.channel(o,'wide')}
    ${kitchen ? `<ul>${o.items.map(i=>`<li><b>${i.qty} × ${esc(L(i))}</b>${itemExtras(i)}</li>`).join('')}</ul>${orderNote(o)}` :
      `<h3>${esc(o.address || '')}</h3><p>${esc(o.addressNote || '')}</p>${o.address ? `<a target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/dir/?api=1&amp;destination=${encodeURIComponent(o.address + ', ' + Venues.cityName(Venues.get(o.venueId)) + ', Bosnia and Herzegovina')}">${t('mix.googleDirections')} ↗</a>` : ''}<a href="tel:${digitsOf(o.phone)}">${esc(o.phone)}</a><strong>${km(o.total)}</strong>${dispatchButtons(o)}`}
    ${cashButton(o)}${o.failed || cashDue(o) ? '' : UI.btn(t({accepted:'board.start',preparing:'board.ready',ready:'board.out',delivering:'board.delivered'}[o.status]),'staffAdvance',{id:o.id,status:o.status,cls:'green'})}
  </article>`).join('')}</div>` : UI.empty(t('mix.empty'),esc(v.name)));
}
for (const key of staffViews) Pages.business[key] = () => staffQueue(key);
Actions.staffAdvance = d => {
  const o = boardOrder(d.id);
  if (!o || o.status !== d.status || o.failed || !hasScreen(myVenue(),Route.page)) return render();
  const next = {accepted:'preparing',preparing:'ready',ready:'delivering',delivering:'completed'}[o.status];
  if (next) { Orders.move(o,next); Store.save(); render(); }
};
function channelControls(v) {
  const keys = [...entryTypes(v), ...(v.booking.on ? ['reservations'] : [])];
  return keys.map(k=>`<div class="list-line"><strong class="grow">${t(k==='reservations'?'biz.reservations':'type.'+k)}</strong>
    ${v.paused?.includes(k) ? UI.pill(t('mix.paused'),'amber') : ''}${UI.btn(t(v.paused?.includes(k)?'mix.resume':'mix.pause'),'pauseService',{key:k,cls:'light small'})}</div>`).join('');
}
Actions.pauseService = d => {
  const v = myVenue(), a = new Set(v.paused);
  if (a.has(d.key)) a.delete(d.key); else a.add(d.key);
  v.paused = [...a]; Store.save(); render();
};
function blockedTimes(v) {
  return `<details class="panel"><summary class="link">${t('mix.block')}</summary>
    <form class="stack" data-form="blockTime"><div class="field-row">${UI.field(t('mix.from'),'from','',{type:'datetime-local',attrs:'required'})}${UI.field(t('mix.until'),'until','',{type:'datetime-local',attrs:'required'})}</div>${UI.error()}${UI.submit(t('mix.block'))}</form>
    ${(v.blocks || []).map(b=>`<div class="list-line"><span class="grow">${fmtWhen(b.start)} – ${fmtWhen(b.end)}</span>${UI.btn(t('mix.remove'),'removeBlock',{id:b.id,cls:'light small'})}</div>`).join('')}</details>`;
}
Forms.blockTime = (d,f) => {
  const v=myVenue(), start=Date.parse(d.from), end=Date.parse(d.until);
  if (!(start<end && end>Date.now()) || Bookings.of(v).some(b=>Bookings.holds(b) && Bookings.occupancyStart(b)<end && Bookings.occupancyEnd(v,b)>start)) return formError(f,t('mix.unavailable'));
  (v.blocks ||= []).push({id:newId('block'),start,end}); Store.save(); render();
};
Actions.removeBlock = d => { const v=myVenue(); v.blocks=v.blocks.filter(b=>b.id!==d.id); Store.save(); render(); };
