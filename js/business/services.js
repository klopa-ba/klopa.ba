'use strict';
const setupLink = v => `#admin/venue/${v.id}~services`;
const serviceBadges = v => serviceNames(v).map(x=>UI.pill(x,'green')).join(' ');
function shopSummary(v) {
  const visits=Track.sum(v, startOfDay(),addDays(startOfDay(),1),'n');
  const bookings = v.booking.on ? Bookings.of(v).filter(b=>startOfDay(b.at)===startOfDay() && !['declined','cancelled','expired'].includes(Bookings.state(b))).length : 0;
  return `<section class="panel mix-summary"><div><h2>${esc(v.name)}</h2><div class="row wrap">${serviceBadges(v)}</div>
    <p class="sm muted">${t(v.listed===false?'mix.direct':'mix.market')} · ${t('mix.opens')}: ${visits}${v.booking.on ? ` · ${t('mix.bookCount')}: ${bookings}` : ''}</p></div>
    <div class="row wrap">
    ${Bookings.waiting(v).length ? `<a class="btn small" href="#business/reservations" data-act="waitingList">${t('mix.pendingCount')} (${Bookings.waiting(v).length})</a>` : ''}
    <a class="btn light small" href="#business/settings">${t('mix.editShop')}</a>
    ${venueHasMenu(v) && v.booking.on ? `<a class="btn light small" href="#business/menu">${t('biz.menu')}</a>` : ''}
    <a class="btn light small" href="#customer/venue/${v.id}">${t('mix.open')}</a><a class="btn small" href="#business/services">${t('mix.setup')}</a></div></section>`;
}
Actions.waitingList = () => { bookTab='list'; go('business','reservations'); };
function serviceLinks(v) {
  const links=[['venue',t('biz.publicPage'),''],...(v.publicMenu!==false?[['menu',t('mix.menu'),'menu=1']]:[]),...(v.booking.on?[['reserve',t('biz.reservations'),'reserve=1']]:[])];
  return `<section class="panel stack"><h2>${t('mix.profileLinks')}</h2><p class="muted sm">${t('mix.profileHint')}</p>${links.map(([page,label,query])=>{
    const url=location.href.split(/[?#]/)[0]+'?venue='+v.id+(query?'&'+query:'');
    return `<div class="row between wrap"><a href="#customer/${page}/${v.id}" class="link">${label}</a><div class="row wrap">
      ${UI.btn(t('card.copy'),'linkCopy',{url,cls:'small light'})}
      ${UI.btn(t('card.print'),'serviceQR',{page,cls:'small light',ic:'qr'})}</div></div>`;
  }).join('')}${v.dineIn?`<a class="link" href="#business/tables">${t('table.tabSetup')}</a>`:''}</section>`;
}
Actions.serviceQR = d => {
  const v=myVenue(), query={menu:'menu=1',reserve:'reserve=1',venue:''}[d.page];
  const label=t({menu:'mix.menu',reserve:'biz.reservations',venue:'biz.publicPage'}[d.page]);
  const sheet = `<div class="card-sheet">${linkCard(v,venueLink(v,query),label,esc(v.address)).repeat(4)}</div>`;
  if (d.print) return printHtml(sheet,'page');
  UI.modal(label,`<p class="notice">${t('mix.qrHint')}</p>${UI.btn(t('card.print'),'serviceQR',{page:d.page,print:1,ic:'printer'})}${sheet}`,{wide:true});
};
function setupValues(form) {
  const data=new FormData(form), keys=data.getAll('channel'), listed=data.get('visibility')==='listed';
  const screens=data.getAll('screen').filter(k=>screenAllowed({delivery:keys.includes('delivery'),pickup:keys.includes('pickup'),dineIn:keys.includes('tables')},k));
  return {keys,screens,listed,...(keys.includes('reservations')?{auto:data.get('approval')==='auto'}:{}),pack:data.get('package')||''};
}
function setupControls(v,admin) {
  const pending=v.serviceRequest;
  const current=pending || {keys:selectedChannels(v),listed:v.listed!==false,screens:v.screens||[],pack:Subs.package(v)};
  const checks=(items,name,sel)=>items.map(k=>`<label class="mix-option"><input type="checkbox" data-change="setupChoice" name="${name}" value="${k}" ${sel.includes(k)?'checked':''}><span>${serviceTitle(k)}</span></label>`).join('');
  const packs=[['',t('mix.custom')],...state.settings.packages.map(p=>[p.id,L(p)])];
  return `<form class="panel stack" data-form="serviceSetup" data-id="${v.id}" data-revision="${v.setupRevision||0}">
    ${pending?`<div class="notice amber row between wrap">${t(admin?'mix.requested':'mix.pending')}${admin?UI.btn(t('mix.dismiss'),'dismissSetup',{cls:'light small'}):''}</div>`:''}
    <div class="stack tight"><h3>${t('mix.quickStart')}</h3><div class="row wrap">
      ${[['menu','mix.menu'],['reservations','biz.reservations'],['menu,reservations','mix.menuBooking'],['menu,reservations,pickup,delivery','mix.onlineBooking']].map(([value,key])=>UI.btn(t(key),'setupPreset',{value,cls:'light small'})).join('')}
    </div></div>
    <h2>${t('mix.base')}</h2><div class="mix-options">${checks(channels,'channel',current.keys)}</div>
    <small>${t('mix.included')}</small>
    ${UI.select(t('mix.public'),'visibility',[['listed',t('mix.market')],['link',t('mix.direct')]],current.listed?'listed':'link','data-change="setupChoice"')}
    <div id="setup-approval">${UI.select(t('mix.approval'),'approval',[['manual',t('mix.manualMode')],['auto',t('mix.autoMode')]],(current.auto??v.booking.auto)?'auto':'manual','data-change="setupChoice"')}<small>${t('mix.keepBookings')}</small></div>
    <details id="setup-staff" ${current.screens.length?'open':''}><summary>${t('mix.optionalTools')}</summary><div><small>${t('mix.free')} · ${t('mix.dependencies')}</small></div>
    <div class="mix-options">${checks(staffViews,'screen',current.screens)}</div></details>
    ${UI.select(t('shop.package'),'package',packs,current.pack,'data-change="setupChoice"')}
    <div id="setup-preview" aria-live="polite"></div>
    ${admin?`<label class="check"><input name="agreed" type="checkbox" required>${t('mix.agreement')}</label>`:''}
    ${UI.error()}<div>${UI.submit(t(admin?'mix.save':'mix.change'))}</div></form>`;
}
function reviewSetup(v,choice) {
  const {keys,pack}=choice, issues=[];
  if (!keys.length) issues.push(t('mix.choose'));
  if (keys.some(k=>k!=='reservations') && !v.items.some(i=>i.available)) issues.push(t('biz.menu'));
  if (keys.includes('tables') && !v.tables.length) issues.push(t('biz.tables'));
  if (!keys.includes('tables') && v.dineIn && (Modules.problem(v,'tables')||Tables.calls(v).length)) issues.push(t('mod.tablesBusy'));
  if (keys.includes('delivery') && !Venues.zones(v).length) issues.push(t('biz.delivery'));
  if (keys.includes('reservations') && (!v.tables.length || !(v.booking.seats>=v.booking.max && v.booking.hold>0))) issues.push(t('biz.reservations'));
  const lines=setupLines(v,keys,pack);
  return {issues,lines,price:sum(lines,s=>s.price)};
}
Actions.setupPreset = d => {
  const form=$('[data-form="serviceSetup"]'), keys=d.value.split(',');
  for (const box of form.querySelectorAll('[name=channel]')) box.checked=keys.includes(box.value);
  form.elements.package.value='';
  setupPreview();
};
function setupPreview() {
  const form=$('[data-form="serviceSetup"]'); if (!form) return;
  const v=myVenue(), choice=setupValues(form), {keys,screens,listed}=choice, {issues,lines,price}=reviewSetup(v,choice);
  $('#setup-approval').hidden=!keys.includes('reservations');
  $('#setup-staff').hidden=!keys.some(k=>['delivery','pickup','tables'].includes(k));
  for (const checkbox of form.querySelectorAll('[name=screen]')) {
    checkbox.disabled=!screenAllowed({delivery:keys.includes('delivery'),pickup:keys.includes('pickup'),dineIn:keys.includes('tables')},checkbox.value);
    if (checkbox.disabled) checkbox.checked=false;
  }
  const customer=keys.map(serviceTitle).join(' · '), staff=screens.map(serviceTitle).join(' · ');
  const agreement=form.elements.agreed; if (agreement) agreement.checked=false;
  form.dataset.price=String(price);
  $('#setup-preview').innerHTML=`<section class="mix-preview stack"><h3>${t('mix.preview')}</h3>
    <p><b>${t('demo.customer')}</b> · ${t(listed?'mix.market':'mix.direct')}<br>${customer||'—'}</p>
    ${keys.includes('reservations')?`<p><b>${t('mix.approval')}</b> · ${t(choice.auto?'book.how.hint.auto':'book.how.hint.manual')}</p>`:''}
    <p><b>${t('mix.staff')}</b> · ${staff||t('mix.solo')}</p>
    <div class="row between wrap"><span>${t('mix.price')}</span><strong class="num">${km(Subs.monthly(v))} → ${km(price)}</strong></div>
    <small>${lines.map(s=>esc(Subs.name(s.kind,s.ref))+' '+km(s.price)).join(' + ')}</small>
    <small>${t('mix.charge')} ${t('mix.obligations')}</small>
    ${keys.includes('reservations') && !v.tables.length ? UI.btn(t('mix.bookingTables'),'bookingTables',{cls:'light'}) : ''}
    ${issues.length?`<p class="notice amber">${t('mix.missing')} · ${issues.join(' · ')}</p>`:''}</section>`;
}
Changes.setupChoice = el => {
  const form=el.form;
  if (el.name==='channel' && [...form.querySelectorAll('[name=channel]:checked')].every(x=>x.value==='reservations')) form.elements.package.value='';
  setupPreview();
};
Forms.serviceSetup = (d,form) => {
  const v=myVenue(), choice=setupValues(form), check=reviewSetup(v,choice);
  if (v.id!==form.dataset.id || Number(form.dataset.revision)!==(v.setupRevision||0) || check.price!==Number(form.dataset.price)) { render(); UI.toast(t('mix.stale')); return; }
  if (!choice.keys.length) return formError(form,t('mix.choose'));
  if (Route.role==='admin') {
    if (!d.agreed) return formError(form,t('mix.agreement'));
    if (check.issues.length) return formError(form,check.issues.join(' · '));
    publishSetup(v,choice);
  } else {
    v.serviceRequest=choice;
    v.setupRevision=(v.setupRevision||0)+1;
  }
  Store.save(); render(); UI.toast(t(Route.role==='admin'?'common.saved':'mix.pending'));
};
Actions.dismissSetup = () => {
  if (Route.role!=='admin') return;
  const v=myVenue(); delete v.serviceRequest; v.setupRevision=(v.setupRevision||0)+1; Store.save(); render();
};
function servicesPanel(v,admin=false) {
  const history=(v.setupHistory||[]).map(h=>`<div class="list-line"><span class="grow">${fmtWhen(h.at)} · ${h.keys.map(serviceTitle).join(', ')} · ${t(h.listed?'mix.market':'mix.direct')}<br>${h.screens.map(serviceTitle).join(', ')}</span><b>${km(h.previous)} → ${km(h.monthly)}</b></div>`).join('');
  return (v.setupNeeded ? `<p class="notice amber">${t('mix.setupFirst')}</p>` : '') + workTitle(t('mix.setup'),esc(v.name),admin?'':`<a class="btn light" href="${setupLink(v)}">${t('mix.toAdmin')} · DEMO</a>`) +
    `<div class="mix-columns">${setupControls(v,admin)}<div class="stack">
    <section class="panel stack"><h2>${t('mix.current')}</h2>
    <p>${t(v.listed===false?'mix.direct':'mix.market')}</p><div class="row wrap">${serviceBadges(v)}</div>
    ${v.booking.on?`<p>${t('mix.approval')} · ${t(v.booking.auto?'mix.autoMode':'mix.manualMode')}</p>`:''}
    <p>${v.screens?.map(serviceTitle).join(' · ')||t('mix.solo')}</p>
    ${!admin?`<p class="sm muted">${t('mix.manage')}</p>${channelControls(v)}`:''}
    ${v.setupNeeded?'':`<a class="btn light" href="#customer/venue/${v.id}">${t('mix.open')}</a>`}</section>
    ${admin?'':serviceLinks(v)}${history?`<section class="panel"><h3>${t('mix.history')}</h3>${history}</section>`:''}</div></div>`;
}
Pages.business.services = () => servicesPanel(myVenue());
Mounted['business/services'] = setupPreview;
function requestQueue() {
  const waiting=state.venues.filter(v=>v.serviceRequest);
  return waiting.length?`<section class="panel mix-links"><h2>${t('mix.requested')}</h2>${waiting.map(v=>`<a class="list-line" href="${setupLink(v)}"><strong class="grow">${esc(v.name)}</strong><span>${v.serviceRequest.keys.map(serviceTitle).join(' · ')}</span>${icon('link')}</a>`).join('')}</section>`:'';
}
Actions.examples = () => {
  const cards=setupPresets.map(([kind])=>{
    const v=Venues.get('demo-'+kind); if (!v) return '';
    const button=(page,key,cls)=>UI.btn(t(key),'exampleOpen',{id:v.id,page,cls:'small '+cls});
    return `<article class="panel stack"><div class="row">${UI.venueLogo(v)}<div><h3>${esc(v.name)}</h3><small>${t(v.listed===false?'mix.direct':'mix.market')} · ${km(Subs.monthly(v))}</small></div></div>
      <div class="row wrap">${serviceBadges(v)}</div><div class="row wrap">${button('customer','demo.customer','')}${button('business','demo.business','light')}${button('admin','demo.admin','light')}${v.dineIn?button('table','mix.tryTable','ink'):''}</div></article>`;
  }).join('');
  UI.modal(t('mix.pick'),`<div class="mix-grid">${cards}</div>`,{wide:true});
};
Actions.exampleOpen = d => {
  const v=Venues.get(d.id); if (!v) return;
  UI.closeModal(); state.businessVenueId=v.id; Board.filter=''; Board.reset(); Entry.clear();
  lastPage.business=['home']; lastPage.admin=['venue',v.id+'~services']; lastPage.customer=['venue',v.id];
  if (d.page==='table' && v.tables.length) { Customers.signOut(); enterTable(v.id,v.tables[0].code); return; }
  if (d.page==='customer' && Tables.session(v.id)) Tables.leave();
  Store.save(); go(d.page,lastPage[d.page][0],lastPage[d.page][1] || '',true);
};
