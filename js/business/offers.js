'use strict';
/* Business: own offers (codes, free delivery, recommended dishes, message) and the paid place on the home page. */

const promoStatusTone = { on: 'green', off: '', ended: '', used: 'amber' };
let offerPlace = ''; // '' = all, or one of PLACES
const placeSelect = (change, id, value, label, locked = false) => `<select class="input place-pick" data-change="${change}" data-id="${id}" aria-label="${esc(label)}" ${locked ? 'disabled' : ''}>${UI.options(PLACES.map(p => [p, t('place.' + p)]), value)}</select>`;
Actions.offerPlace = d => { offerPlace = d.value; render(); };

/** What the venue offers its guests, split by where it works. Nothing here costs a fee to Klopa; the venue pays for its own discounts. */
function offersOwn(v) {
  const free = Venues.zones(v).filter(z => z.free), picks = v.items.filter(i => i.recommended), sale = v.items.filter(Sale.on), fits = p => !offerPlace || offerPlace === p, codes = v.promos.filter(p => fits(p.where)), cuts = sale.filter(i => fits(i.saleIn)), loyal = v.loyalty.active;
  const all = [...v.promos.map(p => p.where), ...sale.map(i => i.saleIn), ...(free.length ? ['online'] : []), ...(loyal ? [v.loyalty.earnIn] : []), ...(v.notice ? [v.noticeIn] : [])], count = p => all.filter(x => !p || x === p).length;
  const dish = (i, extra = '') => `<div class="list-line">${UI.thumb(i, 'sm')}<span class="grow"><strong>${esc(L(i))}</strong></span><span class="num">${priceTag(i)}</span>${extra}${UI.iconBtn('edit', `${t('common.edit')}: ${L(i)}`, 'itemOpen', { id: i.id })}</div>`;
  const panels = [
    fits('online') && `<section class="panel"><div class="panel-head"><h2>${t('free.title')}</h2>${placePill('online')}</div>${free.length ? free.map(z => `<div class="list-line"><i class="zone-key z${z.n}">${z.n}</i><span class="grow">${t('zone.n', { n: z.n })}</span><strong>${t('free.from', { n: km(z.free) })}</strong></div>`).join('') : `<p class="muted sm">${t('free.none')}</p>`}<a class="link" href="#business/delivery">${t('free.change')}</a></section>`,
    fits(v.loyalty.earnIn) && `<section class="panel"><div class="panel-head"><h2>${t('biz.loyalty')}</h2>${placePill(v.loyalty.earnIn)}</div><p>${loyal ? `${t('loy.guestTitle', { n: plural(v.loyalty.goal, 'stamps') })} <strong>${Loyalty.rewardText(v)}</strong>` : t('offer.loyaltyOff')}</p>${['earnIn', 'useIn'].map(k => `<div class="list-line"><span class="grow">${t('loy.' + k)}</span>${placeSelect('loyaltyPlace', k, v.loyalty[k], t('loy.' + k))}</div>`).join('')}<a class="link" href="#business/loyalty">${t('biz.loyalty')}</a></section>`,
    fits(v.noticeIn) && `<form class="panel stack" data-form="notice"><div class="panel-head" style="margin:0"><div><h2>${t('offer.notice')}</h2><p>${t('offer.noticeSub')}</p></div>${placePill(v.noticeIn)}</div>${UI.field(t('offer.noticeBs'), 'notice', v.notice, { attrs: 'maxlength="120"' })}${UI.field(t('offer.noticeEn'), 'noticeEn', v.noticeEn, { attrs: 'maxlength="120"' })}${UI.select(t('offer.noticeIn'), 'noticeIn', PLACES.map(p => [p, t('place.' + p)]), v.noticeIn)}<div>${UI.submit(t('common.save'))}</div></form>`,
    `<section class="panel"><div class="panel-head"><div><h2>${t('offer.sale')}</h2><p>${t('offer.saleSub')}</p></div><a class="link" href="#business/menu">${t('biz.menu')}</a></div>${cuts.map(i => dish(i, placeSelect('salePlace', i.id, i.saleIn, `${t('place.where')}: ${L(i)}`))).join('') || `<p class="muted sm">${t('offer.noSale')}</p>`}</section>`,
    fits('both') && `<section class="panel"><div class="panel-head"><div><h2>${t('dish.picks')}</h2><p>${t('offer.picksSub')}</p></div>${placePill('both')}</div>${picks.map(i => dish(i)).join('') || `<p class="muted sm">${t('offer.noPicks')}</p>`}</section>`,
  ].filter(Boolean);
  return `<section class="panel place-bar"><div><h2>${t('place.where')}</h2><p class="sm muted">${t('place.hint.' + (offerPlace || 'all'))}</p></div>${UI.segment([['', `${t('board.all')} (${count()})`], ...PLACES.map(p => [p, `${t('place.' + p)} (${count(p)})`, { online: 'bike', venue: 'table', both: 'check' }[p]])], offerPlace, 'offerPlace')}</section>
    <section class="panel"><div class="panel-head"><div><h2>${t('code.title')}</h2><p>${t('code.sub')}</p></div>${UI.btn(t('code.add'), 'codeOpenEdit', { ic: 'plus' })}</div>${UI.table([t('code.one'), t('code.discount'), t('place.where'), t('code.rules'), '>' + t('code.uses'), '>' + t('code.given'), t('common.status'), ''], codes.map(p => { const uses = Promos.uses(v, p), s = Promos.status(v, p); return `<tr><td><strong class="code-name">${esc(p.code)}</strong><small>${t(p.open ? 'code.public' : 'code.private')}</small></td><td>${Promos.text(p)}</td><td>${placeSelect('codePlace', p.id, p.where, `${t('place.where')}: ${p.code}`, p.kind === 'delivery')}</td><td><small class="wrap-text">${Promos.rules(p) || '–'}</small></td><td class="right num">${uses.length}${p.limit ? `/${p.limit}` : ''}</td><td class="right num">${km(sum(uses, o => o.promoCut || 0))}</td><td>${UI.pill(t('code.status.' + s), promoStatusTone[s])}</td><td class="right">${UI.btn(t('common.edit'), 'codeOpenEdit', { id: p.id, cls: 'light small' })}</td></tr>`; }), t('code.none'))}</section>
    <div class="offer-panels">${panels.join('')}</div>`;
}
Changes.codePlace = el => { byId(myVenue().promos, el.dataset.id).where = el.value; Store.save(); render(); UI.toast(t('place.saved', { n: t('place.' + el.value).toLowerCase() })); };
Changes.loyaltyPlace = el => { myVenue().loyalty[el.dataset.id] = el.value; Store.save(); render(); UI.toast(t('place.saved', { n: t('place.' + el.value).toLowerCase() })); };
Changes.salePlace = el => { byId(myVenue().items, el.dataset.id).saleIn = el.value; Store.save(); render(); UI.toast(t('place.saved', { n: t('place.' + el.value).toLowerCase() })); };
Forms.notice = d => { Object.assign(myVenue(), { notice: d.notice.trim(), noticeEn: d.noticeEn.trim(), noticeIn: d.noticeIn }); Store.save(); render(); UI.toast(t('common.saved')); };

/* ---------------- Codes ---------------- */
Actions.codeOpenEdit = d => {
  const v = myVenue(), p = byId(v.promos, d.id) || { where: offerPlace || 'online', kind: 'percent', value: 10, min: 15, max: null, once: true, open: true, active: true, until: addDays(startOfDay(), 30) };
  UI.modal(t(p.id ? 'code.edit' : 'code.add'), `<form data-form="promoCode" data-id="${p.id || ''}" novalidate>${p.id ? `<p class="code-big">${esc(p.code)}</p>` : UI.field(t('code.one'), 'code', '', { hint: t('code.hint'), attrs: 'maxlength="20" autocomplete="off" style="text-transform:uppercase"' })}
    <div class="field-row">${UI.select(t('code.kind'), 'kind', PROMO_KINDS.map(k => [k, t('code.kind.' + k)]), p.kind, 'data-change="promoKind"')}<div id="promo-value">${promoValue(p.kind, p)}</div></div>
    <fieldset class="stack tight place-choice"><legend class="label">${t('place.where')}</legend><div class="radio-cards">${PLACES.map(k => `<label class="radio-card"><input type="radio" name="where" value="${k}" ${p.where === k ? 'checked' : ''}><span><strong>${t('place.' + k)}</strong><br><small>${t('place.hint.' + k)}</small></span></label>`).join('')}</div></fieldset>
    <div class="field-row">${UI.money(t('code.min'), 'min', p.min)}${UI.field(t('code.until'), 'until', p.until ? isoDay(p.until) : '', { type: 'date', hint: t('code.untilHint') })}${UI.field(t('code.limit'), 'limit', p.limit ?? '', { type: 'number', hint: t('code.limitHint'), attrs: 'min="1"' })}</div>
    <div class="checks">${[['once', 'code.once1'], ['open', 'code.openLabel'], ['active', 'code.active']].map(([k, label]) => `<label class="check"><input type="checkbox" name="${k}" ${p[k] ? 'checked' : ''}>${t(label)}</label>`).join('')}</div>${UI.error()}
    <div class="modal-foot">${p.id ? UI.btn(t('common.delete'), 'codeDelete', { id: p.id, cls: 'danger' }) : ''}${UI.btn(t('common.back'), 'close', { cls: 'light' })}${UI.submit(t('common.save'))}</div></form>`);
};
const promoValue = (kind, p = {}) => kind === 'delivery' ? `<p class="notice">${t('code.deliveryHint')}</p>` : kind === 'percent' ? `<div class="field-row">${UI.field(t('code.percent'), 'value', p.kind === 'percent' ? num(p.value) : 10, { attrs: 'inputmode="decimal"' })}${UI.money(t('code.max'), 'max', p.max ?? '')}</div>` : UI.money(t('code.amount'), 'value', p.kind === 'amount' ? p.value : 5);
Changes.promoKind = el => { $('#promo-value').innerHTML = promoValue(el.value); };
Forms.promoCode = (d, form) => {
  const v = myVenue(), p = byId(v.promos, form.dataset.id), code = p?.code || d.code.trim().toUpperCase(), value = d.kind === 'delivery' ? 0 : parseMoney(d.value), min = d.min.trim() ? parseMoney(d.min) : 0, max = d.max?.trim() ? parseMoney(d.max) : null, limit = d.limit ? Number(d.limit) : null;
  if (!/^[A-Z0-9ČĆŠŽĐ]{3,20}$/.test(code)) return formError(form, t('error.code')); if (!p && Promos.find(v, code)) return formError(form, t('error.codeTaken'));
  if (d.kind !== 'delivery' && !(value > 0) || d.kind === 'percent' && value > 100 || !(min >= 0) || max !== null && !(max > 0) || limit !== null && !(Number.isInteger(limit) && limit > 0)) return formError(form, t('error.codeValues'));
  if (d.kind === 'amount' && min < value) return formError(form, t('error.codeMin'));
  const values = { code, where: d.kind === 'delivery' ? 'online' : d.where, kind: d.kind, value, min, max, limit, until: d.until ? new Date(d.until + 'T00:00').getTime() : null, once: Boolean(d.once), open: Boolean(d.open), active: Boolean(d.active) };
  if (p) Object.assign(p, values); else v.promos.push({ id: newId('d'), ...values }); Store.save(); UI.closeModal(); render(); UI.toast(t('common.saved'));
};
Actions.codeDelete = d => UI.confirm(t('code.deleteTitle'), t('code.deleteText'), t('common.delete'), 'codeDeleteYes', { id: d.id }, 'danger');
Actions.codeDeleteYes = d => { const v = myVenue(); v.promos = v.promos.filter(p => p.id !== d.id); Store.save(); UI.closeModal(); render(); UI.toast(t('common.deleted')); };

/* ---------------- Page ---------------- */
const promoTone = { pending: 'amber', approved: 'green', rejected: 'red' };
Pages.business.promotions = () => {
  const v = myVenue(), mine = state.promoRequests.filter(r => r.venueId === v.id).sort((a, b) => b.at - a.at), waiting = mine.some(r => r.status === 'pending');
  return workTitle(t('biz.promotions'), t('offer.sub')) + `<div class="stack">${offersOwn(v)}${offerPlace && offerPlace !== 'online' ? '</div>' : `<h2 class="offer-split">${t('promo.title')}</h2><p class="sm muted">${t('promo.sub')}</p>${Venues.isFeatured(v) ? `<p class="notice green">${t('promo.active', { n: fmtDate(v.featuredUntil) })}</p>` : `<p class="notice">${t('promo.inactive')}</p>`}
    <section class="panel"><h2 style="margin-bottom:14px">${t('promo.packages')}</h2><div class="packages">${state.settings.promo.map(([days, price]) => `<div class="package"><span>${plural(days, 'days')}</span><b class="num">${km(price)}</b><small>${t('promo.perDay', { n: km(price / days) })}</small>${UI.btn(t('promo.request'), 'promoRequest', { days, price, cls: 'light', attrs: waiting || v.status !== 'active' ? 'disabled' : '' })}</div>`).join('')}</div><small style="display:block;margin-top:12px">${t('promo.payNote')}</small></section>
    <section class="panel"><h2 style="margin-bottom:8px">${t('promo.history')}</h2>${mine.map(r => `<div class="list-line"><span class="grow">${plural(r.days, 'days')}, ${km(r.price)}</span><small>${fmtDay(r.at)}</small>${UI.pill(t('promo.' + r.status), promoTone[r.status])}</div>`).join('') || `<p class="muted sm">${t('common.nothing')}</p>`}</section></div>`}`;
};
Actions.promoRequest = d => { const v = myVenue(); if (state.promoRequests.some(r => r.venueId === v.id && r.status === 'pending')) return; state.promoRequests.push({ id: newId('q'), venueId: v.id, days: Number(d.days), price: Number(d.price), status: 'pending', at: Date.now() }); Store.save(); render(); UI.toast(t('promo.sent')); };
