'use strict';
const venueHasMenu = v => v.publicMenu !== false || Modules.takesOrders(v);
const menuView = v => !Cart.services(v).length;
const directPage = v => v.listed === false || !Modules.takesOrders(v) || Route.page === 'bookings' || new URLSearchParams(location.search).get('venue') === v.id;
const selectedService = v => Cart.services(v).find(k => k === (state.cart.venueId === v.id ? state.cart.type : v.preferredOrder)) || Cart.services(v)[0];
const serviceNames = v => [v.publicMenu !== false && t('mix.menu'), v.booking.on && t('biz.reservations'), v.dineIn && t('venue.tableOrder'), v.pickup && t('type.pickup'), Venues.delivers(v) && t('type.delivery')].filter(Boolean);
function compactHeader(v) {
  const count = state.cart.venueId === v.id ? Cart.count() : 0;
  return `<header class="site-head"><div class="inner">${UI.logo()}<span class="grow"></span>
    ${Bookings.mine().some(b => b.venueId === v.id) ? `<a class="link" href="#customer/bookings/${v.id}">${t('book.mine')}</a>` : ''}
    ${langSwitch()}${count && !menuView(v) ? `<a class="btn small" href="#customer/cart">${t('nav.cart')} (${count})</a>` : ''}</div></header>`;
}
function venueActions(v) {
  if (!Cart.services(v).length && v.dineIn) return `<div class="notice">${icon('qr')} ${t('mix.scan')}</div>`;
  if (!v.delivery || !v.pickup || Tables.session(v.id)) return '';
  return `<div class="mix-service">${UI.segment(['delivery','pickup'].map(k => [k,t('type.'+k),CHANNEL_ICON[k]]),selectedService(v),'selectService')}</div>`;
}
Actions.selectService = d => {
  const v = Venues.get(Route.param);
  if (!v || !Cart.services(v).includes(d.value)) return;
  v.preferredOrder = d.value;
  if (state.cart.venueId === v.id) state.cart.type = d.value;
  Store.save(); render();
};
function profileNav(v) {
  const links = [
    ...(venueHasMenu(v) ? [['menu','venue.menu','menu']] : []),
    ['hours','venue.hours','clock'], ['reviews','venue.reviews','star']
  ];
  return `<nav class="row wrap profile-nav" aria-label="${esc(v.name)}">${links.map(([id,key,ic]) =>
    UI.btn(t(key),'profileJump',{id,ic,cls:'small light'})).join('')}</nav>`;
}
Actions.profileJump = d => {
  const section = document.getElementById('profile-'+d.id);
  if (section) { section.focus({preventScroll:true}); section.scrollIntoView({block:'start'}); }
};
Actions.guestReserve = d => bookOpen(Venues.get(d.id), false, null, true);

