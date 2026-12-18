'use strict';
/* Admin: list of venues and one page for each venue with everything in it: data, package, invoices, notes and the venue's own pages. */

/* ---------------- List (CRM) ---------------- */
const AdminVenues = { q: '', city: '', pack: '', status: '', only: '' };
/** Reasons to look at a venue. */
const ATTENTION = {
  late: v => Billing.late(v),
  ending: v => v.status === 'active' && Plans.isFree(v) && v.freeUntil < Date.now() + 14 * DAY,
  remind: v => Boolean(v.crm.remind) && v.crm.remind.at < addDays(startOfDay(), 1),
  quiet: v => v.status === 'active' && Crm.last(v) < Date.now() - 14 * DAY,
};
const askRow = (r, withName = true) => { const v = Venues.get(r.venueId); return `<div class="list-line wrap">${withName ? UI.venueLogo(v, 'sm') : ''}<div class="grow" style="min-width:190px"><strong>${withName ? `<a href="#admin/venue/${encodeURIComponent(v.id + '~package')}">${esc(v.name)}</a>: ` : ''}${esc(Asks.text(r))}</strong><br><small>${fmtWhen(r.at)}. ${t('sub.monthly')}: ${askPrice(r)}</small></div>${UI.btn(t('adm.approve'), 'askAnswer', { id: r.id, to: 1, cls: 'green small' })}${UI.btn(t('board.reject'), 'askAnswer', { id: r.id, to: '', cls: 'danger small' })}</div>`; };
/** "42,00 KM → 59,00 KM": the monthly price before and after the request. */
const askPrice = r => { const v = Venues.get(r.venueId), copy = structuredClone(v), x = Subs.extras(v); Subs.change(copy, r.kind === 'package' ? r.ref : Subs.package(v), r.kind === 'on' ? [...x, r.ref] : r.kind === 'off' ? x.filter(id => id !== r.ref) : x); return `${km(Subs.monthly(v))} → ${km(Subs.monthly(copy))}`; };
Actions.askAnswer = d => { const r = byId(state.planRequests, d.id), v = Venues.get(r.venueId); if (r.status !== 'pending') return; Asks.answer(r, Boolean(d.to)); Store.save(); render(); UI.toast(t(d.to ? 'ask.approved' : 'ask.rejected', { n: v.name })); };

Pages.admin.venues = () => {
  const f = AdminVenues, q = fold(f.q.trim()), key = monthKey(Date.now()), pending = state.venues.filter(v => v.status === 'pending'), asks = Asks.waiting(), counts = Object.entries(ATTENTION).map(([k, test]) => [k, state.venues.filter(test).length]);
  const list = state.venues.filter(v => (!f.channel || selectedChannels(v).includes(f.channel)) && (!f.visibility || (v.listed===false?'link':'listed')===f.visibility) && (!f.city || v.city === f.city) && (!f.pack || (Subs.package(v) || 'custom') === f.pack) && (!f.status || v.status === f.status) && (!f.only || ATTENTION[f.only](v)) && (!q || fold([v.name, v.owner, v.phone, v.crm.person, v.crm.company, v.crm.email].join(' ')).includes(q)));
  const sel = (k, label, opts) => `<select class="input" id="av-${k}" aria-label="${label}" data-change="adminVenues" data-key="${k}">${UI.options([['', label], ...opts], f[k])}</select>`, link = v => `#admin/venue/${v.id}`;
  return requestQueue() + workTitle(t('adm.venues'), plural(Venues.active().length, 'venues'), UI.btn(t('adm.addVenue'), 'venueAdd', { ic: 'plus' })) +
    (pending.length ? `<section class="panel spaced attention"><h2 style="margin-bottom:8px">${t('adm.pending')} ${UI.count(pending.length)}</h2>${pending.map(v => `<div class="list-line wrap">${UI.venueLogo(v, 'sm')}<div class="grow" style="min-width:190px"><strong>${esc(v.name)}</strong><br><small>${esc(Venues.typeName(v))}, ${esc(Venues.cityName(v))}. ${esc(v.owner)}, ${esc(v.phone)}. ${t('adm.plan')}: ${esc(Subs.text(v))}</small></div>${UI.btn(t('adm.approve'), 'venueStatus', { id: v.id, to: 'active', cls: 'green small' })}${UI.btn(t('board.reject'), 'venueStatus', { id: v.id, to: 'rejected', cls: 'danger small' })}<a class="btn light small" href="${link(v)}">${t('common.details')}</a></div>`).join('')}</section>` : '') +
    (asks.length ? `<section class="panel spaced attention"><div class="panel-head" style="margin-bottom:4px"><div><h2>${t('ask.title')} ${UI.count(asks.length)}</h2><p>${t('ask.sub')}</p></div></div>${asks.map(r => askRow(r)).join('')}</section>` : '') +
    `<div class="filter-bar">${UI.segment([['', t('cust.all')], ...counts.map(([k, n]) => [k, `${t('attn.' + k)} (${n})`])], f.only, 'venuesOnly')}</div>
    <div class="filter-bar"><input class="input grow" id="av-q" type="search" data-input="adminVenues" data-key="q" value="${esc(f.q)}" placeholder="${t('adm.searchVenues')}" aria-label="${t('adm.searchVenues')}">${sel('channel',t('mix.allServices'),channels.map(k=>[k,serviceTitle(k)]))}${sel('visibility',t('mix.visibility'),[['listed',t('mix.listed')],['link',t('mix.direct')]])}${sel('city', t('home.allCities'), state.cities.map(c => [c.id, c.name]))}${sel('pack', t('adm.allPacks'), [...state.settings.packages.map(p => [p.id, L(p)]), ['custom', t('sub.custom')]])}${sel('status', t('adm.allStatuses'), Object.keys(venueTone).map(s => [s, t('vstatus.' + s)]))}</div>` +
    UI.table([t('order.venue'), t('adm.plan'), '>' + t('sub.monthly'), '>' + monthName(key), '>' + t('crm.owed'), t('crm.last'), t('common.status'), ''], list.map(v => { const owed = Billing.owed(v), late = Billing.late(v), last = Crm.last(v), bill = v.status === 'pending' ? 0 : Billing.month(v, key).total;
      return `<tr><td><div class="row nowrap">${UI.venueLogo(v, 'sm')}<div><a class="link strong" href="${link(v)}">${esc(v.name)}</a><small>${esc(Venues.cityName(v))}, ${esc(v.crm.person || v.owner)}</small><small><a class="link" href="${setupLink(v)}">${t(v.listed===false?'mix.direct':'mix.listed')} · ${serviceNames(v).join(', ')}</a></small></div></div></td><td>${esc(Subs.text(v))}${Plans.text(v) ? `<small>${Plans.text(v)}</small>` : ''}</td><td class="right num">${km(Subs.monthly(v))}</td><td class="right num">${bill ? km(bill) : '–'}</td><td class="right num">${owed ? `<strong class="${late ? 'bad' : ''}">${km(owed)}</strong>` : '–'}</td><td>${last ? fmtDay(last) : '–'}</td><td>${UI.pill(t('vstatus.' + v.status), venueTone[v.status])}${v.crm.remind ? ` ${UI.pill(fmtDate(v.crm.remind.at), 'amber')}` : ''}</td><td class="right"><a class="btn light small" href="${link(v)}">${t('adm.open')}</a></td></tr>`; }), t('adm.noVenues'));
};
Changes.adminVenues = Inputs.adminVenues = el => { AdminVenues[el.dataset.key] = el.value; render(); };
Actions.venuesOnly = d => { AdminVenues.only = d.value; render(); };

/* ---------------- New venue, for owners who call or write ---------------- */
const planOffer = () => t('partner.sub', { m: state.settings.freeMonths, s: km(Math.min(...state.settings.packages.map(p => p.price))) });
/** Choice of a package, used in both registration forms. */

Actions.venueAdd = d => UI.modal(t('adm.addVenue'), `<form data-form="venueNew"><div class="field-row">${UI.field(t('partner.venue'), 'name')}${UI.field(t('partner.owner'), 'owner')}</div><div class="field-row">${UI.select(t('common.city'), 'city', Town.list().map(c => [c.id, c.name]), d.city)}${UI.field(t('common.address'), 'address')}${UI.field(t('common.phone'), 'phone', '', { type: 'tel' })}</div>${catFields()}${initialServices()}<p class="notice">${planOffer()}</p>${UI.error()}<div class="modal-foot">${UI.btn(t('common.back'), 'close', { cls: 'light' })}${UI.submit(t('common.save'))}</div></form>`, { wide: true });
Forms.venueNew = (d, form) => {
  if (d.name.trim().length < 2 || d.owner.trim().length < 2) return formError(form, t('error.name')); if (d.address.trim().length < 4) return formError(form, t('error.address')); if (!phoneOk(d.phone)) return formError(form, t('error.phone'));
  const cats = catValues(form); if (!cats.types.length) return formError(form, t('error.types'));
  if (!initialChoice(form).keys.length) return formError(form,t('mix.choose'));
  const v = Admin.newVenue({ ...d, ...cats, choice:initialChoice(form) }); state.venues.push(v); Store.save(); UI.closeModal(); go('admin', 'venue', v.id+'~services'); UI.toast(t('common.saved'));
};

/* ---------------- One venue ---------------- */
function initialServices() {
  return `<fieldset class="stack tight"><legend class="label">${t('mix.base')}</legend>
    <div class="mix-options">${channels.map(k=>`<label class="mix-option"><input type="checkbox" name="initial" value="${k}" ${k==='menu'?'checked':''}>${serviceTitle(k)}</label>`).join('')}</div>
    ${UI.select(t('mix.public'),'visibility',[['link',t('mix.direct')],['listed',t('mix.market')]],'link')}
    <small>${t('mix.serviceNotice')}</small></fieldset>`;
}
function initialChoice(form) {
  const keys=new FormData(form).getAll('initial');
  return {keys,listed:form.elements.visibility.value==='listed',pack:'',screens:[]};
}
const SHOP_TABS = ['services','overview', 'data', 'package', 'crm'];
/** The venue's own pages that Admin can open and change here. */
const SHOP_PAGES = [['menu', 'biz.menu'], ['daily', 'biz.daily'], ['languages', 'biz.languages'], ['settings', 'biz.settings'], ['delivery', 'biz.delivery'], ['tables', 'biz.tables'], ['reservations', 'biz.reservations'], ['modules', 'mod.title'], ['promotions', 'biz.promotions'], ['loyalty', 'biz.loyalty'], ['google', 'biz.google'], ['reviews', 'biz.reviews'], ['marketing', 'mkt.title'], ['messages', 'msg.title'], ['history', 'biz.history'], ['reports', 'biz.reports'], ['cash', 'biz.cash']];
const shopLink = (v, tab) => `#admin/venue/${encodeURIComponent(`${v.id}~${tab}`)}`;
Actions.venueManage = d => { UI.closeModal(); go('admin', 'venue', d.id); };
Actions.openAsBusiness = d => { state.businessVenueId = d.id; Board.reset(); Store.save(); UI.closeModal(); go('business', 'home'); };

Pages.admin.venue = param => {
  const [id, wanted = 'overview'] = param.split('~'), v = Venues.get(id), back = `<a class="back" href="#admin/venues">${icon('back')}${t('adm.venues')}</a>`; if (!v) return back + UI.empty(t('common.nothing'), '');
  const page = SHOP_PAGES.find(p => p[0] === wanted), tab = page || SHOP_TABS.includes(wanted) ? wanted : 'overview';
  const actions = { pending: [['active', 'adm.approve', 'green'], ['rejected', 'board.reject', 'danger']], active: [['suspended', 'adm.suspend', 'danger']], suspended: [['active', 'adm.reactivate', 'green']], rejected: [['active', 'adm.approve', 'green']] }[v.status];
  const primary = ['settings',...(venueHasMenu(v)?['menu']:[]),...(v.booking.on || Bookings.ahead(v).length?['reservations']:[]),...(v.delivery?['delivery']:[]),...(v.dineIn?['tables']:[])];
  const tabLink = (key, label, n = 0) => `<a class="shop-tab ${tab === key ? 'active' : ''}" ${tab === key ? 'aria-current="page"' : ''} href="${shopLink(v, key)}">${t(label)}${n ? UI.count(n) : ''}</a>`;
  return `${back}<header class="shop-head">${UI.venueLogo(v)}<div class="grow"><h1>${esc(v.name)}</h1><p>${esc(Venues.typeName(v))}, ${esc(Venues.cityName(v))}. ${esc(Subs.text(v))}</p></div><div class="row wrap">${UI.pill(t('vstatus.' + v.status), venueTone[v.status])}${actions.map(([to, label, cls]) => UI.btn(t(label), 'venueStatus', { id, to, cls: cls + ' small' })).join('')}${UI.btn(t('adm.openBusiness'), 'openAsBusiness', { id, cls: 'light small' })}</div></header>
    <nav class="shop-tabs" aria-label="${esc(v.name)}" data-keep-scroll="shop-tabs"><div>${tabLink('overview', 'shop.overview')}${tabLink('services','mix.setup', v.serviceRequest ? 1 : 0)}${tabLink('data', 'shop.data')}${tabLink('package', 'shop.package', Asks.waiting(v).length)}${tabLink('crm', 'shop.crm')}</div><div><b>${t('shop.content')}</b>${primary.map(k=>tabLink(k,k==='settings'?'mix.editShop':SHOP_PAGES.find(p=>p[0]===k)[1])).join('')}</div>
      <details ${page && !primary.includes(tab)?'open':''}><summary>${t('mix.moreTools')}</summary><div class="row wrap">${SHOP_PAGES.filter(([k])=>!primary.includes(k)).map(p=>tabLink(...p)).join('')}</div></details></nav>
    ${page ? shopEmbed(v, tab) : { services: shop => servicesPanel(shop,true), overview: shopOverview, data: shopData, package: shopPackage, crm: shopCrm }[tab](v)}`;
};
/** A page of the Business panel inside Admin. Links stay on this venue; its heading becomes h2, because the venue's name is the h1. */
const shopEmbed = (v, tab) => `<div class="shop-embed">${(tab === 'modules' ? modulesPage() : Pages.business[tab]('')).replace(/<(\/?)h1/g, '<$1h2').replace(/href="#business\/([a-z]+)[^"]*"/g, (_, p) => `href="${shopLink(v, p === 'billing' ? 'package' : SHOP_PAGES.some(x => x[0] === p) ? p : 'overview')}"`)}</div>`;
Mounted['admin/venue'] = () => Mounted['business/' + Route.param.split('~')[1]]?.();

Actions.venueStatus = d => {
  const v = Venues.get(d.id); if (d.to === 'suspended') return UI.confirm(t('adm.suspendTitle', { n: esc(v.name) }), t('adm.suspendText'), t('adm.suspend'), 'venueStatusYes', { id: v.id, to: d.to }, 'danger');
  Actions.venueStatusYes(d);
};
Actions.venueStatusYes = d => {
  const v = Venues.get(d.id), was = v.status;
  if (d.to==='active' && v.setupNeeded) { UI.closeModal(); go('admin','venue',v.id+'~services'); UI.toast(t('mix.setupFirst')); return; } if (d.to === 'active') { if (was === 'suspended') Subs.resume(v); else { Subs.start(v); } } else if (d.to === 'suspended') Subs.stop(v);
  v.status = d.to; if (d.to === 'active') Subs.apply(v); Store.save(); UI.closeModal(); render(); UI.toast(t('adm.statusSet', { n: v.name, s: t('vstatus.' + d.to).toLowerCase() }));
};

/* ---- Overview: what the venue pays, what it uses, what is missing ---- */
let useMonth = 0;
function shopOverview(v) {
  const from = addMonths(monthStart(), useMonth), to = addMonths(from, 1), key = monthKey(from), done = Stats.completed(Stats.between(Orders.of(v.id), from, to)), bill = v.status === 'pending' ? 0 : Billing.month(v, key).total, owed = Billing.owed(v), last = Crm.last(v);
  const info = (label, value) => `<dt>${label}</dt><dd>${value || `<span class="muted">${t('crm.missing')}</span>`}</dd>`;
  const steps = [['setup.contact', v.crm.email, 'data'], ['setup.company', v.crm.company && v.crm.jib, 'data'], ['setup.menu', v.items.length, 'menu'], ['setup.hours', v.hours.some(Boolean), 'settings'], ['setup.desc', v.desc, 'data'], ['setup.zones', !v.delivery || Venues.zones(v).length, 'delivery'], ['setup.google', !Subs.has(v, 'reviews') || v.google.link, 'google'], ['setup.langs', v.langs.every(l => Langs.done(v, l) === Langs.parts(v).length), 'languages']], ready = steps.filter(s => s[1]).length;
  return `<div class="filter-bar">${UI.segment([[0, monthName(monthKey(Date.now()))], [-1, monthName(monthKey(addMonths(monthStart(), -1)))]], useMonth, 'useMonth')}</div>
    <div class="kpis">${UI.kpi(t('crm.bill'), km(bill), useMonth ? t('crm.billDone') : t('crm.billNow'))}${UI.kpi(t('sub.monthly'), km(Subs.monthly(v)), Plans.text(v) || esc(Subs.text(v)))}${UI.kpi(t('crm.owed'), km(owed), Billing.late(v) ? t('inv.status.overdue') : t('crm.owedNote'))}${UI.kpi(t('adm.completed'), done.length, km(sum(done, o => o.total)))}${UI.kpi(t('crm.last'), last ? fmtDay(last) : '–', t('crm.lastNote'))}</div>
    <div class="grid-2 wide-left"><section class="panel"><div class="panel-head"><div><h2>${t('use.title')}</h2><p>${t('use.sub')}</p></div></div>${UI.table([t('use.service'), t('use.paid'), '>' + t('use.count'), t('use.last')], Crm.use(v, from, to).map(([id, n, at]) => `<tr><td><strong>${t(id === 'messages' ? 'msg.title' : 'svc.' + id)}</strong><small>${t('use.unit.' + id)}</small></td><td>${id === 'messages' ? t('use.perPiece') : Subs.has(v, id) ? UI.pill(t('common.yes'), 'green') : t('common.no')}</td><td class="right num">${n}</td><td>${at ? fmtDay(at) : '–'}</td></tr>`))}</section>
    <div class="stack"><section class="panel"><div class="panel-head"><h2>${t('crm.contact')}</h2><a class="link" href="${shopLink(v, 'data')}">${t('common.edit')}</a></div><dl class="detail-list">${info(t('crm.person'), esc(v.crm.person || v.owner))}${info(t('common.phone'), esc(v.phone))}${info(t('crm.email'), esc(v.crm.email))}${info(t('crm.company'), esc(v.crm.company))}${info(t('crm.jib'), esc(v.crm.jib))}${info(t('crm.since'), fmtFull(v.joined))}</dl></section>
      ${v.crm.remind ? `<p class="notice"><strong>${t('crm.remind')}, ${fmtFull(v.crm.remind.at)}</strong><br>${esc(v.crm.remind.text)}</p>` : ''}
      <section class="panel"><h2 style="margin-bottom:8px">${t('setup.title')} <small>${ready}/${steps.length}</small></h2>${steps.map(([label, ok, tab]) => `<a class="list-line setup ${ok ? 'ok' : ''}" href="${shopLink(v, tab)}"><span class="feed-ic ${ok ? 'green' : 'amber'}">${icon(ok ? 'check' : 'edit')}</span><span class="grow">${t(label)}</span>${ok ? '' : `<span class="link">${t('setup.do')}</span>`}</a>`).join('')}</section></div></div>`;
}
Actions.useMonth = d => { useMonth = Number(d.value); render(); };

/* ---- All data of a venue ---- */
function shopData(v) {
  const c = v.crm, color = (label, name, value) => `<div class="field"><label for="f-${name}">${label}</label><input class="input" type="color" id="f-${name}" name="${name}" value="${esc(value)}"></div>`;
  return `<form class="stack" data-form="venueData" data-id="${v.id}" novalidate><div class="grid-2" style="margin:0"><div class="stack"><section class="panel stack"><h2>${t('set.info')}</h2><div class="field-row">${UI.field(t('partner.venue'), 'name', v.name)}${UI.field(t('common.phone'), 'phone', v.phone, { type: 'tel' })}</div><div class="field-row">${UI.select(t('common.city'), 'city', state.cities.map(x => [x.id, x.name]), v.city)}${UI.field(t('common.address'), 'address', v.address)}</div><p class="sm muted">${t('shop.cityHint')}</p>${UI.area(t('menu.descBs'), 'desc', v.desc, { attrs: 'maxlength="160"' })}${UI.area(t('menu.descEn'), 'descEn', v.descEn, { attrs: 'maxlength="160"' })}</section>
      <section class="panel stack"><div><h2>${t('cat.venueTitle')}</h2><p class="sm muted">${t('cat.venueSub')}</p></div>${catFields(v)}</section></div>
    <div class="stack"><section class="panel stack"><div><h2>${t('crm.contact')}</h2><p class="sm muted">${t('crm.contactSub')}</p></div><div class="field-row">${UI.field(t('partner.owner'), 'owner', v.owner)}${UI.field(t('crm.person'), 'person', c.person)}</div>${UI.field(t('crm.email'), 'email', c.email, { type: 'email' })}</section>
      <section class="panel stack"><div><h2>${t('crm.billing')}</h2><p class="sm muted">${t('crm.billingSub')}</p></div>${UI.field(t('crm.company'), 'company', c.company)}${UI.field(t('crm.address'), 'billAddress', c.address)}<div class="field-row">${UI.field(t('crm.jib'), 'jib', c.jib, { attrs: 'inputmode="numeric"' })}${UI.field(t('crm.vatNo'), 'vatNo', c.vatNo, { attrs: 'inputmode="numeric"' })}</div></section>
      <section class="panel stack"><h2>${t('shop.look')}</h2><div class="field-row">${UI.field(t('shop.logo'), 'logo', v.logo, { attrs: 'maxlength="2"' })}${color(t('shop.color'), 'color', v.color)}${color(t('shop.cover'), 'cover', v.cover)}</div><p class="sm muted">${t('shop.adsHint')} <a class="link" href="#admin/marketing/campaigns">${t('mk.tab.campaigns')}</a></p></section></div></div>
    ${UI.error()}<div class="save-bar">${UI.submit(t('common.save'))}</div></form>`;
}
/** End of a day picked in a date field. */
const lastMinute = day => day ? addDays(new Date(day + 'T00:00').getTime(), 1) - MIN : null;
const emailOk = x => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(x);
Forms.venueData = (d, form) => {
  const v = Venues.get(form.dataset.id), x = Object.fromEntries(Object.entries(d).map(([k, s]) => [k, s.trim()]));
  if (x.name.length < 2 || x.owner.length < 2) return formError(form, t('error.name')); if (!phoneOk(x.phone)) return formError(form, t('error.phone')); if (x.address.length < 4) return formError(form, t('error.address')); if (!x.logo) return formError(form, t('error.logo'));
  if (x.email && !emailOk(x.email)) return formError(form, t('error.email')); if (x.jib && !/^\d{13}$/.test(x.jib)) return formError(form, t('error.jib')); if (x.vatNo && !/^\d{12}$/.test(x.vatNo)) return formError(form, t('error.vatNo'));
  const cats = catValues(form, v); if (!cats.types.length) return formError(form, t('error.types'));
  if (x.city !== v.city) { delete v.liveDelivery; v.pos = CityMap.middle(); v.area = CityMap.rings(v.pos, ZONE_KM.slice(0, 2)); } // the old zones belong to another map
  Object.assign(v, { name: x.name, owner: x.owner, phone: x.phone, city: x.city, address: x.address, desc: x.desc, descEn: x.descEn, logo: x.logo.toUpperCase(), color: x.color, cover: x.cover, ...cats });
  Object.assign(v.crm, { person: x.person, email: x.email, company: x.company, address: x.billAddress, jib: x.jib, vatNo: x.vatNo }); Store.save(); render(); UI.toast(t('common.saved'));
};

/* ---- Package, free months and invoices ---- */
function shopPackage(v) {
  const now = Subs.package(v), extras = Subs.extras(v), key = monthKey(Date.now()), asks = Asks.waiting(v), started = v.status !== 'pending';
  return `${asks.length ? `<section class="panel spaced attention"><h2 style="margin-bottom:4px">${t('ask.title')}</h2>${asks.map(r => askRow(r, false)).join('')}</section>` : ''}
  <div class="grid-2 wide-left"><div class="stack"><form class="panel stack" data-form="sub" data-id="${v.id}"><div><h2>${t('sub.change')}</h2><p class="sm muted">${t('sub.changeSub')}</p></div>
      <fieldset class="stack tight"><legend class="label">${t('sub.package')}</legend><div class="pack-pick">${[...state.settings.packages.map(p => [p.id, `${esc(L(p))}, ${km(p.price)}/${t('common.mo')}`, p.services.map(id => t('svc.' + id)).join(', ')]), ['', t('sub.custom'), t('mix.serviceNotice')]].map(([id, title, text]) => `<label class="radio-card"><input type="radio" name="pack" value="${id}" data-change="subForm" ${id === now ? 'checked' : ''}><span><strong>${title}</strong><small>${text}</small></span></label>`).join('')}</div></fieldset>
      <fieldset class="stack tight"><legend class="label">${t('sub.single')}</legend><div class="svc-pick">${SERVICES.filter(s => s.id !== 'menu').map(s => { const inside = now && Subs.pack(now).services.includes(s.id); return `<label class="check"><input type="checkbox" name="extras" value="${s.id}" data-change="subForm" ${inside || extras.includes(s.id) ? 'checked' : ''} ${inside ? 'disabled' : ''}><span class="grow">${t('svc.' + s.id)}</span><small class="num">${km(state.settings.services[s.id])}</small></label>`; }).join('')}</div></fieldset>
      <div id="sub-preview">${subPreview(v, now, extras)}</div><div>${UI.submit(t('sub.save'))}</div></form>
    <section class="panel"><div class="panel-head"><h2>${t('inv.list')}</h2></div>${invoiceList(v)}</section></div>
  <div class="stack"><section class="panel"><div class="panel-head"><h2>${t('sub.now')}</h2>${UI.btn(t('sub.prices'), 'subPrices', { id: v.id, ic: 'edit', cls: 'light small' })}</div>${subRows(v) || `<p class="muted sm">${t('sub.none')}</p>`}</section>
    <form class="panel stack" data-form="freeUntil" data-id="${v.id}"><div><h2>${t('sub.free')}</h2><p class="sm muted">${t('sub.freeSub')}</p></div>${UI.field(t('adm.freeUntil'), 'free', v.freeUntil ? isoDay(v.freeUntil) : '', { type: 'date', hint: started ? '' : t('adm.freeHint', { n: state.settings.freeMonths }) })}<div>${UI.submit(t('common.save'), 'light')}</div></form>
    ${started ? `<section class="panel"><div class="panel-head"><div><h2>${monthName(key)}</h2><p>${t('crm.billNow')}</p></div></div>${billRows(Billing.lines(v, key))}</section>` : ''}</div></div>`;
}
/** What the choice in the form means: this month and every next month. Nothing is saved yet. */
function subPreview(v, pack, extras) {
  const copy = structuredClone(v), key = monthKey(Date.now()); Subs.change(copy, pack, extras);
  const same = Subs.text(copy) === Subs.text(v), lost = [...Subs.services(v)].filter(id => !Subs.open(copy).some(s => Subs.covers(s).includes(id)) && id !== 'menu');
  return same ? `<p class="notice">${t('sub.noChange')}</p>` : `<div class="sub-preview"><p><strong>${t('sub.next', { n: km(Subs.monthly(copy)) })}</strong> <span class="muted">(${t('sub.before', { n: km(Subs.monthly(v)) })})</span></p>${lost.length ? `<p class="bad sm">${t('sub.lost', { n: lost.map(id => t('svc.' + id)).join(', '), d: fmtFull(addDays(Subs.nextMonth(), -1)) })}</p>` : ''}${v.status === 'pending' ? '' : `<p class="label">${monthName(key)}</p>${billRows(Billing.lines(copy, key).filter(x => x.k !== 'ad'))}`}</div>`;
}
const subChoice = form => ({ pack: form.elements.pack.value, extras: [...form.querySelectorAll('[name=extras]:checked:not(:disabled)')].map(x => x.value) });
Changes.subForm = el => {
  const form = el.form, v = Venues.get(form.dataset.id), inside = Subs.pack(form.elements.pack.value)?.services || [], kept = Subs.extras(v);
  if (el.name === 'pack') for (const x of form.querySelectorAll('[name=extras]')) { const was = x.disabled; x.disabled = inside.includes(x.value); x.checked = x.disabled || (was ? kept.includes(x.value) : x.checked); }
  const { pack, extras } = subChoice(form); $('#sub-preview').innerHTML = subPreview(v, pack, extras);
};
Forms.sub = (_, form) => { const v = Venues.get(form.dataset.id), { pack, extras } = subChoice(form), before = Subs.text(v);
  const included = new Set([...(Subs.pack(pack)?.services || []), ...extras]);
  if (v.setupNeeded || (v.booking.on && !included.has('reservations')) || (v.dineIn && !included.has('tables')) || ((v.delivery || v.pickup) && !included.has('orders'))) {
    go('admin','venue',v.id+'~services'); UI.toast(t('mix.serviceNotice')); return;
  }
  Subs.update(v, pack, extras); if (Subs.text(v) === before) { render(); UI.toast(t('sub.noChange')); return; } Store.save(); render(); UI.toast(t('sub.saved', { n: Subs.text(v) })); };
Forms.freeUntil = (d, form) => { const v = Venues.get(form.dataset.id); v.freeUntil = lastMinute(d.free); Store.save(); render(); UI.toast(t('common.saved')); };
/** Agreed prices, for example a discount for one venue. */
Actions.subPrices = d => { const v = Venues.get(d.id); UI.modal(t('sub.prices'), `<form data-form="subPrices" data-id="${v.id}" novalidate><p class="sm muted">${t('sub.pricesText')}</p>${Subs.open(v).map(s => UI.money(esc(Subs.name(s.kind, s.ref)), s.id, s.price)).join('')}${UI.error()}<div class="modal-foot">${UI.btn(t('common.back'), 'close', { cls: 'light' })}${UI.submit(t('common.save'))}</div></form>`, { sub: esc(v.name) }); };
Forms.subPrices = (d, form) => { const v = Venues.get(form.dataset.id), prices = Object.entries(d).map(([id, x]) => [id, parseMoney(x)]); if (prices.some(([, p]) => !(p >= 0 && p < 10000))) return formError(form, t('error.price')); for (const [id, p] of prices) byId(v.subs, id).price = p; Store.save(); UI.closeModal(); render(); UI.toast(t('common.saved')); };

/* ---- Notes, reminder and history ---- */
let crmAll = '';
function shopCrm(v) {
  const list = Crm.of(v), shown = crmAll === v.id ? list : list.slice(0, 25), r = v.crm.remind;
  return `<div class="grid-2 wide-left"><section class="panel"><div class="panel-head"><div><h2>${t('crm.history')}</h2><p>${t('crm.historySub')}</p></div></div>${shown.map(x => `<div class="list-line crm-line"><span class="feed-ic ${x.tone}">${icon(x.ic)}</span><span class="grow"><strong>${esc(x.title)}</strong>${x.text ? `<br><span>${esc(x.text)}</span>` : ''}</span><small class="num">${fmtFull(x.at)}</small>${x.note ? UI.iconBtn('trash', t('common.delete'), 'crmNoteOff', { id: v.id, note: x.note }) : ''}</div>`).join('')}${list.length > shown.length ? UI.btn(t('crm.more', { n: list.length - shown.length }), 'crmAll', { id: v.id, cls: 'light block' }) : ''}</section>
    <div class="stack"><form class="panel stack" data-form="crmNote" data-id="${v.id}"><h2>${t('crm.add')}</h2><div class="checks">${NOTE_KINDS.map((k, i) => `<label class="check"><input type="radio" name="kind" value="${k}" ${i ? '' : 'checked'}>${t('crm.kind.' + k)}</label>`).join('')}</div>${UI.area(t('crm.text'), 'text', '', { attrs: 'maxlength="400"' })}${UI.error()}<div>${UI.submit(t('common.save'))}</div></form>
      <form class="panel stack" data-form="crmRemind" data-id="${v.id}"><div><h2>${t('crm.remind')}</h2><p class="sm muted">${t('crm.remindSub')}</p></div>${UI.field(t('common.date'), 'date', r ? isoDay(r.at) : '', { type: 'date' })}${UI.field(t('crm.text'), 'text', r?.text || '', { attrs: 'maxlength="160"' })}${UI.error()}<div class="row">${UI.submit(t('common.save'), 'light')}${r ? UI.btn(t('crm.remindDone'), 'crmRemindOff', { id: v.id, cls: 'light' }) : ''}</div></form></div></div>`;
}
Actions.crmAll = d => { crmAll = d.id; render(); };
Forms.crmNote = (d, form) => { if (d.text.trim().length < 3) return formError(form, t('error.note')); Venues.get(form.dataset.id).crm.notes.push({ id: newId('n'), at: Date.now(), kind: d.kind, text: d.text.trim() }); Store.save(); render(); UI.toast(t('common.saved')); };
Actions.crmNoteOff = d => UI.confirm(t('crm.noteDelete'), t('crm.noteDeleteText'), t('common.delete'), 'crmNoteOffYes', { id: d.id, note: d.note }, 'danger');
Actions.crmNoteOffYes = d => { const c = Venues.get(d.id).crm; c.notes = c.notes.filter(n => n.id !== d.note); Store.save(); UI.closeModal(); render(); };
Forms.crmRemind = (d, form) => { if (!d.date) return formError(form, t('error.date')); if (d.text.trim().length < 3) return formError(form, t('error.note')); Venues.get(form.dataset.id).crm.remind = { at: new Date(d.date + 'T08:00').getTime(), text: d.text.trim() }; Store.save(); render(); UI.toast(t('common.saved')); };
Actions.crmRemindOff = d => { const c = Venues.get(d.id).crm; c.notes.push({ id: newId('n'), at: Date.now(), kind: 'note', text: `${t('crm.remindDone')}: ${c.remind.text}` }); c.remind = null; Store.save(); render(); };
