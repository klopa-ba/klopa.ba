'use strict';
/* Customer in the venue: table code, ordering to the table, calling a waiter, the bill and loyalty cards. */

/* ---------------- Scanning (the demo has no camera, so the guest picks a table) ---------------- */
Actions.scanOpen = () => {
  const venues = Venues.active().filter(v => v.dineIn && v.tables.length).sort((a, b) => Number(b.city === Customers.me().city) - Number(a.city === Customers.me().city));
  if (!venues.length) { UI.toast(t('scan.none')); return; }
  UI.modal(t('scan.title'), `<div class="scan-frame">${icon('qr')}<p class="sm">${t('scan.text')}</p></div><form data-form="scan">${UI.select(t('order.venue'), 'venue', venues.map(v => [v.id, `${v.name}, ${Venues.cityName(v)}`]), venues[0].id, 'data-change="scanVenue"')}${UI.select(t('table.one'), 'code', scanTables(venues[0]), '')}<fieldset class="stack tight"><legend class="label">${t('scan.who')}</legend><div class="radio-cards">${[['guest', 'scan.asGuest', 'scan.asGuestHint'], ['me', 'scan.asMe', 'scan.asMeHint']].map(([k, a, b]) => `<label class="radio-card"><input type="radio" name="who" value="${k}" ${(k === 'guest') === Customers.isGuest() ? 'checked' : ''}><span><strong>${t(a)}</strong><br><small>${t(b)}</small></span></label>`).join('')}</div></fieldset><div class="modal-foot">${UI.btn(t('common.back'), 'close', { cls: 'light' })}${UI.submit(t('scan.go'))}</div></form>`, { sub: 'DEMO' });
};
const tableName = x => t('table.n', { n: x.name }) + (x.area ? `, ${x.area}` : '');
const scanTables = v => v.tables.map(x => [x.code, tableName(x)]);
Changes.scanVenue = el => { $('#f-code').innerHTML = UI.options(scanTables(Venues.get(el.value)), ''); };
Forms.scan = d => { if (d.who === 'guest' && !Customers.isGuest()) { Customers.signOut(); checkout = null; } else if (d.who === 'me' && Customers.isGuest()) { Customers.signIn(state.customers[0]); checkout = null; } enterTable(d.venue, d.code); };
function enterTable(venueId, code) {
  const v = Venues.get(venueId); UI.closeModal();
  if (!Tables.enter(v, code)) { UI.toast(t('table.badCode')); return; }
  Store.save(); go('customer', 'venue', v.id); UI.toast(t('table.welcome', { n: Tables.session(v.id).name }));
}
Actions.scanTable = d => enterTable(d.venue, d.code);
Actions.leaveTable = () => { Tables.leave(); Store.save(); render(); UI.toast(t('table.left')); };

/* ---------------- Table strip on the venue, cart and checkout pages ---------------- */
function tableBar(v, table) {
  const calls = Tables.calls(v, table), asked = kind => calls.some(c => c.kind === kind), info = Tables.info(v, table);
  const call = (kind, ic) => UI.btn(t(asked(kind) ? 'table.called' : 'table.call.' + kind), 'callTable', { venue: v.id, table: table.id, kind, ic, cls: 'light small', attrs: asked(kind) ? 'disabled' : '' });
  return `<section class="table-bar"><span class="table-no"><small>${t('table.one')}</small><b>${esc(table.name)}</b></span><div class="grow"><strong>${t('table.youAre')}</strong><p class="sm">${t('table.how')}</p></div><div class="row wrap">${call('waiter', 'bell')}${info.orders.length ? call('bill', 'receipt') : ''}<button class="link" data-act="leaveTable">${t('table.leave')}</button></div></section>`;
}
Actions.callTable = d => { const v = Venues.get(d.venue), table = Tables.get(v, d.table); if (!table) return; Tables.call(v, table, d.kind); Store.save(); render(); UI.toast(t('table.sent.' + d.kind)); };

/* ---------------- Checkout at the table: no address, no phone, pay the waiter at the end ---------------- */
function tableCheckout(v, table) {
  const c = checkoutDraft(), x = Cart.totals(), open = Venues.isOpen(v), blocked = !v.accepting ? t('venue.pausedNotice') : !open ? t('table.closed') : '';
  return `<div class="page"><a class="back" href="#customer/cart">${icon('back')}${t('nav.cart')}</a><h1 class="page-title">${t('table.checkout', { n: esc(table.name) })}</h1>${blocked ? `<p class="notice red" style="margin-bottom:16px">${blocked}</p>` : ''}
    <form class="two-col" data-form="placeTable" novalidate><div class="stack">${tableBar(v, table)}
      <section class="panel stack">${guestNote()}${UI.field(t('table.name'), 'name', c.name, { hint: t('table.nameHint'), attrs: 'data-input="checkout" autocomplete="name"' })}${UI.area(t('table.note'), 'note', c.note, { attrs: `data-input="checkout" maxlength="200" placeholder="${t('table.notePh')}"` })}</section>
      <div class="cash-box">${icon('cash')}<div><strong>${t('table.payTitle')}</strong><p class="sm">${t('table.payText')}</p></div></div>${Loyalty.shows(v, 'dinein') ? stampCard(v) : ''}</div>
    <aside class="stack">${cartReceipt()}${codeBox(v, x)}${UI.error()}<button class="btn block" type="submit" ${blocked ? 'disabled' : ''}>${t('table.place')}</button><small style="text-align:center">${t('checkout.legal')}</small></aside></form></div>`;
}
Forms.placeTable = (d, form) => {
  const v = Cart.venue, table = v && Tables.session(v.id), x = Cart.totals(), me = Customers.me();
  if (!table || !v.accepting || !Venues.isOpen(v)) { render(); return; }
  if (d.name.trim().length < 2) return formError(form, t('error.name')); if (x.promoError) return formError(form, t(x.promoError, { n: km(Promos.find(v, state.cart.code)?.min || 0) }));
  const o = Orders.add({ venueId: v.id, customerId: me.id || null, source: me.id ? 'app' : 'guest', name: d.name.trim(), phone: me.phone, type: 'dinein', tableId: table.id, table: table.name, note: d.note.trim(), items: cartItems(), promo: x.promo?.code || null, promoCut: x.promoCut, subtotal: x.subtotal, total: x.total });
  rememberGuest(o); Cart.clear(); checkout = null; Store.save(); go('customer', 'order', o.id); UI.toast(t('checkout.done'));
};

/** Payment box on the tracking page of an order at the table. */
function tableBill(o, v) {
  const table = Tables.get(v, o.tableId), open = Orders.isLive(o) || Orders.isUnpaid(o);
  if (!open || !table) return o.paidAt && Loyalty.shows(v, 'dinein') ? stampCard(v) : '';
  const mine = Tables.orders(v, table).filter(Customers.owns), asked = Tables.calls(v, table).some(c => c.kind === 'bill');
  return `<div class="cash-box">${icon('cash')}<div class="grow"><strong>${t('table.bill', { n: km(sum(mine, x => x.total)) })}</strong><p class="sm">${t('table.payText')}</p></div>${Orders.isUnpaid(o) ? UI.btn(t(asked ? 'table.called' : 'table.call.bill'), 'callTable', { venue: v.id, table: table.id, kind: 'bill', cls: 'green small', attrs: asked ? 'disabled' : '' }) : ''}</div>
    ${Tables.session(v.id) ? `<a class="link" href="#customer/venue/${v.id}">${t('table.orderMore')}</a>` : ''}${Loyalty.shows(v, 'dinein') ? stampCard(v) : ''}`;
}

/* ---------------- Loyalty card ---------------- */
/** Where stamps are earned, and where the reward is used when that is a different place. */
const loyaltyRule = v => `${t('loy.rule.' + v.loyalty.earnIn, { n: km(v.loyalty.minSpend) })}${v.loyalty.useIn === v.loyalty.earnIn ? '' : ' ' + t('loy.useRule.' + v.loyalty.useIn)}`;
/** `sample` draws a preview for the business, with that many stamps. */
function stampCard(v, sample = null) {
  if (sample === null && Customers.isGuest()) return `<section class="stamp-card" style="--card:${esc(v.color)}"><div class="row">${icon('gift')}<strong>${t('loy.guestTitle', { n: plural(v.loyalty.goal, 'stamps') })} ${Loyalty.rewardText(v)}</strong></div><p class="sm">${t('loy.guestText')} <button type="button" class="link" data-act="signUpOpen">${t('guest.signUp')}</button></p><small>${loyaltyRule(v)}</small></section>`;
  const goal = v.loyalty.goal, n = sample ?? Loyalty.stamps(v, state.customerId), ready = n >= goal, shown = Math.min(n, goal);
  return `<section class="stamp-card ${ready ? 'ready' : ''}" style="--card:${esc(v.color)}"><div class="row between"><strong>${esc(v.name)}</strong><span class="sm">${t('loy.count', { a: shown, b: goal })}</span></div>
    <div class="stamps" role="img" aria-label="${t('loy.count', { a: shown, b: goal })}">${Array.from({ length: goal }, (_, i) => `<i class="${i < shown ? 'on' : ''} ${i === goal - 1 ? 'last' : ''}">${i === goal - 1 ? icon('gift') : i < shown ? icon('check') : ''}</i>`).join('')}</div>
    <p class="sm">${ready ? `<strong>${t('loy.ready')}</strong> ${Loyalty.rewardText(v)}. ${t('loy.readyHow.' + v.loyalty.useIn)}` : `${t('loy.left', { n: plural(goal - shown, 'stamps') })} <strong>${Loyalty.rewardText(v)}</strong>`}</p><small>${loyaltyRule(v)}</small></section>`;
}
/** All loyalty cards of the signed-in customer, for the profile page. */
function myCards() {
  const cards = state.cards.filter(c => c.customerId === state.customerId).map(c => Venues.get(c.venueId)).filter(v => v && v.status === 'active' && Loyalty.isOn(v));
  return `<section class="stack" style="margin-bottom:24px"><div><h2>${t('loy.mine')}</h2><p class="sm muted">${t('loy.mineSub')}</p></div>${cards.length ? `<div class="card-grid">${cards.map(v => `<a href="#customer/venue/${v.id}">${stampCard(v)}</a>`).join('')}</div>` : `<p class="notice">${t('loy.mineNone')}</p>`}</section>`;
}
