'use strict';
/* Builds the starting demo state: venues with menus plus 60 days of believable order history. */

const DAY = 864e5, MIN = 6e4;
const startOfDay = (ts = Date.now()) => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); };
/** Day arithmetic through the calendar, so a daylight-saving change cannot shift a date. */
const addDays = (ts, n) => { const d = new Date(ts); d.setDate(d.getDate() + n); return d.getTime(); };
const isoDay = ts => { const d = new Date(ts); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const round2 = n => Math.round(n * 100) / 100;

const toMinutes = hhmm => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };

/** Repeatable random numbers: every "Reset" gives the same demo. */
function seededRandom(seed) {
  return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function buildOptionGroups() {
  return OPTION_GROUPS.map(([id, name, nameEn, type, choices]) => ({ id, name, nameEn, type, choices: choices.map(([n, en, price], i) => ({ id: id + i, name: n, nameEn: en, price })) }));
}

const newLoyalty = () => ({ active: false, goal: 8, minSpend: 10, kind: 'amount', value: 10, dishId: null });
/** Tables with their QR codes. Codes are fixed in the demo, so printed cards survive a reset. */
function buildTables(v, areas) {
  let n = 0; const rnd = seededRandom([...v.id].reduce((s, c) => s * 31 + c.charCodeAt(0) | 0, 7));
  return areas.flatMap(([area, count, seats]) => Array.from({ length: count }, () => ({ id: 't' + ++n, name: String(n), area, seats, code: Math.floor(rnd() * 36 ** 6).toString(36).padStart(6, 'k') })));
}

function buildVenue(v) {
  const span = s => s ? { open: s.split('-')[0], close: s.split('-')[1] } : null;
  const items = v.menu.split(',').map(entry => {
    const [id, price] = entry.split(':'), d = DISHES[id];
    return { id, cat: d.cat, name: d.name, nameEn: d.nameEn, desc: d.desc, descEn: d.descEn, art: d.art, photo: null, price: price ? Number(price) : d.price, allergens: [...d.allergens], groups: [...d.groups], available: true };
  });
  const dine = DINE_SEED[v.id], loyalty = newLoyalty();
  if (dine?.loyalty) { const [goal, minSpend, kind, value] = dine.loyalty; Object.assign(loyalty, { active: true, goal, minSpend, kind }, kind === 'dish' ? { value: 0, dishId: value } : { value }); }
  const catIds = [...new Set(items.map(i => i.cat))], used = new Set(items.flatMap(i => i.groups));
  return {
    id: v.id, name: v.name, city: v.city, type: v.type, cuisines: v.cuisines, color: v.color, cover: v.cover, logo: v.logo, art: v.art,
    owner: v.owner, phone: v.phone, address: v.address, desc: v.desc, descEn: v.descEn,
    status: v.status || 'active', accepting: !v.closed, delivery: true, pickup: true,
    workflow: SIMPLE_WORKFLOW.includes(v.id) ? 'simple' : 'full', dineIn: Boolean(dine), tables: dine ? buildTables(v, dine.areas) : [], loyalty,
    prep: v.prep, minOrder: v.min,
    hours: [v.hours[2], v.hours[0], v.hours[0], v.hours[0], v.hours[0], v.hours[0], v.hours[1]].map(span), // index = Date.getDay()
    holidays: [], zones: v.zones.map(([name, fee, mins], i) => ({ id: 'z' + i, name, fee, mins })),
    plan: { type: v.plan[0], value: v.plan[1] }, featuredUntil: v.featured ? addDays(startOfDay(), v.featured) : null,
    ratingBase: { avg: v.rating[0], count: v.rating[1] }, joined: Date.now() - (v.status ? 2 : 200) * DAY,
    categories: catIds.map(id => ({ id, name: MENU_CATEGORIES[id][0], nameEn: MENU_CATEGORIES[id][1] })),
    items, optionGroups: buildOptionGroups().filter(g => used.has(g.id)),
  };
}

function buildSeed() {
  const rnd = seededRandom(2026), pick = a => a[Math.floor(rnd() * a.length)];
  const now = Date.now(), today = startOfDay(now);
  const venues = VENUE_SEED.map(buildVenue);
  const customers = [...CUSTOMER_SEED, ...OCCASIONAL_SEED].map(([name, city, noShows], i) => ({
    id: 'c' + (i + 1), name, city, phone: `06${1 + i % 5} 555 ${String(110 + i * 7)}`, address: STREETS[city][i % STREETS[city].length], addressNote: '',
    baseNoShows: noShows, blocked: false, favorites: i ? [] : ['pizzeria-roma', 'kod-nane', 'kafe-panonika'], joined: now - (40 + i * 9) * DAY,
  }));
  Object.assign(customers[0], { address: 'Slavka Mičića 12', addressNote: 'Drugi sprat, zvono Hodžić' });

  const orders = []; let number = 1000;
  const reasons = ['busy', 'missing', 'closing'];
  /** One historical or live order. `status` is the status it ends in. */
  const makeOrder = (venue, customer, at, status, { type: fixedType = null, table = null, unpaid = false, atLeast = 0 } = {}) => {
    const items = [], count = 1 + Math.floor(rnd() * 3), mains = venue.items.filter(i => i.price >= 4), small = venue.items.filter(i => i.price < 4);
    for (let i = 0; i < count; i++) {
      const it = pick(mains.length ? mains : venue.items);
      if (items.some(x => x.itemId === it.id)) continue;
      const options = it.groups.map(id => venue.optionGroups.find(g => g.id === id)).filter(g => g.type === 'single' || rnd() < .25).map(g => { const c = pick(g.choices); return { name: c.name, nameEn: c.nameEn, price: c.price }; });
      items.push({ itemId: it.id, name: it.name, nameEn: it.nameEn, qty: rnd() < .3 ? 2 : 1, unit: round2(it.price + options.reduce((s, o) => s + o.price, 0)), options, note: '' });
    }
    if (small.length && rnd() < .28) { const it = pick(small); items.push({ itemId: it.id, name: it.name, nameEn: it.nameEn, qty: 1 + Math.floor(rnd() * 2), unit: it.price, options: [], note: '' }); }
    let subtotal = round2(items.reduce((s, i) => s + i.qty * i.unit, 0));
    const random = rnd() < .74 ? 'delivery' : 'pickup', type = fixedType || (status === 'delivering' ? 'delivery' : random);
    const least = type === 'delivery' ? venue.minOrder : atLeast; while (subtotal < least) { items[0].qty++; subtotal = round2(subtotal + items[0].unit); }
    const zone = pick(venue.zones), fee = type === 'delivery' ? zone.fee : 0, total = round2(subtotal + fee);
    const simple = venue.workflow === 'simple', out = type === 'delivery' ? ['delivering'] : [];
    const path = { new: ['new'], accepted: ['new', 'accepted'], preparing: simple ? ['new', 'preparing'] : ['new', 'accepted', 'preparing'], ready: ['new', 'accepted', 'preparing', 'ready'], delivering: ['new', 'accepted', 'preparing', 'ready', 'delivering'],
      completed: simple ? ['new', 'preparing', 'completed'] : ['new', 'accepted', 'preparing', 'ready', ...out, 'completed'], rejected: ['new', 'rejected'], cancelled: ['new', 'cancelled'], noshow: simple ? ['new', 'preparing', 'noshow'] : ['new', 'accepted', 'preparing', 'ready', 'noshow'] }[status];
    // Minutes after the order came in. The kitchen is slower at lunch and dinner, rides vary.
    const hour = new Date(at).getHours(), rush = hour >= 12 && hour < 14 || hour >= 18 && hour < 21, past = ['completed', 'noshow'].includes(status);
    const took = past ? Math.max(5, Math.round(venue.prep * (.72 + rnd() * .4) + (rush ? 4 : 0))) : venue.prep, accept = past ? 1 + Math.floor(rnd() * 4) : 2, ride = past ? Math.round(zone.mins * (.8 + rnd() * .45)) : zone.mins;
    const ready = accept + took, end = ready + (type === 'delivery' ? 2 + ride : type === 'pickup' ? 4 : 2);
    const steps = { new: 0, accepted: accept, preparing: simple ? accept : accept + 1, ready, delivering: ready + 2, completed: end, rejected: 3, cancelled: 3, noshow: ready + 30 };
    const o = {
      id: 'K-' + (++number), venueId: venue.id, customerId: customer?.id || null, name: customer?.name || '', phone: customer?.phone || '', type, tableId: table?.id || null, table: table?.name || null,
      paidAt: type === 'dinein' && status === 'completed' && !unpaid ? at + (end + 12 + Math.floor(rnd() * 35)) * MIN : null, discount: 0,
      zone: type === 'delivery' ? zone.name : null, zoneMins: type === 'delivery' ? zone.mins : 0, address: type === 'delivery' ? customer.address : null, addressNote: '', note: rnd() < .14 ? pick(type === 'delivery' ? ['Bez luka, molim.', 'Pozovite kad stignete.', 'Zvono ne radi.', 'Dodajte više salveta, hvala.'] : ['Bez luka, molim.', 'Dodajte više salveta, hvala.', 'Sve zajedno, molim.']) : '',
      items, subtotal, fee, total, changeFrom: rnd() < .45 && type !== 'dinein' ? [20, 50, 100, 200].find(n => n >= total) || null : null,
      scheduled: null, prep: venue.prep, createdAt: at, status, history: path.map(s => ({ s, at: at + steps[s] * MIN })),
      reason: status === 'rejected' ? pick(reasons) : null, plan: type === 'dinein' && venue.plan.type === 'commission' ? { type: 'commission', value: 0 } : { ...venue.plan },
    };
    orders.push(o); return o;
  };

  // History: 60 days (reports compare 30 days with the 30 before), busier on weekends, slowly growing.
  const active = venues.filter(v => v.status === 'active'), weight = Object.fromEntries(VENUE_SEED.map(v => [v.id, v.weight]));
  const bag = active.flatMap(v => Array(weight[v.id]).fill(v));
  const regulars = customers.slice(0, CUSTOMER_SEED.length), occasional = customers.slice(CUSTOMER_SEED.length);
  const customerIn = city => { const rare = occasional.filter(c => c.city === city); return pick(rare.length && rnd() < .13 ? rare : regulars.filter(c => c.city === city)); };
  for (let back = 60; back >= 0; back--) {
    const day = addDays(today, -back), dow = new Date(day).getDay(), busy = [1.15, .8, .85, .9, 1, 1.3, 1.4][dow];
    let count = Math.round((27 + (60 - back) * .12 + rnd() * 5) * busy);
    if (!back) count = 20;
    const span = back ? [10 * 60, 12 * 60] : [Math.max(0, (now - today) / MIN - 600), Math.min((now - today) / MIN, 600) - 75];
    if (span[1] <= 0) span[1] = Math.max(1, (now - today) / MIN - 1);
    const times = Array.from({ length: count }, () => { const r = rnd(); return span[0] + span[1] * (r < .4 ? .1 + rnd() * .25 : r < .85 ? .65 + rnd() * .3 : rnd()); }).sort((a, b) => a - b);
    for (const m of times) {
      const venue = pick(bag); if (!venue.hours[dow]) continue;
      const r = rnd(); makeOrder(venue, customerIn(venue.city), day + m * MIN, r < .93 ? 'completed' : r < .96 ? 'rejected' : r < .985 ? 'cancelled' : 'noshow');
    }
  }
  const roma = venues[0];
  // The main demo venue sells every day, so its dashboard and cash pages are never empty.
  for (let back = 60; back >= 1; back--) {
    const day = addDays(today, -back), n = 2 + Math.floor(rnd() * 2) + ([5, 6, 0].includes(new Date(day).getDay()) ? 2 : 0);
    for (let i = 0; i < n; i++) makeOrder(roma, customerIn('tuzla'), day + (11 * 60 + rnd() * 640) * MIN, 'completed');
  }
  // Guests at the tables: lunch and dinner peaks, weekends busier. About half have a Klopa profile.
  for (const venue of active.filter(v => v.dineIn)) for (let back = 60; back >= 1; back--) {
    const day = addDays(today, -back), dow = new Date(day).getDay(), h = venue.hours[dow]; if (!h) continue;
    const open = toMinutes(h.open) + 30, close = Math.min(22 * 60, toMinutes(h.close) > toMinutes(h.open) ? toMinutes(h.close) - 45 : 22 * 60);
    const n = Math.round(DINE_SEED[venue.id].perDay * [1.2, .75, .8, .85, 1, 1.35, 1.5][dow] * (.85 + (60 - back) / 60 * .3) * (.75 + rnd() * .5));
    for (let i = 0; i < n; i++) {
      const r = rnd(), at = r < .38 ? 12 * 60 + rnd() * 120 : r < .8 ? 18 * 60 + rnd() * 170 : open + rnd() * (close - open), guest = rnd() < .5 ? customerIn(venue.city) : null;
      makeOrder(venue, guest?.id === 'c1' && venue.loyalty.active ? null : guest, day + Math.min(close, Math.max(open, at)) * MIN, rnd() < .985 ? 'completed' : 'rejected', { type: 'dinein', table: pick(venue.tables) });
    }
  }
  // Today at Pizzeria Roma: enough history for a full dashboard, plus live orders in every column.
  const others = regulars.filter(c => c.city === 'tuzla' && c.id !== 'c1');
  for (let i = 0; i < 7; i++) makeOrder(roma, pick(others), Math.max(today + i * MIN, now - (95 + i * 47) * MIN), 'completed', i % 3 === 1 ? { type: 'dinein', table: roma.tables[i] } : {});
  [['delivering', 41], ['ready', 29], ['preparing', 24], ['preparing', 14], ['accepted', 9], ['new', 6], ['new', 2]].forEach(([s, m], i) => makeOrder(roma, others[i % others.length], now - m * MIN, s, { type: i % 2 ? 'pickup' : 'delivery' }));
  // Guests sitting at Pizzeria Roma right now, one table for every state: [table, status, minutes ago, guest].
  [[4, 'new', 3, 4], [2, 'preparing', 16, 5], [7, 'preparing', 12, null], [9, 'completed', 52, 6], [11, 'completed', 44, null]].forEach(([n, s, m, who]) => makeOrder(roma, who === null ? null : others[who], now - m * MIN, s, { type: 'dinein', table: roma.tables[n - 1], unpaid: s === 'completed' }));
  for (const id of ['soni-han', 'burgeraj', 'kod-nane', 'wok-kutija']) { const v = venues.find(x => x.id === id); makeOrder(v, customerIn(v.city), now - 4 * MIN, 'new'); makeOrder(v, customerIn(v.city), now - 17 * MIN, 'preparing'); }
  // Demo customer's own history, so "My orders" is never empty.
  // Seven earlier dinners at Pizzeria Roma: the next visit fills the loyalty card.
  [2, 9, 15, 23, 30, 38, 47].forEach((d, i) => makeOrder(roma, customers[0], addDays(today, -d) + (19 * 60 + i * 7) * MIN, 'completed', { type: 'dinein', table: roma.tables[i], atLeast: roma.loyalty.minSpend }));
  [['pizzeria-roma', 3], ['soni-han', 8], ['brzi-griz', 15]].forEach(([id, d]) => makeOrder(venues.find(v => v.id === id), customers[0], addDays(today, -d) + 18 * 60 * MIN, 'completed'));
  orders.sort((a, b) => a.createdAt - b.createdAt);

  // Loyalty cards follow from the visits above; a full card is used on the next visit.
  const cards = [];
  for (const v of active.filter(x => x.loyalty.active)) for (const o of orders) {
    if (o.venueId !== v.id || o.type !== 'dinein' || !o.paidAt || !o.customerId) continue;
    const r = v.loyalty; let c = cards.find(x => x.venueId === v.id && x.customerId === o.customerId);
    if (c && c.stamps >= r.goal) {
      const dish = o.items.find(i => i.itemId === r.dishId), value = r.kind === 'percent' ? round2(o.total * r.value / 100) : r.kind === 'amount' ? Math.min(r.value, o.total) : dish ? dish.unit : 0;
      if (value) { o.discount = value; o.total = round2(o.total - value); c.stamps -= r.goal; c.redeemed++; c.saved = round2(c.saved + value); }
    }
    if (o.total + o.discount < r.minSpend || c && startOfDay(c.lastAt) === startOfDay(o.paidAt)) continue;
    if (!c) cards.push(c = { venueId: v.id, customerId: o.customerId, stamps: 0, visits: 0, redeemed: 0, saved: 0, lastAt: null, joined: o.paidAt });
    c.stamps++; c.visits++; c.lastAt = o.paidAt;
  }

  const reviews = [];
  for (const v of active) for (let i = 0; i < 4; i++) {
    const [stars, text] = REVIEW_SEED[(active.indexOf(v) * 3 + i) % REVIEW_SEED.length], c = customerIn(v.city), reply = stars < 4 ? REPLY_SEED[1] : pick(REPLY_SEED);
    reviews.push({ id: 'r' + (reviews.length + 1), venueId: v.id, orderId: null, customerId: c.id, name: c.name, stars, text, at: now - (1 + i * 4 + rnd() * 3) * DAY, reply: i ? reply : null, seeded: true });
  }

  const complain = (i, subject, text, status, days) => { const list = orders.filter(o => o.status === 'completed' && o.type === 'delivery'); const o = list[list.length - 12 - i * 9]; return { id: 'p' + (i + 1), orderId: o.id, venueId: o.venueId, customerId: o.customerId, subject, text, status, at: now - days * DAY, resolution: status === 'resolved' ? 'Objekat je poklonio dostavu pri sljedećoj narudžbi.' : '' }; };
  const complaints = [
    complain(0, 'missing', 'Nedostajala je limunada, a naplaćena je.', 'open', .2), complain(1, 'late', 'Dostava je kasnila 50 minuta i hrana je bila hladna.', 'open', .8),
    complain(2, 'cash', 'Dostavljač nije imao kusur iako sam to naveo.', 'progress', 2), complain(3, 'wrong', 'Dobio sam pogrešnu pizzu.', 'resolved', 6),
  ];

  return {
    version: 2, lang: 'bs', seededOn: today, nextNumber: number + 1, customerId: 'c1', businessVenueId: 'pizzeria-roma', sound: true,
    cities: CITY_SEED.map(([id, name]) => ({ id, name, active: true })),
    types: TYPE_SEED.map(([id, name, nameEn, art]) => ({ id, name, nameEn, art, one: TYPE_ONE[id][0], oneEn: TYPE_ONE[id][1] })),
    cuisines: CUISINE_SEED.map(([id, name, nameEn]) => ({ id, name, nameEn })),
    venues, customers, orders, reviews, complaints,
    banners: [
      { id: 'b1', title: 'Subota je za pizzu', titleEn: 'Saturday is for pizza', text: 'Pizzeria Roma peče do ponoći.', textEn: 'Pizzeria Roma bakes until midnight.', venueId: 'pizzeria-roma', color: '#f6c66a', art: 'pizza', active: true },
      { id: 'b2', title: 'Ručak kao kod nane', titleEn: 'Lunch like grandma makes', text: 'Dolma, klepe i begova čorba.', textEn: 'Dolma, klepe and bey\'s soup.', venueId: 'kod-nane', color: '#c5d6a4', art: 'dolma', active: true },
      { id: 'b3', title: 'Spremite sitno', titleEn: 'Have your change ready', text: 'Plaćate gotovinom, tek kad hrana stigne.', textEn: 'Pay in cash, only once the food arrives.', venueId: null, color: '#f3c2cf', art: 'wrap', active: true },
    ],
    promoRequests: [
      { id: 'q1', venueId: 'vrbas-grill', days: 14, price: 49, status: 'pending', at: now - .4 * DAY }, { id: 'q2', venueId: 'pizza-talija', days: 7, price: 29, status: 'pending', at: now - 1.3 * DAY },
      { id: 'q3', venueId: 'pizzeria-roma', days: 30, price: 89, status: 'approved', at: addDays(now, -12) }, { id: 'q4', venueId: 'burgeraj', days: 14, price: 49, status: 'approved', at: now - 2 * DAY }, { id: 'q5', venueId: 'kod-nane', days: 30, price: 89, status: 'approved', at: now - 5 * DAY },
    ],
    closings: {}, cards, table: null,
    calls: [{ id: 'w1', venueId: 'pizzeria-roma', tableId: 't9', kind: 'bill', at: now - 2 * MIN }], // guests asking for a waiter or the bill
    cart: { venueId: null, type: 'delivery', zoneId: null, lines: [] },
    settings: { commission: 12, subscription: 59, dineCommission: 0, radius: 5, lateMinutes: 20, noShowLimit: 3, reviewVenues: true, english: true, demoClock: true, promo: [[7, 29], [14, 49], [30, 89]] },
  };
}
