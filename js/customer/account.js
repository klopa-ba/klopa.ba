'use strict';
/* Customer: order history, reviews, complaints, favourites, profile, and venue registration. */

const complaintTone = { open: 'red', progress: 'amber', resolved: 'green' };

/* ---------------- My orders ---------------- */
Pages.customer.orders = () => {
  const list = Customers.orders(state.customerId).slice().reverse(), live = list.filter(Orders.isLive), past = list.filter(o => !Orders.isLive(o));
  const card = o => { const v = Venues.get(o.venueId); return `<article class="panel order-card">${UI.venueLogo(v)}<div class="grow" style="min-width:180px"><div class="row wrap"><h3><a href="#customer/order/${o.id}">${esc(v.name)}</a></h3>${UI.status(o)}${o.type === 'dinein' ? UI.channel(o) : ''}</div><p class="sm muted">${o.items.map(i => `${i.qty} × ${esc(L(i))}`).join(', ')}</p><p class="sm"><strong class="num">${km(o.total)}</strong> <span class="muted">${fmtWhen(o.createdAt)}</span></p></div>
    <div class="row wrap">${Orders.isLive(o) ? '' : UI.btn(t('orders.again'), 'reorder', { id: o.id, cls: 'small' })}${o.status === 'completed' && !Orders.reviewed(o) ? UI.btn(t('review.write'), 'reviewOpen', { id: o.id, cls: 'light small' }) : ''}<a class="btn small ${Orders.isLive(o) ? '' : 'light'}" href="#customer/order/${o.id}">${t(Orders.isLive(o) ? 'home.track' : 'common.details')}</a></div></article>`; };
  return `<div class="page narrow"><h1 class="page-title">${t('nav.orders')}</h1>${live.length ? `<section class="stack"><h2>${t('orders.live')}</h2>${live.map(card).join('')}</section>` : ''}${past.length ? `<section class="stack" style="margin-top:28px"><h2>${t('orders.past')}</h2>${past.map(card).join('')}</section>` : ''}${list.length ? '' : UI.empty(t('orders.noneTitle'), t('orders.noneText'), `<a class="btn" href="#customer/home">${t('cart.browse')}</a>`)}</div>`;
};
/** Puts the same dishes back in the cart at today's prices. */
Actions.reorder = d => {
  const o = Orders.get(d.id), v = Venues.get(o.venueId); if (!v || v.status !== 'active') { UI.toast(t('venue.goneTitle')); return; }
  if (Cart.count() && state.cart.venueId !== v.id) { UI.confirm(t('cart.switchTitle'), t('cart.switchText', { a: esc(Cart.venue?.name), b: esc(v.name) }), t('cart.switchYes'), 'reorderYes', { id: o.id }); return; }
  Actions.reorderYes(d);
};
Actions.reorderYes = d => {
  const o = Orders.get(d.id), v = Venues.get(o.venueId); Cart.start(v); let dropped = 0;
  for (const line of o.items) {
    const item = byId(v.items, line.itemId); if (!item?.available) { dropped++; continue; }
    const choices = line.choices || {}; // older demo orders only stored option names: find them again
    if (!line.choices) for (const gid of item.groups) { const g = byId(v.optionGroups, gid); if (!g) continue; const hit = g.choices.filter(c => line.options.some(x => x.name === c.name)); if (hit.length) choices[gid] = hit.map(c => c.id); else if (g.type === 'single') choices[gid] = [g.choices[0].id]; }
    Cart.add(v, item, line.qty, choices, line.note || '');
  }
  Store.save(); UI.closeModal(); go('customer', 'cart'); UI.toast(t(dropped ? 'cart.dropped' : 'orders.filled'));
};

/* ---------------- Review ---------------- */
Actions.reviewOpen = d => {
  const o = Orders.get(d.id);
  UI.modal(t('review.title'), `<form data-form="review" data-id="${o.id}"><fieldset><legend class="label">${t('review.stars')}</legend><div class="star-input">${[5, 4, 3, 2, 1].map(n => `<input type="radio" id="star${n}" name="stars" value="${n}"><label for="star${n}" title="${n}/5"><span class="sr-only">${n}/5</span>★</label>`).join('')}</div></fieldset>${UI.area(t('review.text'), 'text', '', { attrs: `maxlength="300" placeholder="${t('review.ph')}"` })}${UI.error()}<div class="modal-foot">${UI.btn(t('common.back'), 'close', { cls: 'light' })}${UI.submit(t('review.send'))}</div></form>`, { sub: esc(Venues.get(o.venueId).name) });
};
Forms.review = (d, form) => {
  if (!d.stars) return formError(form, t('error.stars'));
  const o = Orders.get(form.dataset.id), me = Customers.me(); if (Orders.reviewed(o)) return UI.closeModal();
  state.reviews.push({ id: newId('r'), venueId: o.venueId, orderId: o.id, customerId: me.id, name: me.name, stars: Number(d.stars), text: d.text.trim(), at: Date.now(), reply: null });
  Store.save(); UI.closeModal(); render(); UI.toast(t('review.thanks'));
};

/* ---------------- Complaint ---------------- */
Actions.complaintOpen = d => UI.modal(t('complaint.open'), `<form data-form="complaint" data-id="${d.id}">${UI.select(t('complaint.subject'), 'subject', COMPLAINT_SUBJECTS.map(s => [s, t('complaint.' + s)]), 'missing')}${UI.area(t('complaint.text'), 'text', '', { attrs: 'maxlength="400"' })}${UI.error()}<div class="modal-foot">${UI.btn(t('common.back'), 'close', { cls: 'light' })}${UI.submit(t('complaint.send'))}</div></form>`, { sub: d.id });
Forms.complaint = (d, form) => {
  if (d.text.trim().length < 5) return formError(form, t('error.complaint'));
  const o = Orders.get(form.dataset.id);
  state.complaints.push({ id: newId('p'), orderId: o.id, venueId: o.venueId, customerId: o.customerId, subject: d.subject, text: d.text.trim(), status: 'open', at: Date.now(), resolution: '' });
  Store.save(); UI.closeModal(); render(); UI.toast(t('complaint.sent'));
};

/* ---------------- Favourites and profile ---------------- */
Pages.customer.favorites = () => {
  const list = Venues.active().filter(v => Customers.me().favorites.includes(v.id));
  return `<div class="page"><h1 class="page-title">${t('nav.favorites')}</h1>${list.length ? `<div class="venue-grid">${list.map(v => venueCard(v)).join('')}</div>` : UI.empty(t('fav.noneTitle'), t('fav.noneText'), `<a class="btn" href="#customer/home">${t('cart.browse')}</a>`, 'cake')}</div>`;
};
Pages.customer.profile = () => {
  const me = Customers.me(), done = Stats.completed(Customers.orders(me.id));
  return `<div class="page narrow"><h1 class="page-title">${t('nav.profile')}</h1>${me.blocked ? `<p class="notice red" style="margin-bottom:16px">${t('checkout.blocked')}</p>` : ''}<div class="kpis">${UI.kpi(t('profile.orders'), done.length)}${UI.kpi(t('profile.spent'), km(sum(done, o => o.total)))}${UI.kpi(t('profile.reviews'), state.reviews.filter(r => r.customerId === me.id && !r.seeded).length)}</div>
    ${myCards()}<form class="panel stack" data-form="profile"><h2>${t('profile.details')}</h2><div class="field-row">${UI.field(t('common.name'), 'name', me.name, { attrs: 'autocomplete="name"' })}${UI.field(t('common.phone'), 'phone', me.phone, { type: 'tel', attrs: 'autocomplete="tel"' })}</div><div class="field-row">${UI.select(t('common.city'), 'city', state.cities.map(c => [c.id, c.name]), me.city)}${UI.field(t('common.address'), 'address', me.address, { attrs: 'autocomplete="street-address"' })}</div>${UI.field(t('checkout.addressNote'), 'addressNote', me.addressNote)}${UI.error()}<div>${UI.submit(t('common.save'))}</div></form></div>`;
};
Forms.profile = (d, form) => {
  if (d.name.trim().length < 2) return formError(form, t('error.name')); if (!phoneOk(d.phone)) return formError(form, t('error.phone'));
  Object.assign(Customers.me(), { name: d.name.trim(), phone: d.phone.trim(), city: d.city, address: d.address.trim(), addressNote: d.addressNote.trim() });
  checkout = null; Store.save(); render(); UI.toast(t('common.saved'));
};

/* ---------------- Register a venue (lands in Admin as "pending") ---------------- */
Pages.customer.partner = () => `<div class="page narrow"><header class="page-title"><h1>${t('partner.title')}</h1><p class="muted">${t('partner.sub', { c: state.settings.commission, s: km(state.settings.subscription) })}</p></header>
  <form class="panel stack" data-form="partner"><div class="field-row">${UI.field(t('partner.venue'), 'name')}${UI.field(t('partner.owner'), 'owner')}</div><div class="field-row">${UI.select(t('common.city'), 'city', state.cities.filter(c => c.active).map(c => [c.id, c.name]))}${UI.select(t('venue.type'), 'type', state.types.map(x => [x.id, L(x)]))}</div><div class="field-row">${UI.field(t('common.address'), 'address')}${UI.field(t('common.phone'), 'phone', '', { type: 'tel' })}</div>${UI.area(t('partner.desc'), 'desc', '', { attrs: 'maxlength="160"' })}${UI.select(t('partner.plan'), 'plan', [['commission', t('plan.commissionN', { n: state.settings.commission })], ['subscription', t('plan.subscriptionN', { n: km(state.settings.subscription) })]])}${UI.error()}<div>${UI.submit(t('partner.send'))}</div></form></div>`;
Forms.partner = (d, form) => {
  if (d.name.trim().length < 2 || d.owner.trim().length < 2) return formError(form, t('error.name')); if (d.address.trim().length < 4) return formError(form, t('error.address')); if (!phoneOk(d.phone)) return formError(form, t('error.phone'));
  const v = Admin.newVenue(d); state.venues.push(v); Store.save();
  go('customer', 'home'); UI.modal(t('partner.doneTitle'), `<p>${t(v.status === 'pending' ? 'partner.doneText' : 'partner.liveText', { n: esc(v.name) })}</p><div class="modal-foot">${UI.btn(t('common.ok'), 'close')}</div>`);
};
