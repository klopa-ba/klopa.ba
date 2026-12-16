'use strict';
/* Business: paid promotion on Klopa. The venue asks for a package, Admin approves it. */

const promoTone = { pending: 'amber', approved: 'green', rejected: 'red' };
/** The packages of one kind, with a button to ask for each. */
function adPacks(v, kind) {
  const s = state.settings.ads, off = !Marketing.canAsk(v, kind), own = Marketing.until(v, kind);
  if (!s.selling[kind]) return `<p class="notice">${t('mkt.notSold')}</p>`;
  return `${posFree(v, kind, off)}${own && !off ? `<p class="sm muted">${t('mkt.startsAt', { n: fmtFull(own) })}</p>` : ''}<div class="packages">${s.days.map((d, n) => `<div class="package"><span>${plural(d, 'days')}</span><b class="num">${km(Marketing.price(kind, n, v.city))}</b><small>${t('promo.perDay', { n: km(Marketing.price(kind, n, v.city) / d) })}</small>${UI.btn(t('pos.choose'), 'adAskOpen', { kind, n, cls: 'light', attrs: off ? 'disabled' : '' })}</div>`).join('')}</div>`;
}
const adState = (v, kind) => { const c = Marketing.all(v, kind).filter(Marketing.isLive).sort((a, b) => a.from - b.from)[0], now = c && Marketing.state(c); return c && !v.adsBlocked ? now === 'active' ? UI.pill(t('mkt.until', { p: c.pos, n: fmtDate(c.to) }), 'green') : now === 'paused' ? UI.pill(t('camp.paused'), 'amber') : UI.pill(t('mkt.starts', { p: c.pos, n: fmtDate(c.from) }), 'blue') : Marketing.waiting(v, kind) ? UI.pill(t('promo.pending'), 'amber') : UI.pill(t('mkt.off')); };
/** What a place brought in the last 30 days. */
const adResult = (v, kind) => { const x = Marketing.results(kind, addDays(startOfDay(), -29), addDays(startOfDay(), 1), v); return x.views ? `<p class="sm ad-result">${t('mkt.result30', { v: `<strong>${whole(x.views)}</strong>`, c: `<strong>${whole(x.clicks)}</strong>`, o: `<strong>${x.orders}</strong>`, m: `<strong>${km(x.value)}</strong>` })}</p>` : ''; };
const adsBlockedNote = v => v.adsBlocked ? `<p class="notice red">${t('mkt.blocked')}</p>` : '';

/** The venue's banner that is shown, planned or waiting for approval. */
const bannerNow = v => Banners.of(v) || state.promoRequests.find(r => r.venueId === v.id && r.banner && (r.status === 'pending' || r.status === 'approved' && Marketing.isLive(r)))?.banner;

Pages.business.marketing = () => {
  const v = myVenue(), mine = state.promoRequests.filter(r => r.venueId === v.id).sort((a, b) => b.at - a.at);
  const paid = AD_PLACES.concat('messages').map(k => [k, Marketing.paid(monthStart(), v, [k])]), line = (a, b) => `<div class="list-line"><span class="grow">${a}</span><strong class="num">${b}</strong></div>`;
  return workTitle(t('mkt.title'), t('mkt.sub')) + `<div class="stack">${adsBlockedNote(v)}
    ${AD_PLACES.map(k => `<section class="panel ad-kind"><div class="panel-head"><div class="row top nowrap"><span class="feed-ic amber">${icon(AD_ICON[k])}</span><div><h2>${t('mkt.kind.' + k)}${k === 'banner' ? ` ${UI.pill('Premium', 'amber')}` : ''}</h2><p>${t('mkt.text.' + k, { n: esc(Venues.cityName(v)) })}</p></div></div>${adState(v, k)}</div>${Marketing.fits(v, k) ? '' : `<p class="notice amber">${t('mkt.need.' + k)} <a class="link" href="#business/${k === 'delivery' ? 'delivery' : 'menu'}">${t(k === 'delivery' ? 'biz.delivery' : 'biz.menu')}</a></p>`}${k === 'banner' && bannerNow(v) ? `<div class="banner-mine">${bannerBox(bannerNow(v))}</div>` : ''}${adResult(v, k)}${adPacks(v, k)}</section>`).join('')}
    <section class="panel row between wrap"><div class="row top nowrap"><span class="feed-ic amber">${icon(AD_ICON.messages)}</span><div><h2>${t('mkt.kind.messages')}</h2><p class="sm muted">${t('mkt.text.messages')}</p></div></div><span class="row">${UI.pill(t('msg.have', { n: plural(v.messagesLeft, 'messages') }), v.messagesLeft ? 'green' : '')}<a class="btn light" href="#business/messages">${t('msg.buyTitle')}</a></span></section>
    <div class="grid-2"><section class="panel"><h2 style="margin-bottom:8px">${t('mkt.billAds')}</h2>${paid.filter(x => x[1]).map(([k, n]) => line(t('mkt.kind.' + k), km(n))).join('')}${line(`<strong>${t('mkt.total')}</strong>`, km(sum(paid, x => x[1])))}<a class="link" href="#business/billing">${t('biz.billing')}</a><small style="display:block;margin-top:12px">${t('promo.payNote')}</small></section>
      <section class="panel"><h2 style="margin-bottom:8px">${t('mkt.rules')}</h2><ul class="rules">${['rule1', ...(state.settings.alertsOn ? ['rule2'] : []), 'rule3', 'rule4'].map(k => `<li>${t('mkt.' + k, { n: plural(state.settings.alertDays, 'days'), c: state.settings.alertCut })}</li>`).join('')}</ul></section></div>
    <section class="panel"><h2 style="margin-bottom:8px">${t('promo.history')}</h2>${mine.map(r => `<div class="list-line"><span class="grow"><strong>${t('mkt.kind.' + r.kind)}</strong><br><small>${Marketing.what(r)}, ${r.price ? km(r.price) : t('camp.gift')}${r.from ? `, ${fmtDate(r.from)} – ${fmtDate(r.to)}` : ''}${r.reason ? `<br>${esc(r.reason)}` : ''}</small></span><small>${fmtDay(r.at)}</small>${UI.pill(t('promo.' + r.status), promoTone[r.status])}</div>`).join('') || `<p class="muted sm">${t('common.nothing')}</p>`}</section></div>`;
};
Actions.adAskOpen = d => {
  const v = myVenue(), kind = d.kind, n = Number(d.n), s = state.settings.ads; if (!Marketing.canAsk(v, kind)) return render();
  const want = Math.max(Date.now(), Marketing.until(v, kind)), x = { city: v.city, venueId: v.id, kind, days: s.days[n], want, skip: [] };
  UI.modal(t('mkt.kind.' + kind), `<form class="stack" data-form="adAsk" data-venue="${v.id}" data-kind="${kind}" novalidate><div class="field-row">${UI.select(t('mk.length'), 'days', s.days.map((y, i) => [y, `${plural(y, 'days')}, ${km(Marketing.price(kind, i, v.city))}`]), s.days[n], 'data-change="posDate"')}${UI.field(t('camp.from'), 'from', isoDay(want), { type: 'date', attrs: `min="${isoDay(Date.now())}" data-change="posDate"` })}</div>${posPicker(x, d.pos, false)}${kind === 'banner' ? `<h3>${t('ban.design')}</h3>${Banners.fields(Banners.last(v) || { title: v.name, art: v.art[0] })}` : ''}<p class="sm muted">${t(kind === 'banner' ? 'ban.askNote' : 'pos.askNote')}</p>${UI.error()}<div class="modal-foot">${UI.btn(t('common.back'), 'close', { cls: 'light' })}${UI.submit(t('promo.request'))}</div></form>`, { sub: `${esc(v.name)}, ${esc(Venues.cityName(v))}`, wide: kind === 'banner' });
};
Forms.adAsk = (d, form) => {
  const v = myVenue(), kind = form.dataset.kind, n = state.settings.ads.days.indexOf(Number(d.days)), x = posAsk(form); if (!d.from || d.from < isoDay(Date.now())) return formError(form, t('camp.needDate'));
  const banner = kind === 'banner' ? Banners.read(form) : null; if (banner && banner.title.length < 2) return formError(form, t('error.bannerTitle'));
  const bad = banner && Guard.check(v, 'banner', [banner.title, banner.titleEn, banner.text, banner.textEn]); if (bad) return formError(form, bad);
  if (!Marketing.ask(v, kind, n, Number(d.pos), x.want, banner)) return formError(form, t('pos.failed')); Store.save(); UI.closeModal(); render(); UI.toast(t(state.settings.ads.auto && !banner ? 'feed.promo.approved' : 'promo.sent'));
};
