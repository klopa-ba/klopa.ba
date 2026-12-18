'use strict';
/* Business: orders that staff type in (a guest without a phone, a phone call). */

/* ---------------- New order by staff ---------------- */
const Entry = { venueId: null, type: 'dinein', tableId: '', name: '', phone: '', address: '', addressNote: '', note: '', code: '', pos: null, q: '', lines: [],
  clear(type = this.type) { Object.assign(this, { venueId: null, type, tableId: '', name: '', phone: '', address: '', addressNote: '', note: '', code: '', pos: null, q: '', lines: [] }); } };
const entryTypes = v => [v.dineIn && v.tables.length ? 'dinein' : '', v.pickup ? 'pickup' : '', Venues.delivers(v) ? 'delivery' : ''].filter(Boolean);

Pages.business.new = tableId => {
  const v = myVenue(), types = entryTypes(v); if (Entry.venueId !== v.id) { Entry.clear(); Entry.venueId = v.id; }
  if (!types.length || !v.items.some(i => onMenu(v, i))) return workTitle(t('entry.title')) + UI.empty(t('entry.noneTitle'), t('entry.noneText'), modulesLink());
  if (tableId && Tables.get(v, tableId) && !Entry.lines.length) { Entry.type = 'dinein'; Entry.tableId = tableId; }
  if (!types.includes(Entry.type)) Entry.type = types[0]; if (Entry.type === 'dinein' && !Tables.get(v, Entry.tableId)) Entry.tableId = v.tables[0].id;
  Entry.lines = Entry.lines.filter(l => Cart.detail(l, v));
  const codes = v.promos.filter(p => Promos.status(v, p) === 'on' && worksFor(p.where, Entry.type) && (p.kind !== 'delivery' || Entry.type === 'delivery')); if (!codes.some(p => p.code === Entry.code)) Entry.code = '';
  const e = Entry, x = Cart.price(v, e.type, e.lines, e.pos, e.code, { phone: e.phone }), q = fold(e.q.trim()), ride = e.type === 'delivery', f = (label, key, opts = {}) => UI.field(label, key, e[key], { ...opts, attrs: `data-input="entry" autocomplete="off" ${opts.attrs || ''}` });
  const cats = v.categories.map(c => ({ c, items: v.items.filter(i => i.cat === c.id && onMenu(v, i) && (!q || fold(i.name + ' ' + i.nameEn).includes(q))) })).filter(s => s.items.length);
  return workTitle(t('entry.title'), t('entry.sub')) + `<form class="entry" data-form="entry" novalidate><div class="stack">
    <section class="panel stack">${UI.segment(types.map(s => [s, t('entry.' + s), CHANNEL_ICON[s]]), e.type, 'entryType', 'block')}${e.type === 'dinein' ? `<div class="field-row">${UI.select(t('table.one'), 'tableId', v.tables.map(y => [y.id, tableName(y)]), e.tableId, 'data-change="entryTable"')}${f(t('entry.nameOptional'), 'name')}</div>` : `<div class="field-row">${f(t('common.name'), 'name')}${f(t('common.phone'), 'phone', { type: 'tel' })}</div>`}
      ${ride ? `${v.liveDelivery ? UI.btn(t('geo.pickPin'),'geoEntryPin',{cls:'light',ic:'pin'}) : pinMap(v, e.pos, 'entry', x.outside)}${rideFacts(v, x, true)}<div class="field-row">${f(t('checkout.address'), 'address')}${f(t('checkout.addressNote'), 'addressNote')}</div>` : ''}</section>
    <section class="panel stack"><input class="input" style="width:100%" id="entry-q" type="search" data-input="entry" name="q" value="${esc(e.q)}" placeholder="${t('dish.search')}" aria-label="${t('dish.search')}">${cats.map(s => `<div><h3 class="entry-cat">${esc(L(s.c))}</h3><div class="entry-items">${s.items.map(i => `<button type="button" data-act="openDish" data-for="entry" data-venue="${v.id}" data-id="${i.id}"><span>${esc(L(i))}</span><span class="num">${km(Sale.price(i, e.type))}</span></button>`).join('')}</div></div>`).join('') || `<p class="muted sm">${t('common.nothing')}</p>`}</section></div>
    <aside class="stack"><section class="panel"><h2>${t('entry.order')}</h2>${e.lines.map((l, n) => { const d = Cart.detail(l, v, e.type); return `<div class="entry-line"><div class="grow"><button type="button" class="link" data-act="openDish" data-for="entry" data-venue="${v.id}" data-line="${n}">${esc(L(d.item))}</button><small>${itemExtras({ options: d.options, without: d.without, note: l.note })}</small></div><div class="stepper"><button type="button" data-act="entryQty" data-n="${n}" data-step="-1" aria-label="${t('common.less')}: ${esc(L(d.item))}">−</button><b>${l.qty}</b><button type="button" data-act="entryQty" data-n="${n}" data-step="1" aria-label="${t('common.more')}: ${esc(L(d.item))}">+</button></div><span class="num">${km(d.unit * l.qty)}</span></div>`; }).join('') || `<p class="muted sm" style="margin-top:8px">${t('entry.empty')}</p>`}
      ${ride && x.zone ? `<div class="receipt-line"><span>${t('cart.delivery')} (${zoneName(x.zone.n)})</span><span class="num">${x.fee ? km(x.fee) : t('free.free')}</span></div>` : ''}${x.promo ? `<div class="receipt-line"><span>${t('code.one')} ${esc(x.promo.code)}</span><span class="num">${x.promoCut ? km(-x.promoCut) : t('code.freeRide')}</span></div>` : ''}<div class="receipt-total"><span>${t('cart.total')}</span><span class="num">${km(x.total)}</span></div></section>
      ${codes.length && e.lines.length ? `${UI.select(t('code.one'), 'code', [['', t('code.noCode')], ...codes.map(p => [p.code, `${p.code}, ${Promos.text(p)}`])], e.code, 'data-change="entryCode"')}${x.promoError ? `<p class="form-error">${t(x.promoError, { n: km(Promos.find(v, e.code)?.min || 0) })}</p>` : ''}` : ''}${e.lines.length && x.missing ? `<p class="notice amber">${t('entry.belowMin', { n: km(x.min) })}</p>` : ''}${UI.area(t('entry.note'), 'note', e.note, { attrs: 'data-input="entry" maxlength="200"' })}${UI.error()}<button class="btn green block" type="submit" ${e.lines.length ? '' : 'disabled'}>${t('entry.send')}</button></aside></form>`;
};
Inputs.entry = el => { Entry[el.name] = el.value; if (el.name === 'q') render(); };
Changes.entryTable = el => { Entry.tableId = el.value; };
Changes.entryCode = el => { Entry.code = el.value; render(); };
Actions.entryType = d => { Entry.type = d.value; render(); };
Actions.entryQty = d => { const l = Entry.lines[d.n]; if (!l) return; l.qty = Math.min(50, l.qty + Number(d.step)); if (l.qty < 1) Entry.lines.splice(d.n, 1); render(); };
MapPins.entry = p => { Entry.pos = p; render(); };
Actions.geoEntryPin = () => {
  const v=myVenue();
  if (!v.liveDelivery) return;
  UI.modal(t('geo.pickPin'),StreetMap.markup(),{wide:true});
  openStreetPin(v,Entry.pos,p=>{ Entry.pos=p; UI.closeModal(); render(); });
};
/** Staff already know about the order, so it skips "New" and goes straight to the kitchen. */
Forms.entry = (_, form) => {
  const v = myVenue(), e = Entry, x = Cart.price(v, e.type, e.lines, e.pos, e.code, { phone: e.phone }), table = e.type === 'dinein' ? Tables.get(v, e.tableId) : null; if (!e.lines.length) return;
  if (!entryTypes(v).includes(e.type) || v.paused?.includes(e.type) || !v.accepting) return formError(form,t('mix.paused'));
  if (e.lines.some(line=>!Cart.detail(line,v,e.type))) { render(); UI.toast(t('mix.changed')); return; }
  if (!table && e.name.trim().length < 2) return formError(form, t('error.name')); if (!table && !phoneOk(e.phone)) return formError(form, t('error.phone'));
  if (e.type === 'delivery' && !x.zone) return formError(form, t(x.noPin ? 'error.pin' : 'error.zone')); if (e.type === 'delivery' && e.address.trim().length < 4) return formError(form, t('error.address'));
  if (x.promoError) return formError(form, t(x.promoError, { n: km(Promos.find(v, e.code)?.min || 0) }));
  const o = Orders.add({ venueId: v.id, customerId: null, source: 'staff', name: e.name.trim(), phone: table ? '' : e.phone.trim(), type: e.type, tableId: table?.id || null, table: table?.name || null, zone: x.zone?.n || null, zoneMins: x.zone?.mins || 0, pos: x.zone ? e.pos : null, address: x.zone ? e.address.trim() : null, addressNote: x.zone ? e.addressNote.trim() : '', note: e.note.trim(), items: cartItems(e.lines, v, e.type), promo: x.promo?.code || null, promoCut: x.promoCut, subtotal: x.subtotal, fee: x.fee, total: x.total });
  Orders.move(o, Orders.next(o)); Entry.clear(); Store.save(); go('business', table ? 'tables' : 'orders'); UI.toast(t('entry.done', { id: o.id }));
};
