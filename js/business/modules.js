'use strict';
/* Business: the page where a venue switches modules on and off. Loaded after the other business pages, because it guards them. */

Pages.business.modules = () => {
  const v = myVenue(), card = m => { const on = Modules.on(v, m.id), name = t(m.label); return `<article class="panel module ${on ? '' : 'off'}"><span class="feed-ic ${on ? 'green' : ''}">${icon(m.icon)}</span><div class="grow"><h3>${name}</h3><p>${t('mod.text.' + m.id)}</p>${m.page && (on || m.setup) ? `<a class="link" href="#business/${m.page}">${t(on ? 'mod.open' : 'mod.prepare')}</a>` : ''}</div>${UI.toggle(name, 'module', on, { id: m.id }, true)}</article>`; };
  return workTitle(t('mod.title'), t('mod.sub')) + MODULE_GROUPS.map(g => { const list = MODULES.filter(m => m.group === g); return `<section class="module-group"><div class="row between"><h2>${t('mod.group.' + g)}</h2><small>${t('mod.count', { a: list.filter(m => Modules.on(v, m.id)).length, b: list.length })}</small></div><div class="module-grid">${list.map(card).join('')}</div></section>`; }).join('') + `<p class="notice">${t('mod.always')}</p>`;
};
/** Used by every on/off switch in Business, so the same rules count everywhere. */
function switchModule(id, on) {
  const v = myVenue(), problem = on ? '' : Modules.problem(v, id); if (problem) { render(); UI.toast(t(problem)); return; }
  Modules.set(v, id, on); Store.save(); render();
  const name = t(MODULES.find(m => m.id === id).label), left = id === 'reservations' && !on ? Bookings.ahead(v).length : 0;
  UI.toast(on && id === 'tables' && !v.tables.length ? t('table.addFirst') : left ? t('book.offKeep', { n: plural(left, 'bookings') }) : t(on ? 'mod.nowOn' : 'mod.nowOff', { n: name }));
}
Changes.module = el => switchModule(el.dataset.id, el.checked);
Actions.moduleOn = d => switchModule(d.id, true);

/* A page of a module that is off shows one button instead of its content. */
for (const m of MODULES.filter(x => x.page && !x.setup)) {
  const page = Pages.business[m.page];
  Pages.business[m.page] = param => Modules.on(myVenue(), m.id) ? page(param) : workTitle(t(m.label)) + UI.empty(t('mod.offTitle'), t('mod.text.' + m.id), UI.btn(t('table.turnOn'), 'moduleOn', { id: m.id }));
}
