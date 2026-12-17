'use strict';
/* Modules are switched on and off only by Admin, on the page of the venue. This file also guards the Business pages, so it is loaded after them. */

/** Shown in Admin under the venue's Moduli. */
const modulesPage = () => {
  const v = myVenue(), card = m => {
    if (channels.includes(m.id)) return `<article class="panel module"><div class="grow"><h3>${t(m.label)}</h3><p>${t('mod.text.'+m.id)}</p><a class="link" href="${setupLink(v)}">${t('mix.setup')}</a></div></article>`;
    const on = Modules.on(v, m.id), paid = Modules.paid(v, m.id), ends = m.sub && m.sub !== 'menu' ? Subs.endsAt(v, m.sub) : 0, name = t(m.label), asked = !paid && Asks.waiting(v).some(r => r.kind === 'on' && r.ref === m.sub);
    const note = !paid ? `<p class="price-note">${t('mod.notPaid', { n: km(state.settings.services[m.sub]) })}</p>` : ends ? `<p class="price-note">${t('sub.until', { n: fmtDate(addDays(ends, -1)) })}</p>` : '';
    return `<article class="panel module ${on ? '' : 'off'}"><span class="feed-ic ${on ? 'green' : ''}">${icon(m.icon)}</span><div class="grow"><h3>${name}</h3><p>${t('mod.text.' + m.id)}</p>${note}${paid && m.page && (on || m.setup) ? `<a class="link" href="#business/${m.page}">${t(on ? 'mod.open' : 'mod.prepare')}</a>` : ''}</div>${paid ? UI.toggle(name, 'module', on, { id: m.id }, true) : asked ? UI.pill(t('ask.waiting'), 'amber') : `<a class="btn light small" href="#business/billing">${t('shop.package')}</a>`}</article>`;
  };
  return workTitle(t('mod.title'), t('mod.sub')) + MODULE_GROUPS.map(g => { const list = MODULES.filter(m => m.group === g); return `<section class="module-group"><div class="row between"><h2>${t('mod.group.' + g)}</h2><small>${t('mod.count', { a: list.filter(m => Modules.on(v, m.id)).length, b: list.length })}</small></div><div class="module-grid">${list.map(card).join('')}</div></section>`; }).join('') + `<p class="notice row between wrap"><span>${t('mod.always')}</span><a class="link" href="#business/billing">${t('biz.billing')}</a></p>`;
};
/** Used by every on/off switch on the pages that Admin opens for a venue, so the same rules count everywhere. */
function switchModule(id, on) {
  if (Route.role !== 'admin') return render();
  if (channels.includes(id)) return go('admin','venue',myVenue().id+'~services'); const v = myVenue(), problem = on ? (Modules.paid(v, id) ? '' : 'mod.needPaid') : Modules.problem(v, id); if (problem) { render(); UI.toast(t(problem)); return; }
  Modules.set(v, id, on); Crm.log(v, on ? 'on' : 'off', id); Store.save(); render();
  const name = t(MODULES.find(m => m.id === id).label), left = id === 'reservations' && !on ? Bookings.ahead(v).length : 0;
  UI.toast(on && id === 'tables' && !v.tables.length ? t('table.addFirst') : left ? t('book.offKeep', { n: plural(left, 'bookings') }) : t(on ? 'mod.nowOn' : 'mod.nowOff', { n: name }));
}
Changes.module = el => switchModule(el.dataset.id, el.checked);
Actions.moduleOn = d => switchModule(d.id, true);

/* A page of a module that is off, or not in the subscription, shows one button instead of its content. */
for (const m of MODULES.filter(x => x.page)) {
  const page = Pages.business[m.page];
  Pages.business[m.page] = param => {
    const v = myVenue(), admin = Route.role === 'admin', empty = (title, btn) => workTitle(t(m.label)) + UI.empty(title, t('mod.text.' + m.id), btn); if (m.id === 'reservations' && Bookings.ahead(v).length) return page(param);
    const ask = (kind, ref) => Asks.waiting(v).some(r => r.kind === kind && r.ref === ref) ? UI.pill(t('ask.waiting'), 'amber') : UI.btn(t('ask.one'), 'planAsk', { kind, ref });
    if (admin && m.setup) return page(param);
    if (!Modules.paid(v, m.id)) return empty(t('mod.notPaidTitle'), `<p><strong>${km(state.settings.services[m.sub])} / ${t('common.month')}</strong></p>${admin ? `<a class="btn light" href="#business/billing">${t('shop.package')}</a>` : ask('on', m.sub)}`);
    return m.setup && admin || Modules.on(v, m.id) ? page(param) : empty(t('mod.offTitle'), admin ? UI.btn(t('table.turnOn'), 'moduleOn', { id: m.id }) : ask('module', m.id));
  };
}
