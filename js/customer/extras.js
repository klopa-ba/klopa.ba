'use strict';
/* Customer: language of the menu, page with the daily offer and page for reviews. Each has its own link and QR code. */

/** Buttons with the languages of this menu; nothing when there is no extra one. */
function langPick(v) {
  const extra = Langs.of(v); if (!extra.length) return '';
  return `<div class="lang-pick" role="group" aria-label="${t('lang.menu')}">${icon('globe')}<span>${t('lang.menu')}</span>${[['bs', 'Bosanski'], ['en', 'English'], ...extra.map(l => [l, MENU_LANGS[l]])].map(([l, name]) => `<button type="button" class="chip ${Langs.now() === l ? 'active' : ''}" aria-pressed="${Langs.now() === l}" data-act="menuLang" data-lang="${l}" lang="${l}">${name}</button>`).join('')}</div>`;
}
Actions.menuLang = d => { Langs.set(d.lang); Store.save(); render(); };

const smallHead = v => `<a class="back" href="#customer/venue/${v.id}">${icon('back')}${esc(v.name)}</a>`;
const venueGone = () => `<div class="page narrow">${UI.empty(t('venue.goneTitle'), t('venue.goneText'), `<a class="btn" href="#customer/home">${t('venue.backHome')}</a>`)}</div>`;

/* ---------------- Daily offer ---------------- */
Pages.customer.daily = id => {
  const v = Venues.get(id); if (v?.status !== 'active') return venueGone();
  const list = Daily.today(v), now = new Date(), next = Daily.on(v) ? [1, 2, 3, 4, 5, 6].map(n => (now.getDay() + n) % 7).map(d => [d, Daily.of(v, d).filter(i => i.available)]).filter(x => x[1].length) : [];
  return `<div class="page narrow">${smallHead(v)}<header class="page-title row nowrap">${UI.venueLogo(v)}<div><h1>${t('daily.title')}</h1><p class="muted">${dayName(now.getDay())}, ${fmtDate(now)}</p></div></header>${langPick(v)}
    ${list.length ? `<div class="menu-list daily-list">${list.map(i => dishCard(v, i)).join('')}</div>` : UI.empty(t('daily.emptyTitle'), t('daily.emptyText'), '', 'soup')}
    ${next.length ? `<section class="panel" style="margin-top:20px"><h2 style="margin-bottom:8px">${t('daily.week')}</h2>${next.map(([d, items]) => `<div class="list-line"><strong style="min-width:104px">${dayName(d)}</strong><span class="grow">${items.map(i => `${esc(L(i))} <span class="num muted">${km(i.price)}</span>`).join('<br>')}</span></div>`).join('')}</section>` : ''}
    <div class="row wrap" style="margin-top:20px"><a class="btn" href="#customer/venue/${v.id}">${t('daily.whole')}</a>${UI.btn(t('venue.share'), 'linkCopy', { url: venueLink(v, 'daily=1'), ic: 'link', cls: 'light' })}${Cart.count() && state.cart.venueId === v.id ? `<a class="btn light" href="#customer/cart">${t('cart.open')} (${Cart.count()})</a>` : ''}</div></div>`;
};

/* ---------------- Review page: every guest sees both ways, whatever they think of the visit ---------------- */
const googleOn = v => Boolean(Modules.on(v, 'google') && v.google.link);
Pages.customer.rate = id => {
  const v = Venues.get(id); if (v?.status !== 'active' || !Modules.on(v, 'google')) return venueGone();
  return `<div class="page narrow">${smallHead(v)}<header class="page-title row nowrap">${UI.venueLogo(v)}<div><h1>${t('rate.title')}</h1><p class="muted">${t('rate.text')}</p></div></header><div class="stack">
    ${v.google.link ? `<section class="panel stack"><div><h2>${t('rate.google')}</h2><p class="muted">${t('rate.googleText')}</p></div><div>${UI.btn(t('rate.go'), 'googleGo', { id: v.id, ic: 'star' })}</div></section>` : ''}
    <form class="panel stack" data-form="feedback" data-id="${v.id}" novalidate><div><h2>${t('rate.owner')}</h2><p class="muted">${t('rate.ownerText')}</p></div>${UI.area(t('rate.message'), 'text', '', { attrs: 'maxlength="400"' })}<div class="field-row">${UI.field(t('rate.name'), 'name', Customers.me().name)}${UI.field(t('rate.phone'), 'phone', '', { type: 'tel' })}</div>${UI.error()}<div>${UI.submit(t('rate.send'), 'light')}</div></form></div></div>`;
};
let rateSeen = '';
Mounted['customer/rate'] = () => { const v = Venues.get(Route.param); if (v && rateSeen !== v.id) { rateSeen = v.id; Track.add(v, 'r'); Store.save(); } };
Actions.googleGo = d => {
  const v = Venues.get(d.id); Track.add(v, 'g'); Store.save();
  if (/DEMO/.test(v.google.link)) UI.modal(t('rate.google'), `<p>${t('rate.demo')}</p><div class="modal-foot">${UI.btn(t('common.ok'), 'close')}</div>`); else window.open(v.google.link, '_blank', 'noopener');
};
Forms.feedback = (d, form) => {
  if (d.text.trim().length < 5) return formError(form, t('rate.tooShort')); if (d.phone.trim() && !phoneOk(d.phone)) return formError(form, t('error.phone'));
  state.feedback.push({ id: newId('e'), venueId: form.dataset.id, at: Date.now(), text: d.text.trim(), name: d.name.trim(), phone: d.phone.trim() }); Store.save(); go('customer', 'venue', form.dataset.id); UI.toast(t('rate.sent'));
};
