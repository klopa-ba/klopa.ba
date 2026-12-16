'use strict';
/* Admin: Kategorije i gradovi. Towns, business types with their suggested food, food and drink, cuisine types and filters. */

const CAT_TABS = [['cities', 'pin'], ['types', 'store'], ['foods', 'menu'], ['cuisines', 'globe'], ['filters', 'filter']];
const catHome = k => k === 'cities' ? '#admin/catalog' : '#admin/catalog/' + k;
/** Venues that use an entry. For food this includes dishes that were recognised on the menu. */
const catUsed = (kind, id) => state.venues.filter(v => kind === 'foods' ? Foods.has(v, id) : kind === 'cities' ? v.city === id : v[kind].includes(id)).length;

Pages.admin.catalog = param => {
  const tab = CAT_TABS.some(x => x[0] === param) ? param : 'cities';
  return workTitle(t('adm.catalog'), t('cat.sub.' + tab), tab === 'filters' ? '' : UI.btn(t('cat.add.' + tab), 'catalogOpen', { kind: tab, ic: 'plus' })) +
    `<nav class="shop-tabs mkt-tabs" aria-label="${t('adm.catalog')}"><div>${CAT_TABS.map(([k, ic]) => `<a class="shop-tab ${k === tab ? 'active' : ''}" ${k === tab ? 'aria-current="page"' : ''} href="${catHome(k)}">${icon(ic)}${t('cat.' + k)} <small>${k === 'filters' ? FILTER_IDS.filter(Filters.has).length : state[k].length}</small></a>`).join('')}</div></nav>` +
    (tab === 'filters' ? catFilters() : catList(tab));
};
function catList(kind) {
  const list = state[kind], about = x => kind === 'types' ? `${t('cat.suggests')}: ${x.foods.includes('*') ? t('cat.allFoods').toLowerCase() : x.foods.map(id => L(byId(state.foods, id))).filter(Boolean).map(esc).join(', ') || t('cat.nothing')}` : kind === 'foods' ? esc(L(x, 'text')) : '';
  return `<section class="panel cat-list">${list.map((x, n) => `<div class="cat-line ${x.active === false ? 'off' : ''}">${x.art ? `<span class="thumb sm">${art(x.art)}</span>` : ''}<div class="grow"><strong>${esc(L(x))}</strong> <span class="muted">${kind === 'cities' ? '' : esc(isEnglish() ? x.name : x.nameEn)}</span><br><small>${plural(catUsed(kind, x.id), 'venues')}${kind === 'cities' ? '' : `, <code>${esc(x.id)}</code>`}</small>${about(x) ? `<p class="sm">${about(x)}</p>` : ''}</div>
    <div class="cat-tools">${UI.toggle(t(x.active === false ? 'cat.hidden' : 'cat.visible'), 'catActive', x.active !== false, { kind, id: x.id })}<span class="row nowrap">${kind === 'cities' ? '' : [[-1, 'up'], [1, 'down']].map(([to, ic]) => `<button type="button" class="icon-btn" id="cat-${x.id}-${ic}" data-act="catMove" data-kind="${kind}" data-id="${x.id}" data-to="${to}" aria-label="${t('pos.' + ic)}: ${esc(L(x))}" ${list[n + to] ? '' : 'disabled'}>${icon(ic)}</button>`).join('')}${UI.iconBtn('edit', `${t('common.edit')}: ${L(x)}`, 'catalogOpen', { kind, id: x.id })}${UI.iconBtn('trash', `${t('common.delete')}: ${L(x)}`, 'catalogDelete', { kind, id: x.id })}</span></div></div>`).join('')}</section>`;
}
const catFilters = () => `<div class="grid-2"><section class="panel stack"><div><h2>${t('cat.filterOn')}</h2><p class="sm muted">${t('cat.filterOnText')}</p></div><div>${FILTER_IDS.map(id => `<div class="list-line"><div class="grow"><strong>${t('filter.' + ({ distance: 'dist', delivery: 'time', cuisine: 'cuisineType' }[id] || id))}</strong><br><small>${t('cat.filter.' + id)}</small></div>${UI.toggle(t(Filters.has(id) ? 'cat.visible' : 'cat.hidden'), 'filterActive', Filters.has(id), { id })}</div>`).join('')}</div></section>
  <section class="panel stack"><h2>${t('cat.rules')}</h2><div>${['city', 'services', 'types', 'foods', 'between'].map(k => `<div class="list-line"><div class="grow"><strong>${t('cat.rule.' + k)}</strong><br><small>${t('cat.rule.' + k + 'Text')}</small></div>${UI.pill(t(['types', 'foods'].includes(k) ? 'cat.or' : 'cat.and'), ['types', 'foods'].includes(k) ? 'blue' : 'green')}</div>`).join('')}</div><p class="sm muted">${t('cat.rulesText')}</p></section></div>`;

Changes.catActive = el => { byId(state[el.dataset.kind], el.dataset.id).active = el.checked; Object.assign(Browse, FILTER_EMPTY()); Store.save(); render(); UI.toast(t('common.saved')); };
Changes.filterActive = el => { state.filters[el.dataset.id] = el.checked; Object.assign(Browse, FILTER_EMPTY()); Store.save(); render(); UI.toast(t('common.saved')); };
Actions.catMove = d => { const list = state[d.kind], n = list.findIndex(x => x.id === d.id), to = n + Number(d.to); if (!list[to]) return; [list[n], list[to]] = [list[to], list[n]]; Store.save(); render(); };

Actions.catalogOpen = d => {
  const x = byId(state[d.kind], d.id) || {}, kind = d.kind, all = x.foods?.includes('*');
  UI.modal(x.id ? `${t('common.edit')}: ${esc(L(x))}` : t('cat.add.' + kind), `<form data-form="catalog" data-kind="${kind}" data-id="${x.id || ''}">
    <div class="field-row">${UI.field(t(kind === 'cities' ? 'common.name1' : 'common.nameBs'), 'name', x.name)}${kind === 'cities' ? '' : UI.field(t('common.nameEn'), 'nameEn', x.nameEn)}</div>
    ${kind === 'types' ? `<div class="field-row">${UI.field(t('cat.oneBs'), 'one', x.one, { hint: t('cat.oneHint') })}${UI.field(t('cat.oneEn'), 'oneEn', x.oneEn)}</div>` : ''}
    ${x.art || ['types', 'foods'].includes(kind) ? `<div class="row nowrap"><span class="thumb" data-cat-art>${art(x.art || 'mixed')}</span><div class="grow">${UI.select(t('menu.drawing'), 'art', [...(x.art?.includes(':') ? [[x.art, artLabel(x.art)]] : []), ...Art.kinds.map(a => [a, artLabel(a)])], x.art || 'mixed', 'data-change="catalogArt"')}</div></div>` : ''}
    ${kind === 'foods' ? `${UI.area(t('cat.included'), 'text', x.text, { attrs: 'maxlength="160" rows="2"' })}${UI.field(t('cat.includedEn'), 'textEn', x.textEn, { attrs: 'maxlength="160"' })}<p class="sm muted">${t('cat.foodHint')}</p>` : ''}
    ${kind === 'types' ? `<fieldset class="stack tight"><legend class="label">${t('cat.suggestFor')}</legend><p class="sm muted">${t('cat.suggestHint')}</p><label class="check"><input type="checkbox" name="all" data-change="catAll" ${all ? 'checked' : ''}><strong>${t('cat.allFoods')}</strong></label><div class="check-grid">${state.foods.map(f => `<label class="check"><input type="checkbox" name="foods" value="${f.id}" ${all || x.foods?.includes(f.id) ? 'checked' : ''} ${all ? 'disabled' : ''}>${esc(L(f))}</label>`).join('')}</div></fieldset>` : ''}
    ${x.id && kind !== 'cities' ? `<p class="sm muted">${t('cat.key')}: <code>${esc(x.id)}</code></p>` : ''}${UI.error()}<div class="modal-foot">${UI.btn(t('common.back'), 'close', { cls: 'light' })}${UI.submit(t('common.save'))}</div></form>`);
};
Changes.catalogArt = el => { $('[data-cat-art]', el.form).innerHTML = art(el.value); };
Changes.catAll = el => $$('[name="foods"]', el.form).forEach(x => { x.disabled = el.checked; if (el.checked) x.checked = true; });
/** System key from the English name, for example "Juice Bars" -> juice_bars. It never changes later. */
function newKey(kind, text) { const base = fold(text).replace(/&/g, ' ').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'category'; let key = base, n = 2; while (byId(state[kind], key)) key = `${base}_${n++}`; return key; }
Forms.catalog = (d, form) => {
  const { kind, id } = form.dataset, name = d.name.trim(), nameEn = (d.nameEn || '').trim(); if (name.length < 2) return formError(form, t('error.name'));
  if (state[kind].some(x => x.id !== id && fold(x.name) === fold(name))) return formError(form, t('error.exists'));
  const x = byId(state[kind], id), values = { name, ...(kind === 'cities' ? {} : { nameEn }), ...(d.art ? { art: d.art } : {}) };
  if (kind === 'types') Object.assign(values, { one: d.one.trim(), oneEn: d.oneEn.trim(), foods: d.all ? ['*'] : new FormData(form).getAll('foods') });
  if (kind === 'foods') Object.assign(values, { text: d.text.trim(), textEn: d.textEn.trim() }, x ? {} : { arts: [d.art.split(':')[0] + '*'] });
  if (x) Object.assign(x, values); else state[kind].push({ id: kind === 'cities' ? newId('x') : newKey(kind, nameEn || name), ...values, active: true });
  Store.save(); UI.closeModal(); render(); UI.toast(t(x ? 'common.saved' : 'cat.added.' + kind, { n: name }));
};
Actions.catalogDelete = d => {
  const n = ['cities', 'types'].includes(d.kind) ? catUsed(d.kind, d.id) : 0;
  if (n) { UI.toast(t('cat.inUse', { n: plural(n, 'venues') })); return; }
  if (d.kind === 'cities' && state.customers.some(c => c.addresses.some(a => a.city === d.id))) return UI.toast(t('cat.cityAddresses'));
  const used = catUsed(d.kind, d.id), name = esc(L(byId(state[d.kind], d.id)));
  UI.confirm(t('common.delete'), used ? t('cat.deleteUsed', { n: name, v: plural(used, 'venues') }) : name, t('common.delete'), 'catalogDeleteYes', { kind: d.kind, id: d.id }, 'danger');
};
Actions.catalogDeleteYes = d => {
  const { kind, id } = d; state[kind] = state[kind].filter(x => x.id !== id);
  if (kind === 'cities') { const a = state.settings.ads; delete a.bannerTown[id]; delete a.rowTown[id]; if (a.guestTown === id) a.guestTown = ''; state.banners = state.banners.filter(b => b.city !== id); }
  if (kind === 'foods') { for (const x of state.types) x.foods = x.foods.filter(f => f !== id); for (const v of state.venues) { v.foods = v.foods.filter(f => f !== id); for (const i of v.items) if (i.food === id) i.food = ''; } }
  if (kind === 'cuisines') for (const v of state.venues) v.cuisines = v.cuisines.filter(x => x !== id);
  Object.assign(Browse, FILTER_EMPTY()); Store.save(); UI.closeModal(); render(); UI.toast(t('common.deleted'));
};
