'use strict';
/* Business: loyalty programme with four tabs: cards, activity log, workers and rules. Admin opens the same page for any venue.
   The venue chooses where stamps are earned and where the reward is used: online, in the venue or both. */

const Loy = { venueId: '', tab: 'cards', q: '', only: '', size: 25, who: '', what: '', card: '', days: 30, logSize: 40 };
const LOY_TABS = [['cards', 'gift'], ['log', 'history'], ['staff', 'users'], ['rules', 'gear']];
const LOY_TONE = { stamp: 'green', manual: 'blue', plus: 'amber', minus: 'amber', reward: 'accent', back: '', new: 'green', block: 'red', open: 'green', swap: 'amber', remove: 'red', undo: 'amber', rules: '', staff: '', refused: 'red', pin: 'red' };

const placeRadios = (name, value, label) => `<fieldset class="stack tight"><legend class="label">${label}</legend><div class="radio-cards">${PLACES.map(k => `<label class="radio-card"><input type="radio" name="${name}" value="${k}" ${value === k ? 'checked' : ''}><span><strong>${t('place.' + k)}</strong><br><small>${t(`loy.${name}.${k}`)}</small></span></label>`).join('')}</div></fieldset>`;
/** The venue asks for tables or online orders that it does not have. */
const loyaltyGap = v => { const places = [v.loyalty.earnIn, v.loyalty.useIn], key = places.includes('venue') && !v.dineIn ? 'loy.needTables' : places.includes('online') && !v.delivery && !v.pickup ? 'loy.needOnline' : ''; return key ? `<p class="notice amber spaced">${t(key)} ${modulesLink()}</p>` : ''; };
/** The venue sees enough digits to recognise a guest, not the whole number. */
const maskPhone = p => p ? esc(p.slice(0, 3)) + ' ••• ' + esc(p.slice(-3)) : '';
const cardName = c => esc(shortName(Loyalty.owner(c).name || '–'));

/* ---- PIN field. Admin does not need one. ---- */
const demoHint = text => `<p class="demo-hint"><b>DEMO</b> ${text}</p>`;
const pinField = (owner = false) => Route.role === 'admin' ? '' : `<div class="pin-box">${UI.field(t(owner ? 'pin.ownerOne' : 'pin.one'), 'pin', '', { attrs: 'class="pin" inputmode="numeric" maxlength="4" autocomplete="off"' })}${demoHint(t('pin.demo', { n: Staff.of(myVenue()).filter(s => !owner || s.role === 'owner').slice(0, 3).map(s => `${esc(s.name.split(' ')[0])} ${s.pin}`).join(', ') }))}</div>`;
/** Small form in a window: text, own fields, PIN. */
const pinModal = (title, form, d, body, label, { owner = true, cls = '', sub = '' } = {}) => UI.modal(title, `<form class="stack" data-form="${form}"${data(d)} novalidate>${body}${pinField(owner)}${UI.error()}<div class="modal-foot">${UI.btn(t('common.back'), 'close', { cls: 'light' })}${UI.submit(label, cls)}</div></form>`, { sub });
/** Who signs this form? Shows the error and returns null when the PIN is wrong. */
function signer(form, pin, owner = false) { const x = Staff.check(myVenue(), pin, owner); if (x.error) formError(form, x.error); return x.who || null; }
const finish = text => { Store.save(); UI.closeModal(); render(); UI.toast(text); };

Pages.business.loyalty = () => {
  const v = myVenue(); if (Loy.venueId !== v.id) Object.assign(Loy, { venueId: v.id, q: '', only: '', who: '', what: '', card: '', size: 25, logSize: 40 });
  const alerts = Loyalty.alerts(v), acts = moduleSwitch(v, 'loyalty') + UI.btn(t('loy.stampNow'), 'stampOpen', { ic: 'check', attrs: v.loyalty.active ? '' : 'disabled' });
  return workTitle(t('biz.loyalty'), t('loy.sub2'), acts) + loyaltyGap(v) + (v.loyalty.active ? '' : `<p class="notice amber spaced">${t('loy.off')}</p>`) +
    `<div class="filter-bar loy-tabs">${UI.segment(LOY_TABS.map(([k, ic]) => [k, t('loy.tab.' + k) + (k === 'log' ? UI.count(alerts.length) : ''), ic]), Loy.tab, 'loyTab')}</div>${{ cards: loyCards, log: loyLog, staff: loyStaff, rules: loyRules }[Loy.tab](v, alerts)}`;
};
Actions.loyTab = d => { Loy.tab = d.value; render(); };

/* ---------------- Cards ---------------- */
const cardState = (v, c) => c.status !== 'active' ? UI.pill(t('card.' + c.status), c.status === 'blocked' ? 'red' : '') : c.stamps >= v.loyalty.goal ? UI.pill(icon('gift') + t('loy.hasReward'), 'green') : UI.pill(t('card.active'));
const stampTrack = (v, c) => `<span class="stamp-track"><i style="width:${Math.min(100, c.stamps / v.loyalty.goal * 100)}%"></i></span> <span class="num">${c.stamps}/${v.loyalty.goal}</span>`;
const CARD_FILTERS = { '': c => c.status !== 'removed', ready: (c, v) => c.status === 'active' && c.stamps >= v.loyalty.goal, print: c => c.status !== 'removed' && !c.customerId, blocked: c => c.status === 'blocked', removed: c => c.status === 'removed' };
function loyCards(v) {
  const all = Loyalty.of(v), cards = all.filter(CARD_FILTERS['']), back = cards.filter(c => c.visits > 1).length, q = fold(Loy.q.trim()), digits = digitsOf(Loy.q), pick = k => all.filter(c => CARD_FILTERS[k](c, v));
  const list = pick(Loy.only).filter(c => !q || fold(Loyalty.owner(c).name).includes(q) || digits.length > 2 && (c.no.includes(digits) || c.old?.some(x => x.includes(digits)) || digitsOf(Loyalty.owner(c).phone).includes(digits))).sort((a, b) => b.stamps - a.stamps || b.visits - a.visits);
  return `<div class="kpis">${UI.kpi(t('loy.members'), cards.length, t('loy.membersNote'))}${UI.kpi(t('loy.returning'), cards.length ? Math.round(back / cards.length * 100) + ' %' : '–', t('loy.returningNote', { n: back }))}${UI.kpi(t('loy.readyNow'), pick('ready').length, t('loy.readyNote'))}${UI.kpi(t('loy.used'), sum(all, c => c.redeemed), t('loy.usedNote', { n: km(sum(all, c => c.saved)) }))}</div>
    <div class="filter-bar"><input class="input grow" id="loy-q" type="search" data-input="loyQ" value="${esc(Loy.q)}" placeholder="${t('card.search')}" aria-label="${t('card.search')}"><select class="input" id="loy-only" aria-label="${t('common.status')}" data-change="loyOnly">${UI.options(Object.keys(CARD_FILTERS).map(k => [k, `${t('card.only.' + (k || 'all'))} (${pick(k).length})`]), Loy.only)}</select>${UI.btn(t('card.add'), 'cardNew', { ic: 'plus', cls: 'light push' })}</div>
    ${UI.table([t('loy.guest'), t('card.no'), t('loy.stamps'), '>' + t('loy.visits'), '>' + t('loy.used'), t('loy.last'), t('common.status'), ''], list.slice(0, Loy.size).map(c => `<tr><td><strong>${cardName(c)}</strong><small class="num">${maskPhone(Loyalty.owner(c).phone)}${c.customerId ? '' : `, ${t('card.printed').toLowerCase()}`}</small></td><td class="num keep">${Loyalty.show(c.no)}</td><td class="keep">${stampTrack(v, c)}</td><td class="right num">${c.visits}</td><td class="right num">${c.redeemed}</td><td>${c.lastAt ? fmtDay(c.lastAt) : '–'}</td><td>${cardState(v, c)}</td><td class="right">${UI.btn(t('adm.open'), 'cardOpen', { id: c.id, cls: 'light small' })}</td></tr>`), t('loy.nobody'))}${list.length > Loy.size ? UI.btn(t('common.moreN', { n: list.length - Loy.size }), 'loyMore', { key: 'size', cls: 'light block more' }) : ''}`;
}
Inputs.loyQ = el => { Loy.q = el.value; render(); };
Changes.loyOnly = el => { Loy.only = el.value; render(); };
Actions.loyMore = d => { Loy[d.key] += 50; render(); };

/** One card with its own log and everything that can be done with it. */
Actions.cardOpen = d => {
  const v = myVenue(), c = Loyalty.get(d.id), log = Loyalty.logOf(v).filter(e => e.card === c.id).reverse(), on = c.status === 'active', row = (a, b) => `<dt>${a}</dt><dd class="num">${b}</dd>`;
  const acts = [...(on ? [UI.btn(t('loy.manualBtn'), 'stampOpen', { id: c.id, ic: 'check' }), UI.btn(t('loy.useNowStaff'), 'stampOpen', { id: c.id, use: 1, ic: 'gift', cls: 'green', attrs: c.stamps >= v.loyalty.goal ? '' : 'disabled' })] : []), UI.btn(t('loy.printCard'), 'loyCardPrint', { id: c.id, ic: 'printer', cls: 'light' }), UI.btn(t('card.fix'), 'cardFix', { id: c.id, ic: 'edit', cls: 'light' }), UI.btn(t('card.swap'), 'cardAsk', { id: c.id, to: 'swap', cls: 'light' }), UI.btn(t(on ? 'card.block' : 'card.unblock'), 'cardAsk', { id: c.id, to: on ? 'blocked' : 'active', cls: 'light' }), UI.btn(t('card.remove'), 'cardAsk', { id: c.id, to: 'removed', cls: 'danger' })];
  UI.modal(`${cardName(c)} ${cardState(v, c)}`, `<div class="card-top"><div class="card-qr">${QR.svg(Loyalty.show(c.no), t('card.no'))}</div><dl class="detail-list">${row(t('card.no'), `<strong>${Loyalty.show(c.no)}</strong>`)}${c.old?.length ? row(t('card.old'), c.old.map(Loyalty.show).join(', ')) : ''}${row(t('card.kind'), t(c.customerId ? 'card.inApp' : 'card.printed'))}${row(t('common.phone'), maskPhone(Loyalty.owner(c).phone))}${row(t('loy.stamps'), `${c.stamps}/${v.loyalty.goal}`)}${row(t('loy.used'), `${c.redeemed} (${km(c.saved)})`)}${row(t('card.since'), fmtFull(c.joined))}</dl></div>
    ${c.status === 'removed' ? '' : `<div class="card-acts">${acts.join('')}</div>`}
    <h3 class="card-log">${t('loy.tab.log')}</h3>${log.slice(0, 12).map(e => `<div class="list-line ${e.undone ? 'undone' : ''}"><span class="grow"><strong>${t('loy.log.' + e.what)}</strong>${logNote(e) ? `<br><small>${logNote(e)}</small>` : ''}</span><small class="right">${esc(Staff.name(v, e.by))}<br>${fmtWhen(e.at)}</small><b class="num log-d">${logChange(e)}</b></div>`).join('') || `<p class="muted sm">${t('common.nothing')}</p>`}${log.length > 12 ? `<button type="button" class="link" data-act="logCard" data-id="${c.id}">${t('loy.logAll', { n: log.length })}</button>` : ''}`, { wide: true });
};
Actions.logCard = d => { Object.assign(Loy, { tab: 'log', card: d.id, who: '', what: '', days: 0 }); UI.closeModal(); render(); };

/** A new card. If the phone belongs to a Klopa profile, the guest sees it in the app; otherwise it is printed. */
Actions.cardNew = () => pinModal(t('card.add'), 'cardNew', {}, `<p class="sm muted">${t('card.addText')}</p>${UI.field(t('common.name'), 'name', '', { attrs: 'maxlength="40"' })}${UI.field(t('common.phone'), 'phone', '', { type: 'tel', attrs: 'placeholder="061 555 110"' })}`, t('card.add'), { owner: false });
Forms.cardNew = (d, form) => {
  const v = myVenue(); if (d.name.trim().length < 2) return formError(form, t('error.name')); if (!phoneOk(d.phone)) return formError(form, t('error.phone')); const who = signer(form, d.pin); if (!who) return;
  const { c, error } = Loyalty.issue(v, who, { name: d.name.trim(), phone: d.phone.trim() }); if (error) return formError(form, t(error)); finish(t('card.added', { n: Loyalty.show(c.no) })); Actions.cardOpen({ id: c.id });
};
const loyPrintCard = (v, c) => `<div class="qr-card" style="--card:${esc(v.color)}"><header><strong>${esc(v.name)}</strong></header>${QR.svg(Loyalty.show(c.no), t('card.no'))}<b class="link-title num">${Loyalty.show(c.no)}</b><p>${esc(Loyalty.owner(c).name)}<br>${t('loy.guestTitle', { n: plural(v.loyalty.goal, 'stamps') })} ${Loyalty.rewardText(v)}</p>${UI.logo()}</div>`;
Actions.loyCardPrint = d => printHtml(`<div class="card-sheet">${loyPrintCard(myVenue(), Loyalty.get(d.id))}</div>`, 'page');

/* ---- Stamp or reward by hand ---- */
const codeHint = c => c ? demoHint(c.customerId ? t('loy.codeDemo', { n: Loyalty.code(c) }) : t('loy.codeNone')) : '';
Actions.stampOpen = d => {
  const v = myVenue(), r = v.loyalty, c = Loyalty.get(d.id), use = Boolean(d.use), code = r.needCode && (!c || c.customerId);
  pinModal(t(use ? 'loy.useNowStaff' : 'loy.stampNow'), 'stampBy', { id: c?.id || '', use: use ? 1 : '' }, `${use ? `<p class="notice green">${t('loy.useText', { n: Loyalty.rewardText(v), s: plural(r.goal, 'stamps') })}</p>` : `<p class="sm muted">${t('loy.stampText', { n: km(r.minSpend) })}</p>`}
    ${UI.field(t('card.no'), 'no', c ? Loyalty.show(c.no) : '', { attrs: `placeholder="KL-0000-0000" autocomplete="off" data-input="stampNo" ${c ? 'readonly' : ''}` })}
    <div class="field-row">${UI.field(t(r.needBill ? 'loy.billNo' : 'loy.billNoOpt'), 'bill', '', { attrs: 'maxlength="20" autocomplete="off"' })}${UI.money(t('loy.spent'), 'spent', '')}</div>
    ${code ? `<div class="pin-box">${UI.field(t('loy.guestCode'), 'code', '', { hint: t('loy.guestCodeHint'), attrs: 'inputmode="numeric" maxlength="4" autocomplete="off"' })}<div id="code-hint">${codeHint(c)}</div></div>` : ''}`, t(use ? 'loy.useNowStaff' : 'loy.manualBtn'), { owner: false, cls: use ? 'green' : '', sub: c ? cardName(c) : '' });
};
Inputs.stampNo = el => { const box = $('#code-hint'); if (box) box.innerHTML = codeHint(Loyalty.byNo(myVenue(), Loyalty.read(el.value))); };
Forms.stampBy = (d, form) => {
  const v = myVenue(), no = Loyalty.read(d.no), c = Loyalty.byNo(v, no), use = Boolean(form.dataset.use), x = { bill: d.bill.trim(), spent: parseMoney(d.spent), code: d.code };
  if (!no) return formError(form, t('loy.no.number')); if (!c) return formError(form, t(Loyalty.of(v).some(y => y.old?.includes(no)) ? 'loy.no.old' : 'loy.no.card'));
  const who = signer(form, d.pin); if (!who) return; const bad = use ? Loyalty.useBy(v, c, who, x) : Loyalty.stampBy(v, c, who, x);
  if (bad) return formError(form, t(bad, { n: bad === 'loy.no.limit' ? v.loyalty.dayLimit : km(v.loyalty.minSpend) })); finish(t(use ? 'loy.usedNow' : 'loy.stamped', { n: shortName(Loyalty.owner(c).name) }));
};

/* ---- Only the owner ---- */
const whyField = () => UI.field(t('card.why'), 'why', '', { attrs: 'maxlength="100"' });
Actions.cardFix = d => { const c = Loyalty.get(d.id); pinModal(t('card.fix'), 'cardFix', { id: c.id }, `<p class="sm muted">${t('card.fixText')}</p>${UI.field(t('card.fixTo', { n: c.stamps }), 'stamps', c.stamps, { type: 'number', attrs: 'min="0" max="50"' })}${whyField()}`, t('common.save'), { sub: cardName(c) }); };
Forms.cardFix = (d, form) => {
  const v = myVenue(), c = Loyalty.get(form.dataset.id), n = Number(d.stamps); if (d.stamps === '' || !Number.isInteger(n) || n < 0 || n > 50 || n === c.stamps) return formError(form, t('error.stamps')); if (d.why.trim().length < 3) return formError(form, t('error.why'));
  const who = signer(form, d.pin, true); if (!who) return; Loyalty.fix(v, c, who, n - c.stamps, d.why.trim()); finish(t('common.saved'));
};
Actions.cardAsk = d => { const c = Loyalty.get(d.id), k = { swap: 'swap', blocked: 'block', removed: 'remove', active: 'unblock' }[d.to], hard = ['blocked', 'removed'].includes(d.to); pinModal(t('card.' + k), 'cardSet', { id: c.id, to: d.to }, `<p>${t(`card.${k}Text`)}</p>${hard ? whyField() : ''}`, t('card.' + k), { cls: hard ? 'danger' : '', sub: `${cardName(c)}, ${Loyalty.show(c.no)}` }); };
Forms.cardSet = (d, form) => {
  const v = myVenue(), c = Loyalty.get(form.dataset.id), to = form.dataset.to; if ('why' in d && d.why.trim().length < 3) return formError(form, t('error.why')); const who = signer(form, d.pin, true); if (!who) return;
  if (to === 'swap') { Loyalty.swap(v, c, who); finish(t('card.swapped', { n: Loyalty.show(c.no) })); Actions.cardOpen({ id: c.id }); } else { Loyalty.set(v, c, who, to, d.why?.trim() || ''); finish(t('common.saved')); }
};

/* ---------------- Activity log ---------------- */
const logChange = e => e.d ? `${e.d > 0 ? '+' : '−'}${Math.abs(e.d)}` : '';
const logWhy = e => !e.why ? '' : TEXTS[e.why] ? t(e.why, { n: '' }).replace(/\.$/, '') : e.why;
const logNote = e => [esc(logWhy(e)), e.bill ? `${t('loy.bill')} ${esc(e.bill)}` : '', e.spent ? km(e.spent) : '', e.value ? `${t('loy.worth')} ${km(e.value)}` : '', e.what === 'swap' ? `${t('card.old')}: ${esc(e.was)}` : '', e.ref ? t('loy.ref', { n: e.ref }) : '', e.late ? t('loy.lateNote') : ''].filter(Boolean).join(', ');
const loyLogList = v => Loyalty.logOf(v).filter(e => (!Loy.who || e.by === Loy.who) && (!Loy.what || e.what === Loy.what) && (!Loy.card || e.card === Loy.card) && (!Loy.days || e.at > Date.now() - Loy.days * DAY)).reverse();
function alertRow(v, a) {
  const c = Loyalty.get(a.card);
  return `<div class="list-line wrap"><span class="feed-ic red">${icon('flag')}</span><span class="grow"><strong>${t('loy.alert.' + a.kind, { w: esc(Staff.name(v, a.by)), n: a.n })}</strong><br><small>${[c ? `${cardName(c)}, ${Loyalty.show(c.no)}` : '', fmtWhen(a.at)].filter(Boolean).join(', ')}</small></span>${c ? UI.btn(t('loy.seeCard'), 'cardOpen', { id: c.id, cls: 'light small' }) : ''}${UI.btn(t('loy.checked'), 'alertAsk', { id: a.id, cls: 'light small' })}</div>`;
}
function loyLog(v, alerts) {
  const list = loyLogList(v), c = Loyalty.get(Loy.card), people = [...new Set(Loyalty.logOf(v).map(e => e.by))], pick = (key, label, options) => `<select class="input" id="log-${key}" aria-label="${label}" data-change="logPick" data-key="${key}">${UI.options(options, Loy[key])}</select>`;
  return `${alerts.length ? `<section class="panel spaced attention"><div class="panel-head"><div><h2>${t('loy.alerts')} ${UI.count(alerts.length)}</h2><p>${t('loy.alertsSub')}</p></div></div>${alerts.map(a => alertRow(v, a)).join('')}</section>` : ''}
    <div class="filter-bar">${pick('who', t('loy.by'), [['', t('loy.everyone')], ...people.map(id => [id, Staff.name(v, id)])])}${pick('what', t('loy.what'), [['', t('loy.everything')], ...Object.keys(LOY_TONE).map(k => [k, t('loy.log.' + k)])])}${pick('days', t('loy.period'), [[7, t('adm.days7')], [30, t('adm.days30')], [0, t('loy.allTime')]])}${c ? `<button type="button" class="chip active" data-act="logCardOff">${Loyalty.show(c.no)} ×</button>` : ''}${UI.btn(t('rep.csv'), 'logCsv', { ic: 'download', cls: 'light push' })}</div>
    ${UI.table(['>' + t('loy.n'), t('common.date'), t('loy.by'), t('loy.what'), t('card.one'), '>' + t('loy.stamps'), t('loy.details'), ''], list.slice(0, Loy.logSize).map(e => { const x = Loyalty.get(e.card); return `<tr class="${e.undone ? 'undone' : ''}"><td class="right num">${e.n}</td><td class="keep">${fmtWhen(e.at)}</td><td>${esc(Staff.name(v, e.by))}</td><td>${UI.pill(t('loy.log.' + e.what), LOY_TONE[e.what])}</td><td>${x ? `<button type="button" class="link" data-act="cardOpen" data-id="${x.id}">${cardName(x)}</button><small class="num keep">${Loyalty.show(e.no)}</small>` : '–'}</td><td class="right num keep"><strong>${logChange(e)}</strong>${e.left != null ? `<small>${t('loy.leftNow', { n: e.left })}</small>` : ''}</td><td><small class="wrap-text">${logNote(e)}</small></td><td class="right">${Loyalty.canUndo(e) ? UI.btn(t('loy.undo'), 'logUndo', { id: e.id, cls: 'light small' }) : e.undone ? `<small>${t('loy.undone')}</small>` : ''}</td></tr>`; }))}${list.length > Loy.logSize ? UI.btn(t('common.moreN', { n: list.length - Loy.logSize }), 'loyMore', { key: 'logSize', cls: 'light block more' }) : ''}<p class="notice more">${t('loy.logRule')}</p>`;
}
Changes.logPick = el => { Loy[el.dataset.key] = el.dataset.key === 'days' ? Number(el.value) : el.value; Loy.logSize = 40; render(); };
Actions.logCardOff = () => { Loy.card = ''; render(); };
Actions.logCsv = () => { const v = myVenue(); saveCsv(`vjernost-${v.id}.csv`, [[t('loy.n'), t('common.date'), t('loy.time'), t('loy.by'), t('loy.what'), t('card.no'), t('loy.guest'), t('loy.change'), t('loy.stamps'), t('loy.bill'), t('loy.spent'), t('card.why')], ...loyLogList(v).map(e => { const c = Loyalty.get(e.card); return [e.n, isoDay(e.at), fmtTime(e.at), Staff.name(v, e.by), t('loy.log.' + e.what) + (e.undone ? ` (${t('loy.undone')})` : ''), e.no ? Loyalty.show(e.no) : '', c ? Loyalty.owner(c).name : '', e.d ?? '', e.left ?? '', e.bill || '', e.spent ? num(e.spent, 2) : '', logWhy(e)]; })]); };
Actions.logUndo = d => { const e = byId(state.cardLog, d.id); pinModal(t('loy.undoTitle'), 'logUndo', { id: e.id }, `<p>${t('loy.undoText')}</p>`, t('loy.undo'), { sub: `${t('loy.ref', { n: e.n })}: ${t('loy.log.' + e.what)}, ${esc(Staff.name(myVenue(), e.by))}` }); };
Forms.logUndo = (d, form) => { const who = signer(form, d.pin, true); if (!who) return; Loyalty.undo(myVenue(), byId(state.cardLog, form.dataset.id), who); finish(t('loy.undoDone')); };
Actions.alertAsk = d => pinModal(t('loy.checked'), 'alertOk', { id: d.id }, `<p>${t('loy.checkedText')}</p>`, t('loy.checked'));
Forms.alertOk = (d, form) => { const who = signer(form, d.pin, true); if (!who) return; (myVenue().loyOk ||= []).push(form.dataset.id); finish(t('common.saved')); };

/* ---------------- Workers ---------------- */
function loyStaff(v, alerts) {
  const from = Date.now() - 30 * DAY, log = Loyalty.logOf(v).filter(e => e.at > from), did = (s, what) => log.filter(e => e.by === s.id && e.what === what && !e.undone);
  return `<section class="panel spaced"><div class="panel-head"><div><h2>${t('loy.tab.staff')}</h2><p>${t('staff.sub')}</p></div>${UI.btn(t('staff.add'), 'staffOpen', { ic: 'plus' })}</div>${UI.table([t('common.name'), t('staff.role'), '>' + t('staff.stamps'), '>' + t('staff.cards'), '>' + t('staff.rewards'), '>' + t('staff.refused'), '>' + t('loy.alerts'), ''], Staff.of(v).map(s => { const bad = alerts.filter(a => a.by === s.id).length, hand = did(s, 'manual'); return `<tr><td><strong>${esc(s.name)}</strong><small class="num">${esc(s.phone)}</small></td><td>${t('staff.role.' + s.role)}</td><td class="right num">${hand.length}</td><td class="right num">${new Set(hand.map(e => e.card)).size}</td><td class="right num">${did(s, 'reward').length}</td><td class="right num">${did(s, 'refused').length}</td><td class="right">${bad ? UI.pill(bad, 'red') : '–'}</td><td class="right"><span class="row nowrap end">${UI.btn(t('loy.tab.log'), 'staffLog', { id: s.id, cls: 'light small' })}${UI.iconBtn('edit', `${t('common.edit')}: ${s.name}`, 'staffOpen', { id: s.id })}</span></td></tr>`; }))}<small class="under">${t('common.last30')}</small></section>
    <section class="panel"><h2 style="margin-bottom:8px">${t('staff.who')}</h2><ul class="rules">${['rule1', 'rule2', 'rule3', 'rule4'].map(k => `<li>${t('staff.' + k, { n: v.loyalty.dayLimit })}</li>`).join('')}</ul></section>`;
}
Actions.staffLog = d => { Object.assign(Loy, { tab: 'log', who: d.id, what: '', card: '', days: 30 }); render(); };
Actions.staffOpen = d => {
  const v = myVenue(), s = byId(v.staff, d.id) || { name: '', phone: '', role: 'waiter' }, last = s.role === 'owner' && Staff.of(v).filter(x => x.role === 'owner').length === 1;
  pinModal(t(s.id ? 'staff.edit' : 'staff.add'), 'staff', { id: s.id || '' }, `<div class="field-row">${UI.field(t('common.name'), 'name', s.name, { attrs: 'maxlength="40"' })}${UI.field(t('common.phone'), 'phone', s.phone, { type: 'tel', hint: t('staff.phoneHint') })}</div><div class="field-row">${UI.select(t('staff.role'), 'role', STAFF_ROLES.map(k => [k, t('staff.role.' + k)]), s.role, last ? 'disabled' : '')}${UI.field(t(s.id ? 'staff.newPin' : 'staff.pin'), 'newPin', '', { hint: t('staff.pinHint'), attrs: 'inputmode="numeric" maxlength="4" autocomplete="off"' })}</div>${s.id && !last ? `<label class="check"><input type="checkbox" name="gone">${t('staff.remove')}</label>` : ''}`, t('common.save'));
};
Forms.staff = (d, form) => {
  const v = myVenue(), s = byId(v.staff, form.dataset.id), pin = d.newPin.trim(), role = d.role || s?.role || 'waiter';
  if (d.name.trim().length < 2) return formError(form, t('error.name')); if (!phoneOk(d.phone)) return formError(form, t('error.phone')); if ((pin || !s) && !/^\d{4}$/.test(pin)) return formError(form, t('error.pin4'));
  const who = signer(form, d.pin, true); if (!who) return; if (pin && Staff.of(v).some(x => x !== s && x.pin === pin)) return formError(form, t('error.pinUsed'));
  const values = { name: d.name.trim(), phone: d.phone.trim(), role, ...(pin ? { pin } : {}) }, what = !s ? 'staff.logNew' : d.gone ? 'staff.logGone' : pin ? 'staff.logPin' : 'staff.logEdit';
  if (s) Object.assign(s, values, d.gone ? { gone: true, pin: '' } : {}); else v.staff.push({ id: newId('u'), ...values }); Loyalty.log(v, null, 'staff', who.id, { why: `${t(what)}: ${values.name}` }); finish(t('common.saved'));
};

/* ---------------- Rules ---------------- */
function loyRules(v) {
  const r = v.loyalty;
  return `<div class="grid-2 wide-left"><form class="stack" data-form="loyalty" novalidate><section class="panel stack"><h2>${t('loy.rules')}</h2>${placeRadios('earnIn', r.earnIn, t('loy.earnIn'))}${placeRadios('useIn', r.useIn, t('loy.useIn'))}<div class="field-row">${UI.field(t('loy.goal'), 'goal', r.goal, { type: 'number', attrs: 'min="3" max="12"' })}${UI.money(t('loy.min'), 'minSpend', r.minSpend)}</div>
      <div class="field-row">${UI.select(t('loy.kind'), 'kind', REWARD_KINDS.map(k => [k, t('loy.kind.' + k)]), r.kind, 'data-change="rewardKind"')}<div id="reward-value">${rewardField(v, r.kind)}</div></div></section>
      <section class="panel stack"><div><h2>${t('loy.safe')}</h2><p class="sm muted">${t('loy.safeSub')}</p></div>${['needCode', 'needBill'].map(k => `<label class="radio-card"><input type="checkbox" name="${k}" ${r[k] ? 'checked' : ''}><span><strong>${t('loy.' + k)}</strong><br><small>${t(`loy.${k}Text`)}</small></span></label>`).join('')}${UI.field(t('loy.dayLimit'), 'dayLimit', r.dayLimit, { type: 'number', hint: t('loy.dayLimitHint'), attrs: 'min="1" max="200"' })}${pinField(true)}${UI.error()}<div>${UI.submit(t('common.save'))}</div></section></form>
    <section class="panel stack"><div><h2>${t('loy.preview')}</h2><p class="sm muted">${t('loy.previewSub')}</p></div>${stampCard(v, Math.ceil(r.goal * .6))}</section></div>`;
}
const rewardField = (v, kind) => kind === 'dish' ? UI.select(t('loy.dish'), 'value', v.items.filter(i => !i.daily).map(i => [i.id, `${L(i)} (${km(i.price)})`]), v.loyalty.dishId) : kind === 'percent' ? UI.field(t('loy.percent'), 'value', v.loyalty.kind === 'percent' ? v.loyalty.value : 20, { type: 'number', attrs: 'min="1" max="100"' }) : UI.money(t('loy.amount'), 'value', v.loyalty.kind === 'amount' ? v.loyalty.value : 10);
Changes.rewardKind = el => { $('#reward-value').innerHTML = rewardField(myVenue(), el.value); };
Forms.loyalty = (d, form) => {
  const v = myVenue(), goal = Number(d.goal), minSpend = parseMoney(d.minSpend), dayLimit = Number(d.dayLimit), value = d.kind === 'dish' ? 0 : parseMoney(d.value);
  if (!(Number.isInteger(goal) && goal >= 3 && goal <= 12) || !(minSpend >= 0)) return formError(form, t('error.loyalty')); if (!(Number.isInteger(dayLimit) && dayLimit >= 1 && dayLimit <= 200)) return formError(form, t('error.dayLimit'));
  if (d.kind === 'dish' ? !byId(v.items, d.value) : !(value > 0) || d.kind === 'percent' && value > 100) return formError(form, t('error.reward'));
  const who = signer(form, d.pin, true); if (!who) return;
  Object.assign(v.loyalty, { earnIn: d.earnIn, useIn: d.useIn, goal, minSpend, kind: d.kind, value, dishId: d.kind === 'dish' ? d.value : null, needCode: Boolean(d.needCode), needBill: Boolean(d.needBill), dayLimit });
  Loyalty.log(v, null, 'rules', who.id, { why: `${plural(goal, 'stamps')}, ${km(minSpend)}, ${Loyalty.rewardText(v)}` }); Store.save(); render(); UI.toast(t('common.saved'));
};
