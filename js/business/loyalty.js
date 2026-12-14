'use strict';
/* Business: loyalty programme. The venue chooses where stamps are earned and where the reward is used: online, in the venue or both.
   At the table a stamp is added when staff settle the bill, online when the order is delivered or picked up. */

const placeRadios = (name, value, label) => `<fieldset class="stack tight"><legend class="label">${label}</legend><div class="radio-cards">${PLACES.map(k => `<label class="radio-card"><input type="radio" name="${name}" value="${k}" ${value === k ? 'checked' : ''}><span><strong>${t('place.' + k)}</strong><br><small>${t(`loy.${name}.${k}`)}</small></span></label>`).join('')}</div></fieldset>`;
/** The venue asks for tables or online orders that it does not have. */
const loyaltyGap = v => [v.loyalty.earnIn, v.loyalty.useIn].includes('venue') && !v.dineIn ? `<p class="notice amber" style="margin-bottom:16px">${t('loy.needTables')} <a class="link" href="#business/tables">${t('biz.tables')}</a></p>` : [v.loyalty.earnIn, v.loyalty.useIn].includes('online') && !v.delivery && !v.pickup ? `<p class="notice amber" style="margin-bottom:16px">${t('loy.needOnline')} <a class="link" href="#business/settings">${t('biz.settings')}</a></p>` : '';

Pages.business.loyalty = () => {
  const v = myVenue(), r = v.loyalty, cards = state.cards.filter(c => c.venueId === v.id).sort((a, b) => b.stamps - a.stamps || b.visits - a.visits);
  const back = cards.filter(c => c.visits > 1).length, ready = cards.filter(c => c.stamps >= r.goal).length;
  const setup = `<form class="panel stack" data-form="loyalty"><h2>${t('loy.rules')}</h2>${placeRadios('earnIn', r.earnIn, t('loy.earnIn'))}${placeRadios('useIn', r.useIn, t('loy.useIn'))}<div class="field-row">${UI.field(t('loy.goal'), 'goal', r.goal, { type: 'number', attrs: 'min="3" max="12"' })}${UI.money(t('loy.min'), 'minSpend', r.minSpend)}</div>
    <div class="field-row">${UI.select(t('loy.kind'), 'kind', REWARD_KINDS.map(k => [k, t('loy.kind.' + k)]), r.kind, 'data-change="rewardKind"')}<div id="reward-value">${rewardField(v, r.kind)}</div></div>${UI.error()}<div>${UI.submit(t('common.save'))}</div></form>`;
  const toggle = UI.toggle(t(r.active ? 'loy.on' : 'loy.off'), 'loyaltyOn', r.active);
  return workTitle(t('biz.loyalty'), t('loy.sub'), toggle) + loyaltyGap(v) +
    `<div class="kpis">${UI.kpi(t('loy.members'), cards.length, t('loy.membersNote'))}${UI.kpi(t('loy.returning'), cards.length ? Math.round(back / cards.length * 100) + ' %' : '–', t('loy.returningNote', { n: back }))}${UI.kpi(t('loy.readyNow'), ready, t('loy.readyNote'))}${UI.kpi(t('loy.used'), sum(cards, c => c.redeemed), t('loy.usedNote', { n: km(sum(cards, c => c.saved)) }))}</div>
    <div class="grid-2 wide-left"><div class="stack">${setup}
      <section><h2 style="margin-bottom:10px">${t('loy.list')}</h2>${UI.table([t('loy.guest'), t('loy.stamps'), '>' + t('loy.visits'), '>' + t('loy.used'), t('loy.last')], cards.slice(0, 30).map(c => { const u = byId(state.customers, c.customerId); return `<tr><td><strong>${esc(shortName(u?.name))}</strong><small class="num">${maskPhone(u?.phone)}</small></td><td>${c.stamps >= r.goal ? UI.pill(icon('gift') + t('loy.hasReward'), 'green') : `<span class="stamp-track"><i style="width:${c.stamps / r.goal * 100}%"></i></span> <span class="num">${c.stamps}/${r.goal}</span>`}</td><td class="right num">${c.visits}</td><td class="right num">${c.redeemed}</td><td>${fmtDay(c.lastAt)}</td></tr>`; }), t('loy.nobody'))}</section></div>
    <div class="stack"><section class="panel stack"><div><h2>${t('loy.preview')}</h2><p class="sm muted">${t('loy.previewSub')}</p></div>${stampCard(v, Math.ceil(r.goal * .6))}</section>
      <form class="panel stack" data-form="visitAdd"><div><h2>${t('loy.manual')}</h2><p class="sm muted">${t('loy.manualSub')}</p></div>${UI.field(t('common.phone'), 'phone', '', { type: 'tel', attrs: 'placeholder="061 555 110"' })}${UI.money(t('loy.spent'), 'spent', '')}${UI.error()}<div>${UI.submit(t('loy.manualBtn'), 'light')}</div></form></div></div>`;
};
/** The venue sees enough digits to recognise a guest, not the whole number. */
const maskPhone = p => p ? esc(p.slice(0, 3)) + ' ••• ' + esc(p.slice(-3)) : '';
const rewardField = (v, kind) => kind === 'dish' ? UI.select(t('loy.dish'), 'value', v.items.map(i => [i.id, `${L(i)} (${km(i.price)})`]), v.loyalty.dishId) : kind === 'percent' ? UI.field(t('loy.percent'), 'value', v.loyalty.kind === 'percent' ? v.loyalty.value : 20, { type: 'number', attrs: 'min="1" max="100"' }) : UI.money(t('loy.amount'), 'value', v.loyalty.kind === 'amount' ? v.loyalty.value : 10);
Changes.rewardKind = el => { $('#reward-value').innerHTML = rewardField(myVenue(), el.value); };
Changes.loyaltyOn = el => { myVenue().loyalty.active = el.checked; Store.save(); render(); UI.toast(t(el.checked ? 'loy.nowOn' : 'loy.nowOff')); };
Forms.loyalty = (d, form) => {
  const v = myVenue(), goal = Number(d.goal), minSpend = parseMoney(d.minSpend), value = d.kind === 'dish' ? 0 : parseMoney(d.value);
  if (!(Number.isInteger(goal) && goal >= 3 && goal <= 12) || !(minSpend >= 0)) return formError(form, t('error.loyalty'));
  if (d.kind === 'dish' ? !byId(v.items, d.value) : !(value > 0) || d.kind === 'percent' && value > 100) return formError(form, t('error.reward'));
  Object.assign(v.loyalty, { earnIn: d.earnIn, useIn: d.useIn, goal, minSpend, kind: d.kind, value, dishId: d.kind === 'dish' ? d.value : null }); Store.save(); render(); UI.toast(t('common.saved'));
};
/** For guests who ordered from the waiter or by phone. */
Forms.visitAdd = (d, form) => {
  const v = myVenue(), digits = x => String(x).replace(/\D/g, '').replace(/^387/, '0'), u = state.customers.find(c => digits(c.phone) === digits(d.phone)), spent = parseMoney(d.spent);
  if (!phoneOk(d.phone)) return formError(form, t('error.phone')); if (!u) return formError(form, t('error.noGuest'));
  if (!v.loyalty.active) return formError(form, t('loy.off')); if (!(spent >= v.loyalty.minSpend)) return formError(form, t('error.minSpend', { n: km(v.loyalty.minSpend) }));
  if (!Loyalty.visit(v, u.id, spent)) return formError(form, t('error.stampToday'));
  Store.save(); render(); UI.toast(t('loy.stamped', { n: shortName(u.name) }));
};
