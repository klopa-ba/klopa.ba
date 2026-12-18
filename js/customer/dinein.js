'use strict';
/* Customer in the venue: table code, ordering to the table, calling a waiter, the bill and loyalty cards. */

/* ---------------- Scanning (the demo has no camera, so the guest picks a table) ---------------- */
Actions.scanOpen = () => {
  const venues = Venues.listed().filter(v => v.dineIn && v.tables.length).sort((a, b) => Number(b.city === Customers.me().city) - Number(a.city === Customers.me().city));
  if (!venues.length) { UI.toast(t('scan.none')); return; }
  UI.modal(t('scan.title'), `<div class="scan-frame">${icon('qr')}<p class="sm">${t('scan.text')}</p></div><form data-form="scan">${UI.select(t('order.venue'), 'venue', venues.map(v => [v.id, `${v.name}, ${Venues.cityName(v)}`]), venues[0].id, 'data-change="scanVenue"')}${UI.select(t('table.one'), 'code', scanTables(venues[0]), '')}<fieldset class="stack tight"><legend class="label">${t('scan.who')}</legend><div class="radio-cards">${[['guest', 'scan.asGuest', 'scan.asGuestHint'], ['me', 'scan.asMe', 'scan.asMeHint']].map(([k, a, b]) => `<label class="radio-card"><input type="radio" name="who" value="${k}" ${(k === 'guest') === Customers.isGuest() ? 'checked' : ''}><span><strong>${t(a)}</strong><br><small>${t(b)}</small></span></label>`).join('')}</div></fieldset><div class="modal-foot">${UI.btn(t('common.back'), 'close', { cls: 'light' })}${UI.submit(t('scan.go'))}</div></form>`, { sub: 'DEMO' });
};
const tableName = x => t('table.n', { n: x.name }) + (x.area ? `, ${x.area}` : '');
const scanTables = v => v.tables.map(x => [x.code, tableName(x)]);
Changes.scanVenue = el => { $('#f-code').innerHTML = UI.options(scanTables(Venues.get(el.value)), ''); };
Forms.scan = d => { if (d.who === 'guest' && !Customers.isGuest()) { Customers.signOut(); checkout = null; } else if (d.who === 'me' && Customers.isGuest()) { const here = Venues.get(d.venue).city; Customers.signIn(demoAccounts().find(c => c.city === here) || state.customers[0]); checkout = null; } enterTable(d.venue, d.code); };
function enterTable(venueId, code) {
  const v = Venues.get(venueId); UI.closeModal();
  if (!Tables.enter(v, code)) { UI.toast(t('table.badCode')); return; }
  Store.save(); go('customer', 'venue', v.id); UI.toast(t('table.welcome', { n: Tables.session(v.id).name }));
}
Actions.scanTable = d => enterTable(d.venue, d.code);
Actions.leaveTable = () => { Tables.leave(); Store.save(); render(); UI.toast(t('table.left')); };

/* ---------------- Table strip on the venue and cart pages ---------------- */
function tableBar(v, table) {
  const calls = Tables.calls(v, table), asked = kind => calls.find(c => c.kind === kind);
  const blocked = !Venues.isOpen(v) || !v.accepting || v.paused?.includes('dinein');
  const call = (kind, ic) => UI.btn(t('table.call.' + kind), 'callTable', { venue: v.id, table: table.id, kind, ic, cls: 'light small', attrs: blocked ? 'disabled' : '' });
  const last = state.calls.filter(c=>c.venueId===v.id && c.tableId===table.id).at(-1);
  return `<section class="table-bar"><span class="table-no"><small>${t('table.one')}</small><b>${esc(table.name)}</b></span><div class="grow"><strong>${t('table.youAre')}</strong><p class="sm">${last?.rejected ? t('mix.qrRejected') : asked('order') || asked('waiter') || asked('bill') ? t((asked('order') || asked('waiter') || asked('bill')).status === 'taken' ? 'mix.waiterComing' : 'mix.requestSent') : t('table.how')}</p></div><div class="row wrap">${call('waiter', 'bell')}${call('bill', 'receipt')}<button class="link" data-act="leaveTable">${t('table.leave')}</button></div></section>`;
}
Actions.callTable = d => { const v = Venues.get(d.venue), table = Tables.session(v?.id); if (!table || table.id !== d.table || !v.accepting || !Venues.isOpen(v) || v.paused?.includes('dinein')) return; const wait = Tables.call(v, table, d.kind); if (wait) return UI.toast(t('mix.waitSeconds',{n:wait})); Store.save(); render(); UI.toast(t('mix.requestSent')); };

/* ---------------- Ordering at the table: straight from the cart, no checkout page ---------------- */
function tableSend(v) {
  const blocked = !v.accepting || v.paused?.includes('dinein') ? t('venue.pausedNotice') : !Venues.isOpen(v) ? t('table.closed') : '';
  return `${blocked ? `<p class="notice red">${blocked}</p>` : ''}${UI.field(t('checkout.note'), 'table-note', '', { attrs: `maxlength="300" placeholder="${esc(t('checkout.notePh'))}"` })}${UI.btn(t('table.place'), 'placeTable', { cls: 'block', attrs: blocked ? 'disabled' : '' })}`;
}
Actions.placeTable = () => {
  if (!confirmQuote()) return;
  const v = Cart.venue, table = v && Tables.session(v.id), me = Customers.me();
  if (!table || !Cart.count() || !v.accepting || v.paused?.includes('dinein') || !Venues.isOpen(v)) { render(); return; }
  const x = Cart.totals(); if (x.promoError) { UI.toast(t(x.promoError, { n: km(Promos.find(v, state.cart.code)?.min || 0) })); return; }
  const wait = Tables.call(v, table, 'order', cartItems(), $('#f-table-note')?.value.trim() || '');
  if (wait) return UI.toast(t('mix.waitSeconds',{n:wait}));
  Cart.clear(); checkout = null; Store.save(); go('customer', 'venue', v.id); UI.toast(t('mix.requestSent'));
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
  if (sample === null && Customers.isGuest()) return `<section class="stamp-card" style="--card:${esc(v.color)}"><div class="row">${icon('gift')}<strong>${t('loy.guestTitle', { n: plural(v.loyalty.goal, 'stamps') })} ${Loyalty.rewardText(v)}</strong></div><p class="sm">${t('loy.guestText')} <button type="button" class="link" data-act="signInOpen">${t('guest.signUp')}</button></p><small>${loyaltyRule(v)}</small></section>`;
  const goal = v.loyalty.goal, n = sample ?? Loyalty.stamps(v, state.customerId), card = sample === null ? Loyalty.card(v.id, state.customerId) : null, stop = card?.status === 'blocked', ready = !stop && n >= goal, shown = Math.min(n, goal);
  return `<section class="stamp-card ${ready ? 'ready' : ''}" style="--card:${esc(v.color)}"><div class="row between"><strong>${esc(v.name)}</strong><span class="sm">${t('loy.count', { a: shown, b: goal })}</span></div>
    <div class="stamps" role="img" aria-label="${t('loy.count', { a: shown, b: goal })}">${Array.from({ length: goal }, (_, i) => `<i class="${i < shown ? 'on' : ''} ${i === goal - 1 ? 'last' : ''}">${i === goal - 1 ? icon('gift') : i < shown ? icon('check') : ''}</i>`).join('')}</div>
    <p class="sm">${stop ? `<strong>${t('card.blockedGuest')}</strong>` : ready ? `<strong>${t('loy.ready')}</strong> ${Loyalty.rewardText(v)}. ${t('loy.readyHow.' + v.loyalty.useIn)}` : `${t('loy.left', { n: plural(goal - shown, 'stamps') })} <strong>${Loyalty.rewardText(v)}</strong>`}</p><small>${loyaltyRule(v)}</small>${card && !stop ? `<button type="button" class="card-show" data-act="myCard" data-id="${card.id}">${icon('qr')}<span class="grow">${t('card.showMine')}</span><b class="num">${Loyalty.show(card.no)}</b></button>` : ''}</section>`;
}
/** The card as the guest shows it to the waiter. The code changes every minute, so a photo of it is useless. */
Actions.myCard = d => {
  const c = Loyalty.get(d.id), v = Venues.get(c.venueId);
  UI.modal(esc(v.name), `<div class="my-card"><div class="card-qr big">${QR.svg(Loyalty.show(c.no), t('card.no'))}</div><p class="num"><strong>${Loyalty.show(c.no)}</strong></p><p class="label">${t('card.codeNow')}</p><output class="card-code num" data-card-code="${c.id}"></output><small data-card-left></small><p class="sm muted">${t('card.codeText')}</p></div>`, { sub: t('loy.count', { a: Math.min(c.stamps, v.loyalty.goal), b: v.loyalty.goal }) }); cardTick();
};
function cardTick() { const el = $('[data-card-code]'), c = el && Loyalty.get(el.dataset.cardCode); if (!c) return; el.textContent = Loyalty.code(c); $('[data-card-left]').textContent = t('card.codeLeft', { n: 60 - Math.floor(Date.now() / 1000) % 60 }); }
/** All loyalty cards of the signed-in customer, for the profile page. */
function myCards() {
  const cards = state.cards.filter(c => c.customerId === state.customerId && c.status !== 'removed').map(c => Venues.get(c.venueId)).filter(v => v && v.status === 'active' && Loyalty.isOn(v));
  return `<section class="stack" style="margin-bottom:24px"><div><h2>${t('loy.mine')}</h2><p class="sm muted">${t('loy.mineSub')}</p></div>${cards.length ? `<div class="card-grid">${cards.map(v => stampCard(v)).join('')}</div>` : `<p class="notice">${t('loy.mineNone')}</p>`}</section>`;
}
