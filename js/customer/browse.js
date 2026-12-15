'use strict';
/* Customer: page frame, home with search and filters, venue page, dish modal. */

const Browse = { q: '', city: '', type: '', cuisine: '', open: false, service: '', rating: '', sort: 'top' };

/* ---------------- Page frame ---------------- */
function customerLayout(body) {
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
  const b = Browse, q = fold(b.q.trim());
  const found = Venues.active().map(v => ({ v, dishes: q ? v.items.filter(i => onMenu(v, i) && fold(i.name + ' ' + i.nameEn).includes(q)) : [] })).filter(({ v, dishes }) =>
    (!b.city || v.city === b.city) && (!b.type || v.type === b.type) && (!b.cuisine || v.cuisines.includes(b.cuisine)) && (!b.open || Venues.isOpen(v)) &&
    (!b.service || Modules.on(v, b.service)) && (!b.rating || Venues.rating(v).avg >= Number(b.rating)) &&
    (!q || dishes.length || fold([v.name, Venues.typeName(v), Venues.cityName(v), ...v.cuisines.map(c => L(byId(state.cuisines, c)))].join(' ')).includes(q)));
  const by = { top: x => Number(Venues.isFeatured(x.v)) * 10 + Venues.rating(x.v).avg, rating: x => Venues.rating(x.v).avg, fast: x => -x.v.prep, fee: x => -(Venues.lowestFee(x.v) ?? 99) }[b.sort];
  return found.sort((x, y) => Number(Venues.isOpen(y.v)) - Number(Venues.isOpen(x.v)) || by(y) - by(x));
}

/** Delivery as this customer sees it: their own zone when the home address is known, otherwise unknown. */
function deliveryFor(v) { const known = Addresses.current(Customers.me(), v.city), zone = known && Venues.delivers(v) ? Venues.zoneAt(v, known.pos) : null; return { zone, out: Boolean(known && !zone && Venues.delivers(v)) }; }

function venueCard(v, dishes = []) {
  const fav = Customers.me().favorites.includes(v.id), open = Venues.isOpen(v), fee = Venues.lowestFee(v), ride = deliveryFor(v), paid = kind => Marketing.on(v, kind) || Venues.isFeatured(v), free = paid('delivery') && Venues.freeFrom(v), deal = paid('deals') && Promos.shown(v, 'delivery')[0], inside = paid('deals') && Promos.shown(v).find(p => p.where === 'venue'); // in lists an offer is shown only when the venue pays for it
  return `<article class="venue-card ${open ? '' : 'closed'}">${UI.cover(v)}<div class="badges">${Venues.isFeatured(v) ? UI.pill('★ ' + t('venue.featured'), 'amber') : ''}${open ? '' : UI.pill(t('venue.closed'), 'red')}</div>
    ${UI.iconBtn('heart', t(fav ? 'fav.remove' : 'fav.add', { n: v.name }), 'favorite', { id: v.id, cls: fav ? 'on' : '', fill: fav })}
    <div class="body"><div class="row">${UI.venueLogo(v, 'sm')}<div class="grow"><h3><a href="#customer/venue/${v.id}">${esc(v.name)}</a></h3><small>${esc(Venues.typeName(v))}, ${esc(Venues.cityName(v))}</small></div><span class="sm">${UI.stars(Venues.rating(v))}</span></div>
    <div class="meta"><span>${icon('clock')}${v.prep}–${v.prep + 15} min</span>${fee != null ? ride.out ? `<span>${icon('bike')}${t('zone.notHere')}</span>` : `<span>${icon('bike')}${ride.zone ? km(ride.zone.fee) : t('venue.from', { n: km(fee) })}</span><span>${t('venue.min', { n: km(ride.zone?.min ?? Venues.lowestMin(v)) })}</span>` : `<span>${icon(v.pickup ? 'bag' : 'table')}${t(v.pickup ? 'venue.pickupOnly' : 'venue.tableOnly')}</span>`}${v.dineIn ? `<span>${icon('table')}${t('venue.tableOrder')}</span>` : ''}${Loyalty.isOn(v) ? `<span class="gift">${icon('gift')}${t('venue.loyalty')}</span>` : ''}</div>${free || deal || inside ? `<div class="offers">${free ? `<span>${icon('bike')}${t('free.from', { n: km(free) })}</span>` : ''}${deal ? `<span>${icon('percent')}${Promos.text(deal)}</span>` : ''}${inside ? `<span class="in-venue">${icon('table')}${t('place.venue')}: ${Promos.text(inside)}</span>` : ''}</div>` : ''}
    ${dishes.length ? `<p class="hit">${dishes.slice(0, 3).map(d => esc(L(d))).join(', ')}${dishes.length > 3 ? ` +${dishes.length - 3}` : ''}</p>` : ''}</div></article>`;
}

/** Home page rows that slide sideways. Only venues with an approved, paid place are in them. */
function adRow(kind, venues) {
  const list = Marketing.row(kind, venues); if (!list.length) return '';
  const offer = v => { if (kind === 'delivery') return t('free.from', { n: km(deliveryFor(v).zone?.free || Venues.freeFrom(v)) }); const i = Marketing.deals(v)[0], p = Promos.shown(v, 'delivery')[0]; return kind === 'featured' ? esc(L(v, 'desc')) : i ? `${esc(L(i))} <b class="num">${km(i.price)}</b> <s class="num">${km(i.was)}</s>` : `${Promos.text(p)}: ${esc(p.code)}`; };
  return `<section class="section ad-row ${kind}"><div class="section-head"><h2>${icon(AD_ICON[kind])}${t('home.row.' + kind)}</h2><span class="row nowrap"><small>${t('home.ad')}</small><span class="slide-arrows">${[-1, 1].map(to => `<button type="button" class="icon-btn" data-act="slide" data-id="${kind}" data-to="${to}" aria-label="${t(to < 0 ? 'home.slideBack' : 'home.slideNext')}: ${t('home.row.' + kind)}">${to < 0 ? '‹' : '›'}</button>`).join('')}</span></span></div>
    <div class="slides" id="slides-${kind}" data-keep-scroll="slides-${kind}" tabindex="0" role="region" aria-label="${t('home.row.' + kind)}">${list.map(v => `<a class="slide ${Venues.isOpen(v) ? '' : 'closed'}" data-via="${kind}" data-id="${v.id}" href="#customer/venue/${v.id}">${UI.cover(v)}<span class="slide-body"><span class="row between nowrap"><strong>${esc(v.name)}</strong><span class="sm">${UI.stars(Venues.rating(v))}</span></span><small>${esc(Venues.cityName(v))}${Venues.isOpen(v) ? '' : `, ${t('venue.closed').toLowerCase()}`}</small><span class="slide-offer">${offer(v)}</span></span></a>`).join('')}</div></section>`;
}
Actions.slide = d => { const el = $('#slides-' + d.id); el.scrollBy({ left: Number(d.to) * el.clientWidth * .8, behavior: 'smooth' }); };

Pages.customer.home = () => {
  const b = Browse, filtering = b.q || b.city || b.type || b.cuisine || b.open || b.service || b.rating, found = findVenues(), rows = b.q || b.type || b.cuisine || b.open || b.service || b.rating ? [] : found.map(x => x.v);
  const banners = state.banners.filter(x => x.active && (!x.venueId || Venues.active().some(v => v.id === x.venueId)));
  const live = Customers.mine().filter(Orders.isLive).at(-1);
  return `<div class="page">
    ${live ? `<a class="notice green row between" style="margin-bottom:16px" href="#customer/order/${live.id}"><span><strong>${t('home.live', { n: Venues.get(live.venueId).name })}</strong> ${t('track.now.' + trackKey(live))}</span><span class="link">${t('home.track')}</span></a>` : ''}
    <section class="hero"><h1>${t('home.title')}</h1><p>${t('home.sub')}</p>
      <form class="search" data-form="search" role="search"><label>${icon('search')}<span class="sr-only">${t('home.search')}</span><input id="home-q" name="q" data-input="homeSearch" value="${esc(b.q)}" placeholder="${t('home.search')}" autocomplete="off"></label>
        <label>${icon('pin')}<span class="sr-only">${t('common.city')}</span><select id="home-city" data-change="browse" data-key="city">${UI.options([['', t('home.allCities')], ...state.cities.filter(c => c.active).map(c => [c.id, c.name])], b.city)}</select></label>${UI.submit(t('home.find'))}</form>
      <button class="scan-link" data-act="scanOpen">${icon('qr')}${t('scan.open')}</button><div class="hero-art">${art('mixed')}</div></section>
    <div class="type-row">${state.types.slice(0, 5).map(x => `<button class="type-tile ${b.type === x.id ? 'active' : ''}" aria-pressed="${b.type === x.id}" data-act="browseType" data-id="${x.id}">${art(x.art)}${esc(L(x))}</button>`).join('')}</div>
    <div class="filters" data-keep-scroll="filters">
      <button class="chip ${b.open ? 'active' : ''}" aria-pressed="${b.open}" data-act="browseOpen">${icon('clock')}${t('home.openNow')}</button>
      ${['delivery', 'pickup', 'reservations'].map(s => `<button class="chip ${b.service === s ? 'active' : ''}" aria-pressed="${b.service === s}" data-act="browseService" data-id="${s}">${icon({ delivery: 'bike', pickup: 'bag', reservations: 'calendar' }[s])}${t(s === 'reservations' ? 'book.filter' : 'type.' + s)}</button>`).join('')}
      ${state.types.length > 5 ? `<select aria-label="${t('venue.type')}" data-change="browse" data-key="type">${UI.options([['', t('home.allTypes')], ...state.types.map(x => [x.id, L(x)])], b.type)}</select>` : ''}
      <select id="home-cuisine" aria-label="${t('home.cuisine')}" data-change="browse" data-key="cuisine">${UI.options([['', t('home.allCuisines')], ...state.cuisines.map(x => [x.id, L(x)])], b.cuisine)}</select>
      <select id="home-rating" aria-label="${t('home.rating')}" data-change="browse" data-key="rating">${UI.options([['', t('home.anyRating')], ['4.5', '★ 4,5+'], ['4.8', '★ 4,8+']], b.rating)}</select>
      <select id="home-sort" aria-label="${t('home.sort')}" data-change="browse" data-key="sort">${UI.options(['top', 'rating', 'fast', 'fee'].map(s => [s, t('sort.' + s)]), b.sort)}</select></div>
    ${!filtering && banners.length ? `<div class="banners" data-keep-scroll="banners">${banners.map(x => `<a class="banner" style="background:${esc(x.color)}" href="${x.venueId ? '#customer/venue/' + x.venueId : '#customer/home'}"><strong>${esc(L(x, 'title'))}</strong><span>${esc(L(x, 'text'))}</span>${art(x.art)}</a>`).join('')}</div>` : ''}
    ${state.settings.ads.rows.map(k => adRow(k, rows)).join('')}
    <section class="section"><div class="section-head"><h2>${filtering ? t('home.results') + ' · ' + plural(found.length, 'venues') : t('home.all')}</h2>${filtering ? `<button class="link" data-act="browseClear">${t('home.clear')}</button>` : ''}</div>
      ${found.length ? `<div class="venue-grid">${found.map(x => venueCard(x.v, x.dishes)).join('')}</div>` : UI.empty(t('home.noneTitle'), t('home.noneText'), UI.btn(t('home.clear'), 'browseClear', { cls: 'light' }))}</section></div>`;
};

/** Counts every paid place once per visit, so the venue and Admin see how many people saw it. */
const adSeen = new Set();
Mounted['customer/home'] = () => { const fresh = $$('[data-via]').filter(el => !adSeen.has(el.dataset.via + el.dataset.id)); for (const el of fresh) { adSeen.add(el.dataset.via + el.dataset.id); Track.add(Venues.get(el.dataset.id), 'v' + AD_KEY[el.dataset.via]); } if (fresh.length) Store.save(); };

Inputs.homeSearch = el => { Browse.q = el.value; render(); };
Forms.search = d => { Browse.q = d.q; render(); $('.section')?.scrollIntoView({ behavior: 'smooth' }); };
Changes.browse = el => { Browse[el.dataset.key] = el.value; render(); };
Actions.browseType = d => { Browse.type = Browse.type === d.id ? '' : d.id; render(); };
Actions.browseOpen = () => { Browse.open = !Browse.open; render(); };
Actions.browseService = d => { Browse.service = Browse.service === d.id ? '' : d.id; render(); };
Actions.browseClear = () => { Object.assign(Browse, { q: '', city: '', type: '', cuisine: '', open: false, service: '', rating: '' }); render(); };
Actions.favorite = d => {
  const me = Customers.me(), on = me.favorites.includes(d.id);
  me.favorites = on ? me.favorites.filter(x => x !== d.id) : [...me.favorites, d.id];
  Store.save(); render(); UI.toast(t(on ? 'fav.removed' : Customers.isGuest() ? 'fav.added' : 'fav.addedAlert'));
};

/* ---------------- Venue page ---------------- */
/** How this guest orders from a venue right now: at a table after scanning the code, otherwise online. */
const orderingAs = v => Tables.session(v.id) ? 'dinein' : 'delivery';
let venueQuery = '', venueSeen = ''; // dish search, cleared when another venue opens
/** False for a venue that uses Klopa only as a digital menu. */
const takesOrders = v => v.delivery || v.pickup || v.dineIn;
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
  if (!v || v.status !== 'active') return `<div class="page narrow">${UI.empty(t('venue.goneTitle'), t('venue.goneText'), `<a class="btn" href="#customer/home">${t('venue.backHome')}</a>`)}</div>`;
  if (venueSeen !== id) { venueSeen = id; venueQuery = ''; Track.add(v, 'n'); if (Tables.session(v.id)) Track.add(v, 'q'); if (!Langs.of(v).includes(state.menuLang)) state.menuLang = ''; Store.save(); }
  const q = fold(venueQuery.trim()), hit = i => !q || fold([i.name, i.nameEn, i.desc, i.descEn, L(i)].join(' ')).includes(q), picks = q ? [] : v.items.filter(i => i.recommended && i.available && !i.daily), daily = q ? [] : Daily.today(v), ride = deliveryFor(v), zones = Venues.zones(v);
  const fav = Customers.me().favorites.includes(v.id), open = Venues.isOpen(v), today = new Date().getDay(), reviews = state.reviews.filter(r => r.venueId === v.id).sort((a, b) => b.at - a.at);
  const sections = v.categories.map(c => ({ c, items: v.items.filter(i => i.cat === c.id && (!i.daily || q && onMenu(v, i)) && hit(i)) })).filter(s => s.items.length), h = Venues.hoursOn(v, Date.now());
  const inCart = state.cart.venueId === v.id && Cart.count(), table = Tables.session(v.id);
  return `<div class="page ${table ? 'at-table' : ''}"><a class="back" href="#customer/home">${icon('back')}${t('venue.backHome')}</a>${table ? tableBar(v, table) : ''}
    <div class="venue-hero">${UI.cover(v)}</div>
    <div class="venue-top"><div class="row between"><span>${UI.venueLogo(v)}</span><div class="row" style="align-self:end">${UI.iconBtn('link', t('venue.share'), 'shareVenue', { id: v.id })}${UI.iconBtn('heart', t(fav ? 'fav.remove' : 'fav.add', { n: v.name }), 'favorite', { id: v.id, cls: fav ? 'on' : '', fill: fav })}</div></div>
      <div class="stack tight"><div class="row wrap"><h1>${esc(v.name)}</h1>${UI.openPill(v)}${Venues.isFeatured(v) ? UI.pill('★ ' + t('venue.featured'), 'amber') : ''}</div><p>${esc(L(v, 'desc'))}</p>
        <div class="meta"><span>${UI.stars(Venues.rating(v))}</span><span>${icon('pin')}${esc(v.address)}, ${esc(Venues.cityName(v))}</span><span>${icon('phone')}${esc(v.phone)}</span><span>${icon('clock')}${h ? `${t('day.today')} ${h.open}–${h.close}` : t('venue.closedToday')}</span></div>
        ${table ? '' : `<div class="meta">${!Venues.delivers(v) ? '' : ride.zone ? `<span>${icon('bike')}${t('zone.yours', { n: ride.zone.n })}: ${km(ride.zone.fee)}, ${t('venue.min', { n: km(ride.zone.min) })}</span>` : ride.out ? `<span>${icon('bike')}${t('zone.notHere')}</span>` : `<span>${icon('bike')}${t('venue.from', { n: km(Venues.lowestFee(v)) })}, ${t('venue.min', { n: km(Venues.lowestMin(v)) })}</span>`}${v.pickup ? `<span>${icon('bag')}${t('venue.pickupYes')}</span>` : ''}${v.dineIn ? `<span>${icon('table')}${t('venue.tableOrder')}</span>` : ''}<span>${icon('cash')}${t('venue.cashOnly')}</span></div>`}</div>
      ${open ? '' : `<p class="notice amber">${t(v.accepting ? 'venue.closedNotice' : 'venue.pausedNotice')}</p>`}</div>
    ${langPick(v)}${table ? '' : bookingBox(v)}${offerStrip(v, table)}${!table && Loyalty.isOn(v) ? stampCard(v) : ''}
    <div class="venue-layout"><div>
      ${v.items.length ? `<label class="dish-search">${icon('search')}<span class="sr-only">${t('dish.search')}</span><input id="venue-q" type="search" data-input="venueSearch" value="${esc(venueQuery)}" placeholder="${t('dish.search')}" autocomplete="off"></label>` : ''}
      ${daily.length ? `<section class="panel daily-box"><div class="panel-head"><div><h2>${t('daily.title')}</h2><p>${dayName(today)}</p></div><a class="link" href="#customer/daily/${v.id}">${t('daily.open')}</a></div><div class="menu-list">${daily.map(i => dishCard(v, i)).join('')}</div></section>` : ''}
      ${picks.length ? `<section class="picks-box"><h2>${t('dish.picks')}</h2><div class="picks" data-keep-scroll="picks">${picks.map(i => pickCard(v, i)).join('')}</div></section>` : ''}
      ${!sections.length && q ? UI.empty(t('dish.noneTitle'), t('dish.noneText', { n: esc(venueQuery) }), UI.btn(t('home.clear'), 'venueSearchClear', { cls: 'light' })) : sections.length ? `<nav class="cat-nav" data-keep-scroll="cats" aria-label="${t('venue.menu')}">${sections.map((s, i) => `<button class="chip ${i ? '' : 'active'}" data-act="toCategory" data-id="${s.c.id}">${esc(L(s.c))}</button>`).join('')}</nav>` : UI.empty(t('venue.noMenuTitle'), t('venue.noMenuText'))}
      ${sections.map(s => `<section class="menu-section" id="cat-${s.c.id}" data-cat="${s.c.id}"><h2>${esc(L(s.c))}</h2><div class="menu-list">${s.items.map(i => dishCard(v, i)).join('')}</div></section>`).join('')}${table && Loyalty.shows(v, 'dinein') ? stampCard(v) : ''}
      <div class="grid-2"><section class="panel"><h2 style="margin-bottom:12px">${t('venue.hours')}</h2><ul class="hours-list">${[1, 2, 3, 4, 5, 6, 0].map(d => `<li class="${d === today ? 'today' : ''}"><span>${dayName(d)}</span><span class="num">${v.hours[d] ? `${v.hours[d].open}–${v.hours[d].close}` : t('venue.closed')}</span></li>`).join('')}</ul></section>
        <section class="panel"><h2 style="margin-bottom:12px">${t('venue.zones')}</h2>${Venues.delivers(v) ? `<div class="map-box">${CityMap.svg(v.city, { venue: v, pin: Addresses.current(Customers.me(), v.city)?.pos || null, bad: ride.out, label: t('map.zonesOf', { n: v.name }) })}</div>${zoneTable(v, zones, ride.zone)}` : `<p class="muted sm">${t('venue.pickupOnly')}</p>`}</section></div>
      <section class="panel"><div class="panel-head"><h2>${t('venue.reviews')}</h2><span>${UI.stars(Venues.rating(v))}</span></div>${googleOn(v) ? `<p style="margin-bottom:10px"><a class="link" href="#customer/rate/${v.id}">${t('rate.link')}</a></p>` : ''}${reviews.slice(0, 6).map(r => `<div class="review"><div class="row between"><strong>${esc(shortName(r.name))}</strong><small>${fmtDay(r.at)}</small></div>${UI.starRow(r.stars)}<p>${esc(r.text)}</p>${r.reply ? `<p class="reply"><strong>${esc(v.name)}:</strong> ${esc(r.reply)}</p>` : ''}</div>`).join('') || `<p class="muted sm">${t('venue.noReviews')}</p>`}</section>
    </div><aside class="venue-side"><div>${inCart ? cartReceipt() + `<a class="btn block" style="margin-top:14px" href="#customer/cart">${t('cart.open')}</a>` : `<div class="empty">${art('wrap')}${takesOrders(v) ? `<h3>${t('cart.emptyTitle')}</h3><p class="sm">${t('cart.emptyHere')}</p>` : `<p class="sm">${t('book.menuOnly')}</p>`}</div>`}</div></aside></div></div>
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
const zoneTable = (v, zones, mine) => `<table class="zone-table"><thead><tr><th>${t('zone.one')}</th><th class="right">${t('zone.fee')}</th><th class="right">${t('zone.min')}</th><th class="right">${t('zone.time')}</th></tr></thead><tbody>${zones.map(z => `<tr class="${mine?.n === z.n ? 'mine' : ''}"><td><i class="zone-key z${z.n}">${z.n}</i>${mine?.n === z.n ? t('zone.you') : ''}</td><td class="right num">${km(z.fee)}${z.free ? `<small>${t('free.short', { n: km(z.free) })}</small>` : ''}</td><td class="right num">${km(z.min)}</td><td class="right num">~${v.prep + z.mins} min</td></tr>`).join('')}</tbody></table>`;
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
