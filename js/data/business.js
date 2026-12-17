'use strict';
/* Demo data about money and contacts: packages, invoices, notes, requests, visits, daily offer and menu languages.
   Runs after buildSeed(), because it uses the same functions as the application. */

/** [package, single services on top, older package and how many days ago it was changed] */
const SUB_SEED = {
  'pizzeria-roma': ['all'], 'soni-han': ['all', [], ['sales', 24]], 'kafe-panonika': ['all'], 'kod-nane': ['all'], burgeraj: ['all'], 'neretvanski-tanjir': ['all', [], ['sales', 70]], 'vrbas-grill': ['sales', ['reports']],
  'brzi-griz': ['', ['orders', 'campaigns', 'reports', 'reservations']], 'wok-kutija': ['', ['orders', 'campaigns']], 'kod-mehe': ['start', ['orders']], 'slatka-coska': ['start', ['orders']], 'pekara-zrno': ['start', ['orders']],
  'pizza-bura': ['start', ['orders', 'reviews']], 'kafe-na-obali': ['start', ['orders']], 'pekara-jutro': ['start', ['orders']], 'pizza-talija': ['start', ['orders', 'campaigns']], vegeteka: ['sales'], 'rostilj-most': ['start'],
};
const CONTACT_STREETS = ['Industrijska', 'Poslovna', 'Trgovačka', 'Obrtnička'];
/** [venue, days ago, kind, text] */
const NOTE_SEED = [
  ['pizzeria-roma', 96, 'visit', 'Dogovoren paket Sve. Želi račune na e-mail do petog u mjesecu.'], ['pizzeria-roma', 18, 'call', 'Pitao kako radi Google recenzija. Objašnjeno, uključili smo podsjetnik.'],
  ['soni-han', 24, 'call', 'Traži pečate i akcije. Prelazi na paket Sve od danas.'], ['kafe-panonika', 12, 'email', 'Poslano uputstvo za dnevnu ponudu.'],
  ['kod-nane', 6, 'call', 'Besplatni period ističe, zadovoljna. Nastavlja isti paket.'], ['pizza-bura', 9, 'call', 'Prethodni račun još nije plaćen, obećali do kraja sedmice.'],
  ['vrbas-grill', 30, 'visit', 'Tražili popust na prvu godinu. Nismo dali, nudimo mjesto na početnoj.'], ['pizza-talija', 3, 'email', 'Pita za cijenu poruka kupcima.'],
];
/** Paid banners: [title, English title, text, English text, drawing, colour] */
const BANNER_SEED = {
  'pizzeria-roma': ['Subota je za pizzu', 'Saturday is for pizza', 'Pizzeria Roma peče do ponoći.', 'Pizzeria Roma bakes until midnight.', 'pizza', '#f6c66a'],
  'brzi-griz': ['Brzi Griz je brz', 'Brzi Griz is fast', 'Topli obrok za pauzu na poslu.', 'A warm meal for your lunch break.', 'wrap', '#a8d5d3'],
  'kod-nane': ['Ručak kao kod nane', 'Lunch like grandma makes', 'Dolma, klepe i begova čorba.', 'Dolma, klepe and bey\'s soup.', 'dolma', '#c5d6a4'],
  'neretvanski-tanjir': ['Okusi Neretve', 'Flavours of the Neretva', 'Domaća kuhinja u srcu Mostara.', 'Home cooking in the heart of Mostar.', 'soup', '#e9a27c'],
  burgeraj: ['Burger za dobro veče', 'A burger for a good evening', 'Sočan, topao i iz Sarajeva.', 'Juicy, warm and made in Sarajevo.', 'burger', '#d6c6ea'],
};
/** Daily dishes: [venue, weekdays, name, English name, description, English description, price, drawing] */
const DAILY_SEED = [
  ['pizzeria-roma', [1, 2, 3, 4, 5], 'Pašta dana i limunada', 'Pasta of the day and lemonade', 'Svaki dan druga pašta, uz domaću limunadu.', 'A different pasta every day, with homemade lemonade.', 11.5, 'pasta'],
  ['pizzeria-roma', [2, 4], 'Supa i pola porcije ćevapa', 'Soup and half a portion of ćevapi', 'Teleća čorba, pet ćevapa i somun.', 'Veal soup, five ćevapi and flatbread.', 10, 'soup'],
  ['kod-nane', [1, 3, 5], 'Grah, salata i somun', 'Bean stew, salad and flatbread', 'Grah sa suhim mesom i sezonska salata.', 'Bean stew with dried meat and a seasonal salad.', 9, 'soup'],
  ['kod-nane', [2, 4], 'Supa i pola porcije ćevapa', 'Soup and half a portion of ćevapi', 'Begova čorba, pet ćevapa i somun.', 'Bey\'s soup, five ćevapi and flatbread.', 10.5, 'soup'],
  ['neretvanski-tanjir', [0, 5, 6], 'Riba dana s blitvom', 'Fish of the day with chard', 'Ono što je jutros stiglo, s blitvom i krompirom.', 'Whatever arrived this morning, with chard and potatoes.', 18, 'fish'],
];
const FEEDBACK_SEED = [['pizzeria-roma', 1.2, 'Sve odlično, samo je muzika bila preglasna.', 'Jasna', ''], ['pizzeria-roma', 9, 'Čekali smo na račun petnaest minuta.', '', ''], ['kod-nane', 4, 'Predivno, ali fali dječija stolica.', 'Adi', '062 555 173']];

function seedBusiness() {
  const now = Date.now(), today = startOfDay(now), rnd = seededRandom(411), get = id => Venues.get(id);
  // Packages, contacts and companies. All companies, numbers and addresses are made up.
  state.venues.forEach((v, n) => {
    const [pack, extras = [], older] = SUB_SEED[v.id], start = startOfDay(v.joined), line = (kind, ref, from, to = null) => ({ id: `s${n}${kind[0]}${ref}`, kind, ref, price: Subs.price(kind, ref), from, to });
    const changed = older ? addDays(today, -older[1]) : start;
    v.subs = [...(older ? [line('package', older[0], start, Subs.nextMonth(changed))] : []), pack ? line('package', pack, changed) : line('service', 'menu', start), ...extras.map(x => line('service', x, start))];
    const slug = fold(v.name).replace(/[^a-z0-9]+/g, '');
    v.crm = newCrm({ person: v.owner, email: `${slug}@example.com`, ...(n % 9 === 8 ? {} : { company: `${v.name} d.o.o.`, address: `${CONTACT_STREETS[n % 4]} ${3 + n * 2}, ${Venues.cityName(v)}`, jib: `42000000${String(10000 + n * 137).padStart(5, '0')}` }) });
    if (Subs.has(v, 'reviews')) v.google = { link: `https://g.page/r/DEMO-${v.id}/review`, remind: true };
  });
  for (const [id, days, kind, text] of NOTE_SEED) get(id).crm.notes.push({ id: `n${id.slice(0, 4)}${days}`, at: now - days * DAY, kind, text });
  get('pizza-bura').crm.remind = { at: today + 8 * 36e5, text: 'Nazvati zbog neplaćenog računa.' }; get('kod-nane').crm.remind = { at: addDays(today, 12) + 8 * 36e5, text: 'Provjeriti je li zadovoljna paketom.' };
  state.log.push(...[['pizzeria-roma', 41, 'on', 'google'], ['pekara-zrno', 33, 'off', 'reports'], ['kafe-panonika', 12, 'on', 'daily'], ['pekara-jutro', 52, 'off', 'cash'], ['soni-han', 24, 'on', 'loyalty']].map(([venueId, d, what, text], i) => ({ id: 'l' + i, venueId, at: now - d * DAY, what, text, by: i % 2 ? 'venue' : 'admin' })));
  state.planRequests.push({ id: 'z1', venueId: 'vrbas-grill', kind: 'package', ref: 'all', at: now - 5 * 36e5, status: 'pending' }, { id: 'z2', venueId: 'kafe-na-obali', kind: 'on', ref: 'reviews', at: now - 1.3 * DAY, status: 'pending' });

  // Daily dishes and menu languages.
  DAILY_SEED.forEach(([id, daily, name, nameEn, desc, descEn, price, art], i) => { const v = get(id); v.items.push({ id: 'day' + i, cat: v.categories[0].id, name, nameEn, desc, descEn, art, photo: null, price, allergens: ['g'], groups: [], available: true, recommended: false, was: null, saleIn: 'both', labels: [], highlight: '', highlightEn: '', parts: [], daily }); });
  for (const [id, langs] of [['pizzeria-roma', ['de', 'tr']], ['kod-nane', ['de', 'tr']], ['neretvanski-tanjir', ['de']], ['kafe-na-obali', ['de']]]) { const v = get(id); v.langs = langs; for (const l of langs) if (id !== 'kafe-na-obali') Langs.auto(v, l); }

  // Places on the home page bought in the last months.
  const month = n => addMonths(monthStart(), -n), buy = (venueId, kind, back, day, days, price, count) => { const at = addDays(month(back), day) + 11 * 36e5; state.promoRequests.unshift({ id: `qo${venueId.slice(0, 5)}${kind}${back}`, venueId, kind, days, price, status: 'approved', at, answeredAt: at, ...(count ? { count } : {}) }); };
  buy('pizzeria-roma', 'banner', 1, 10, 14, 99); buy('kod-nane', 'banner', 1, 8, 14, 139); buy('pizzeria-roma', 'featured', 1, 6, 30, 89); buy('pizzeria-roma', 'messages', 1, 9, 0, 80, 25); buy('kod-nane', 'featured', 1, 3, 14, 49); buy('soni-han', 'delivery', 1, 11, 14, 35); buy('brzi-griz', 'deals', 1, 8, 14, 35); buy('neretvanski-tanjir', 'featured', 1, 14, 30, 89); buy('pizzeria-roma', 'featured', 2, 5, 30, 89); buy('soni-han', 'featured', 2, 12, 14, 49); buy('kafe-panonika', 'messages', 2, 15, 0, 22.5, 5);
  // A campaign starts after the one before it. Two more were made by Klopa: a planned gift and one that is paused.
  for (const r of [...state.promoRequests].sort((a, b) => a.at - b.at)) if (r.status === 'approved' && r.kind !== 'messages') { r.from = Math.max(r.at, ...Marketing.all(get(r.venueId), r.kind).map(c => c.at < r.at ? c.to || 0 : 0)); r.to = addDays(r.from, r.days); }
  state.promoRequests.push({ id: 'qk1', venueId: 'kafe-na-obali', kind: 'featured', days: 7, price: 0, by: 'klopa', note: 'Poklon uz novi meni', status: 'approved', at: now - DAY, answeredAt: now - DAY, from: addDays(today, 3), to: addDays(today, 10) }, { id: 'qk2', venueId: 'slatka-coska', kind: 'featured', days: 14, price: 49, note: 'Zatvoreno zbog renoviranja', status: 'approved', at: now - 6 * DAY, answeredAt: now - 6 * DAY, from: now - 6 * DAY, to: now + 8 * DAY, pausedAt: now - 2 * DAY });
  for (const r of state.promoRequests) if (r.kind === 'banner') { const [title, titleEn, text, textEn, art, color] = BANNER_SEED[r.venueId]; r.banner = { title, titleEn, text, textEn, art, color, photo: null }; if (r.status === 'pending') r.pos = 2; }
  // Everyone takes the first free position in the row of their town.
  const placed = []; for (const r of Marketing.all().sort((a, b) => (a.pausedAt ? 1 : 0) - (b.pausedAt ? 1 : 0) || a.from - b.from)) { const busy = placed.filter(c => c.kind === r.kind && c.to > r.from && c.from < r.to && get(c.venueId).city === get(r.venueId).city).map(c => c.pos); r.pos = 1; while (busy.includes(r.pos)) r.pos++; placed.push(r); }

  // Visits of the menu: several for every order, plus scans of the codes on tables.
  for (const o of state.orders) {
    const v = get(o.venueId); if (o.source !== 'staff') Track.add(v, 'n', o.createdAt); if (o.type === 'dinein') Track.add(v, 'q', o.createdAt);
    const more = 3 + Math.floor(rnd() * 5); for (let i = 0; i < more; i++) Track.add(v, 'n', o.createdAt);
    if (Subs.has(v, 'reviews') && o.status === 'completed' && rnd() < .16) { Track.add(v, 'r', o.createdAt); if (rnd() < .45) Track.add(v, 'g', o.createdAt); }
    const kinds = AD_PLACES.filter(k => Marketing.all(v, k).some(c => c.from < o.createdAt && Math.min(c.to, c.pausedAt || Infinity) > o.createdAt)); if (o.source === 'app' && o.type !== 'dinein' && kinds.length && rnd() < .42) { o.via = kinds.includes('banner') && rnd() < .5 ? 'banner' : kinds[Math.floor(rnd() * kinds.length)]; Track.add(v, 'c' + AD_KEY[o.via], o.createdAt); }
  }
  // How many people saw and opened the paid places.
  for (const c of Marketing.all()) for (let day = startOfDay(c.from); day < Math.min(c.to, c.pausedAt || Infinity, now); day = addDays(day, 1)) { const v = get(c.venueId), views = Math.round(({ banner: 110, featured: 70 }[c.kind] || 45) * (.6 + rnd() * .9)); Track.add(v, 'v' + AD_KEY[c.kind], day, views); Track.add(v, 'c' + AD_KEY[c.kind], day, Math.round(views * (.03 + rnd() * .05))); }
  state.feedback = FEEDBACK_SEED.map(([venueId, days, text, name, phone], i) => ({ id: 'e' + i, venueId, at: now - days * DAY, text, name, phone }));

  // Invoices for the finished months.
  for (let back = 5; back >= 1; back--) {
    const key = monthKey(month(back)), sent = Math.min(addDays(month(back - 1), 1) + 9 * 36e5, now - 36e5), made = Billing.waiting(key), open = back === 1 ? ['wok-kutija', 'vrbas-grill', 'pizza-talija', 'pizza-bura'] : []; // left for the button "Pripremi račune"
    Billing.prepare(key);
    for (const v of made) { const i = Billing.find(v, key); if (open.includes(v.id)) { Billing.remove(i); continue; } i.at = sent; Billing.send(i, sent); if (back > 1 ? !(back === 2 && v.id === 'pizza-bura') : rnd() < .5) Billing.pay(i, Math.min(sent + (3 + rnd() * 9) * DAY, now - 36e5)); }
  }
  Subs.sync();
}
