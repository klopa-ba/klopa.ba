'use strict';
/* Saved addresses (home, work, other). The customer enters a street and a pin once; later orders only choose one. */

const ADDRESS_ICON = { home: 'home', work: 'store', other: 'pin' };
const addressText = a => `<strong>${esc(Addresses.title(a))}</strong><br><small>${esc(a.address)}${a.note ? `, ${esc(a.note)}` : ''}</small>`;

/** Choose where this order goes. Only addresses in the venue's city are offered. */
function addressPicker(v) {
  const me = Customers.me(), list = Addresses.inCity(me, v.city), now = Addresses.current(me, v.city);
  if (!list.length) return `<div class="notice stack tight"><strong>${t(me.addresses.length ? 'addr.noneCity' : 'addr.none', { n: esc(Venues.cityName(v)) })}</strong><span>${t('addr.once')}</span><div>${UI.btn(t('addr.add'), 'addressOpen', { venue: v.id, ic: 'plus' })}</div></div>`;
  return `<div class="stack tight"><div class="radio-cards">${list.map(a => `<label class="radio-card"><input type="radio" name="address" value="${a.id}" data-change="addressPick" ${a === now ? 'checked' : ''}>${icon(ADDRESS_ICON[a.kind])}<span class="grow">${addressText(a)}</span></label>`).join('')}</div>
    ${Boolean(v.liveDelivery)!==GeoDelivery.isPin(now.pos) ? `<p class="notice amber">${t('geo.repin')}</p>` : ''}
    <div class="row wrap">${UI.btn(t('addr.add'), 'addressOpen', { venue: v.id, ic: 'plus', cls: 'light small' })}<button type="button" class="link" data-act="addressOpen" data-id="${now.id}" data-venue="${v.id}">${t(Boolean(v.liveDelivery)!==GeoDelivery.isPin(now.pos)?'geo.pickPin':'addr.edit')}</button></div></div>`;
}
Changes.addressPick = el => { Addresses.use(Customers.me(), el.value); Store.save(); render(); };

/** All addresses, on the profile page. */
const myAddresses = me => `<section class="panel"><div class="panel-head"><div><h2>${t('addr.title')}</h2><p>${t('addr.once')}</p></div>${UI.btn(t('addr.add'), 'addressOpen', { ic: 'plus', cls: 'light' })}</div>${me.addresses.map(a => `<div class="list-line">${icon(ADDRESS_ICON[a.kind])}<span class="grow">${addressText(a)}<br><small>${esc(byId(state.cities, a.city)?.name)}</small></span>${UI.iconBtn('edit', `${t('common.edit')}: ${Addresses.title(a)}`, 'addressOpen', { id: a.id })}${UI.iconBtn('trash', `${t('common.delete')}: ${Addresses.title(a)}`, 'addressDelete', { id: a.id })}</div>`).join('') || `<p class="muted sm">${t('addr.none')}</p>`}</section>`;

/* ---- Add or edit ---- */
let addressEdit = {}; // {id, city, pos, venueId} of the open form
const addressUsesStreetMap = () => {
  const v=Venues.get(addressEdit.venueId);
  return Boolean(v ? v.liveDelivery : GeoDelivery.isPin(addressEdit.pos));
};
function addressMap() {
  if (addressUsesStreetMap()) return `<div id="address-map" class="stack tight">${StreetMap.markup()}</div>`;
  const e = addressEdit, v = Venues.get(e.venueId), out = Boolean(v && e.pos && !Venues.zoneAt(v, e.pos));
  return `<div id="address-map" class="stack tight"><div class="map-box">${CityMap.svg(e.city, { venue: v, pin: e.pos, bad: out, attrs: pinAttrs('address', e.pos), label: t('map.pinLabel'), id: 'map-address' })}</div>${out ? `<p class="notice amber">${t('map.outside', { n: esc(v.name) })}</p>` : ''}</div>`;
}
const drawAddressMap = () => { const focus = document.activeElement?.id === 'map-address'; $('#address-map').outerHTML = addressMap(); if (focus) $('#map-address').focus(); };
MapPins.address = p => { addressEdit.pos = p; drawAddressMap(); };
Changes.addressCity = el => {
  StreetMap.active?.remove(); StreetMap.active=null;
  addressEdit.city = el.value; addressEdit.pos = null; drawAddressMap();
};
Actions.addressOpen = d => {
  const me = Customers.me(), v = Venues.get(d.venue), a = byId(me.addresses, d.id), free = ADDRESS_KINDS.find(k => k === 'other' || !me.addresses.some(x => x.kind === k)), kind = a?.kind || free;
  addressEdit = { id: a?.id, venueId: v?.id, city: a?.city || v?.city || me.city, pos: a?.pos || null };
  if (v && Boolean(v.liveDelivery)!==GeoDelivery.isPin(addressEdit.pos)) addressEdit.pos=null;
  UI.modal(t(a ? 'addr.edit' : 'addr.add'), `<form data-form="address" novalidate><fieldset class="address-kinds"><legend class="sr-only">${t('addr.kind')}</legend>${ADDRESS_KINDS.map(k => `<label class="chip"><input type="radio" name="kind" value="${k}" ${k === kind ? 'checked' : ''}>${icon(ADDRESS_ICON[k])}${t('addr.' + k)}</label>`).join('')}</fieldset>
    <div class="label-box">${UI.field(t('addr.label'), 'label', a?.label || '', { attrs: `maxlength="24" placeholder="${t('addr.labelPh')}"` })}</div>${v ? '' : UI.select(t('common.city'), 'city', state.cities.filter(c => c.active || c.id === addressEdit.city).map(c => [c.id, c.name]), addressEdit.city, 'data-change="addressCity"')}
    ${UI.field(t('checkout.address'), 'address', a?.address || '', { attrs: 'autocomplete="street-address"' })}${UI.field(t('checkout.addressNote'), 'note', a?.note || '', { attrs: `placeholder="${t('checkout.addressNotePh')}"` })}
    <div><p class="label">${t('map.home')}</p><p class="sm muted">${t('map.homeHint')}</p></div>${addressMap()}${UI.error()}<div class="modal-foot">${UI.btn(t('common.back'), 'close', { cls: 'light' })}${UI.submit(t('addr.save'))}</div></form>`, { sub: v ? esc(Venues.cityName(v)) : '' });
  if (addressUsesStreetMap()) openStreetPin(v || {city:addressEdit.city},addressEdit.pos,p=>{ addressEdit.pos=p; });
};
Forms.address = (d, form) => {
  if (d.address.trim().length < 4) return formError(form, t('error.address')); if (!addressEdit.pos) return formError(form, t('error.pin'));
  Addresses.save(Customers.me(), { kind: d.kind, label: d.kind === 'other' ? d.label.trim() : '', city: addressEdit.city, address: d.address.trim(), note: d.note.trim(), pos: addressEdit.pos }, addressEdit.id);
  Store.save(); UI.closeModal(); render(); UI.toast(t('addr.saved'));
};
Actions.addressDelete = d => { const a = byId(Customers.me().addresses, d.id); UI.confirm(t('addr.deleteTitle'), `${esc(Addresses.title(a))}: ${esc(a.address)}`, t('common.delete'), 'addressDeleteYes', { id: a.id }, 'danger'); };
Actions.addressDeleteYes = d => { Addresses.remove(Customers.me(), d.id); Store.save(); UI.closeModal(); render(); UI.toast(t('common.deleted')); };
