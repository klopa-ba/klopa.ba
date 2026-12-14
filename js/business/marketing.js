'use strict';
/* Business: paid promotion on Klopa. The venue asks for a package, Admin approves it. */

const promoTone = { pending: 'amber', approved: 'green', rejected: 'red' };
/** The packages of one kind, with a button to ask for each. */
function adPacks(v, kind) {
  const s = state.settings.ads, off = v.status !== 'active' || v.adsBlocked || Marketing.waiting(v, kind) || !Marketing.fits(v, kind);
  return `<div class="packages">${s.days.map((d, n) => `<div class="package"><span>${plural(d, 'days')}</span><b class="num">${km(s[kind][n])}</b><small>${t('promo.perDay', { n: km(s[kind][n] / d) })}</small>${UI.btn(t('promo.request'), 'adAsk', { kind, n, cls: 'light', attrs: off ? 'disabled' : '' })}</div>`).join('')}</div>`;
}
const adState = (v, kind) => Marketing.on(v, kind) ? UI.pill(t('mkt.until', { n: fmtDate(v.ads[kind]) }), 'green') : Marketing.waiting(v, kind) ? UI.pill(t('promo.pending'), 'amber') : UI.pill(t('mkt.off'));
const adsBlockedNote = v => v.adsBlocked ? `<p class="notice red">${t('mkt.blocked')}</p>` : '';

Pages.business.marketing = () => {
  const v = myVenue(), mine = state.promoRequests.filter(r => r.venueId === v.id).sort((a, b) => b.at - a.at), month = new Date(); month.setDate(1); month.setHours(0, 0, 0, 0);
  const ads = Marketing.paid(month.getTime(), v, AD_PLACES), texts = Marketing.paid(month.getTime(), v, ['messages']), free = !v.freeUntil || Plans.isFree(v), plan = free || v.plan.type !== 'subscription' ? 0 : v.plan.value, line = (a, b) => `<div class="list-line"><span class="grow">${a}</span><strong class="num">${b}</strong></div>`;
  return workTitle(t('mkt.title'), t('mkt.sub')) + `<div class="stack">${adsBlockedNote(v)}
    ${AD_PLACES.map(k => `<section class="panel ad-kind"><div class="panel-head"><div class="row top nowrap"><span class="feed-ic amber">${icon(AD_ICON[k])}</span><div><h2>${t('mkt.kind.' + k)}</h2><p>${t('mkt.text.' + k)}</p></div></div>${adState(v, k)}</div>${Marketing.fits(v, k) ? '' : `<p class="notice amber">${t('mkt.need.' + k)} <a class="link" href="#business/${k === 'delivery' ? 'delivery' : 'menu'}">${t(k === 'delivery' ? 'biz.delivery' : 'biz.menu')}</a></p>`}${adPacks(v, k)}</section>`).join('')}
    <section class="panel row between wrap"><div class="row top nowrap"><span class="feed-ic amber">${icon(AD_ICON.messages)}</span><div><h2>${t('mkt.kind.messages')}</h2><p class="sm muted">${t('mkt.text.messages')}</p></div></div><span class="row">${UI.pill(t('msg.have', { n: plural(v.messagesLeft, 'messages') }), v.messagesLeft ? 'green' : '')}<a class="btn light" href="#business/messages">${t('msg.buyTitle')}</a></span></section>
    <div class="grid-2"><section class="panel"><h2 style="margin-bottom:8px">${t('mkt.bill')}</h2>${line(`${t('plan.one')}<br><small>${Plans.text(v)}</small>`, km(plan))}${line(t('mkt.ads'), km(ads))}${line(t('mkt.kind.messages'), km(texts))}${line(`<strong>${t('mkt.total')}</strong>`, km(plan + ads + texts))}<small style="display:block;margin-top:12px">${t('promo.payNote')}</small></section>
      <section class="panel"><h2 style="margin-bottom:8px">${t('mkt.rules')}</h2><ul class="rules">${['rule1', 'rule2', 'rule3', 'rule4'].map(k => `<li>${t('mkt.' + k, { n: plural(state.settings.alertDays, 'days') })}</li>`).join('')}</ul></section></div>
    <section class="panel"><h2 style="margin-bottom:8px">${t('promo.history')}</h2>${mine.map(r => `<div class="list-line"><span class="grow"><strong>${t('mkt.kind.' + r.kind)}</strong><br><small>${Marketing.what(r)}, ${km(r.price)}</small></span><small>${fmtDay(r.at)}</small>${UI.pill(t('promo.' + r.status), promoTone[r.status])}</div>`).join('') || `<p class="muted sm">${t('common.nothing')}</p>`}</section></div>`;
};
Actions.adAsk = d => { if (!Marketing.ask(myVenue(), d.kind, Number(d.n))) return render(); Store.save(); render(); UI.toast(t('promo.sent')); };
