'use strict';
/* Customer: order history, reviews, complaints, favourites, profile, and venue registration. */

const complaintTone = { open: 'red', progress: 'amber', resolved: 'green' };

/* ---------------- My orders ---------------- */
Pages.customer.orders = () => {
  const list = Customers.mine().reverse(), live = list.filter(Orders.isLive), past = list.filter(o => !Orders.isLive(o));
  const card = o => { const v = Venues.get(o.venueId); return `<article class="panel order-card">${UI.venueLogo(v)}<div class="grow" style="min-width:180px"><div class="row wrap"><h3><a href="#customer/order/${o.id}">${esc(v.name)}</a></h3>${UI.status(o)}${o.type === 'dinein' ? UI.channel(o) : ''}</div><p class="sm muted">${o.items.map(i => `${i.qty} × ${esc(L(i))}`).join(', ')}</p><p class="sm"><strong class="num">${km(o.total)}</strong> <span class="muted">${fmtWhen(o.createdAt)}</span></p></div>
    <div class="row wrap">${Orders.isLive(o) ? '' : UI.btn(t('orders.again'), 'reorder', { id: o.id, cls: 'small' })}${o.status === 'completed' && !Orders.reviewed(o) ? UI.btn(t('review.write'), 'reviewOpen', { id: o.id, cls: 'light small' }) : ''}<a class="btn small ${Orders.isLive(o) ? '' : 'light'}" href="#customer/order/${o.id}">${t(Orders.isLive(o) ? 'home.track' : 'common.details')}</a></div></article>`; };
  return `<div class="page narrow"><h1 class="page-title">${t('nav.orders')}</h1>${myBookings()}${live.length ? `<section class="stack"><h2>${t('orders.live')}</h2>${live.map(card).join('')}</section>` : ''}${past.length ? `<section class="stack" style="margin-top:28px"><h2>${t('orders.past')}</h2>${past.map(card).join('')}</section>` : ''}${list.length || Bookings.mine().length ? '' : UI.empty(t('orders.noneTitle'), t('orders.noneText'), `<a class="btn" href="#customer/home">${t('cart.browse')}</a>`)}</div>`;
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
    const item = byId(v.items, line.itemId); if (!onMenu(v, item) || o.missing?.some(x => x.itemId === line.itemId)) { dropped++; continue; }
    const choices = line.choices || {}; // older demo orders only stored option names: find them again
    if (!line.choices) for (const gid of item.groups) { const g = byId(v.optionGroups, gid); if (!g) continue; const hit = g.choices.filter(c => line.options.some(x => x.name === c.name)); if (hit.length) choices[gid] = hit.map(c => c.id); else if (g.type === 'single') choices[gid] = [g.choices[0].id]; }
    Cart.add(v, { itemId: item.id, qty: line.qty, choices, without: item.parts.filter(p => line.without?.some(x => x.name === p.name)).map(p => p.id), note: line.note || '' });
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
  state.reviews.push({ id: newId('r'), venueId: o.venueId, orderId: o.id, customerId: me.id || null, name: me.name || o.name || t('table.guest'), stars: Number(d.stars), text: d.text.trim(), at: Date.now(), reply: null });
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
  const list = Venues.listed().filter(v => Customers.me().favorites.includes(v.id)), here = list.filter(v => Town.has(v)), away = list.filter(v => !Town.has(v)), grid = x => `<div class="venue-grid">${x.map(v => venueCard(v)).join('')}</div>`;
  return `<div class="page"><h1 class="page-title">${t('nav.favorites')}</h1>${list.length ? `${here.length ? grid(here) : `<p class="muted">${t('town.noFav', { n: esc(Town.name()) })}</p>`}${away.length ? `<section class="section"><div class="section-head"><h2>${t('town.awayFav')}</h2></div>${grid(away)}</section>` : ''}` : UI.empty(t('fav.noneTitle'), t('fav.noneText'), `<a class="btn" href="#customer/home">${t('cart.browse')}</a>`, 'cake')}</div>`;
};
Pages.customer.profile = () => {
  const me = Customers.me(), done = Stats.completed(Customers.mine());
  if (Customers.isGuest()) return `<div class="page narrow"><h1 class="page-title">${t('guest.signIn')}</h1><div class="stack"><section class="panel stack"><div><h2>${t('guest.title')}</h2><p class="muted">${t('guest.text')}</p></div>${loginBox()}</section>
    ${state.guest.orders.length ? `<a class="notice row between" href="#customer/orders"><span>${t('guest.orders', { n: plural(state.guest.orders.length, 'orders') })}</span><span class="link">${t('nav.orders')}</span></a>` : ''}<section class="panel"><h2>${t('guest.why')}</h2><ul class="ticks">${[0, 1, 2, 3].map(n => `<li>${icon('check')}${t('guest.why' + n)}</li>`).join('')}</ul></section></div></div>`;
  return `<div class="page narrow"><h1 class="page-title">${t('nav.profile')}</h1>${me.blocked ? `<p class="notice red" style="margin-bottom:16px">${t('checkout.blocked')}</p>` : ''}<div class="kpis">${UI.kpi(t('profile.orders'), done.length)}${UI.kpi(t('profile.reviews'), state.reviews.filter(r => r.customerId === me.id && !r.seeded).length)}</div>
    <div class="stack">${myAddresses(me)}<form class="panel stack" data-form="profile"><h2>${t('profile.details')}</h2><div class="row wrap">${avatar(me, 'big on')}<div class="stack tight grow"><label class="label" for="f-photo">${t('account.photo')}</label><input id="f-photo" type="file" accept="image/*" data-change="mePhoto">${me.photo ? `<div><button type="button" class="link" data-act="mePhotoOff">${t('account.photoOff')}</button></div>` : ''}</div></div><div class="field-row">${UI.field(t('common.name'), 'name', me.name, { attrs: 'autocomplete="name"' })}${UI.field(t('common.phone'), 'phone', me.phone, { type: 'tel', attrs: 'autocomplete="tel"' })}</div><p class="sm muted">${t('login.as.' + me.login, { n: `<strong>${esc(me.email)}</strong>` })}</p><div>${UI.toggle(t('msg.optIn'), 'meOffers', me.offers)}<p class="sm muted">${t('msg.optInHint')}</p></div>${UI.error()}<div class="row between wrap">${UI.submit(t('common.save'))}${UI.btn(t('guest.signOut'), 'signOut', { cls: 'light' })}</div></form>${myCards()}</div></div>`;
};
Changes.mePhoto = el => shrinkPhoto(el.files[0], 160, photo => { Customers.me().photo = photo; Store.save(); render(); UI.toast(t('common.saved')); });
Actions.mePhotoOff = () => { Customers.me().photo = null; Store.save(); render(); };
Changes.meOffers = el => { Customers.me().offers = el.checked; Store.save(); render(); UI.toast(t(el.checked ? 'msg.offersOn' : 'msg.offersOff')); };
Forms.profile = (d, form) => {
  if (d.name.trim().length < 2) return formError(form, t('error.name')); if (!phoneOk(d.phone)) return formError(form, t('error.phone'));
  const me = Customers.me(), taken = Customers.byPhone(d.phone); if (taken && taken !== me) return formError(form, t('error.phoneTaken'));
  Object.assign(me, { name: d.name.trim(), phone: d.phone.trim() }); Store.save(); render(); UI.toast(t('common.saved'));
};

/* ---------------- Register a venue (lands in Admin as "pending") ---------------- */
Pages.customer.partner = () => `<div class="page narrow"><header class="page-title"><h1>${t('partner.title')}</h1><p class="muted">${planOffer()}</p></header>
  <form class="panel stack" data-form="partner"><div class="field-row">${UI.field(t('partner.venue'), 'name')}${UI.field(t('partner.owner'), 'owner')}${UI.field(t('common.phone'), 'phone', '', { type: 'tel' })}</div><div class="field-row">${UI.select(t('common.city'), 'city', state.cities.filter(c => c.active).map(c => [c.id, c.name]))}${UI.field(t('common.address'), 'address')}</div>${catFields()}${UI.area(t('partner.desc'), 'desc', '', { attrs: 'maxlength="160"' })}${initialServices()}${UI.error()}<div>${UI.submit(t('partner.send'))}</div></form></div>`;
Forms.partner = (d, form) => {
  if (d.name.trim().length < 2 || d.owner.trim().length < 2) return formError(form, t('error.name')); if (d.address.trim().length < 4) return formError(form, t('error.address')); if (!phoneOk(d.phone)) return formError(form, t('error.phone'));
  const cats = catValues(form); if (!cats.types.length) return formError(form, t('error.types'));
  if (!initialChoice(form).keys.length) return formError(form,t('mix.choose'));
  const v = Admin.newVenue({ ...d, ...cats, choice:initialChoice(form) }); state.venues.push(v); Store.save();
  go('customer', 'home'); UI.modal(t('partner.doneTitle'), `<p>${t(v.status === 'pending' ? 'partner.doneText' : 'partner.liveText', { n: esc(v.name) })}</p><div class="modal-foot">${UI.btn(t('common.ok'), 'close')}</div>`);
};
