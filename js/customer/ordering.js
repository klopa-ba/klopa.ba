'use strict';
/* Customer: cart, checkout (cash only) and live order tracking. */

/* ---------------- Cart ---------------- */
function cartReceipt() {
  const v = Cart.venue, x = Cart.totals();
  return `<div class="receipt-shadow"><div class="receipt"><div class="receipt-head"><strong>${esc(v.name)}</strong><small>${state.cart.type === 'dinein' ? t('table.n', { n: esc(Tables.session(v.id)?.name) }) : t('type.' + state.cart.type)}</small></div>
    ${state.cart.lines.map(l => { const d = Cart.detail(l); return d ? orderLine({ name: d.item.name, nameEn: d.item.nameEn, qty: l.qty, unit: d.unit, options: d.options, without: d.without, note: l.note }) : ''; }).join('')}<div class="receipt-sep"></div>
    <div class="receipt-line"><span>${t('cart.subtotal')}</span><span class="num">${km(x.subtotal)}</span></div>${state.cart.type === 'delivery' ? `<div class="receipt-line"><span>${t('cart.delivery')}${x.zone ? ` (${zoneName(x.zone.n)})` : ''}</span><span class="num">${!x.zone ? '–' : x.fee ? km(x.fee) : t('free.free')}</span></div>` : ''}${x.promo ? `<div class="receipt-line"><span>${t('code.one')} ${esc(x.promo.code)}</span><span class="num">${x.promoCut ? km(-x.promoCut) : t('code.freeRide')}</span></div>` : ''}${x.discount ? `<div class="receipt-line"><span>${t('loy.receipt')}</span><span class="num">${km(-x.discount)}</span></div>` : ''}
    <div class="receipt-total"><span>${t('cart.cashTotal')}</span><span class="num">${km(x.total)}</span></div></div></div>`;
}
const minNotice = x => x.missing ? `<div class="notice amber">${t('cart.missing', { n: km(x.missing), min: km(x.min) })}<div class="min-track"><i style="width:${x.subtotal / x.min * 100}%"></i></div></div>` : '';
/** How far the guest is from free delivery. */
const freeNotice = x => x.isFree ? `<div class="notice green row">${icon('check')}<strong>${t('free.have')}</strong></div>` : x.toFree && !x.missing ? `<div class="notice free-ride">${t('free.left', { n: km(x.toFree) })}<div class="min-track"><i style="width:${x.subtotal / x.zone.free * 100}%"></i></div></div>` : '';
/** Promotion code: one per order. Each code says whether it works online, at the table or both. */
const codeBox = (v, x) => `<div class="code-box">${x.promo ? `<div class="row between"><span class="row">${icon('percent')}<strong>${esc(x.promo.code)}</strong> <span class="sm">${Promos.text(x.promo)}</span></span><button type="button" class="link" data-act="codeClear">${t('common.remove')}</button></div>` : `<label for="promo-code" class="label">${t('code.have')}</label><div class="row"><input class="input grow" id="promo-code" value="${esc(state.cart.code)}" maxlength="20" autocomplete="off" autocapitalize="characters">${UI.btn(t('code.use'), 'codeUse', { cls: 'light' })}</div>${x.promoError ? `<p class="form-error">${t(x.promoError, { n: km(Promos.find(v, state.cart.code)?.min || 0) })}</p>` : ''}`}</div>`;
/** Loyalty in the online cart: use a full card, or see what this order brings. */
function rewardBox(v, x) {
  const type = state.cart.type; if (type === 'dinein' || Customers.isGuest() || !v.loyalty.active) return '';
  const reward = Loyalty.rewardText(v), enough = round2(x.subtotal - x.promoCut) >= v.loyalty.minSpend, line = text => `<p class="loyalty-line">${icon('gift')}<span>${text}</span></p>`;
  const stamp = Loyalty.earns(v, type) ? line(t(enough ? 'loy.willStamp' : 'loy.minStamp', { n: km(v.loyalty.minSpend) })) : '';
  if (x.ready) return `<label class="radio-card reward-line"><input type="checkbox" data-change="cartReward" ${x.discount ? 'checked' : ''} ${x.rewardValue ? '' : 'disabled'}>${icon('gift')}<span class="grow"><strong>${t('loy.useNow')}</strong><br><small>${x.rewardValue ? reward : t('loy.addDish', { n: reward })}</small></span>${x.rewardValue ? `<b class="num">${km(-x.rewardValue)}</b>` : ''}</label>${stamp}`;
  return (Loyalty.isFull(v, Customers.me().id) && Loyalty.uses(v, 'dinein') ? line(`${t('loy.ready')} <strong>${reward}</strong>. ${t('loy.readyHow.venue')}`) : '') + stamp;
}
Changes.cartReward = el => { state.cart.reward = el.checked; Store.save(); render(); };
Actions.codeUse = () => { state.cart.code = $('#promo-code').value.trim().toUpperCase(); Store.save(); render(); if (Cart.totals().promo) UI.toast(t('code.applied')); };
Actions.codeClear = () => { state.cart.code = ''; Store.save(); render(); };

/** What delivery to the chosen point means: zone, price, time and minimum, or why it is not possible. */
const rideFacts = (v, x) => x.noPin ? `<p class="notice">${t('map.tap')}</p>` : x.outside ? `<p class="notice red">${t('map.outside', { n: esc(v.name) })}${v.pickup ? ' ' + t('map.pickupInstead') : ''}</p>` : `<dl class="ride-facts"><div><dt>${t('zone.one')}</dt><dd><i class="zone-key z${x.zone.n}">${x.zone.n}</i></dd></div><div><dt>${t('zone.fee')}</dt><dd class="num">${x.fee ? km(x.fee) : t('free.free')}</dd></div><div><dt>${t('zone.min')}</dt><dd class="num">${km(x.zone.min)}</dd></div><div><dt>${t('zone.time')}</dt><dd class="num">~${v.prep + x.zone.mins} min</dd></div><div><dt>${t('drive.one')}</dt><dd class="num">${driveText(x.drive)}</dd></div></dl>`;
/** Map with the venue's zones where the customer places a pin. `name` picks the handler in MapPins. */
const pinMap = (v, pos, name, bad) => `<div class="map-box">${CityMap.svg(v.city, { venue: v, pin: pos, bad, attrs: pinAttrs(name, pos), label: t('map.pinLabel'), id: 'map-' + name })}</div>`;
MapPins.cart = p => { state.cart.pos = p; Store.save(); render(); };
const servicePicker = v => UI.segment(Cart.services(v).map(s => [s, t('type.' + s), CHANNEL_ICON[s]]), state.cart.type, 'cartType', 'block');
/** Dine-in only venue opened without scanning a table code. */
const needsTable = v => !Cart.services(v).length ? t('venue.tableOnlyNotice') : '';

Pages.customer.cart = () => {
  if (!Cart.count()) return `<div class="page narrow"><h1 class="page-title">${t('nav.cart')}</h1>${UI.empty(t('cart.emptyTitle'), t('cart.emptyText'), `<a class="btn" href="#customer/home">${t('cart.browse')}</a>`, 'wrap')}</div>`;
  const v = Cart.venue, x = Cart.totals();
  return `<div class="page"><a class="back" href="#customer/venue/${v.id}">${icon('back')}${t('cart.backTo', { n: esc(v.name) })}</a><h1 class="page-title">${t('nav.cart')}</h1><div class="two-col"><div class="stack">
    <section class="panel">${state.cart.lines.map((l, n) => { const d = Cart.detail(l); return `<div class="cart-line">${UI.thumb(d.item)}<div class="grow"><h3>${esc(L(d.item))}</h3><small>${itemExtras({ options: d.options, without: d.without, note: l.note })}</small><div class="row"><strong class="num">${km(d.unit * l.qty)}</strong><button class="link" data-act="openDish" data-venue="${v.id}" data-line="${n}">${t('common.edit')}</button></div></div><div class="stepper"><button data-act="cartQty" data-n="${n}" data-step="-1" aria-label="${t(l.qty === 1 ? 'common.remove' : 'common.less')}: ${esc(L(d.item))}">${l.qty === 1 ? '×' : '−'}</button><b>${l.qty}</b><button data-act="cartQty" data-n="${n}" data-step="1" aria-label="${t('common.more')}: ${esc(L(d.item))}">+</button></div></div>`; }).join('')}
      <div class="row between" style="padding-top:12px"><a class="link" href="#customer/venue/${v.id}">${t('cart.addMore')}</a><button class="link" data-act="cartClear">${t('cart.clear')}</button></div></section>
    ${state.cart.type === 'dinein' ? tableBar(v, Tables.session(v.id)) : needsTable(v) ? `<p class="notice amber">${needsTable(v)}</p>` : `<section class="panel stack"><h2>${t('cart.how')}</h2>${servicePicker(v)}${state.cart.type === 'delivery' ? rideFacts(v, x) + (x.noPin || x.outside ? pinMap(v, Cart.pos, 'cart', x.outside) : `<p class="sm muted">${t('map.changeLater')}</p>`) : `<p class="sm muted">${t('checkout.pickupAt')} ${esc(v.address)}, ${esc(Venues.cityName(v))}</p>`}</section>`}</div>
    <aside class="stack">${cartReceipt()}${codeBox(v, x)}${rewardBox(v, x)}${minNotice(x)}${freeNotice(x)}${Customers.isGuest() && state.cart.type !== 'dinein' ? `<p class="notice">${t('guest.needProfile')}</p>` : ''}${x.missing || x.outside ? `<button class="btn block" disabled>${t('cart.checkout')}</button>` : `<a class="btn block" href="#customer/checkout">${t('cart.checkout')}</a>`}</aside></div></div>`;
};
Actions.cartQty = d => { const l = state.cart.lines[d.n]; if (!l) return; l.qty = Math.min(20, l.qty + Number(d.step)); if (l.qty < 1) state.cart.lines.splice(d.n, 1); if (!state.cart.lines.length) Cart.clear(); Store.save(); render(); };
Actions.cartClear = () => UI.confirm(t('cart.clearTitle'), t('cart.clearText'), t('cart.clear'), 'cartClearYes', {}, 'danger');
Actions.cartClearYes = () => { Cart.clear(); Store.save(); UI.closeModal(); render(); };
Actions.cartType = d => { state.cart.type = d.value; Store.save(); render(); };

/* ---------------- Checkout ---------------- */
let checkout = null; // typed values survive re-rendering
function checkoutDraft() { const me = Customers.me(), here = Cart.venue && me.city !== Cart.venue.city; /* the saved address is in another city */ return checkout ||= { name: me.name, phone: me.phone, address: here ? '' : me.address, addressNote: here ? '' : me.addressNote, note: '', when: 'asap', slot: '', needChange: false, changeFrom: '' }; }

/** Delivery and pickup need a profile. Without one, a guest can still order in the venue. */
const signInFirst = v => `<div class="page narrow"><a class="back" href="#customer/cart">${icon('back')}${t('nav.cart')}</a><h1 class="page-title">${t('guest.firstTitle')}</h1><div class="stack"><section class="panel stack"><p>${t('guest.firstText')}</p><div class="row wrap">${UI.btn(t('guest.signIn'), 'signInOpen')}${UI.btn(t('guest.signUp'), 'signUpOpen', { cls: 'light' })}</div><p class="sm muted">${t('guest.cartStays')}</p></section>
    ${v.dineIn && v.tables.length ? `<section class="panel row between wrap"><div class="grow"><h2>${t('guest.insideTitle')}</h2><p class="sm muted">${t('guest.insideText')}</p></div>${UI.btn(t('scan.short'), 'scanOpen', { ic: 'qr', cls: 'light' })}</section>` : ''}</div></div>`;

Pages.customer.checkout = () => {
  const v = Cart.venue, me = Customers.me();
  if (!v || !Cart.count()) return Pages.customer.cart();
  if (state.cart.type === 'dinein') return tableCheckout(v, Tables.session(v.id));
  if (Customers.isGuest()) return signInFirst(v);
  const c = checkoutDraft(), x = Cart.totals(), open = Venues.isOpen(v), slots = Venues.slots(v); if (!open) c.when = 'later';
  const blocked = Customers.isBlocked(c.phone) ? t('checkout.blocked') : !v.accepting ? t('venue.pausedNotice') : needsTable(v), delivery = state.cart.type === 'delivery', days = [...new Set(slots.map(startOfDay))];
  return `<div class="page"><a class="back" href="#customer/cart">${icon('back')}${t('nav.cart')}</a><h1 class="page-title">${t('checkout.title')}</h1>${blocked ? `<p class="notice red" style="margin-bottom:16px">${blocked}</p>` : ''}
    <form class="two-col" data-form="placeOrder" novalidate><div class="stack">
      <section class="panel stack"><h2>${t('cart.how')}</h2>${servicePicker(v)}${delivery ? `<div><p class="label">${t('map.title')}</p><p class="sm muted">${t('map.hint')}</p></div>${pinMap(v, Cart.pos, 'cart', x.outside)}${rideFacts(v, x)}${UI.field(t('checkout.address'), 'address', c.address, { attrs: 'data-input="checkout" autocomplete="street-address"' })}${UI.field(t('checkout.addressNote'), 'addressNote', c.addressNote, { attrs: `data-input="checkout" placeholder="${t('checkout.addressNotePh')}"` })}` : `<p class="notice">${t('checkout.pickupAt')} <strong>${esc(v.address)}, ${esc(Venues.cityName(v))}</strong></p>`}</section>
      <section class="panel stack"><h2>${t('checkout.contact')}</h2><div class="field-row">${UI.field(t('common.name'), 'name', c.name, { attrs: 'data-input="checkout" autocomplete="name"' })}${UI.field(t('common.phone'), 'phone', c.phone, { type: 'tel', attrs: 'data-input="checkout" autocomplete="tel"' })}</div></section>
      <section class="panel stack"><h2>${t('checkout.when')}</h2><div class="radio-cards"><label class="radio-card"><input type="radio" name="when" value="asap" data-change="checkoutWhen" ${c.when === 'asap' ? 'checked' : ''} ${open ? '' : 'disabled'}><span><strong>${t('checkout.asap')}</strong><br><small>${open ? t('checkout.about', { n: v.prep + (delivery ? x.zone?.mins || 0 : 0) }) : t('checkout.closedNow')}</small></span></label><label class="radio-card"><input type="radio" name="when" value="later" data-change="checkoutWhen" ${c.when === 'later' ? 'checked' : ''}><span><strong>${t('checkout.later')}</strong><br><small>${t('checkout.laterHint')}</small></span></label></div>
        ${c.when === 'later' ? `<div class="field"><label for="f-slot">${t('checkout.slot')}</label><select id="f-slot" name="slot" data-input="checkout">${days.map(d => `<optgroup label="${fmtDay(d)}">${slots.filter(s => startOfDay(s) === d).map(s => `<option value="${s}" ${String(s) === String(c.slot) ? 'selected' : ''}>${fmtDay(s)} ${fmtTime(s)}</option>`).join('')}</optgroup>`).join('')}</select></div>` : ''}</section>
      <section class="panel stack"><h2>${t('checkout.payment')}</h2><div class="cash-box">${icon('cash')}<div><strong>${t('checkout.cash')}</strong><p class="sm">${t('checkout.cashText')}</p></div></div>
        <label class="check"><input type="checkbox" name="needChange" data-change="checkoutChange" ${c.needChange ? 'checked' : ''}>${t('checkout.needChange')}</label>${c.needChange ? `<div class="stack tight">${UI.money(t('checkout.changeFrom'), 'changeFrom', c.changeFrom, { attrs: 'data-input="checkout"' })}<div class="chips">${[20, 50, 100, 200].filter(n => n >= x.total).slice(0, 3).map(n => `<button type="button" class="chip" data-act="changeNote" data-n="${n}">${km(n)}</button>`).join('')}</div></div>` : ''}</section>
      <section class="panel">${UI.area(t('checkout.note'), 'note', c.note, { attrs: `data-input="checkout" maxlength="200" placeholder="${t('checkout.notePh')}"` })}</section></div>
    <aside class="stack">${cartReceipt()}${codeBox(v, x)}${rewardBox(v, x)}${minNotice(x)}${freeNotice(x)}${UI.error()}<button class="btn block" type="submit" ${blocked || x.missing || x.outside ? 'disabled' : ''}>${t('checkout.place')}</button><small style="text-align:center">${t('checkout.legal')}</small></aside></form></div>`;
};
Inputs.checkout = el => { checkoutDraft()[el.name] = el.name === 'changeFrom' ? (Number.isNaN(parseMoney(el.value)) ? '' : parseMoney(el.value)) : el.value; };
Changes.checkoutWhen = el => { checkoutDraft().when = el.value; render(); };
Changes.checkoutChange = el => { checkoutDraft().needChange = el.checked; render(); };
Actions.changeNote = d => { checkoutDraft().changeFrom = Number(d.n); render(); };

/** Cart lines as they are stored on an order. */
const cartItems = (lines = state.cart.lines, v = Cart.venue, type = state.cart.type) => lines.map(l => { const i = Cart.detail(l, v, type); return { itemId: i.item.id, name: i.item.name, nameEn: i.item.nameEn, qty: l.qty, unit: i.unit, options: i.options.map(o => ({ name: o.name, nameEn: o.nameEn, price: o.price, ...(o.extra ? { extra: true } : {}) })), without: i.without.map(p => ({ name: p.name, nameEn: p.nameEn })), note: l.note, choices: l.choices }; });

Forms.placeOrder = (d, form) => {
  const v = Cart.venue, me = Customers.me(), x = v && Cart.price(v, state.cart.type, state.cart.lines, Cart.pos, state.cart.code, { id: me.id, phone: d.phone }, state.cart.reward), c = checkoutDraft(), delivery = state.cart.type === 'delivery';
  if (!v || !v.accepting || x.missing || needsTable(v) || state.cart.type === 'dinein' || Customers.isGuest()) { render(); return; }
  if (d.name.trim().length < 2) return formError(form, t('error.name'));
  if (!phoneOk(d.phone)) return formError(form, t('error.phone'));
  if (Customers.isBlocked(d.phone)) return formError(form, t('checkout.blocked'));
  if (delivery && !x.zone) return formError(form, t(x.noPin ? 'error.pin' : 'error.zone'));
  if (delivery && d.address.trim().length < 4) return formError(form, t('error.address'));
  if (x.promoError) return formError(form, t(x.promoError, { n: km(Promos.find(v, state.cart.code)?.min || 0) }));
  const later = c.when === 'later', change = c.needChange ? parseMoney(d.changeFrom) : null;
  if (later && !Number(d.slot)) return formError(form, t('error.slot'));
  if (!later && !Venues.isOpen(v)) { render(); return; }
  if (c.needChange && !(change >= x.total)) return formError(form, t('error.change', { n: km(x.total) }));
  const items = cartItems();
  const o = Orders.add({ venueId: v.id, customerId: me.id, source: 'app', name: d.name.trim(), phone: d.phone.trim(), type: state.cart.type, zone: delivery ? x.zone.n : null, zoneMins: delivery ? x.zone.mins : 0, pos: delivery ? Cart.pos : null, promo: x.promo?.code || null, promoCut: x.promoCut, discount: x.discount, address: delivery ? d.address.trim() : null, addressNote: delivery ? d.addressNote.trim() : '', note: d.note.trim(), items, subtotal: x.subtotal, fee: x.fee, total: x.total, changeFrom: change, scheduled: later ? Number(d.slot) : null });
  if (x.discount) o.rewardStamps = Loyalty.take(v, me.id, x.discount); // comes back if the order is declined or cancelled
  if (delivery && !me.address && me.city === v.city) Object.assign(me, { address: o.address, addressNote: o.addressNote, pos: o.pos }); // first order of a new profile
  Cart.clear(); checkout = null; Store.save(); go('customer', 'order', o.id); UI.toast(t('checkout.done'));
};

/** A guest at a table without a profile keeps the link to this order on this device. */
function rememberGuest(o) { if (Customers.isGuest()) { state.guest.orders.push(o.id); state.guest.name = o.name; } }
const guestNote = () => Customers.isGuest() ? `<p class="notice row between wrap"><span>${t('guest.note')}</span><button type="button" class="link" data-act="signInOpen">${t('guest.haveProfile')}</button></p>` : '';

/* ---------------- Order tracking ---------------- */
const trackKey = o => o.type === 'dinein' && ['ready', 'completed'].includes(o.status) ? o.status + 'Table' : Orders.isSimple(o) && Orders.isLive(o) && o.status !== 'new' ? 'inprogress' : o.status === 'ready' ? (o.type === 'delivery' ? 'readyDelivery' : 'ready') : o.status;

Pages.customer.order = id => {
  const o = Orders.get(id); if (!o || !Customers.owns(o)) return `<div class="page narrow">${UI.empty(t('track.goneTitle'), t('track.goneText'), `<a class="btn" href="#customer/orders">${t('nav.orders')}</a>`)}</div>`;
  const v = Venues.get(o.venueId), drive = Orders.drive(o), left = o.items.some(i => !o.missing?.some(x => x.itemId === i.itemId)), live = Orders.isLive(o), steps = Orders.steps(o), at = Orders.stepIndex(o), eta = Orders.eta(o), bad = at < 0, complaint = state.complaints.find(c => c.orderId === o.id);
  const finished = o.status === 'completed' && Orders.reviewed(o);
  return `<div class="page"><a class="back" href="#customer/orders">${icon('back')}${t('nav.orders')}</a>
    <section class="track-head"><p>${o.id}, ${esc(v.name)}${o.table ? `, ${t('table.n', { n: esc(o.table) })}` : ''}</p><h1>${t('track.now.' + trackKey(o))}</h1>${live ? `<p>${t({ delivery: 'track.etaDelivery', pickup: 'track.etaPickup', dinein: 'track.etaTable' }[o.type])}</p><div class="eta num">${o.scheduled ? fmtWhen(eta) : fmtTime(Math.max(eta, Date.now() + 2 * MIN))}</div>${drive ? `<p class="sm">${t('drive.toYou')}: ${driveText(drive)}</p>` : ''}` : ''}${o.status === 'rejected' ? `<p>${t('order.reason')}: ${esc(Orders.reason(o))}</p>` : ''}</section>
    <div class="two-col" style="margin-top:20px"><div class="stack">
      ${bad ? `<p class="notice">${t('track.notCharged')}${o.rewardBack ? ' ' + t('loy.back') : ''}</p>${o.missing?.length ? `<section class="panel row between wrap"><div class="grow"><h2>${t(left ? 'track.missingTitle' : 'track.missingOther')}</h2><p class="sm muted">${t(left ? 'track.missingText' : 'track.missingAll')}</p></div>${left ? UI.btn(t('track.missingGo'), 'reorder', { id: o.id }) : `<a class="btn" href="#customer/venue/${v.id}">${t('venue.menu')}</a>`}</section>` : ''}` : `<section class="panel"><ol class="timeline">${steps.map((s, i) => { const done = i < at || o.status === 'completed', now = i === at && !done, when = Orders.statusTime(o, s); return `<li class="${done ? 'done' : now ? 'now' : ''}" ${now ? 'aria-current="step"' : ''}><span class="dot">${done ? icon('check') : ''}</span><span>${t('track.step.' + (s === 'completed' ? { delivery: 'delivered', pickup: 'pickedUp', dinein: 'served' }[o.type] : s === 'preparing' && Orders.isSimple(o) ? 'inprogress' : s))}</span><span class="num sm">${when ? fmtTime(when) : ''}</span></li>`; }).join('')}</ol></section>`}
      ${Customers.isGuest() && !bad ? `<section class="panel row between wrap"><div class="grow"><h2>${t('guest.saveTitle')}</h2><p class="sm muted">${t(o.type === 'dinein' && Loyalty.earns(v, 'dinein') ? 'guest.saveStamp' : 'guest.saveText')}</p></div>${UI.btn(t('guest.signUp'), 'signUpOpen', { cls: 'light' })}</section>` : ''}
      ${o.type === 'dinein' ? tableBill(o, v) : live ? `<div class="cash-box">${icon('cash')}<div><strong>${t('track.prepare', { n: km(o.total) })}</strong><p class="sm">${o.changeFrom ? t('track.change', { n: km(o.changeFrom), c: km(o.changeFrom - o.total) }) : t('checkout.cashText')}</p></div></div>` : o.stamped && Loyalty.isOn(v) ? `<p class="notice green row">${icon('gift')}${t('loy.gotStamp')}</p>${stampCard(v)}` : ''}
      ${o.status === 'completed' && !finished ? `<section class="panel row between wrap"><div><h2>${t('review.ask')}</h2><p class="sm muted">${t('review.askText', { n: esc(v.name) })}</p></div>${UI.btn(t('review.write'), 'reviewOpen', { id: o.id, ic: 'star' })}</section>` : ''}${finished ? `<p class="notice green">${t('review.thanks')}</p>` : ''}
      ${complaint ? `<section class="panel"><div class="row between"><h2>${t('complaint.yours')}</h2>${UI.pill(t('complaint.status.' + complaint.status), complaintTone[complaint.status])}</div><p class="sm" style="margin-top:8px">${t('complaint.' + complaint.subject)}: ${esc(complaint.text)}</p>${complaint.resolution ? `<p class="reply" style="margin-top:10px">${esc(complaint.resolution)}</p>` : ''}</section>` : ''}
      <div class="row wrap">${o.status === 'new' ? UI.btn(t('track.cancel'), 'orderCancel', { id: o.id, cls: 'danger' }) : ''}${live || o.missing?.length ? '' : UI.btn(t('orders.again'), 'reorder', { id: o.id })}${complaint || o.status === 'cancelled' ? '' : UI.btn(t('complaint.open'), 'complaintOpen', { id: o.id, cls: 'light' })}<span class="sm muted row">${icon('phone')}${esc(v.phone)}</span></div>
      ${live ? `<div class="notice row between wrap"><span><strong>DEMO</strong> ${t('track.demo')}</span>${UI.btn(t('track.demoStep'), 'demoStep', { id: o.id, cls: 'light small' })}</div>` : ''}</div>
    <aside>${orderReceipt(o)}</aside></div></div>`;
};
Actions.demoStep = d => { const o = Orders.get(d.id), next = o && Orders.next(o); if (!next) return; Orders.move(o, next); Store.save(); render(); };
Actions.orderCancel = d => UI.confirm(t('track.cancelTitle'), t('track.cancelText'), t('track.cancel'), 'orderCancelYes', { id: d.id }, 'danger');
Actions.orderCancelYes = d => { const o = Orders.get(d.id); UI.closeModal(); if (o.status !== 'new') { render(); UI.toast(t('track.tooLate')); return; } Orders.move(o, 'cancelled'); Store.save(); render(); UI.toast(t('track.cancelled')); };
