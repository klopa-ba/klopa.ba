'use strict';
/* Customer: page frame, home with search and filters, venue page, dish modal. */

/* Rules of the filters are in core/categories.js. */
const Browse = {
  /** The town a visitor picked. It is saved, so it is still there on the next visit. */
  get city() { const id = state.guest.town; return byId(state.cities, id)?.active ? id : ''; }, set city(id) { state.guest.town = id; },
  sort: 'top', ...FILTER_EMPTY(),
};

/* ---------------- Page frame ---------------- */
function customerLayout(body) {
  const venue = Venues.get(Route.param);
  if (venue && directPage(venue)) return compactHeader(venue) + '<main>' + body + '</main>';
  const me = Customers.me(), count = Cart.count(), live = Customers.mine().filter(Orders.isLive).length, guest = Customers.isGuest();
  const tabs = [['home', 'home', 'nav.home'], ['orders', 'receipt', 'nav.orders', live], ['cart', 'cart', 'nav.cart', count], ['favorites', 'heart', 'nav.favorites'], ['profile', 'user', guest ? 'guest.signIn' : 'nav.profile']];
  const is = p => Route.page === p || (p === 'home' && Route.page === 'venue') || (p === 'orders' && Route.page === 'order');
  const link = ([p, ic, label, n], withIcon) => `<a href="#customer/${p}" class="${is(p) ? 'active' : ''}" ${is(p) ? 'aria-current="page"' : ''}>${withIcon ? icon(ic) : ''}<span>${t(withIcon && p === 'orders' ? 'nav.ordersShort' : label)}</span>${withIcon ? UI.count(n) : ''}</a>`;
  return `<header class="site-head"><div class="inner"><a href="#customer/home">${UI.logo()}</a><nav class="site-nav" aria-label="${t('nav.main')}">${tabs.filter(x => x[0] !== 'cart').map(x => link(x, false)).join('')}</nav>
    <span class="grow"></span>${langSwitch()}${Feed.bell()}${accountMenu()}<a class="btn small cart-link" href="#customer/cart">${icon('cart')}${t('nav.cart')}${count ? ` (${count})` : ''}</a></div></header>
    <main>${body}</main>
    <footer class="site-foot"><div class="inner"><span>${t('foot.cash')}</span><span class="row wrap"><a class="link" href="#customer/partner">${t('foot.partner')}</a><span>${t('foot.demo')}</span></span></div></footer>
    <nav class="tabbar" aria-label="${t('nav.main')}">${tabs.map(x => link(x, true)).join('')}</nav>`;
}

/* ---------------- Home ---------------- */
const fold = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');

/** Venues matching all filters, each with the dishes that matched the search. */
function findVenues() {
  const b = Browse, found = Venues.listed().map(v => ({ v, dishes: Filters.match(v, b) })).filter(x => x.dishes);
  const by = { top: x => Venues.isFeatured(x.v) ? 1000 - Marketing.posOf(x.v, 'featured') : Venues.rating(x.v).avg, rating: x => Venues.rating(x.v).avg, fast: x => -(Facts.minutes(x.v) ?? x.v.prep + 99), fee: x => -(Venues.lowestFee(x.v) ?? 99), near: x => -(Facts.km(x.v) ?? 99) }[b.sort];
  return found.sort((x, y) => Number(Venues.isOpen(y.v)) - Number(Venues.isOpen(x.v)) || by(y) - by(x));
}

/** Delivery as this customer sees it: their own zone when the home address is known, otherwise unknown. */
function deliveryFor(v) {
  const known = Addresses.current(Customers.me(), v.city);
  const compatible = known?.pos && Boolean(v.liveDelivery)===GeoDelivery.isPin(known.pos);
  const zone = compatible && Venues.delivers(v) ? Venues.zoneAt(v, known.pos) : null;
  return { zone, out: Boolean(compatible && !zone && Venues.delivers(v)) };
}

function venueCard(v, dishes = []) {
  const fav = Customers.me().favorites.includes(v.id), open = Venues.isOpen(v), fee = Venues.lowestFee(v), ride = deliveryFor(v), b = Browse, mins = Facts.minutes(v), sale = b.promo && Marketing.deals(v)[0], far = (b.dist || b.sort === 'near') && Facts.km(v), paid = kind => Marketing.on(v, kind) || Venues.isFeatured(v) || (kind === 'delivery' ? b.free : b.promo), free = paid('delivery') && Venues.freeFrom(v), deal = paid('deals') && Promos.shown(v, 'delivery')[0], inside = paid('deals') && Promos.shown(v).find(p => p.where === 'venue'); // in lists an offer is shown only when the venue pays for it, or when the customer asked for offers with a filter
  return `<article class="venue-card ${open ? '' : 'closed'}">${UI.cover(v)}<div class="badges">${Venues.isFeatured(v) ? UI.pill('★ ' + t('venue.featured'), 'amber') : ''}${open ? '' : UI.pill(t('venue.closed'), 'red')}</div>
    ${UI.iconBtn('heart', t(fav ? 'fav.remove' : 'fav.add', { n: v.name }), 'favorite', { id: v.id, cls: fav ? 'on' : '', fill: fav })}
    <div class="body"><div class="row">${UI.venueLogo(v, 'sm')}<div class="grow"><h3><a href="#customer/venue/${v.id}">${esc(v.name)}</a></h3><small>${esc(Venues.typeName(v))}, ${esc(Venues.cityName(v))}</small></div><span class="sm">${UI.stars(Venues.rating(v))}</span></div>
    <div class="meta">${Modules.takesOrders(v) ? `<span>${icon('clock')}${t('venue.about', { n: mins ?? v.prep })}</span>` : ''}${far ? `<span>${icon('pin')}${String(far).replace('.', isEnglish() ? '.' : ',')} km</span>` : ''}${fee != null ? ride.out ? `<span>${icon('bike')}${t('zone.notHere')}</span>` : `<span>${icon('bike')}${ride.zone ? km(ride.zone.fee) : t('venue.from', { n: km(fee) })}</span><span>${t('venue.min', { n: km(ride.zone?.min ?? Venues.lowestMin(v)) })}</span>` : ''}${v.pickup ? `<span>${icon('bag')}${t('type.pickup')}</span>` : ''}${v.booking.on ? `<span>${icon('calendar')}${t('biz.reservations')}</span>` : ''}${!Modules.takesOrders(v) && v.publicMenu !== false ? `<span>${t('mix.menu')}</span>` : ''}${v.dineIn ? `<span>${icon('table')}${t('venue.tableOrder')}</span>` : ''}${Loyalty.isOn(v) ? `<span class="gift">${icon('gift')}${t('venue.loyalty')}</span>` : ''}</div>${free || deal || inside || sale ? `<div class="offers">${sale ? `<span>${icon('percent')}${esc(L(sale))} ${km(sale.price)}</span>` : ''}${free ? `<span>${icon('bike')}${t('free.from', { n: km(free) })}</span>` : ''}${deal ? `<span>${icon('percent')}${Promos.text(deal)}</span>` : ''}${inside ? `<span class="in-venue">${icon('table')}${t('place.venue')}: ${Promos.text(inside)}</span>` : ''}</div>` : ''}
    ${dishes.length ? `<p class="hit">${dishes.slice(0, 3).map(d => esc(L(d))).join(', ')}${dishes.length > 3 ? ` +${dishes.length - 3}` : ''}</p>` : ''}
    ${v.booking.on ? v.paused?.includes("reservations") ? `<small>${t("biz.reservations")} · ${t("mix.paused")}</small>` : UI.btn(t("book.title"),"bookOpen",{id:v.id,ic:"calendar",cls:"small light card-reserve"}) : ""}</div></article>`;
}

/** Home page rows that slide sideways. Only venues with an approved, paid place are in them. */
function adRow(kind, city) {
  const list = Marketing.show(kind, city); if (!list.length) return '';
  if (kind === 'brand') return `<section class="section ad-row brand"><div class="section-head"><h2>${icon(AD_ICON[kind])}${t('home.row.brand')}</h2><small>${t('home.ad')}</small></div><div class="brands" data-keep-scroll="brands" tabindex="0" role="region" aria-label="${t('home.row.brand')}">${list.map(v => `<a class="brand-tile" data-via="brand" data-id="${v.id}" href="#customer/venue/${v.id}">${UI.venueLogo(v)}<span>${esc(v.name)}</span></a>`).join('')}</div></section>`;
  const offer = v => { if (kind === 'delivery') return t('free.from', { n: km(deliveryFor(v).zone?.free || Venues.freeFrom(v)) }); const i = Marketing.deals(v)[0], p = Promos.shown(v, 'delivery')[0]; return kind === 'featured' ? esc(L(v, 'desc')) : i ? `${esc(L(i))} <b class="num">${km(i.price)}</b> <s class="num">${km(i.was)}</s>` : `${Promos.text(p)}: ${esc(p.code)}`; };
  return `<section class="section ad-row ${kind}"><div class="section-head"><h2>${icon(AD_ICON[kind])}${t('home.row.' + kind)}</h2><span class="row nowrap"><small>${t('home.ad')}</small><span class="slide-arrows">${[-1, 1].map(to => `<button type="button" class="icon-btn" data-act="slide" data-id="${kind}" data-to="${to}" aria-label="${t(to < 0 ? 'home.slideBack' : 'home.slideNext')}: ${t('home.row.' + kind)}">${to < 0 ? '‹' : '›'}</button>`).join('')}</span></span></div>
    <div class="slides" id="slides-${kind}" data-keep-scroll="slides-${kind}" tabindex="0" role="region" aria-label="${t('home.row.' + kind)}">${list.map(v => `<a class="slide ${Venues.isOpen(v) ? '' : 'closed'}" data-via="${kind}" data-id="${v.id}" href="#customer/venue/${v.id}">${UI.cover(v)}<span class="slide-body"><span class="row between nowrap"><strong>${esc(v.name)}</strong><span class="sm">${UI.stars(Venues.rating(v))}</span></span><small>${esc(Venues.cityName(v))}${Venues.isOpen(v) ? '' : `, ${t('venue.closed').toLowerCase()}`}</small><span class="slide-offer">${offer(v)}</span></span></a>`).join('')}</div></section>`;
}
/** The two rows of categories. Both show only what still leads to a venue; a chosen one stays, so it can be switched off. */
function catRow(kind, label, body) {
  return `<div class="food-nav ${kind}"><div class="${kind === 'types' ? 'type-row' : 'food-row'}" id="slides-${kind}" data-keep-scroll="${kind}" role="group" aria-label="${label}">${body}</div><span class="slide-arrows">${[-1, 1].map(to => `<button type="button" class="icon-btn" data-act="slide" data-id="${kind}" data-to="${to}" aria-label="${t(to < 0 ? 'home.slideBack' : 'home.slideNext')}: ${label}">${to < 0 ? '‹' : '›'}</button>`).join('')}</span></div>`;
}
function catRows() {
  const types = Filters.offered('types', Browse), foods = Filters.offered('foods', Browse), attrs = (kind, o) => `aria-pressed="${o.picked}" data-act="filterSet" data-key="${kind}" data-id="${o.x.id}"`, look = o => `${o.picked ? 'active' : ''} ${o.on ? '' : 'none'}`;
  return (types.length ? catRow('types', t('cat.types'), types.map(o => `<button type="button" id="type-${o.x.id}" class="type-pill ${look(o)}" ${attrs('types', o)}>${art(o.x.art)}${esc(L(o.x))}</button>`).join('')) : '') +
    (foods.length ? catRow('foods', t('cat.foods'), foods.map(o => `<button type="button" id="food-${o.x.id}" class="food-tile ${look(o)}" title="${esc(L(o.x, 'text'))}" ${attrs('foods', o)}><i>${art(o.x.art)}</i><span>${esc(L(o.x))}</span></button>`).join('')) : '');
}

/* ---------------- Filters ---------------- */
const FILTER_STEPS = { rating: ['4', '4.5', '4.8'], dist: ['1', '2', '3', '5'], time: ['30', '45', '60'], prep: ['10', '15', '20', '30'] };
const stepText = (key, x) => key === 'rating' ? `★ ${isEnglish() ? x : x.replace('.', ',')}+` : t('filter.upTo', { n: key === 'dist' ? `${x} km` : `${x} min` });
const priceText = x => x === '1' ? t('filter.upTo', { n: km(PRICE_STEPS[0]) }) : x === '2' ? `${km(PRICE_STEPS[0])} – ${km(PRICE_STEPS[1])}` : t('filter.over', { n: km(PRICE_STEPS[1]) });
const serviceText = s => t(s === 'menu' ? 'mix.menu' : s === 'reservations' ? 'book.filter' : s === 'tables' ? 'type.dinein' : 'type.' + s);
/** One button that switches a filter on and off. `at` keeps the ids of the page and of the window apart. */
function filterChip(at, key, id, label, ic = '', off = false) {
  const b = Browse, on = Array.isArray(b[key]) ? b[key].includes(id) : typeof b[key] === 'boolean' ? b[key] : b[key] === id;
  return `<button type="button" class="chip ${on ? 'active' : ''}" id="${at}-${key}-${String(id).replace('.', '')}" aria-pressed="${on}" data-act="filterSet" data-key="${key}" data-id="${id}" ${off ? 'disabled' : ''}>${ic ? icon(ic) : ''}${label}</button>`;
}
/** Filters next to the button: the most used ones, then everything chosen in the window. */
function filterBar() {
  const b = Browse, has = Filters.has, n = Filters.count(b), cut = list => list.filter(Boolean).join('');
  return `<div class="filters" data-keep-scroll="filters"><button type="button" class="chip filter-open ${n ? 'active' : ''}" id="filters-open" data-act="filtersOpen">${icon('filter')}${t('filter.title')}${n ? ` (${n})` : ''}</button>
    <select id="home-sort" aria-label="${t('home.sort')}" data-change="browse" data-key="sort">${UI.options(['top', 'rating', 'fast', 'fee', ...(Town.id() ? ['near'] : [])].map(s => [s, t('sort.' + s)]), b.sort)}</select>
    ${cut([has('open') && filterChip('fq', 'open', 1, t('filter.open'), 'clock'), ...ORDER_WAYS.map(s => filterChip('fq', 'services', s, serviceText(s), SERVICE_ICON[s])), has('free') && filterChip('fq', 'free', 1, t('filter.free'), 'bike'), has('promo') && filterChip('fq', 'promo', 1, t('filter.promo'), 'percent'),
      ...['rating', 'dist', 'time', 'prep'].map(k => b[k] && filterChip('fq', k, b[k], k === 'rating' || k === 'dist' ? stepText(k, b[k]) : `${t('filter.' + k)} ${stepText(k, b[k])}`, 'x')), ...b.price.map(x => filterChip('fq', 'price', x, priceText(x), 'x')), ...b.cuisines.map(x => filterChip('fq', 'cuisines', x, esc(L(byId(state.cuisines, x))), 'x')), b.halal && filterChip('fq', 'halal', 1, t('filter.halal'), 'x'), ...b.diets.map(x => filterChip('fq', 'diets', x, t('filter.' + x), 'x'))])}</div>`;
}
function filterWindow() {
  const b = Browse, has = Filters.has, n = findVenues().length, box = (label, chips, hint = '') => `<fieldset class="stack tight"><legend class="label">${label}</legend>${hint ? `<p class="sm muted">${hint}</p>` : ''}<div class="chips">${chips}</div></fieldset>`;
  const steps = (id, key, off = false) => has(id) ? box(t('filter.' + key), FILTER_STEPS[key].map(x => filterChip('fw', key, x, stepText(key, x), '', off)).join(''), off ? t('filter.needAddress') : '') : '', cuisines = has('cuisine') ? Filters.offered('cuisines', b) : [];
  const quick = [has('open') && filterChip('fw', 'open', 1, t('filter.open'), 'clock'), has('free') && filterChip('fw', 'free', 1, t('filter.free'), 'bike'), has('promo') && filterChip('fw', 'promo', 1, t('filter.promo'), 'percent')].filter(Boolean).join('');
  const diet = [has('halal') && filterChip('fw', 'halal', 1, t('filter.halal')), ...DIETS.map(d => has(d) && filterChip('fw', 'diets', d, t('filter.' + d)))].filter(Boolean).join('');
  return `${quick ? box(t('filter.quick'), quick) : ''}${box(t('filter.services'), ORDER_WAYS.map(s => filterChip('fw', 'services', s, serviceText(s), SERVICE_ICON[s])).join(''), t('filter.servicesHint'))}${steps('rating', 'rating')}${steps('distance', 'dist', !Town.id())}
    ${has('price') ? box(t('filter.price'), ['1', '2', '3'].map(x => filterChip('fw', 'price', x, priceText(x))).join(''), t('filter.priceHint')) : ''}${steps('delivery', 'time')}${steps('prep', 'prep')}
    ${cuisines.length ? box(t('cat.cuisines'), cuisines.map(o => filterChip('fw', 'cuisines', o.x.id, esc(L(o.x)))).join('')) : ''}${diet ? box(t('filter.diet'), diet, t('filter.dietHint')) : ''}
    <div class="modal-foot">${UI.btn(t('home.clear'), 'browseClear', { cls: 'light' })}${UI.btn(n ? t('filter.show', { n: plural(n, 'venues') }) : t('home.noneTitle'), 'filtersDone')}</div>`;
}
const filtersDrawn = () => { const box = $('#modal').open && $('#modal [data-filters]'); if (!box) return; const id = document.activeElement?.id; box.innerHTML = filterWindow(); if (id) document.getElementById(id)?.focus({ preventScroll: true }); };
Actions.filtersOpen = () => UI.modal(t('filter.title'), `<div class="stack filter-window" data-filters>${filterWindow()}</div>`);
Actions.filtersDone = () => { UI.closeModal(); $('#venues')?.scrollIntoView({ behavior: 'smooth' }); };
Actions.filterSet = d => {
  const b = Browse, now = b[d.key];
  b[d.key] = Array.isArray(now) ? now.includes(d.id) ? now.filter(x => x !== d.id) : [...now, d.id] : typeof now === 'boolean' ? !now : now === d.id ? '' : d.id;
  render(); filtersDrawn();
};
Actions.slide = d => { const el = $('#slides-' + d.id); el.scrollBy({ left: Number(d.to) * el.clientWidth * .8, behavior: 'smooth' }); };

Pages.customer.home = () => {
  const b = Browse, town = Town.id(), shown = Town.shown(), ads = Town.ads(), filtering = Filters.any(b), found = findVenues(), name = id => esc(byId(state.cities, id)?.name);
  const banners = filtering ? '' : Banners.html(ads), rows = filtering ? '' : Marketing.order(ads).map(k => adRow(k, ads)).join('');
  const live = Customers.mine().filter(Orders.isLive).at(-1);
  return `<div class="page">
    ${live ? `<a class="notice green row between" style="margin-bottom:16px" href="#customer/order/${live.id}"><span><strong>${t('home.live', { n: Venues.get(live.venueId).name })}</strong> ${t('track.now.' + trackKey(live))}</span><span class="link">${t('home.track')}</span></a>` : ''}
    <section class="hero"><h1>${t('home.title')}</h1><p>${t('home.sub')}</p>
      <form class="search" data-form="search" role="search"><label>${icon('search')}<span class="sr-only">${t('home.search')}</span><input id="home-q" name="q" data-input="homeSearch" value="${esc(b.q)}" placeholder="${t('home.search')}" autocomplete="off"></label>
        ${town ? `<button type="button" class="town-btn" data-act="townOpen" aria-label="${t('town.change')}">${icon('pin')}<span><strong>${esc(Town.name())}</strong><small>${esc(Customers.me().address)}</small></span></button>` : `<label>${icon('pin')}<span class="sr-only">${t('common.city')}</span><select id="home-city" data-change="browse" data-key="city">${UI.options([['', t('home.allCities')], ...Town.list().map(c => [c.id, c.name])], b.city)}</select></label>`}${UI.submit(t('home.find'))}</form>
      <button class="scan-link" data-act="scanOpen">${icon('qr')}${t('scan.open')}</button><div class="hero-art">${art('mixed')}</div></section>
    ${!town && !Customers.isGuest() ? `<div class="notice row between wrap town-note"><span>${t('town.needAddress')}</span>${UI.btn(t('addr.add'), 'addressOpen', { ic: 'plus', cls: 'light small' })}</div>` : ''}
    ${catRows()}
    ${filterBar()}
    ${town ? '' : `<div class="town-lead"><div class="filters" data-keep-scroll="towns" role="group" aria-label="${t('town.yours')}">${[{ id: '', name: t('home.allCities') }, ...Town.list()].map(c => `<button type="button" class="chip ${b.city === c.id ? 'active' : ''}" aria-pressed="${b.city === c.id}" data-act="townShow" data-id="${c.id}">${c.id ? icon('pin') : ''}${esc(c.name)}</button>`).join('')}</div>${!shown && ads && (banners || rows) ? `<p><strong>${t('town.lead', { n: name(ads) })}</strong> <span class="muted">${t('town.leadText')}</span></p>` : ''}</div>`}
    ${banners ? `<div class="banners" data-keep-scroll="banners">${banners}</div>` : ''}
    ${rows}
    ${!filtering && !shown ? townGroups(found, ads) : `<section class="section" id="venues"><div class="section-head"><h2>${filtering ? esc([...b.foods.map(x => byId(state.foods, x)), ...b.types.map(x => byId(state.types, x))].filter(Boolean).map(x => L(x)).join(', ') || t('home.results')) + ' · ' + plural(found.length, 'venues') : t('town.venues', { n: name(shown) })}</h2>${filtering ? `<button class="link" data-act="browseClear">${t('home.clear')}</button>` : ''}</div>
      ${found.length ? `<div class="venue-grid">${found.map(x => venueCard(x.v, x.dishes)).join('')}</div>` : filtering ? UI.empty(t('home.noneTitle'), t(town ? 'town.none' : 'home.noneText'), UI.btn(t('home.clear'), 'browseClear', { cls: 'light' })) : UI.empty(t('town.emptyTitle', { n: name(shown) }), t('town.emptyText'), town ? '' : UI.btn(t('home.allCities'), 'townShow', { id: '', cls: 'light' }))}</section>`}</div>`;
};
/** All venues, town by town and the starting town first, so a visitor without a town is not lost in one long list. */
function townGroups(found, first) {
  const MAX = 6, groups = Town.list().map(c => ({ c, list: found.filter(x => x.v.city === c.id) })).filter(g => g.list.length).sort((a, b) => Number(b.c.id === first) - Number(a.c.id === first));
  return `<div id="venues">${groups.map(({ c, list }) => `<section class="section"><div class="section-head"><h2>${t('town.venues', { n: esc(c.name) })}</h2><button type="button" class="link" data-act="townShow" data-id="${c.id}" data-list="1">${list.length > MAX ? t('town.allOf', { n: list.length }) : t('town.only')}</button></div><div class="venue-grid">${list.slice(0, MAX).map(x => venueCard(x.v)).join('')}</div></section>`).join('')}</div>`;
}
Actions.townShow = d => { Browse.city = d.id; Store.save(); render(); if (d.list) $('#venues')?.scrollIntoView(); };

/* The town follows the chosen address. Another address, or a new one, changes everything on the page. */
Actions.townOpen = () => { const me = Customers.me(); UI.modal(t('town.title'), `<p class="sm muted">${t('town.text')}</p><div class="stack tight town-list">${me.addresses.map(a => `<button type="button" class="account-row ${a.id === me.addressId ? 'on' : ''}" ${a.id === me.addressId ? 'aria-current="true"' : ''} data-act="townPick" data-id="${a.id}">${icon(ADDRESS_ICON[a.kind])}<span>${addressText(a)}</span>${UI.pill(esc(byId(state.cities, a.city)?.name), a.id === me.addressId ? 'green' : '')}</button>`).join('')}</div><div class="modal-foot">${UI.btn(t('common.back'), 'close', { cls: 'light' })}${UI.btn(t('addr.add'), 'addressOpen', { ic: 'plus' })}</div>`); };
Actions.townPick = d => { const was = Town.id(); Addresses.use(Customers.me(), d.id); checkout = null; Store.save(); UI.closeModal(); render(); UI.toast(Town.id() === was ? t('addr.saved') : t('town.showing', { n: Town.name() })); };

/** Counts every paid place once per visit, so the venue and Admin see how many people saw it. */
const adSeen = new Set();
Mounted['customer/home'] = () => { $$('.food-nav').forEach(nav => { nav.classList.remove('fits'); nav.classList.toggle('fits', nav.firstElementChild.scrollWidth <= nav.clientWidth); }); const fresh = $$('[data-via]').filter(el => !adSeen.has(el.dataset.via + el.dataset.id)); for (const el of fresh) { adSeen.add(el.dataset.via + el.dataset.id); Track.add(Venues.get(el.dataset.id), 'v' + AD_KEY[el.dataset.via]); } if (fresh.length) Store.save(); };

Inputs.homeSearch = el => { Browse.q = el.value; render(); };
Forms.search = d => { Browse.q = d.q; render(); $('.section')?.scrollIntoView({ behavior: 'smooth' }); };
Changes.browse = el => { Browse[el.dataset.key] = el.value; if (el.dataset.key === 'city') Store.save(); render(); };
Actions.browseClear = () => { Object.assign(Browse, FILTER_EMPTY()); render(); filtersDrawn(); };
Actions.favorite = d => {
  const me = Customers.me(), on = me.favorites.includes(d.id);
  me.favorites = on ? me.favorites.filter(x => x !== d.id) : [...me.favorites, d.id];
  Store.save(); render(); UI.toast(t(on ? 'fav.removed' : Customers.isGuest() ? 'fav.added' : 'fav.addedAlert'));
};

/* ---------------- Venue page ---------------- */
/** How this guest orders from a venue right now: at a table after scanning the code, otherwise online. */
const orderingAs = v => menuView(v) ? 'dinein' : selectedService(v);
let venueQuery = '', venueSeen = ''; // dish search, cleared when another venue opens
/** False for a venue that uses Klopa only as a digital menu. */
const takesOrders = v => !menuView(v);
const dishCard = (v, i) => `<button class="menu-item" data-act="openDish" data-venue="${v.id}" data-id="${i.id}" ${onMenu(v, i) ? '' : 'disabled'}>${UI.thumb(i)}<span class="grow"><h3>${esc(L(i))}</h3>${i.labels.length || i.highlight ? `<span class="labels">${labelPills(i)}</span>` : ''}<p>${esc(L(i, 'desc'))}</p><span class="price num">${hasPriceOptions(v, i) ? t('common.from') + ' ' : ''}${priceTag(i, orderingAs(v))}</span>${i.available ? '' : ' ' + UI.pill(t('venue.soldOut'), 'red')}</span>${i.available && takesOrders(v) ? '<span class="plus" aria-hidden="true">+</span>' : ''}</button>`;
const pickCard = (v, i) => `<button class="pick" data-act="openDish" data-venue="${v.id}" data-id="${i.id}"><span class="pick-art" style="background:${esc(v.cover)}">${i.photo ? `<img src="${esc(i.photo)}" alt="">` : art(i.art)}</span><strong>${esc(L(i))}</strong><span class="labels">${labelPills(i)}</span><span class="price num">${priceTag(i, orderingAs(v))}</span></button>`;

/** Free delivery, public codes and the venue's own message. Offers that work only in the venue are shown online too, to bring people in. */
function offerStrip(v, table) {
  const ride = deliveryFor(v).zone, free = table ? null : ride ? ride.free : Venues.freeFrom(v), codes = Promos.shown(v, table ? 'dinein' : ''), notice = Modules.on(v, 'promotions') && worksFor(v.noticeIn, orderingAs(v)) ? L(v, 'notice') : '';
  if (!free && !codes.length && !notice) return '';
  return `<section class="offer-strip" aria-label="${t('offer.title')}">${notice ? `<div class="offer note">${icon('megaphone')}<span>${esc(notice)}</span></div>` : ''}${free ? `<div class="offer ride">${icon('bike')}<span><strong>${t('free.title')}</strong><small>${t('free.over', { n: km(free) })}</small></span></div>` : ''}${codes.map(p => !table && p.where === 'venue' ? `<div class="offer inside">${icon('table')}<span><strong>${t('place.only')}: ${Promos.text(p)}, <code>${esc(p.code)}</code></strong><small>${[Promos.rules(p), t('place.come')].filter(Boolean).join('. ')}</small></span></div>` : `<button class="offer code" data-act="useCode" data-venue="${v.id}" data-code="${esc(p.code)}">${icon('percent')}<span><strong>${Promos.text(p)}: <code>${esc(p.code)}</code></strong><small>${Promos.rules(p)}</small></span></button>`).join('')}</section>`;
}
Actions.useCode = d => {
  const v = Venues.get(d.venue); if (!Cart.count()) { Cart.start(v); } else if (state.cart.venueId !== v.id) { UI.toast(t('code.otherCart', { n: Cart.venue.name })); return; }
  state.cart.code = d.code; Store.save(); render(); UI.toast(t('code.saved', { n: d.code }));
};

Pages.customer.venue = id => {
  const v = Venues.get(id);
  if (!v || v.setupNeeded || v.status !== 'active') return `<div class="page narrow">${UI.empty(t('venue.goneTitle'), t('venue.goneText'), `<a class="btn" href="#customer/home">${t('venue.backHome')}</a>`)}</div>`;
  if (venueSeen !== id) { venueSeen = id; venueQuery = ''; Track.add(v, 'n'); if (Tables.session(v.id)) Track.add(v, 'q'); if (!Langs.of(v).includes(state.menuLang)) state.menuLang = ''; Store.save(); }
  const hasMenu = venueHasMenu(v);
  const readOnly = menuView(v);
  const paused = v.paused?.includes(selectedService(v));
  const q = fold(venueQuery.trim()), hit = i => !q || fold([i.name, i.nameEn, i.desc, i.descEn, L(i)].join(' ')).includes(q), picks = q ? [] : v.items.filter(i => i.recommended && i.available && !i.daily), daily = q ? [] : Daily.today(v), ride = deliveryFor(v), zones = Venues.zones(v);
  const fav = Customers.me().favorites.includes(v.id), open = Venues.isOpen(v), today = new Date().getDay(), reviews = state.reviews.filter(r => r.venueId === v.id).sort((a, b) => b.at - a.at);
  const sections = v.categories.map(c => ({ c, items: v.items.filter(i => i.cat === c.id && (!i.daily || q && onMenu(v, i)) && hit(i)) })).filter(s => s.items.length), h = Venues.hoursOn(v, Date.now());
  const inCart = !readOnly && state.cart.venueId === v.id && Cart.count(), table = !readOnly && Tables.session(v.id);
  return `<div class="page ${table ? 'at-table' : ''}">${v.listed === false ? '' : `<a class="back" href="#customer/home">${icon('back')}${t('venue.backHome')}</a>`}${table ? tableBar(v, table) : ''}
    ${!table && !readOnly && !Town.has(v) ? `<p class="notice amber town-note">${t('town.other', { a: esc(Venues.cityName(v)), b: esc(Town.name()) })}</p>` : ''}
    <div class="venue-hero">${UI.cover(v)}</div>
    <div class="venue-top"><div class="row between"><span>${UI.venueLogo(v)}</span><div class="row" style="align-self:end">${UI.iconBtn('link', t('venue.share'), 'shareVenue', { id: v.id })}${v.listed === false ? '' : UI.iconBtn('heart', t(fav ? 'fav.remove' : 'fav.add', { n: v.name }), 'favorite', { id: v.id, cls: fav ? 'on' : '', fill: fav })}</div></div>
      <div class="stack tight"><div class="row wrap"><h1>${esc(v.name)}</h1>${UI.openPill(v)}${Venues.isFeatured(v) ? UI.pill('★ ' + t('venue.featured'), 'amber') : ''}</div><p>${esc(L(v, 'desc'))}</p>
        <div class="meta"><span>${UI.stars(Venues.rating(v))}</span><span>${icon('pin')}${esc(v.address)}, ${esc(Venues.cityName(v))}</span><span>${icon('phone')}${esc(v.phone)}</span><span>${icon('clock')}${h ? `${t('day.today')} ${h.open}–${h.close}` : t('venue.closedToday')}</span></div>
        ${table || readOnly ? '' : `<div class="meta">${!Venues.delivers(v) ? '' : ride.zone ? `<span>${icon('bike')}${t('zone.yours', { n: ride.zone.n })}: ${km(ride.zone.fee)}, ${t('venue.min', { n: km(ride.zone.min) })}</span>` : ride.out ? `<span>${icon('bike')}${t('zone.notHere')}</span>` : `<span>${icon('bike')}${t('venue.from', { n: km(Venues.lowestFee(v)) })}, ${t('venue.min', { n: km(Venues.lowestMin(v)) })}</span>`}${v.pickup ? `<span>${icon('bag')}${t('venue.pickupYes')}</span>` : ''}${v.dineIn ? `<span>${icon('table')}${t('venue.tableOrder')}</span>` : ''}<span>${icon('cash')}${t('venue.cashOnly')}</span></div>`}</div>
      ${readOnly || open && !paused ? '' : `<p class="notice amber">${paused ? t('type.' + selectedService(v)) + ' · ' + t('mix.paused') : t(v.accepting ? 'venue.closedNotice' : 'venue.pausedNotice')}</p>`}</div>
    ${table ? '' : profileNav(v) + bookingBox(v)}${hasMenu ? langPick(v) : ''}${venueActions(v)}${readOnly ? '' : offerStrip(v, table)}${!readOnly && !table && Loyalty.isOn(v) ? stampCard(v) : ''}
    <div class="${readOnly ? 'mix-catalog' : 'venue-layout'}"><div>
      ${hasMenu ? `<div id="profile-menu" tabindex="-1" class="profile-menu">
      ${v.items.length ? `<label class="dish-search">${icon('search')}<span class="sr-only">${t('dish.search')}</span><input id="venue-q" type="search" data-input="venueSearch" value="${esc(venueQuery)}" placeholder="${t('dish.search')}" autocomplete="off"></label>` : ''}
      ${daily.length ? `<section class="panel daily-box"><div class="panel-head"><div><h2>${t('daily.title')}</h2><p>${dayName(today)}</p></div><a class="link" href="#customer/daily/${v.id}">${t('daily.open')}</a></div><div class="menu-list">${daily.map(i => dishCard(v, i)).join('')}</div></section>` : ''}
      ${picks.length ? `<section class="picks-box"><h2>${t('dish.picks')}</h2><div class="picks" data-keep-scroll="picks">${picks.map(i => pickCard(v, i)).join('')}</div></section>` : ''}
      ${!sections.length && q ? UI.empty(t('dish.noneTitle'), t('dish.noneText', { n: esc(venueQuery) }), UI.btn(t('home.clear'), 'venueSearchClear', { cls: 'light' })) : sections.length ? `<nav class="cat-nav" data-keep-scroll="cats" aria-label="${t('venue.menu')}">${sections.map((s, i) => `<button class="chip ${i ? '' : 'active'}" data-act="toCategory" data-id="${s.c.id}">${esc(L(s.c))}</button>`).join('')}</nav>` : UI.empty(t('venue.noMenuTitle'), t('venue.noMenuText'))}
      ${sections.map(s => `<section class="menu-section" id="cat-${s.c.id}" data-cat="${s.c.id}"><h2>${esc(L(s.c))}</h2><div class="menu-list">${s.items.map(i => dishCard(v, i)).join('')}</div></section>`).join('')}${table && Loyalty.shows(v, 'dinein') ? stampCard(v) : ''}
      </div>` : ''}
      <div class="grid-2"><section class="panel" id="profile-hours" tabindex="-1"><h2 style="margin-bottom:12px">${t('venue.hours')}</h2><ul class="hours-list">${[1, 2, 3, 4, 5, 6, 0].map(d => `<li class="${d === today ? 'today' : ''}"><span>${dayName(d)}</span><span class="num">${v.hours[d] ? `${v.hours[d].open}–${v.hours[d].close}` : t('venue.closed')}</span></li>`).join('')}</ul></section>
        ${!readOnly && Venues.delivers(v) ? `<section class="panel"><h2 style="margin-bottom:12px">${t('venue.zones')}</h2>${v.liveDelivery ? UI.btn(t('geo.view'),'geoView',{id:v.id,cls:'light',ic:'map'}) : `<div class="map-box">${CityMap.svg(v.city, { venue: v, pin: Addresses.current(Customers.me(), v.city)?.pos || null, bad: ride.out, label: t('map.zonesOf', { n: v.name }) })}</div>`}${zoneTable(v, zones, ride.zone)}</section>` : ''}</div>
      <section class="panel" id="profile-reviews" tabindex="-1"><div class="panel-head"><h2>${t('venue.reviews')}</h2><span>${UI.stars(Venues.rating(v))}</span></div>${googleOn(v) ? `<p style="margin-bottom:10px"><a class="link" href="#customer/rate/${v.id}">${t('rate.link')}</a></p>` : ''}${reviews.slice(0, 6).map(r => `<div class="review"><div class="row between"><strong>${esc(shortName(r.name))}</strong><small>${fmtDay(r.at)}</small></div>${UI.starRow(r.stars)}<p>${esc(r.text)}</p>${r.reply ? `<p class="reply"><strong>${esc(v.name)}:</strong> ${esc(r.reply)}</p>` : ''}</div>`).join('') || `<p class="muted sm">${t('venue.noReviews')}</p>`}</section>
    </div>${readOnly ? '' : `<aside class="venue-side"><div>${inCart ? cartReceipt() + `<a class="btn block" style="margin-top:14px" href="#customer/cart">${t('cart.open')}</a>` : `<div class="empty">${art('wrap')}${takesOrders(v) ? `<h3>${t('cart.emptyTitle')}</h3><p class="sm">${t('cart.emptyHere')}</p>` : `<p class="sm">${t('book.menuOnly')}</p>`}</div>`}</div></aside>`}</div></div>
    ${inCart ? `<a class="btn cart-bar" href="#customer/cart"><span>${t('nav.cart')} (${Cart.count()})</span><span class="num">${km(Cart.totals().subtotal)}</span></a>` : ''}`;
};
const shortName = n => { const [a, b] = String(n).split(' '); return b ? `${a} ${b[0]}.` : a; };
const hasPriceOptions = (v, i) => i.groups.some(g => { const x = byId(v.optionGroups, g); return x?.type === 'single' && x.choices.some(c => c.price > 0); });

/** Highlights the menu category currently on screen. */
Mounted['customer/venue'] = () => {
  const nav = $('.cat-nav'); if (!nav) return;
  Mounted.spy?.disconnect();
  Mounted.spy = new IntersectionObserver(entries => {
    const hit = entries.find(e => e.isIntersecting); if (!hit) return;
    $$('.chip', nav).forEach(b => { const on = b.dataset.id === hit.target.dataset.cat; b.classList.toggle('active', on); if (on) nav.scrollTo({ left: b.offsetLeft - 40, behavior: 'smooth' }); });
  }, { rootMargin: '-90px 0px -70% 0px' });
  $$('.menu-section').forEach(s => Mounted.spy.observe(s));
};
/** Price, minimum and time of each zone; the customer's own zone is marked. */
const zoneTable = (v, zones, mine) => `<table class="zone-table"><thead><tr><th>${t('zone.one')}</th><th class="right">${t('zone.fee')}</th><th class="right">${t('zone.min')}</th><th class="right">${t('zone.time')}</th></tr></thead><tbody>${zones.map(z => `<tr class="${mine?.n === z.n ? 'mine' : ''}"><td><i class="zone-key z${z.n}"${v.liveDelivery ? ` style="background:${GeoDelivery.colors[z.n]};color:white"` : ''}>${z.n}</i>${mine?.n === z.n ? t('zone.you') : ''}</td><td class="right num">${km(z.fee)}${z.free ? `<small>${t('free.short', { n: km(z.free) })}</small>` : ''}</td><td class="right num">${km(z.min)}</td><td class="right num">~${v.prep + z.mins} min</td></tr>`).join('')}</tbody></table>`;
Inputs.venueSearch = el => { venueQuery = el.value; render(); };
Actions.venueSearchClear = () => { venueQuery = ''; render(); };
Actions.toCategory = d => $('#cat-' + CSS.escape(d.id))?.scrollIntoView({ behavior: 'smooth' });
Actions.shareVenue = async d => {
  const url = location.href.split(/[?#]/)[0] + '?venue=' + d.id;
  try { await navigator.clipboard.writeText(url); UI.toast(t('venue.copied')); } catch { UI.modal(t('venue.share'), `<p class="sm" style="overflow-wrap:anywhere">${esc(url)}</p>`); }
};

/* ---------------- Dish modal ---------------- */
/** `data-line` opens a dish that is already in the cart, `data-for="entry"` adds to an order that staff enter. */
Actions.openDish = d => {
  const staff = d.for === 'entry', v = Venues.get(d.venue), line = d.line != null ? (staff ? Entry : state.cart).lines[d.line] : null, i = byId(v?.items || [], line?.itemId || d.id); if (!onMenu(v, i)) return;
  const base = Sale.price(i, staff ? Entry.type : orderingAs(v));
  if (!staff && menuView(v)) {
    const options = i.groups.map(id => byId(v.optionGroups,id)).filter(Boolean);
    return UI.modal(esc(L(i)), `<div class="stack"><strong class="price">${km(base)}</strong><p>${esc(L(i,'desc'))}</p>
      ${i.parts.length ? `<p>${i.parts.map(x=>esc(L(x))).join(', ')}</p>` : ''}
      ${i.allergens.length ? `<p class="notice">${t('dish.allergens')}: ${i.allergens.map(a=>ALLERGENS[a][isEnglish()?1:0]).join(', ')}</p>` : ''}
      ${options.map(g=>`<section><h3>${esc(L(g))}</h3>${g.choices.map(c=>`<div class="row between"><span>${esc(L(c))}</span><b>${km(g.type==='single' ? base+c.price : c.price)}</b></div>`).join('')}</section>`).join('')}</div>`);
  }
  const groups = i.groups.map(g => byId(v.optionGroups, g)).filter(Boolean), qty = line?.qty || 1, chosen = (g, c, n) => line ? line.choices[g.id]?.includes(c.id) : g.type === 'single' && !n;
  UI.modal(esc(L(i)), `<form data-form="addToCart" data-venue="${v.id}" data-id="${i.id}" data-for="${staff ? 'entry' : ''}" data-base="${base}" data-line="${line ? d.line : ''}">${staff ? '' : `<div class="item-art" style="background:${esc(v.cover)}">${i.photo ? `<img src="${esc(i.photo)}" alt="">` : art(i.art)}</div>`}${i.labels.length || i.highlight ? `<div class="labels">${labelPills(i)}</div>` : ''}<p>${esc(L(i, 'desc'))}</p>
    ${i.allergens.length ? `<p class="sm muted">${t('dish.allergens')}: ${i.allergens.map(a => ALLERGENS[a][isEnglish() ? 1 : 0].toLowerCase()).join(', ')}</p>` : ''}
    ${groups.map(g => `<fieldset class="option-group"><legend>${esc(L(g))} ${UI.pill(t(g.type === 'single' ? 'dish.required' : 'dish.optional'))}</legend>${g.choices.map((c, n) => `<label class="option"><input type="${g.type === 'single' ? 'radio' : 'checkbox'}" name="g:${g.id}" value="${c.id}" data-price="${c.price}" data-change="dishPrice" ${chosen(g, c, n) ? 'checked' : ''}><span class="grow">${esc(L(c))}</span>${c.price ? `<span class="num muted">+${km(c.price)}</span>` : ''}</label>`).join('')}</fieldset>`).join('')}
    ${i.parts.length ? `<fieldset class="option-group"><legend>${t('dish.leaveOut')} ${UI.pill(t('dish.optional'))}</legend><div class="leave-out">${i.parts.map(p => `<label class="chip"><input type="checkbox" name="without" value="${p.id}" ${line?.without?.includes(p.id) ? 'checked' : ''}>${t('dish.no')} ${esc(L(p))}</label>`).join('')}</div></fieldset>` : ''}
    ${UI.area(t('dish.note'), 'note', line?.note || '', { attrs: `maxlength="140" placeholder="${t('dish.notePh')}"` })}<input type="hidden" name="qty" value="${qty}">
    ${!staff && !Modules.takesOrders(v) ? `<p class="notice">${t('book.menuOnly')}</p></form>` : `<div class="buy-bar"><div class="stepper big"><button type="button" data-act="dishQty" data-step="-1" aria-label="${t('common.less')}">−</button><b id="dish-qty">${qty}</b><button type="button" data-act="dishQty" data-step="1" aria-label="${t('common.more')}">+</button></div><button class="btn grow" type="submit">${t(line ? 'common.save' : 'dish.add')} <span id="dish-price" class="num">${km(base)}</span></button></div></form>`}`);
  if ($('#dish-price')) Changes.dishPrice();
};
Changes.dishPrice = () => {
  if (!$('#dish-price')) return;
  const form = $('form[data-form=addToCart]');
  const extra = $$('input[data-price]:checked', form).reduce((s, x) => s + Number(x.dataset.price), 0);
  $('#dish-price').textContent = km((Number(form.dataset.base) + extra) * Number(form.qty.value));
};
Actions.dishQty = d => { const form = $('form[data-form=addToCart]'); form.qty.value = Math.min(20, Math.max(1, Number(form.qty.value) + Number(d.step))); $('#dish-qty').textContent = form.qty.value; Changes.dishPrice(); };

let pendingAdd = null; // dish waiting for the "replace cart?" answer
Forms.addToCart = (d, form) => {
  const v = Venues.get(form.dataset.venue), item = byId(v.items, form.dataset.id), choices = {};
  if (!onMenu(v, item)) { UI.closeModal(); render(); UI.toast(t('cart.dropped')); return; }
  $$('input[name^="g:"]:checked', form).forEach(x => { (choices[x.name.slice(2)] ||= []).push(x.value); });
  const line = { itemId: item.id, qty: Number(d.qty), choices, without: new FormData(form).getAll('without'), note: d.note.trim() }, lines = form.dataset.for === 'entry' ? Entry.lines : state.cart.lines, at = form.dataset.line;
  if (at !== '' || form.dataset.for === 'entry') { // change a line, or add to an order that staff enter
    if (at !== '') lines.splice(Number(at), 1); Cart.put(lines, line, at === '' ? lines.length : Number(at)); Store.save(); UI.closeModal(); render(); UI.toast(t(at !== '' ? 'common.saved' : 'entry.added')); return;
  }
  pendingAdd = { venueId: v.id, line };
  if (Cart.count() && state.cart.venueId !== v.id) UI.confirm(t('cart.switchTitle'), t('cart.switchText', { a: esc(Cart.venue?.name), b: esc(v.name) }), t('cart.switchYes'), 'confirmAdd');
  else Actions.confirmAdd();
};
Actions.confirmAdd = () => {
  const p = pendingAdd, v = Venues.get(p.venueId);
  Cart.add(v, p.line); pendingAdd = null;
  Store.save(); UI.closeModal(); render(); UI.toast(t('cart.added'));
};
