'use strict';
/* Business: paid promotion on Klopa. The venue asks for a package, Admin approves it. */

const promoTone = { pending: 'amber', approved: 'green', rejected: 'red' };
/** The packages of one kind, with a button to ask for each. */
function adPacks(v, kind) {
  const s = state.settings.ads, off = !Marketing.canAsk(v, kind), start = Marketing.freeFrom(v, kind, s.days[0], Math.max(Date.now(), Marketing.until(v, kind)));
  if (!s.selling[kind]) return `<p class="notice">${t('mkt.notSold')}</p>`;
  return `${!off && start > Date.now() + DAY ? `<p class="sm muted">${t('mkt.startsAt', { n: fmtFull(start) })}</p>` : ''}<div class="packages">${s.days.map((d, n) => `<div class="package"><span>${plural(d, 'days')}</span><b class="num">${km(s[kind][n])}</b><small>${t('promo.perDay', { n: km(s[kind][n] / d) })}</small>${UI.btn(t('promo.request'), 'adAsk', { kind, n, cls: 'light', attrs: off ? 'disabled' : '' })}</div>`).join('')}</div>`;
}
const adState = (v, kind) => { const c = Marketing.all(v, kind).filter(Marketing.isLive).sort((a, b) => a.from - b.from)[0], now = c && Marketing.state(c); return c && !v.adsBlocked ? now === 'active' ? UI.pill(t('mkt.until', { n: fmtDate(Marketing.until(v, kind)) }), 'green') : now === 'paused' ? UI.pill(t('camp.paused'), 'amber') : UI.pill(t('mkt.starts', { n: fmtDate(c.from) }), 'blue') : Marketing.waiting(v, kind) ? UI.pill(t('promo.pending'), 'amber') : UI.pill(t('mkt.off')); };
/** What a place brought in the last 30 days. */
const adResult = (v, kind) => { const x = Marketing.results(kind, addDays(startOfDay(), -29), addDays(startOfDay(), 1), v); return x.views ? `<p class="sm ad-result">${t('mkt.result30', { v: `<strong>${whole(x.views)}</strong>`, c: `<strong>${whole(x.clicks)}</strong>`, o: `<strong>${x.orders}</strong>`, m: `<strong>${km(x.value)}</strong>` })}</p>` : ''; };
const adsBlockedNote = v => v.adsBlocked ? `<p class="notice red">${t('mkt.blocked')}</p>` : '';

Pages.business.marketing = () => {
  const v = myVenue(), mine = state.promoRequests.filter(r => r.venueId === v.id).sort((a, b) => b.at - a.at);
  const paid = AD_PLACES.concat('messages').map(k => [k, Marketing.paid(monthStart(), v, [k])]), line = (a, b) => `<div class="list-line"><span class="grow">${a}</span><strong class="num">${b}</strong></div>`;
  return workTitle(t('mkt.title'), t('mkt.sub')) + `<div class="stack">${adsBlockedNote(v)}
    ${AD_PLACES.map(k => `<section class="panel ad-kind"><div class="panel-head"><div class="row top nowrap"><span class="feed-ic amber">${icon(AD_ICON[k])}</span><div><h2>${t('mkt.kind.' + k)}</h2><p>${t('mkt.text.' + k)}</p></div></div>${adState(v, k)}</div>${Marketing.fits(v, k) ? '' : `<p class="notice amber">${t('mkt.need.' + k)} <a class="link" href="#business/${k === 'delivery' ? 'delivery' : 'menu'}">${t(k === 'delivery' ? 'biz.delivery' : 'biz.menu')}</a></p>`}${adResult(v, k)}${adPacks(v, k)}</section>`).join('')}
    <section class="panel row between wrap"><div class="row top nowrap"><span class="feed-ic amber">${icon(AD_ICON.messages)}</span><div><h2>${t('mkt.kind.messages')}</h2><p class="sm muted">${t('mkt.text.messages')}</p></div></div><span class="row">${UI.pill(t('msg.have', { n: plural(v.messagesLeft, 'messages') }), v.messagesLeft ? 'green' : '')}<a class="btn light" href="#business/messages">${t('msg.buyTitle')}</a></span></section>
    <div class="grid-2"><section class="panel"><h2 style="margin-bottom:8px">${t('mkt.billAds')}</h2>${paid.filter(x => x[1]).map(([k, n]) => line(t('mkt.kind.' + k), km(n))).join('')}${line(`<strong>${t('mkt.total')}</strong>`, km(sum(paid, x => x[1])))}<a class="link" href="#business/billing">${t('biz.billing')}</a><small style="display:block;margin-top:12px">${t('promo.payNote')}</small></section>
      <section class="panel"><h2 style="margin-bottom:8px">${t('mkt.rules')}</h2><ul class="rules">${['rule1', ...(state.settings.alertsOn ? ['rule2'] : []), 'rule3', 'rule4'].map(k => `<li>${t('mkt.' + k, { n: plural(state.settings.alertDays, 'days'), c: state.settings.alertCut })}</li>`).join('')}</ul></section></div>
    <section class="panel"><h2 style="margin-bottom:8px">${t('promo.history')}</h2>${mine.map(r => `<div class="list-line"><span class="grow"><strong>${t('mkt.kind.' + r.kind)}</strong><br><small>${Marketing.what(r)}, ${r.price ? km(r.price) : t('camp.gift')}${r.from ? `, ${fmtDate(r.from)} – ${fmtDate(r.to)}` : ''}${r.reason ? `<br>${esc(r.reason)}` : ''}</small></span><small>${fmtDay(r.at)}</small>${UI.pill(t('promo.' + r.status), promoTone[r.status])}</div>`).join('') || `<p class="muted sm">${t('common.nothing')}</p>`}</section></div>`;
};
Actions.adAsk = d => { if (!Marketing.ask(myVenue(), d.kind, Number(d.n))) return render(); Store.save(); render(); UI.toast(t('promo.sent')); };
