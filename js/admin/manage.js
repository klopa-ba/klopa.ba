'use strict';
/* Admin: customers, catalogue, banners, complaints and platform settings. Venues are in shops.js, prices in invoices.js. */

/* ---------------- Customers ---------------- */
const AdminCustomers = { q: '', only: '' };
Pages.admin.customers = () => {
  const f = AdminCustomers, q = fold(f.q.trim());
  const list = state.customers.map(c => { const o = Customers.orders(c.id), done = Stats.completed(o); return { c, n: done.length, spent: sum(done, x => x.total), cancelled: o.filter(x => x.status === 'cancelled').length, noShows: Customers.noShows(c), last: o.at(-1)?.createdAt }; })
    .filter(x => (!q || fold(x.c.name + x.c.phone).includes(q)) && (!f.only || (f.only === 'risky' ? Customers.isRisky(x.c) && !x.c.blocked : x.c.blocked))).sort((a, b) => b.noShows - a.noShows || b.spent - a.spent);
  return workTitle(t('adm.customers'), t('cust.sub', { n: state.settings.noShowLimit })) + `<div class="filter-bar"><input class="input grow" id="ac-q" type="search" data-input="adminCustomers" value="${esc(f.q)}" placeholder="${t('cust.search')}" aria-label="${t('cust.search')}">${UI.segment([['', t('cust.all')], ['risky', t('cust.risky')], ['blocked', t('cust.blocked')]], f.only, 'customersOnly')}</div>` +
    UI.table([t('common.name'), t('common.city'), '>' + t('cash.orders'), '>' + t('profile.spent'), '>' + t('cust.cancelled'), '>' + t('cust.noShows'), t('common.status'), ''], list.map(x => `<tr><td><strong>${esc(x.c.name)}</strong><small class="num">${esc(x.c.phone)}</small></td><td>${esc(byId(state.cities, x.c.city)?.name)}</td><td class="right num">${x.n}</td><td class="right num">${km(x.spent)}</td><td class="right num">${x.cancelled}</td><td class="right num">${x.noShows}</td><td>${x.c.blocked ? UI.pill(t('cust.blockedOne'), 'red') : Customers.isRisky(x.c) ? UI.pill(t('cust.riskyOne'), 'amber') : UI.pill(t('cust.ok'), 'green')}</td><td class="right">${x.c.blocked ? UI.btn(t('cust.unblock'), 'customerBlock', { id: x.c.id, cls: 'light small' }) : UI.btn(t('cust.block'), 'customerAsk', { id: x.c.id, cls: 'danger small' })}</td></tr>`));
};
Inputs.adminCustomers = el => { AdminCustomers.q = el.value; render(); };
Actions.customersOnly = d => { AdminCustomers.only = d.value; render(); };
Actions.customerAsk = d => { const c = byId(state.customers, d.id); UI.confirm(t('cust.blockTitle', { n: esc(c.name) }), t('cust.blockText', { n: Customers.noShows(c) }), t('cust.block'), 'customerBlock', { id: c.id }, 'danger'); };
Actions.customerBlock = d => { const c = byId(state.customers, d.id); c.blocked = !c.blocked; Store.save(); UI.closeModal(); render(); UI.toast(t(c.blocked ? 'cust.nowBlocked' : 'cust.nowOk', { n: c.name })); };

/* ---------------- Categories and cities ---------------- */
Pages.admin.catalog = () => {
  const used = (kind, id) => state.venues.filter(v => kind === 'cuisines' ? v.cuisines.includes(id) : v[kind === 'cities' ? 'city' : 'type'] === id).length;
  const box = (kind, title) => `<section class="panel"><div class="panel-head"><h2>${title}</h2>${UI.btn(t('common.add'), 'catalogOpen', { kind, ic: 'plus', cls: 'light small' })}</div>${state[kind].map(x => `<div class="list-line">${x.art ? `<span class="thumb sm">${art(x.art)}</span>` : ''}<div class="grow"><strong>${esc(L(x))}</strong><br><small>${plural(used(kind, x.id), 'venues')}</small></div>${kind === 'cities' ? UI.toggle(t(x.active ? 'cat.visible' : 'cat.hidden'), 'cityActive', x.active, { id: x.id }) : ''}${UI.iconBtn('edit', `${t('common.edit')}: ${L(x)}`, 'catalogOpen', { kind, id: x.id })}${UI.iconBtn('trash', `${t('common.delete')}: ${L(x)}`, 'catalogDelete', { kind, id: x.id })}</div>`).join('')}</section>`;
  return workTitle(t('adm.catalog'), t('cat.sub')) + `<div class="grid-2">${box('cities', t('cat.cities'))}${box('types', t('cat.types'))}${box('cuisines', t('cat.cuisines'))}</div>`;
};
Changes.cityActive = el => { byId(state.cities, el.dataset.id).active = el.checked; Store.save(); render(); UI.toast(t('common.saved')); };
Actions.catalogOpen = d => { const x = byId(state[d.kind], d.id) || {}; UI.modal(t(x.id ? 'common.edit' : 'common.add'), `<form data-form="catalog" data-kind="${d.kind}" data-id="${x.id || ''}"><div class="field-row">${UI.field(t(d.kind === 'cities' ? 'common.name1' : 'common.nameBs'), 'name', x.name)}${d.kind === 'cities' ? '' : UI.field(t('common.nameEn'), 'nameEn', x.nameEn)}</div>${UI.error()}<div class="modal-foot">${UI.btn(t('common.back'), 'close', { cls: 'light' })}${UI.submit(t('common.save'))}</div></form>`); };
Forms.catalog = (d, form) => {
  const { kind, id } = form.dataset, name = d.name.trim(); if (name.length < 2) return formError(form, t('error.name'));
  if (state[kind].some(x => x.id !== id && fold(x.name) === fold(name))) return formError(form, t('error.exists'));
  const x = byId(state[kind], id), values = { name, ...(kind === 'cities' ? {} : { nameEn: d.nameEn.trim() }) };
  if (x) Object.assign(x, values, kind === 'types' ? { one: '' } : {}); else state[kind].push({ id: newId('x'), ...values, ...(kind === 'cities' ? { active: true } : kind === 'types' ? { art: 'mixed' } : {}) });
  Store.save(); UI.closeModal(); render(); UI.toast(t('common.saved'));
};
Actions.catalogDelete = d => {
  const n = state.venues.filter(v => d.kind === 'cuisines' ? v.cuisines.includes(d.id) : v[d.kind === 'cities' ? 'city' : 'type'] === d.id).length;
  if (n) { UI.toast(t('cat.inUse', { n: plural(n, 'venues') })); return; }
  UI.confirm(t('common.delete'), esc(L(byId(state[d.kind], d.id))), t('common.delete'), 'catalogDeleteYes', { kind: d.kind, id: d.id }, 'danger');
};
Actions.catalogDeleteYes = d => { state[d.kind] = state[d.kind].filter(x => x.id !== d.id); Store.save(); UI.closeModal(); render(); UI.toast(t('common.deleted')); };

/* ---------------- Banners ---------------- */
const BANNER_COLORS = ['#f6c66a', '#c5d6a4', '#f3c2cf', '#a8d5d3', '#e9a27c', '#d6c6ea'];
Pages.admin.promotions = () => {
  return workTitle(t('ban.banners'), t('ban.sub'), UI.btn(t('ban.add'), 'bannerOpen', { ic: 'plus' })) + `<section class="panel"><div class="venue-grid">${state.banners.map(b => `<div class="stack tight"><div class="banner" style="background:${esc(b.color)};${b.active ? '' : 'opacity:.45'}"><strong>${esc(L(b, 'title'))}</strong><span>${esc(L(b, 'text'))}</span>${art(b.art)}</div><div class="row between">${UI.toggle(t(b.active ? 'cat.visible' : 'cat.hidden'), 'bannerActive', b.active, { id: b.id })}<span class="row">${UI.iconBtn('edit', t('common.edit'), 'bannerOpen', { id: b.id })}${UI.iconBtn('trash', t('common.delete'), 'bannerDelete', { id: b.id })}</span></div></div>`).join('') || `<p class="muted sm">${t('common.nothing')}</p>`}</div></section>`;
};
Changes.bannerActive = el => { byId(state.banners, el.dataset.id).active = el.checked; Store.save(); render(); };
Actions.bannerOpen = d => {
  const b = byId(state.banners, d.id) || { color: BANNER_COLORS[0], art: 'pizza', active: true };
  UI.modal(t(b.id ? 'ban.edit' : 'ban.add'), `<form data-form="banner" data-id="${b.id || ''}"><div class="field-row">${UI.field(t('ban.titleBs'), 'title', b.title, { attrs: 'maxlength="40"' })}${UI.field(t('ban.titleEn'), 'titleEn', b.titleEn, { attrs: 'maxlength="40"' })}</div><div class="field-row">${UI.field(t('ban.textBs'), 'text', b.text, { attrs: 'maxlength="70"' })}${UI.field(t('ban.textEn'), 'textEn', b.textEn, { attrs: 'maxlength="70"' })}</div><div class="field-row">${UI.select(t('ban.link'), 'venueId', [['', t('ban.noLink')], ...Venues.active().map(v => [v.id, v.name])], b.venueId)}${UI.select(t('menu.drawing'), 'art', Art.kinds.map(a => [a, artLabel(a)]), b.art)}</div>
    <fieldset class="stack tight"><legend class="label">${t('ban.color')}</legend><div class="swatches">${BANNER_COLORS.map((c, i) => `<label><input type="radio" name="color" value="${c}" ${c === b.color ? 'checked' : ''}><i style="background:${c}"></i><span class="sr-only">${t('ban.color')} ${i + 1}</span></label>`).join('')}</div></fieldset>${UI.error()}<div class="modal-foot">${UI.btn(t('common.back'), 'close', { cls: 'light' })}${UI.submit(t('common.save'))}</div></form>`);
};
Forms.banner = (d, form) => { if (d.title.trim().length < 2) return formError(form, t('error.bannerTitle')); const b = byId(state.banners, form.dataset.id), values = { title: d.title.trim(), titleEn: d.titleEn.trim(), text: d.text.trim(), textEn: d.textEn.trim(), venueId: d.venueId || null, art: d.art, color: d.color || BANNER_COLORS[0] }; if (b) Object.assign(b, values); else state.banners.push({ id: newId('b'), active: true, ...values }); Store.save(); UI.closeModal(); render(); UI.toast(t('common.saved')); };
Actions.bannerDelete = d => UI.confirm(t('ban.delete'), esc(L(byId(state.banners, d.id), 'title')), t('common.delete'), 'bannerDeleteYes', { id: d.id }, 'danger');
Actions.bannerDeleteYes = d => { state.banners = state.banners.filter(b => b.id !== d.id); Store.save(); UI.closeModal(); render(); UI.toast(t('common.deleted')); };

/* ---------------- Complaints ---------------- */
let complaintFilter = '';
Pages.admin.complaints = () => {
  const list = state.complaints.filter(c => !complaintFilter || c.status === complaintFilter).sort((a, b) => b.at - a.at);
  return workTitle(t('adm.complaints'), t('complaint.sub')) + `<div class="filter-bar">${UI.segment([['', t('cust.all')], ...['open', 'progress', 'resolved'].map(s => [s, t('complaint.status.' + s)])], complaintFilter, 'complaintFilter')}</div>` +
    UI.table([t('common.date'), t('complaint.subject'), t('order.venue'), t('order.customer'), t('order.no'), t('common.status'), ''], list.map(c => `<tr><td class="num">${fmtDay(c.at)}</td><td><strong>${t('complaint.' + c.subject)}</strong><small>${esc(c.text.length > 60 ? c.text.slice(0, 58) + '…' : c.text)}</small></td><td>${esc(Venues.get(c.venueId)?.name)}</td><td>${esc(byId(state.customers, c.customerId)?.name || Orders.who(Orders.get(c.orderId)))}</td><td><button class="link" data-act="orderDetail" data-id="${c.orderId}">${c.orderId}</button></td><td>${UI.pill(t('complaint.status.' + c.status), complaintTone[c.status])}</td><td class="right">${UI.btn(t('common.details'), 'complaintManage', { id: c.id, cls: 'light small' })}</td></tr>`));
};
Actions.complaintFilter = d => { complaintFilter = d.value; render(); };
Actions.complaintManage = d => { const c = byId(state.complaints, d.id), v = Venues.get(c.venueId), u = byId(state.customers, c.customerId) || Orders.get(c.orderId); UI.modal(t('complaint.' + c.subject), `<p class="reply">${esc(c.text)}</p><dl class="detail-list"><dt>${t('order.customer')}</dt><dd>${esc(u?.name)}, ${esc(u?.phone)}</dd><dt>${t('order.venue')}</dt><dd>${esc(v?.name)}, ${esc(v?.phone)}</dd></dl><form data-form="complaintManage" data-id="${c.id}">${UI.select(t('common.status'), 'status', ['open', 'progress', 'resolved'].map(s => [s, t('complaint.status.' + s)]), c.status)}${UI.area(t('complaint.resolution'), 'resolution', c.resolution, { hint: t('complaint.resolutionHint') })}${UI.error()}<div class="modal-foot">${UI.btn(t('common.back'), 'close', { cls: 'light' })}${UI.submit(t('common.save'))}</div></form>`, { sub: c.orderId }); };
Forms.complaintManage = (d, form) => { if (d.status === 'resolved' && d.resolution.trim().length < 3) return formError(form, t('error.resolution')); Object.assign(byId(state.complaints, form.dataset.id), { status: d.status, resolution: d.resolution.trim(), answeredAt: d.status === 'resolved' ? Date.now() : null }); Store.save(); UI.closeModal(); render(); UI.toast(t('common.saved')); };

/* ---------------- Platform settings ---------------- */
Pages.admin.settings = () => {
  const s = state.settings, c = s.company, line = (title, note, on, data = {}, act = 'platformToggle') => `<div class="toggle-line"><div><p>${title}</p><small>${note}</small></div>${UI.toggle(title, act, on, data, true)}</div>`;
  return workTitle(t('adm.settings')) + `<div class="grid-2"><div class="stack"><form class="panel stack" data-form="company" novalidate><div><h2>${t('plat.company')}</h2><p class="sm muted">${t('plat.companySub')}</p></div>${UI.field(t('crm.company'), 'name', c.name)}${UI.field(t('common.address'), 'address', c.address)}<div class="field-row">${UI.field(t('crm.jib'), 'jib', c.jib, { attrs: 'inputmode="numeric"' })}${UI.field(t('crm.vatNo'), 'vatNo', c.vatNo, { attrs: 'inputmode="numeric"' })}</div><div class="field-row">${UI.field(t('inv.account'), 'account', c.account)}${UI.field(t('plat.bank'), 'bank', c.bank)}</div><div class="field-row">${UI.field(t('crm.email'), 'email', c.email, { type: 'email' })}${UI.field(t('plat.dueDays'), 'dueDays', s.dueDays, { type: 'number', attrs: 'min="1" max="90"' })}</div>${UI.error()}<div>${UI.submit(t('common.save'))}</div></form>
      <section class="panel"><h2>${t('plat.vat')}</h2>${line(t('plat.vatOn', { n: num(s.vat.rate) }), t('plat.vatNote'), s.vat.on, {}, 'vatToggle')}</section></div>
    <div class="stack"><form class="panel stack" data-form="platform" novalidate><h2>${t('plat.rules')}</h2><div class="field-row">${UI.field(t('plat.radius'), 'radius', s.radius, { type: 'number', attrs: 'min="1" max="50"', hint: t('plat.radiusHint') })}${UI.field(t('plat.late'), 'lateMinutes', s.lateMinutes, { type: 'number', attrs: 'min="5" max="120"' })}</div><div class="field-row">${UI.field(t('plat.noShow'), 'noShowLimit', s.noShowLimit, { type: 'number', attrs: 'min="1" max="20"' })}</div>${UI.error()}<div>${UI.submit(t('common.save'))}</div></form>
      <section class="panel row between wrap"><div class="grow"><h2>${t('adm.plans')}</h2><p class="sm muted">${t('plans.sub')}</p></div><a class="btn light" href="#admin/plans">${icon('tags')}${t('adm.open')}</a></section>
      <section class="panel"><h2>${t('plat.options')}</h2>${['review', 'english', 'clock'].map(k => line(t('plat.' + k), t(`plat.${k}Note`), s[{ review: 'reviewVenues', english: 'english', clock: 'demoClock' }[k]], { key: { review: 'reviewVenues', english: 'english', clock: 'demoClock' }[k] })).join('')}</section></div></div>`;
};
Forms.platform = (d, form) => {
  const values = { radius: Number(d.radius), lateMinutes: Number(d.lateMinutes), noShowLimit: Number(d.noShowLimit) };
  if (!(values.radius > 0) || !(values.lateMinutes >= 5) || !(values.noShowLimit >= 1)) return formError(form, t('error.platform'));
  Object.assign(state.settings, values); Store.save(); render(); UI.toast(t('common.saved'));
};
/** Our own company, printed on every invoice. Invoices that were already sent keep the old data. */
Forms.company = (d, form) => {
  const x = Object.fromEntries(Object.entries(d).map(([k, s]) => [k, s.trim()])), dueDays = Number(x.dueDays); delete x.dueDays;
  if (x.name.length < 2) return formError(form, t('error.name')); if (x.email && !emailOk(x.email)) return formError(form, t('error.email')); if (x.jib && !/^\d{13}$/.test(x.jib)) return formError(form, t('error.jib')); if (x.vatNo && !/^\d{12}$/.test(x.vatNo)) return formError(form, t('error.vatNo')); if (!(Number.isInteger(dueDays) && dueDays >= 1 && dueDays <= 90)) return formError(form, t('error.dueDays'));
  Object.assign(state.settings, { company: x, dueDays }); Store.save(); render(); UI.toast(t('common.saved'));
};
Changes.vatToggle = el => { state.settings.vat.on = el.checked; Store.save(); render(); UI.toast(t('common.saved')); };
Changes.platformToggle = el => { state.settings[el.dataset.key] = el.checked; if (!state.settings.english) state.lang = 'bs'; Store.save(); render(); UI.toast(t('common.saved')); };
