'use strict';
/* Choosing a position in a home page row: 1, 2, 3 … with a date when a taken one is free and what else is free now.
   Used by the campaign form of Admin and by the request of a venue. */

/** What the form says now, in the shape that Marketing.positions() takes. */
function posAsk(form) {
  const e = form.elements, old = byId(state.promoRequests, form.dataset.id), v = Venues.get(old?.venueId || form.dataset.venue || e.venue?.value), editing = old?.status === 'approved', s = editing ? Marketing.state(old) : '', days = Number(e.days.value);
  const day = new Date(e.from.value + 'T00:00').getTime(), same = editing && isoDay(old.from) === e.from.value, started = ['active', 'paused'].includes(s), now = Date.now();
  const x = { city: v?.city || e.city?.value, venueId: v?.id, kind: old?.kind || form.dataset.kind || e.kind.value, days: Number.isInteger(days) && days >= 1 && days <= 365 ? days : 1, want: started ? now : same ? old.from : day > now ? day : now, skip: editing ? [old] : [] };
  if (started) x.to = Math.max(now + 1, (days === Math.round((old.to - old.from) / DAY) ? old.to : addDays(old.from, x.days)) + (old.pausedAt ? now - old.pausedAt : 0));
  return x;
}
/** The cards with positions and one sentence about the chosen one. Without `pos` the first free one is chosen. */
function posPicker(x, pos, admin) {
  const list = Marketing.positions(x), now = list.find(p => p.pos === Number(pos)) || list.find(p => p.pos === Marketing.best(x)), end = x.to || addDays(now.at, x.days), say = p => p.free ? t('pos.free') : p.at === Infinity ? t('pos.taken') : t('pos.from', { n: fmtDate(p.at) });
  const own = now.by && now.by.venueId === x.venueId, who = now.by && Venues.get(now.by.venueId)?.name, sooner = now.free ? [] : list.filter(p => p.free || p.at < now.at).sort((a, b) => a.at - b.at || a.pos - b.pos);
  return `<fieldset class="pos-pick" data-pos-pick><legend class="label">${t('pos.title', { n: esc(byId(state.cities, x.city)?.name) })}</legend><div class="pos-cards">${list.map(p => `<label class="pos-card ${p.free ? 'free' : ''}"><input type="radio" name="pos" value="${p.pos}" data-change="posPick" ${p === now ? 'checked' : ''}><b class="num">${p.pos}.</b><span>${say(p)}</span>${admin && p.by ? `<small>${esc(Venues.get(p.by.venueId)?.name)}</small>` : ''}</label>`).join('')}</div>
    <div class="notice ${now.free ? 'green' : 'amber'}" role="status"><p>${now.free ? t(x.to ? 'pos.okNow' : 'pos.ok', { n: now.pos, a: fmtDate(now.at), b: fmtDate(end) }) : `${own ? t(admin ? 'pos.own' : 'pos.ownYou', { n: fmtDate(Marketing.endOf(now.by)) }) : t('pos.busy', { n: now.pos }) + (admin ? ` (${esc(who)})` : '') + '.'} ${now.at === Infinity ? t('pos.other') : `<strong>${t('pos.later', { a: fmtDate(now.at), b: fmtDate(end) })}</strong>`}`}</p>${!now.free && !own && sooner.length ? `<p class="row wrap pos-more"><span>${t('pos.sooner')}</span>${sooner.map(p => `<button type="button" class="chip" data-act="posTake" data-pos="${p.pos}">${p.pos}. ${say(p).toLowerCase()}</button>`).join('')}</p>` : ''}</div></fieldset>`;
}
/** When every position of a town is free, counted from today. Each one opens the request with that position. */
function posFree(v, kind, off) {
  const list = Marketing.positions({ city: v.city, kind, days: state.settings.ads.days[0], want: Date.now() });
  return `<div><p class="label">${t('pos.when', { n: esc(Venues.cityName(v)) })}</p><div class="pos-cards">${list.map(p => `<button type="button" class="pos-card ${p.free ? 'free' : ''}" data-act="adAskOpen" data-kind="${kind}" data-n="0" data-pos="${p.pos}" ${off ? 'disabled' : ''}><b class="num">${p.pos}.</b><span>${p.free ? t('pos.free') : t('pos.from', { n: fmtDate(p.at) })}</span></button>`).join('')}</div></div>`;
}
/** Draws the positions again after a change of venue, place, date or days. The chosen position stays. */
function posRefresh(form, pos = form.elements.pos?.value) { const el = $('[data-pos-pick]', form); if (el) el.outerHTML = posPicker(posAsk(form), pos, Route.role === 'admin'); }
Changes.posPick = el => { posRefresh(el.form, el.value); $(`[name=pos][value="${el.value}"]`)?.focus(); };
Changes.posDate = el => posRefresh(el.form);
Actions.posTake = (d, el) => { const form = el.closest('form'); posRefresh(form, d.pos); $(`[name=pos][value="${d.pos}"]`)?.focus(); };
