'use strict';
/* Business: daily offer, menu languages, Google reviews and the order ticket for the staff. */

/* ---------------- Card with a QR code for a link, to print and put on a table or in the window ---------------- */
const linkCard = (v, url, title, text) => `<div class="qr-card" style="--card:${esc(v.color)}"><header><strong>${esc(v.name)}</strong></header>${QR.svg(url, title)}<b class="link-title">${title}</b><p>${text}</p>${UI.logo()}</div>`;
const CARDS = {
  daily: v => [venueLink(v, 'daily=1'), t('daily.title'), t('card.dailyText')], rate: v => [venueLink(v, 'rate=1'), t('card.rate'), t('card.rateText')], menu: v => [venueLink(v, 'menu=1'), t('card.menu'), t('card.menuText')],
  en: v => [venueLink(v, 'lang=en'), 'Menu', 'Scan the code to read the menu in English.'], de: v => [venueLink(v, 'lang=de'), 'Speisekarte', 'Code scannen und die Karte auf Deutsch lesen.'], tr: v => [venueLink(v, 'lang=tr'), 'Menü', 'Kodu okutun, menüyü Türkçe okuyun.'],
};
const cardBox = (v, kind) => `<div class="card-box">${linkCard(v, ...CARDS[kind](v))}<div class="row wrap">${UI.btn(t('card.print'), 'cardPrint', { kind, ic: 'printer', cls: 'light small' })}${UI.btn(t('card.copy'), 'linkCopy', { url: CARDS[kind](v)[0], ic: 'link', cls: 'light small' })}</div></div>`;
/** Four equal cards on one sheet. */
Actions.cardPrint = d => { const v = myVenue(); printHtml(`<div class="card-sheet">${linkCard(v, ...CARDS[d.kind](v)).repeat(4)}</div>`, 'page'); };
Actions.linkCopy = async d => { try { await navigator.clipboard.writeText(d.url); UI.toast(t('venue.copied')); } catch { UI.modal(t('card.copy'), `<p class="sm" style="overflow-wrap:anywhere">${esc(d.url)}</p>`); } };
/** Only Admin sees the switch. */
const moduleSwitch = (v, id) => Route.role !== 'admin' || channels.includes(id) ? '' : UI.toggle(t(Modules.on(v, id) ? 'mod.isOn' : 'mod.isOff'), 'module', Modules.on(v, id), { id });
/** Where to go when a service is off: Admin to the switches, the venue to the page where it can ask. */
const modulesLink = () => Route.role === 'admin' ? `<a class="link" href="#business/modules">${t('mod.title')}</a>` : `<a class="link" href="#business/billing">${t('mod.askLink')}</a>`;

/* ---------------- Daily offer ---------------- */
const dailyPill = i => i.daily ? UI.pill(`${t('biz.daily')}: ${WEEK.filter(d => i.daily.includes(d)).map(d => dayName(d).slice(0, 3).toLowerCase()).join(', ')}`, 'blue') : '';
Pages.business.daily = () => {
  const v = myVenue(), today = new Date().getDay();
  return workTitle(t('biz.daily'), t('daily.sub'), moduleSwitch(v, 'daily') + UI.btn(t('daily.add'), 'dailyOpen', { ic: 'plus' })) + `<div class="grid-2 wide-left"><div class="stack">${WEEK.map(d => { const list = Daily.of(v, d); return `<section class="panel"><div class="panel-head"><h2>${dayName(d)}${d === today ? ` ${UI.pill(t('day.today'), 'green')}` : ''}</h2>${UI.iconBtn('plus', `${t('daily.add')}: ${dayName(d)}`, 'dailyOpen', { day: d })}</div>${list.map(i => `<div class="list-line">${UI.thumb(i, 'sm')}<span class="grow"><strong>${esc(L(i))}</strong>${i.desc ? `<br><small>${esc(L(i, 'desc'))}</small>` : ''}</span><b class="num">${km(i.price)}</b>${UI.iconBtn('edit', `${t('common.edit')}: ${L(i)}`, 'dailyOpen', { id: i.id })}</div>`).join('') || `<p class="muted sm">${t('daily.none')}</p>`}</section>`; }).join('')}</div>
    <div class="stack"><section class="panel stack"><div><h2>${t('daily.link')}</h2><p class="sm muted">${t('daily.linkText')}</p></div>${cardBox(v, 'daily')}<a class="link" href="#customer/daily/${v.id}">${t('daily.open')}</a></section></div></div>`;
};
Actions.dailyOpen = d => {
  const v = myVenue(), i = byId(v.items, d.id) || { daily: d.day != null ? [Number(d.day)] : [1, 2, 3, 4, 5], cat: v.categories[0]?.id }; if (!v.categories.length) { UI.toast(t('menu.categoryFirst')); return; }
  UI.modal(t(i.id ? 'daily.edit' : 'daily.add'), `<form data-form="daily" data-id="${i.id || ''}" novalidate>${i.id ? '' : UI.select(t('daily.from'), 'copy', [['', t('daily.new')], ...v.items.filter(x => !x.daily).map(x => [x.id, `${L(x)} (${km(x.price)})`])], '', 'data-change="dailyCopy"')}
    <div class="field-row">${UI.field(t('common.nameBs'), 'name', i.name)}${UI.field(t('common.nameEn'), 'nameEn', i.nameEn)}</div>${UI.field(t('menu.descBs'), 'desc', i.desc, { attrs: 'maxlength="160"' })}${UI.field(t('menu.descEn'), 'descEn', i.descEn, { attrs: 'maxlength="160"' })}
    <div class="field-row">${UI.money(t('daily.price'), 'price', i.price ?? '')}${UI.select(t('menu.category'), 'cat', v.categories.map(c => [c.id, L(c)]), i.cat)}</div>
    <fieldset class="stack tight"><legend class="label">${t('daily.days')}</legend><div class="checks">${WEEK.map(x => UI.check(dayName(x), 'days', x, i.daily.includes(x))).join('')}</div></fieldset>${UI.error()}
    <div class="modal-foot">${i.id ? UI.btn(t('common.delete'), 'itemDelete', { id: i.id, cls: 'danger' }) : ''}${UI.btn(t('common.back'), 'close', { cls: 'light' })}${UI.submit(t('common.save'))}</div></form>`);
};
/** Fills the form from a dish on the menu. The daily price does not change the dish on the menu. */
Changes.dailyCopy = el => { const i = byId(myVenue().items, el.value), form = el.form; if (!i) return; for (const k of ['name', 'nameEn', 'desc', 'descEn', 'cat']) form.elements[k].value = i[k] || ''; form.elements.price.value = num(i.price, 2); };
Forms.daily = (d, form) => {
  const v = myVenue(), price = parseMoney(d.price), daily = new FormData(form).getAll('days').map(Number), old = byId(v.items, form.dataset.id), from = byId(v.items, d.copy);
  if (d.name.trim().length < 2) return formError(form, t('error.name')); if (!(price > 0 && price < 1000)) return formError(form, t('error.price')); if (!daily.length) return formError(form, t('error.days'));
  const stop = Guard.check(v, 'dish', [d.name, d.nameEn], true) || Guard.check(v, 'dish', [d.desc, d.descEn]); if (stop) return formError(form, stop);
  const values = { name: d.name.trim(), nameEn: d.nameEn.trim(), desc: d.desc.trim(), descEn: d.descEn.trim(), price, cat: d.cat, daily };
  if (old) Object.assign(old, values); else v.items.push({ art: 'mixed', photo: null, allergens: [], groups: [], labels: [], parts: [], highlight: '', highlightEn: '', ...(from ? structuredClone(from) : {}), id: newId('i'), available: true, recommended: false, was: null, saleIn: 'both', ...values });
  Store.save(); UI.closeModal(); render(); UI.toast(t('common.saved'));
};

/* ---------------- Menu languages ---------------- */
let langTab = '';
Pages.business.languages = () => {
  const v = myVenue(), all = Langs.parts(v).length, tab = v.langs.includes(langTab) ? langTab : v.langs[0], free = Object.keys(MENU_LANGS).filter(l => !v.langs.includes(l));
  const row = (x, key) => `<div class="tr-row"><span><strong>${esc(x.name)}</strong>${x.desc ? `<small>${esc(x.desc)}</small>` : ''}</span><span class="stack tight"><input class="input" name="n:${key}" value="${esc(x.tr?.[tab]?.name || '')}" aria-label="${esc(x.name)}: ${t('common.name1')}" maxlength="80">${x.desc ? `<input class="input" name="d:${key}" value="${esc(x.tr?.[tab]?.desc || '')}" aria-label="${esc(x.name)}: ${t('lang.desc')}" placeholder="${esc(x.descEn || x.desc)}" maxlength="200">` : ''}</span></div>`;
  const part = (title, rows, open = false) => { const done = rows.filter(([x]) => x.tr?.[tab]?.name).length; return rows.length ? `<details class="tr-part" ${open ? 'open' : ''}><summary>${title} <small>${done}/${rows.length}</small></summary>${rows.map(([x, key]) => row(x, key)).join('')}</details>` : ''; };
  return workTitle(t('biz.languages'), t('lang.sub'), moduleSwitch(v, 'languages')) + `<div class="grid-2 wide-left"><div class="stack"><section class="panel"><h2 style="margin-bottom:6px">${t('lang.mine')}</h2>${['Bosanski', 'English'].map(x => `<div class="list-line"><strong class="grow">${x}</strong>${UI.pill(t('lang.base'), 'green')}</div>`).join('')}${v.langs.map(l => { const n = Langs.done(v, l); return `<div class="list-line"><strong class="grow">${MENU_LANGS[l]}</strong>${UI.pill(t('lang.done', { a: n, b: all }), n === all ? 'green' : 'amber')}${UI.iconBtn('trash', `${t('common.remove')}: ${MENU_LANGS[l]}`, 'langRemove', { lang: l })}</div>`; }).join('')}${free.length ? `<div class="row wrap" style="margin-top:12px">${free.map(l => UI.btn(`${t('common.add')}: ${MENU_LANGS[l]}`, 'langAdd', { lang: l, ic: 'plus', cls: 'light small' })).join('')}</div>` : ''}</section>
    ${tab ? `<form class="panel stack" data-form="translate" data-lang="${tab}"><div class="panel-head" style="margin:0"><div><h2>${t('lang.texts')}</h2><p>${t('lang.textsSub')}</p></div>${UI.btn(t('lang.auto'), 'langAuto', { lang: tab, ic: 'globe', cls: 'ink' })}</div>${v.langs.length > 1 ? `<div>${UI.segment(v.langs.map(l => [l, MENU_LANGS[l]]), tab, 'langTab')}</div>` : ''}<div>${part(t('lang.categories'), v.categories.map(c => [c, `c:${c.id}`]), true)}${v.categories.map(c => part(esc(L(c)), v.items.filter(i => i.cat === c.id).map(i => [i, `i:${i.id}`]))).join('')}${part(t('menu.groups'), v.optionGroups.flatMap(g => [[g, `g:${g.id}`], ...g.choices.map(c => [c, `o:${g.id}:${c.id}`])]))}</div><div>${UI.submit(t('common.save'))}</div></form>` : ''}</div>
    <div class="stack"><section class="panel stack"><div><h2>${t('lang.links')}</h2><p class="sm muted">${t('lang.linksText')}</p></div><div>${['en', ...v.langs].map((l, n) => `<details class="tr-part" ${n ? '' : 'open'}><summary>${MENU_LANGS[l] || 'English'}</summary>${cardBox(v, l)}</details>`).join('')}</div></section></div></div>`;
};
Actions.langTab = d => { langTab = d.value; render(); };
Actions.langAdd = d => { const v = myVenue(); if (!v.langs.includes(d.lang)) v.langs.push(d.lang); langTab = d.lang; Store.save(); render(); };
Actions.langRemove = d => UI.confirm(t('lang.removeTitle', { n: MENU_LANGS[d.lang] }), t('lang.removeText'), t('common.remove'), 'langRemoveYes', { lang: d.lang }, 'danger');
Actions.langRemoveYes = d => { const v = myVenue(); v.langs = v.langs.filter(l => l !== d.lang); Store.save(); UI.closeModal(); render(); };
Actions.langAuto = d => { const v = myVenue(), n = Langs.auto(v, d.lang), left = Langs.parts(v).length - Langs.done(v, d.lang); Store.save(); render(); UI.toast(t(left ? 'lang.autoLeft' : 'lang.autoDone', { n, m: left })); };
Forms.translate = (d, form) => {
  const v = myVenue(), lang = form.dataset.lang, find = { c: id => byId(v.categories, id), i: id => byId(v.items, id), g: id => byId(v.optionGroups, id), o: (id, choice) => byId(byId(v.optionGroups, id)?.choices || [], choice) };
  const stop = Guard.check(v, 'dish', Object.values(d)); if (stop) { UI.toast(stop); return; }
  for (const [key, text] of Object.entries(d)) { const [field, kind, ...id] = key.split(':'), x = find[kind](...id), name = field === 'n' ? 'name' : 'desc'; if (!x) continue; if (text.trim()) ((x.tr ||= {})[lang] ||= {})[name] = text.trim(); else if (x.tr?.[lang]) delete x.tr[lang][name]; }
  Store.save(); render(); UI.toast(t('common.saved'));
};

/* ---------------- Google reviews ---------------- */
Pages.business.google = () => {
  const v = myVenue(), g = v.google, from = addDays(startOfDay(), -29), to = addDays(startOfDay(), 1), seen = Track.sum(v, from, to, 'r'), went = Track.sum(v, from, to, 'g'), notes = state.feedback.filter(x => x.venueId === v.id).sort((a, b) => b.at - a.at), month = notes.filter(x => x.at >= from).length;
  return workTitle(t('biz.google'), t('rate.sub'), moduleSwitch(v, 'google')) + `<div class="kpis">${UI.kpi(t('rate.seen'), seen, t('common.last30'))}${UI.kpi(t('rate.went'), went, seen ? t('rate.share', { n: percent(went, seen) }) : t('common.last30'))}${UI.kpi(t('rate.private'), month, t('common.last30'))}</div>
    <div class="grid-2 wide-left"><div class="stack"><form class="panel stack" data-form="google" novalidate><h2>${t('rate.setup')}</h2>${UI.field(t('rate.url'), 'link', g.link, { type: 'url', hint: t('rate.urlHint'), attrs: 'placeholder="https://g.page/r/…/review"' })}<label class="check"><input type="checkbox" name="remind" ${g.remind ? 'checked' : ''}>${t('rate.remind')}</label><p class="sm muted">${t('rate.remindHint')}</p>${UI.error()}<div>${UI.submit(t('common.save'))}</div></form>
      <section class="panel"><div class="panel-head"><div><h2>${t('rate.inbox')}</h2><p>${t('rate.inboxSub')}</p></div></div>${notes.map(x => `<article class="review"><div class="row between"><strong>${esc(x.name) || t('table.guest')}</strong><small>${fmtWhen(x.at)}</small></div><p>${esc(x.text)}</p>${x.phone ? `<small>${esc(x.phone)}</small>` : ''}</article>`).join('') || `<p class="muted sm">${t('rate.inboxNone')}</p>`}</section></div>
    <div class="stack"><section class="panel stack"><div><h2>${t('rate.card')}</h2><p class="sm muted">${t('rate.cardText')}</p></div>${cardBox(v, 'rate')}${googleOn(v) ? `<a class="link" href="#customer/rate/${v.id}">${t('rate.preview')}</a>` : ''}</section><p class="notice">${t('rate.fair')}</p></div></div>`;
};
Forms.google = (d, form) => {
  const link = d.link.trim(); if (link && !/^https:\/\/([\w-]+\.)*(google\.[a-z.]+|g\.page|goo\.gl|g\.co)\//i.test(link)) return formError(form, t('error.googleLink'));
  Object.assign(myVenue().google, { link, remind: Boolean(d.remind) }); Store.save(); render(); UI.toast(t('common.saved'));
};

/* ---------------- Order ticket for the staff ---------------- */
Actions.ticketPrint = d => {
  const o = Orders.get(d.id), v = Venues.get(o.venueId);
  printHtml(`<div class="order-slip"><h2>${o.table ? t('table.n', { n: esc(o.table) }) : t('type.' + o.type)}</h2><p><strong>${o.id}</strong>, ${fmtTime(o.createdAt)}${o.scheduled ? `<br>${t('order.scheduled')}: ${fmtWhen(o.scheduled)}` : ''}<br>${esc(Orders.who(o))}</p>${o.note ? `<p class="slip-note">${esc(o.note)}</p>` : ''}${o.items.map(i => `<div class="slip-item"><b>${i.qty} × ${esc(L(i))}</b>${itemExtras(i)}${Orders.hasAllergy(o) && allergensOf(i, v) ? `<small>${t('dish.allergens')}: ${allergensOf(i, v)}</small>` : ''}</div>`).join('')}${o.address ? `<p>${esc(o.address)}${o.addressNote ? `, ${esc(o.addressNote)}` : ''}<br>${esc(o.phone)}</p>` : ''}</div>`);
};
