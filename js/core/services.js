'use strict';
/* Daily offer, menu languages, Google reviews and the result of paid promotion. No HTML here, except the small QR helper at the end. */

/* ---------------- Daily offer ----------------
   A dish with `daily: [1, 3]` is served only on those weekdays (0 = Sunday). It can be ordered like any other dish. */
const Daily = {
  on: v => Modules.on(v, 'daily'),
  of: (v, day) => v.items.filter(i => i.daily?.includes(day)),
  today: v => Daily.on(v) ? Daily.of(v, new Date().getDay()).filter(i => i.available) : [],
};
/** Can this dish be ordered now? A dish of the day only on its day. */
const onMenu = (v, i) => Boolean(i?.available) && (!i.daily || Daily.on(v) && i.daily.includes(new Date().getDay()));

/* ---------------- Menu in more languages ----------------
   Bosnian and English are always there. Other languages are stored on dishes, categories and options as tr = {de: {name, desc}}. */
const MENU_LANGS = { de: 'Deutsch', tr: 'Türkçe' };
const Langs = {
  of: v => Modules.on(v, 'languages') ? v.langs : [],
  /** Language of the menu this guest is reading: 'bs', 'en' or an extra one. */
  now: () => state.menuLang || state.lang,
  set(lang) { state.menuLang = MENU_LANGS[lang] ? lang : ''; state.lang = lang === 'bs' ? 'bs' : 'en'; },
  /** Everything in a menu that needs a translation. */
  parts: v => [...v.categories, ...v.items, ...v.optionGroups, ...v.optionGroups.flatMap(g => g.choices)],
  done: (v, lang) => Langs.parts(v).filter(x => x.tr?.[lang]?.name).length,
  /** Demo: fills in the names it knows and leaves the venue's own texts alone. Returns how many were added. */
  auto(v, lang) { let n = 0; for (const x of Langs.parts(v)) if (!x.tr?.[lang]?.name) { const word = MENU_WORDS[fold(x.name)]?.[lang]; if (word) { (x.tr ||= {})[lang] = { ...x.tr[lang], name: word }; n++; } } return n; },
};

/* ---------------- What paid promotion brought ---------------- */
/** For each kind of promotion: what it cost the venue, the orders it brought and their value. */
function promoReturn(v, from, to) {
  const orders = state.orders.filter(o => o.venueId === v.id && o.status === 'completed' && o.createdAt >= from && o.createdAt < to), paid = kind => state.promoRequests.filter(r => r.venueId === v.id && r.status === 'approved' && r.kind === kind), row = (id, cost, list) => ({ id, cost: round2(cost), n: list.length, value: sum(list, o => o.total) });
  const ads = AD_PLACES.map(k => row(k, sum(paid(k), r => r.price * Math.max(0, Math.min(to, r.to) - Math.max(from, r.from)) / Math.max(1, r.to - r.from)), orders.filter(o => o.via === k)));
  const sent = Messages.of(v).filter(m => m.at >= from && m.at < to), bought = paid('messages'), each = sum(bought, r => r.count) ? sum(bought, r => r.price) / sum(bought, r => r.count) : 0, coded = orders.filter(o => o.promo);
  return [...ads, row('messages', sent.length * each, orders.filter(o => sent.some(m => Messages.led(m, o)))), row('codes', sum(coded, o => o.promoCut || 0), coded)].filter(x => x.cost || x.n);
}

/* ---------------- Links and QR cards ---------------- */
/** Direct link to a venue page: venueLink(v, 'daily=1') or venueLink(v, 'lang=de') */
const venueLink = (v, more = '') => `${location.protocol.startsWith('http') ? location.origin + location.pathname : 'https://klopa.ba/'}?venue=${v.id}${more ? '&' + more : ''}`;
