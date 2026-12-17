'use strict';
/* Business: menu editor - categories, dishes, photos, allergens and option groups. */

let menuQuery = '';
// Keep the quick live editor. A shop can explicitly stage a batch of changes before publication.
function menuSnapshot(v) {
  return structuredClone({items:v.items,categories:v.categories,optionGroups:v.optionGroups});
}
function editingMenu() {
  const v=myVenue();
  if (!v.menuDraft) return v;
  const draft=Object.create(v);
  for (const key of ['items','categories','optionGroups']) Object.defineProperty(draft,key,{
    get:()=>v.menuDraft[key],set:value=>{v.menuDraft[key]=value;}
  });
  return draft;
}
function menuVersions(v) {
  const buttons=v.menuDraft
    ? UI.btn(t('mix.previewMenu'),'previewMenu',{cls:'light small'})+UI.btn(t('mix.discard'),'discardMenu',{cls:'light small'})+UI.btn(t('mix.publish'),'publishMenu',{cls:'green small'})
    : UI.btn(t('mix.draft'),'startMenu',{cls:'light small'})+(v.previousMenu ? UI.btn(t('mix.restore'),'startMenu',{previous:1,cls:'light small'}) : '');
  return `<div class="row wrap mix-links">${v.menuDraft ? `<p class="notice amber">${t('mix.draftInfo')}</p>` : ''}${buttons}</div>`;
}
Actions.startMenu = d => {
  const v=myVenue(); if (v.menuDraft) return;
  v.menuDraft=menuSnapshot(d.previous && v.previousMenu ? v.previousMenu : v);
  Store.save(); render();
};
Actions.discardMenu = () => UI.confirm(t('mix.discard'),t('mix.draftInfo'),t('mix.discard'),'discardMenuYes');
Actions.discardMenuYes = () => { delete myVenue().menuDraft; Store.save(); UI.closeModal(); render(); };
Actions.previewMenu = () => {
  const v=editingMenu();
  UI.modal(t('mix.previewMenu'),v.categories.map(c=>`<section class="stack"><h3>${esc(L(c))}</h3>${v.items.filter(i=>i.cat===c.id).map(i=>`<div class="list-line">${UI.thumb(i)}<div class="grow"><b>${esc(L(i))}</b><p>${esc(L(i,'desc'))}</p><small>${i.allergens.map(k=>ALLERGENS[k][isEnglish()?1:0]).join(', ')}</small></div>${i.available?priceTag(i):UI.pill(t('venue.soldOut'),'red')}</div>`).join('')}</section>`).join('') || t('menu.noneTitle'));
};
Actions.publishMenu = () => {
  const v=myVenue(), draft=v.menuDraft;
  if (!draft || !draft.items.some(i=>i.available) || draft.items.some(i=>!(i.price>0) || !byId(draft.categories,i.cat))) return UI.toast(t('mix.reviewItems'));
  const before=Alerts.offers(v);
  v.previousMenu=menuSnapshot(v); Object.assign(v,draft); delete v.menuDraft;
  saved(Alerts.send(v,before));
};

Pages.business.menu = () => {
  const v = editingMenu(), q = fold(menuQuery), off = v.items.filter(i => !i.available).length;
  return menuVersions(myVenue()) + workTitle(t('biz.menu'), `${plural(v.items.length, 'items')}${off ? ', ' + t('menu.offN', { n: off }) : ''}`, `${UI.btn(t('menu.groups'), 'groupsOpen', { cls: 'light' })}${UI.btn(t('menu.addCategory'), 'categoryOpen', { cls: 'light' })}${UI.btn(t('menu.addItem'), 'itemOpen', { ic: 'plus' })}`) +
    `<div class="filter-bar"><input class="input grow" id="menu-q" type="search" data-input="menuSearch" value="${esc(menuQuery)}" placeholder="${t('menu.search')}" aria-label="${t('menu.search')}"></div><div class="stack">` +
    (v.categories.map((c, n) => {
      const items = v.items.filter(i => i.cat === c.id && (!q || fold(i.name + ' ' + i.nameEn).includes(q))); if (q && !items.length) return '';
      return `<section class="panel"><div class="panel-head"><h2>${esc(L(c))} <span class="muted sm">${items.length}</span></h2><div class="row" style="gap:6px">${n ? UI.iconBtn('up', t('menu.moveUp'), 'categoryMove', { id: c.id, step: -1 }) : ''}${n < v.categories.length - 1 ? UI.iconBtn('down', t('menu.moveDown'), 'categoryMove', { id: c.id, step: 1 }) : ''}${UI.iconBtn('edit', t('menu.editCategory'), 'categoryOpen', { id: c.id })}${UI.iconBtn('trash', t('menu.deleteCategory'), 'categoryDelete', { id: c.id })}${UI.iconBtn('plus', t('menu.addItem'), 'itemOpen', { cat: c.id })}</div></div>
        ${items.map(i => `<div class="menu-row ${i.available ? '' : 'off'}">${UI.thumb(i, 'sm')}<div class="grow"><strong>${esc(L(i))}</strong> <span class="labels">${dailyPill(i)}${labelPills(i)}</span><br><small>${esc(L(i, 'desc'))}</small></div>${Sale.on(i) ? placePill(i.saleIn) : ''}<strong class="num">${priceTag(i)}</strong>${UI.iconBtn('star', t(i.recommended ? 'menu.unpick' : 'menu.pick', { n: L(i) }), 'itemPick', { id: i.id, cls: i.recommended ? 'on' : '', fill: i.recommended })}${UI.toggle(t(i.available ? 'menu.available' : 'menu.unavailable'), 'itemAvailable', i.available, { id: i.id })}${UI.iconBtn('edit', `${t('common.edit')}: ${L(i)}`, 'itemOpen', { id: i.id })}${UI.iconBtn('trash', `${t('common.delete')}: ${L(i)}`, 'itemDelete', { id: i.id })}</div>`).join('') || `<p class="muted sm">${t('menu.emptyCategory')}</p>`}</section>`;
    }).join('') || UI.empty(t('menu.noneTitle'), t('menu.noneText'), UI.btn(t('menu.addCategory'), 'categoryOpen'), 'bread')) + '</div>';
};
Inputs.menuSearch = el => { menuQuery = el.value; render(); };
Actions.itemPick = d => { const i = byId(editingMenu().items, d.id); i.recommended = !i.recommended; Store.save(); render(); UI.toast(t(i.recommended ? 'menu.picked' : 'menu.unpicked', { n: L(i) })); };
Changes.itemAvailable = el => { const i = byId(editingMenu().items, el.dataset.id); i.available = el.checked; Store.save(); render(); UI.toast(t(el.checked ? 'menu.nowOn' : 'menu.nowOff', { n: L(i) })); };

/* ---- Categories ---- */
Actions.categoryOpen = d => { const c = byId(editingMenu().categories, d.id) || {}; UI.modal(t(c.id ? 'menu.editCategory' : 'menu.addCategory'), `<form data-form="category" data-id="${c.id || ''}"><div class="field-row">${UI.field(t('common.nameBs'), 'name', c.name)}${UI.field(t('common.nameEn'), 'nameEn', c.nameEn)}</div>${UI.error()}<div class="modal-foot">${UI.btn(t('common.back'), 'close', { cls: 'light' })}${UI.submit(t('common.save'))}</div></form>`); };
Forms.category = (d, form) => {
  if (d.name.trim().length < 2) return formError(form, t('error.name'));
  const v = editingMenu(), c = byId(v.categories, form.dataset.id), values = { name: d.name.trim(), nameEn: d.nameEn.trim() };
  if (c) Object.assign(c, values); else v.categories.push({ id: newId('k'), ...values });
  Store.save(); UI.closeModal(); render(); UI.toast(t('common.saved'));
};
Actions.categoryMove = d => { const list = editingMenu().categories, i = list.findIndex(c => c.id === d.id), j = i + Number(d.step); if (i < 0 || !list[j]) return; [list[i], list[j]] = [list[j], list[i]]; Store.save(); render(); };
Actions.categoryDelete = d => { const v = editingMenu(), n = v.items.filter(i => i.cat === d.id).length; if (n) { UI.toast(t('menu.categoryNotEmpty', { n: plural(n, 'items') })); return; } UI.confirm(t('menu.deleteCategory'), esc(L(byId(v.categories, d.id))), t('common.delete'), 'categoryDeleteYes', { id: d.id }, 'danger'); };
Actions.categoryDeleteYes = d => { const v = editingMenu(); v.categories = v.categories.filter(c => c.id !== d.id); Store.save(); UI.closeModal(); render(); };

/* ---- Dishes ---- */
let itemPhoto = null; // photo chosen in the open form (small JPEG as text)
Actions.itemOpen = d => {
  const v = editingMenu(), i = byId(v.items, d.id) || { cat: d.cat, art: 'mixed', allergens: [], groups: [], labels: [], parts: [], available: true, price: '' }; itemPhoto = i.photo || null;
  if (!v.categories.length) { UI.toast(t('menu.categoryFirst')); return; }
  UI.modal(t(i.id ? 'menu.editItem' : 'menu.addItem'), `<form data-form="item" data-id="${i.id || ''}" novalidate>
    <div class="row top"><span id="item-preview">${UI.thumb(i)}</span><div class="stack tight grow"><label class="label" for="f-photo">${t('menu.photo')}</label><input id="f-photo" type="file" accept="image/*" data-change="itemPhoto"><div class="field">${`<select name="art" aria-label="${t('menu.drawing')}" data-change="itemArt">${UI.options([...new Set([i.art, ...Object.values(DISHES).map(x => x.art)])].map(a => [a, artLabel(a)]), i.art)}</select>`}<small>${t('menu.photoHint')}</small></div></div></div>
    <div class="field-row">${UI.field(t('common.nameBs'), 'name', i.name)}${UI.field(t('common.nameEn'), 'nameEn', i.nameEn)}</div>
    <div class="field-row">${UI.select(t('menu.category'), 'cat', v.categories.map(c => [c.id, L(c)]), i.cat)}${UI.select(t('menu.food'), 'food', [['', t('menu.foodAuto')], ...state.foods.map(x => [x.id, L(x)]), ['-', t('menu.foodNone')]], i.food || '')}</div>
    <div class="field-row">${UI.money(t('menu.price'), 'price', i.price)}${UI.money(t('menu.was'), 'was', i.was ?? '', { hint: t('menu.wasHint') })}${UI.select(t('menu.saleIn'), 'saleIn', PLACES.map(p => [p, t('place.' + p)]), i.saleIn || 'both')}</div>
    ${UI.area(t('menu.descBs'), 'desc', i.desc, { attrs: 'maxlength="160"' })}${UI.field(t('menu.descEn'), 'descEn', i.descEn)}
    <fieldset class="stack tight"><legend class="label">${t('menu.labels')}</legend><div class="checks">${Object.entries(DISH_LABELS).map(([k, a]) => UI.check(a[isEnglish() ? 1 : 0], 'labels', k, i.labels.includes(k))).join('')}</div></fieldset>
    <div class="field-row">${UI.field(t('menu.highlight'), 'highlight', i.highlight, { hint: t('menu.highlightHint'), attrs: 'maxlength="30"' })}${UI.field(t('menu.highlightEn'), 'highlightEn', i.highlightEn, { attrs: 'maxlength="30"' })}</div>
    ${UI.area(t('menu.parts'), 'parts', i.parts.map(p => p.name + (p.nameEn ? ` | ${p.nameEn}` : '')).join('\n'), { hint: t('menu.partsHint'), attrs: 'rows="3"' })}
    <fieldset class="stack tight"><legend class="label">${t('dish.allergens')}</legend><div class="checks">${Object.entries(ALLERGENS).map(([k, a]) => UI.check(a[isEnglish() ? 1 : 0], 'allergens', k, i.allergens.includes(k))).join('')}</div></fieldset>
    <fieldset class="stack tight"><legend class="label">${t('menu.groups')}</legend><div class="checks">${v.optionGroups.map(g => UI.check(L(g), 'groups', g.id, i.groups.includes(g.id))).join('') || `<p class="muted sm">${t('menu.noGroups')}</p>`}</div></fieldset>
    <div class="checks"><label class="check"><input type="checkbox" name="available" ${i.available ? 'checked' : ''}>${t('menu.available')}</label><label class="check"><input type="checkbox" name="recommended" ${i.recommended ? 'checked' : ''}>${t('menu.recommend')}</label></div>${UI.error()}<div class="modal-foot">${UI.btn(t('common.back'), 'close', { cls: 'light' })}${UI.submit(t('common.save'))}</div></form>`);
};
/** Name of a drawing = first dish that uses it. */
const artLabel = a => TEXTS['art.' + a] ? t('art.' + a) : L(Object.values(DISHES).find(x => x.art === a) || { name: a });
Changes.itemArt = el => { itemPhoto = null; $('#item-preview').innerHTML = UI.thumb({ art: el.value }); };
Changes.itemPhoto = el => shrinkPhoto(el.files[0], 320, photo => { itemPhoto = photo; const p = $('#item-preview'); if (p) p.innerHTML = UI.thumb({ photo }); });
Forms.item = (d, form) => {
  const v = editingMenu(), price = parseMoney(d.price), all = new FormData(form);
  if (d.name.trim().length < 2) return formError(form, t('error.name')); if (!(price > 0 && price < 1000)) return formError(form, t('error.price'));
  const was = d.was.trim() ? parseMoney(d.was) : null, old = byId(v.items, form.dataset.id); if (was !== null && !(was > price)) return formError(form, t('error.was'));
  const top = Guard.maxWas(old); if (was !== null && was > top) { if (old) Guard.log(v, 'price', 'dish', `${old.name}: ${km(was)} (${km(top)})`); return formError(form, old ? t('guard.was', { n: km(top) }) : t('guard.wasNew')); }
  const stop = Guard.check(v, 'dish', [d.name, d.nameEn], true) || Guard.check(v, 'dish', [d.desc, d.descEn, d.highlight, d.highlightEn]); if (stop) return formError(form, stop);
  const parts = d.parts.split('\n').map(x => x.split('|').map(y => y.trim())).filter(x => x[0]).map(([name, nameEn = ''], n) => ({ id: old?.parts.find(p => p.name === name)?.id || newId('p') + n, name, nameEn }));
  const wrong = all.getAll('labels').find(k => LABEL_STOPS[k]?.some(a => all.getAll('allergens').includes(a)));
  if (wrong) return formError(form, t('error.label', { n: t('filter.' + wrong), a: LABEL_STOPS[wrong].filter(a => all.getAll('allergens').includes(a)).map(a => ALLERGENS[a][isEnglish() ? 1 : 0].toLowerCase()).join(', ') }));
  const values = { name: d.name.trim(), nameEn: d.nameEn.trim(), desc: d.desc.trim(), descEn: d.descEn.trim(), cat: d.cat, food: d.food, price, art: d.art, photo: itemPhoto, allergens: all.getAll('allergens'), groups: all.getAll('groups'), available: Boolean(d.available), was, saleIn: d.saleIn, recommended: Boolean(d.recommended), labels: all.getAll('labels'), highlight: d.highlight.trim(), highlightEn: d.highlightEn.trim(), parts };
  if (old && (was || price) > (old.was || old.price)) Object.assign(values, { raisedAt: Date.now(), raisedFrom: top }); // remembered, so a price rise cannot become a false discount
  const before = Alerts.offers(v); if (old) Object.assign(old, values); else v.items.push({ id: newId('i'), ...values });
  saved(myVenue().menuDraft ? 0 : Alerts.send(v, before));
};
/** After saving an offer: says how many customers with this venue as a favourite were told. */
const saved = told => { Store.save(); UI.closeModal(); render(); UI.toast(told ? t('alert.sent', { n: plural(told, 'customers') }) : t('common.saved')); };
Actions.itemDelete = d => UI.confirm(t('menu.deleteItem'), esc(L(byId(editingMenu().items, d.id))), t('common.delete'), 'itemDeleteYes', { id: d.id }, 'danger');
Actions.itemDeleteYes = d => { const v = editingMenu(); v.items = v.items.filter(i => i.id !== d.id); Store.save(); UI.closeModal(); render(); UI.toast(t('common.deleted')); };

/* ---- Option groups (size, extras...) ---- */
Actions.groupsOpen = () => {
  const v = editingMenu();
  UI.modal(t('menu.groups'), `${v.optionGroups.map(g => `<div class="list-line"><div class="grow"><strong>${esc(L(g))}</strong> ${UI.pill(t(g.type === 'single' ? 'menu.single' : 'menu.multi'))}<br><small>${g.choices.map(c => esc(L(c)) + (c.price ? ` +${km(c.price)}` : '')).join(', ')}</small></div>${UI.iconBtn('edit', `${t('common.edit')}: ${L(g)}`, 'groupOpen', { id: g.id })}${UI.iconBtn('trash', `${t('common.delete')}: ${L(g)}`, 'groupDelete', { id: g.id })}</div>`).join('') || `<p class="muted">${t('menu.noGroups')}</p>`}<div class="modal-foot">${UI.btn(t('menu.addGroup'), 'groupOpen', { ic: 'plus' })}</div>`, { sub: t('menu.groupsSub') });
};
Actions.groupOpen = d => {
  const g = byId(editingMenu().optionGroups, d.id) || { type: 'single', choices: [] };
  UI.modal(t(g.id ? 'menu.editGroup' : 'menu.addGroup'), `<form data-form="group" data-id="${g.id || ''}"><div class="field-row">${UI.field(t('common.nameBs'), 'name', g.name)}${UI.field(t('common.nameEn'), 'nameEn', g.nameEn)}</div>${UI.select(t('menu.groupType'), 'type', [['single', t('menu.single')], ['multi', t('menu.multi')]], g.type)}${UI.area(t('menu.choices'), 'choices', g.choices.map(c => `${c.name} | ${c.nameEn || ''} | ${num(c.price, 2)}`).join('\n'), { hint: t('menu.choicesHint'), attrs: 'rows="6"' })}${UI.error()}<div class="modal-foot">${UI.btn(t('common.back'), 'groupsOpen', { cls: 'light' })}${UI.submit(t('common.save'))}</div></form>`);
};
Forms.group = (d, form) => {
  const v = editingMenu(), g = byId(v.optionGroups, form.dataset.id);
  if (d.name.trim().length < 2) return formError(form, t('error.name'));
  const choices = d.choices.split('\n').map(x => x.trim()).filter(Boolean).map((line, n) => { const parts = line.split('|').map(x => x.trim()), price = parts.length > 1 ? parseMoney(parts.at(-1) || 0) : 0; return { id: g?.choices.find(c => c.name === parts[0])?.id || newId('o') + n, name: parts[0], nameEn: parts.length > 2 ? parts[1] : '', price }; });
  if (!choices.length || choices.some(c => !c.name || !(c.price >= 0))) return formError(form, t('error.choices'));
  const values = { name: d.name.trim(), nameEn: d.nameEn.trim(), type: d.type, choices };
  if (g) Object.assign(g, values); else v.optionGroups.push({ id: newId('g'), ...values });
  Store.save(); render(); Actions.groupsOpen(); UI.toast(t('common.saved'));
};
Actions.groupDelete = d => UI.confirm(t('menu.deleteGroup'), t('menu.deleteGroupText'), t('common.delete'), 'groupDeleteYes', { id: d.id }, 'danger');
Actions.groupDeleteYes = d => { const v = editingMenu(); v.optionGroups = v.optionGroups.filter(g => g.id !== d.id); v.items.forEach(i => { i.groups = i.groups.filter(g => g !== d.id); }); Store.save(); render(); Actions.groupsOpen(); };
