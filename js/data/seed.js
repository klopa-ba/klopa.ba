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

/** Minutes a guest should wait at most. Delivery uses the time promised for the zone. */
const newLimits = () => ({ dinein: 20, pickup: 20 });
/** Someone without a profile, who orders at a table. Kept on this device only. */
const newGuest = () => ({ guest: true, name: '', phone: '', city: '', address: '', addressNote: '', pos: null, addresses: [], favorites: [], orders: [], blocked: false });
const newLoyalty = () => ({ active: false, earnIn: 'both', useIn: 'both', goal: 8, minSpend: 10, kind: 'amount', value: 10, dishId: null, needCode: true, needBill: true, dayLimit: 10 });
/** Tables with their QR codes. Codes are fixed in the demo, so printed cards survive a reset. */
const reservationSeedTables = [['A', 2, 2], ['A', 2, 4], ['A', 1, 8]];
/** Floor plans drawn in Reservations → Reservation tables. Table ids follow buildTables: t1, t2, … */
const FLOOR_SEED = {
  'pizzeria-roma': () => {
    const box = (x1, y1, x2, y2) => [[x1, y1], [x2, y1], [x2, y2], [x1, y2]];
    const table = (n, shape, x, y, w, h, seats) => ({ id: 't' + n, num: String(n), shape, x, y, w, h, rot: 0, seats, reservable: true });
    const thing = (id, type, x, y, w, h, label = '') => ({ id, type, x, y, w, h, rot: 0, label });
    const sala = { id: 'sala', name: 'Sala', tables: [], objects: [], sections: [
      { id: 's-window', name: 'Prozor', color: '#d946ef', points: box(80, 50, 1090, 215) },
      { id: 's-main', name: 'Glavna sala', color: '#8b5cf6', points: box(80, 295, 895, 690) },
      { id: 's-private', name: 'Privatna sala', color: '#65a30d', points: box(990, 295, 1425, 675) },
      { id: 's-bar', name: 'Bar', color: '#3b82f6', points: box(1505, 85, 1895, 690) }] };
    [160, 372, 585, 797, 1010].forEach((x, i) => sala.tables.push(table(i + 1, 'square', x, 135, 104, 104, 2)));
    [168, 380, 592, 805].forEach((x, i) => sala.tables.push(table(i + 6, 'square', x, 385, 120, 120, 4)));
    [168, 380, 592, 805].forEach((x, i) => sala.tables.push(table(i + 10, 'square', x, 597, 120, 120, 4)));
    sala.tables.push(table(14, 'rect', 1199, 385, 240, 120, 10), table(15, 'rect', 1100, 590, 165, 105, 6), table(16, 'rect', 1313, 590, 165, 105, 6));
    [[1594, 172], [1806, 172], [1594, 385], [1806, 385], [1594, 597], [1806, 597]].forEach(([x, y], i) => sala.tables.push(table(17 + i, 'round', x, y, 120, 120, 4)));
    sala.objects.push(thing('o-window', 'window', 585, 30, 1010, 8), thing('o-bar', 'bar', 1945, 387, 44, 560, 'Šank'), thing('o-door', 'door', 940, 745, 90, 14, 'Ulaz'),
      thing('o-wall1', 'wall', 445, 745, 890, 10), thing('o-wall2', 'wall', 1500, 745, 1030, 10), thing('o-plant', 'plant', 1465, 715, 40, 40));
    const garden = { id: 'basta', name: 'Bašta', tables: [], sections: [{ id: 's-garden', name: 'Bašta', color: '#f97316', points: [[60, 60], [900, 60], [900, 300], [480, 300], [480, 620], [60, 620]] }],
      objects: [thing('o-plant2', 'plant', 940, 80, 50, 50), thing('o-view', 'text', 680, 450, 160, 30, 'Pogled na grad')] };
    [[170, 170], [380, 170], [590, 170], [790, 190]].forEach(([x, y], i) => garden.tables.push(table(23 + i, 'round', x, y, 100, 100, 4)));
    return [sala, garden];
  },
};
function buildTables(v, areas) {
  let n = 0; const rnd = seededRandom([...v.id].reduce((s, c) => s * 31 + c.charCodeAt(0) | 0, 7));
  return areas.flatMap(([area, count, seats]) => Array.from({ length: count }, () => ({ id: 't' + ++n, name: String(n), area, seats, code: Math.floor(rnd() * 36 ** 6).toString(36).padStart(6, 'k') })));
}

function buildVenue(v) {
  const span = s => s ? { open: s.split('-')[0], close: s.split('-')[1] } : null;
  const offer = OFFER_SEED[v.id] || {}, picks = offer.picks || v.menu.split(',').slice(0, 3).map(x => x.split(':')[0]), pos = VENUE_POS[v.id] || CityMap.middle(), zones = ZONES.map((n, i) => { const [fee, mins] = v.zones[i] || [v.zones.at(-1)[0] + n, v.zones.at(-1)[1] + 8]; return { n, fee, mins, min: v.min + i * 3, free: offer.free?.[i] || null }; });
  const items = v.menu.split(',').map(entry => {
    const [id, price] = entry.split(':'), d = DISHES[id];
    return { id, cat: d.cat, food: FOOD_FIX[id] || '', name: d.name, nameEn: d.nameEn, desc: d.desc, descEn: d.descEn, art: d.art, photo: null, price: price ? Number(price) : d.price, allergens: [...d.allergens], groups: [...d.groups], available: true,
      was: [offer.sale?.[id]].flat()[0] || null, saleIn: [offer.sale?.[id]].flat()[1] || 'both', recommended: picks.includes(id), labels: Object.keys(LABEL_SEED).filter(k => LABEL_SEED[k].split(',').includes(id)), highlight: offer.notes?.[id]?.[0] || '', highlightEn: offer.notes?.[id]?.[1] || '', parts: (PARTS[id] || []).map(([name, nameEn], i) => ({ id: 'p' + i, name, nameEn })) };
  });
  const joined = v.status ? 2 : [200, 160, 45, 130][VENUE_SEED.indexOf(v) % 4]; // some venues are still in their free months
  const dine = DINE_SEED[v.id], loyalty = newLoyalty();
  if (dine?.loyalty) { const [goal, minSpend, kind, value, earnIn = 'venue', useIn = earnIn] = dine.loyalty; Object.assign(loyalty, { active: true, earnIn, useIn, goal, minSpend, kind }, kind === 'dish' ? { value: 0, dishId: value } : { value }); }
  const catIds = [...new Set(items.map(i => i.cat))], used = new Set(items.flatMap(i => i.groups));
  return {
    id: v.id, name: v.name, city: v.city, types: [...v.types], foods: [], cuisines: [...v.cuisines], halal: Boolean(v.halal), color: v.color, cover: v.cover, logo: v.logo, art: v.art,
    owner: v.owner, phone: v.phone, address: v.address, desc: v.desc, descEn: v.descEn,
    status: v.status || 'active', accepting: !v.closed, delivery: true, pickup: true,
    workflow: SIMPLE_WORKFLOW.includes(v.id) ? 'simple' : 'full', dineIn: Boolean(dine), tables: buildTables(v, dine?.areas || (BOOKING_SEED[v.id] ? reservationSeedTables : [])), ...(FLOOR_SEED[v.id] ? { floorEngine: FLOOR_SEED[v.id](), floorAreas: FLOOR_SEED[v.id]().map(floor => floor.name) } : {}), loyalty, staff: [['u1', v.owner, v.phone, 'owner', '1111'], ...(STAFF_SEED[v.id] || []).map(([name, phone], i) => ['u' + (i + 2), name, phone, 'waiter', String(i + 2).repeat(4)])].map(([id, name, phone, role, pin]) => ({ id, name, phone, role, pin })),
    prep: v.prep, limits: newLimits(),
    hours: [v.hours[2], v.hours[0], v.hours[0], v.hours[0], v.hours[0], v.hours[0], v.hours[1]].map(span), // index = Date.getDay()
    holidays: [], pos, zones, area: CityMap.rings(pos, ZONE_KM.slice(0, v.zones.length)), notice: offer.notice?.[0] || '', noticeEn: offer.notice?.[1] || '', noticeIn: 'both', sounds: newSounds(),
    promos: (offer.codes || []).map(([code, kind, value, min, max, once, open, where = 'online'], i) => ({ id: 'd' + i, code, where, kind, value, min, max: max || null, once, open, until: addDays(startOfDay(), 21 + i * 20), limit: null, active: true })),
    freeUntil: v.status ? null : Plans.freeUntil(Date.now() - joined * DAY, 3), subs: [], crm: newCrm(), langs: [], google: { link: '', remind: true }, adsBlocked: false, messagesLeft: MESSAGES_LEFT[v.id] || 0, off: OFF_SEED[v.id] || [], booking: BOOKING_SEED[v.id] ? newBooking({ on: true, seats: BOOKING_SEED[v.id][0], max: BOOKING_SEED[v.id][1], auto: BOOKING_SEED[v.id][2] }) : newBooking(),
    ratingBase: { avg: v.rating[0], count: v.rating[1] }, joined: Date.now() - joined * DAY,
    categories: catIds.map(id => ({ id, name: MENU_CATEGORIES[id][0], nameEn: MENU_CATEGORIES[id][1] })),
    items, optionGroups: buildOptionGroups().filter(g => used.has(g.id)),
  };
}

function buildSeed() {
  const rnd = seededRandom(2026), pick = a => a[Math.floor(rnd() * a.length)];
  const now = Date.now(), today = startOfDay(now);
  const venues = VENUE_SEED.map(buildVenue);
  const customers = [...CUSTOMER_SEED, ...OCCASIONAL_SEED].map(([name, city, noShows], i) => ({
    id: 'c' + (i + 1), name, city, phone: `06${1 + i % 5} 555 ${String(110 + i * 7)}`, address: STREETS[city][i % STREETS[city].length], addressNote: '', pos: HOME_POS[city][i % STREETS[city].length].map((n, k) => n + (i * (k ? 7 : 11)) % 23 - 11),
    baseNoShows: noShows, blocked: false, favorites: { 0: ['pizzeria-roma', 'soni-han', 'kafe-panonika'], 7: ['kod-nane', 'burgeraj'], 15: ['neretvanski-tanjir', 'pizza-bura'] }[i] || [], joined: now - (40 + i * 9) * DAY,
  }));
  Object.assign(customers[0], { address: 'Slavka Mičića 12', addressNote: 'Drugi sprat, zvono Hodžić', pos: [386, 240] });
  customers.forEach((c, i) => { c.email = `${fold(c.name).replace(/ /g, '.')}@example.com`; c.login = i % 3 ? 'email' : 'google'; c.offers = i % 7 !== 5; c.muted = []; c.addressId = 'a1'; c.addresses = [{ id: 'a1', kind: 'home', city: c.city, address: c.address, note: c.addressNote, pos: c.pos }]; });
  customers[0].addresses.push({ id: 'a2', kind: 'work', city: 'tuzla', address: 'Univerzitetska 8', note: 'Recepcija u prizemlju', pos: [296, 250] });

  const orders = []; let number = 1000;
  const reasons = ['busy', 'missing', 'closing'];
  /** One historical or live order. `status` is the status it ends in. */
  const makeOrder = (venue, customer, at, status, { type: fixedType = null, table = null, unpaid = false, atLeast = 0, byPhone = false } = {}) => {
    const phoned = byPhone && status === 'completed'; // a regular without a profile who called; staff typed the order in
    const items = [], count = 1 + Math.floor(rnd() * 3), mains = venue.items.filter(i => i.price >= 4), small = venue.items.filter(i => i.price < 4);
    for (let i = 0; i < count; i++) {
      const it = pick(mains.length ? mains : venue.items);
      if (items.some(x => x.itemId === it.id)) continue;
      const options = it.groups.map(id => venue.optionGroups.find(g => g.id === id)).filter(g => g.type === 'single' || rnd() < .25).map(g => { const c = pick(g.choices); return { name: c.name, nameEn: c.nameEn, price: c.price, ...(g.type === 'single' ? {} : { extra: true }) }; });
      const without = it.parts.filter(() => rnd() < .12).map(p => ({ name: p.name, nameEn: p.nameEn }));
      items.push({ itemId: it.id, name: it.name, nameEn: it.nameEn, qty: rnd() < .3 ? 2 : 1, unit: round2(it.price + options.reduce((s, o) => s + o.price, 0)), options, ...(without.length ? { without } : {}), note: '' });
    }
    if (small.length && rnd() < .28) { const it = pick(small); items.push({ itemId: it.id, name: it.name, nameEn: it.nameEn, qty: 1 + Math.floor(rnd() * 2), unit: it.price, options: [], note: '' }); }
    const past = status === 'completed';
    let subtotal = round2(items.reduce((s, i) => s + i.qty * i.unit, 0));
    const random = rnd() < .74 ? 'delivery' : 'pickup', wish = fixedType || (status === 'delivering' ? 'delivery' : random), zone = wish === 'delivery' ? Venues.zoneAt(venue, customer.pos, ZONE_KM[2]) : null, type = wish === 'delivery' && !zone ? 'pickup' : wish;
    for (const i of items) { const dish = venue.items.find(x => x.id === i.itemId); i.unit = round2(i.unit + Sale.price(dish, type) - dish.price); } // some price cuts work only online or only at the table
    subtotal = round2(items.reduce((s, i) => s + i.qty * i.unit, 0));
    const least = zone ? zone.min : atLeast; while (subtotal < least) { items[0].qty++; subtotal = round2(subtotal + items[0].unit); }
    const fee = zone && !(zone.free && subtotal >= zone.free) ? zone.fee : 0;
    // Codes are three weeks old, and only some guests use them.
    const deal = customer?.id !== 'c1' && past && at > now - 21 * DAY && rnd() < .16 ? venue.promos.find(p => p.kind !== 'delivery' && worksFor(p.where, type) && subtotal >= p.min) : null, promoCut = deal ? Promos.cut(deal, subtotal) : 0, total = round2(subtotal + fee - promoCut);
    const simple = venue.workflow === 'simple', out = type === 'delivery' ? ['delivering'] : [];
    const path = { new: ['new'], accepted: ['new', 'accepted'], preparing: simple ? ['new', 'preparing'] : ['new', 'accepted', 'preparing'], ready: ['new', 'accepted', 'preparing', 'ready'], delivering: ['new', 'accepted', 'preparing', 'ready', 'delivering'],
      completed: simple ? ['new', 'preparing', 'completed'] : ['new', 'accepted', 'preparing', 'ready', ...out, 'completed'], rejected: ['new', 'rejected'], cancelled: ['new', 'cancelled'], noshow: simple ? ['new', 'preparing', 'noshow'] : ['new', 'accepted', 'preparing', 'ready', 'noshow'] }[status];
    // Minutes after the order came in. The kitchen is slower at lunch and dinner, rides vary.
    const hour = new Date(at).getHours(), rush = hour >= 12 && hour < 14 || hour >= 18 && hour < 21, ended = ['completed', 'noshow'].includes(status);
    const took = ended ? Math.max(5, Math.round(venue.prep * (.72 + rnd() * .4) + (rush ? 4 : 0))) : venue.prep, accept = ended ? 1 + Math.floor(rnd() * 4) : 2, ride = !zone ? 0 : ended ? Math.round(zone.mins * (.8 + rnd() * .45)) : zone.mins;
    const ready = accept + took, end = ready + (type === 'delivery' ? 2 + ride : type === 'pickup' ? 4 : 2);
    const steps = { new: 0, accepted: accept, preparing: simple ? accept : accept + 1, ready, delivering: ready + 2, completed: end, rejected: 3, cancelled: 3, noshow: ready + 30 };
    const o = {
      id: 'K-' + (++number), venueId: venue.id, customerId: phoned ? null : customer?.id || null, source: phoned ? 'staff' : customer ? 'app' : type === 'dinein' ? 'guest' : 'staff', name: customer?.name || '', phone: customer?.phone || '', type, tableId: table?.id || null, table: table?.name || null,
      paidAt: type === 'dinein' && status === 'completed' && !unpaid ? at + (end + 12 + Math.floor(rnd() * 35)) * MIN : null, discount: 0,
      zone: zone ? zone.n : null, zoneMins: zone ? zone.mins : 0, pos: zone ? customer.pos : null, address: zone ? customer.address : null, addressNote: '', note: rnd() < .14 ? pick(type === 'delivery' ? ['Dobro zapečeno, molim.', 'Pozovite kad stignete.', 'Zvono ne radi.', 'Dodajte više salveta, hvala.'] : ['Dobro zapečeno, molim.', 'Dodajte više salveta, hvala.', 'Sve zajedno, molim.']) : '',
      items, subtotal, fee, ...(deal ? { promo: deal.code, promoCut } : {}), total, changeFrom: rnd() < .45 && type !== 'dinein' ? [20, 50, 100, 200].find(n => n >= total) || null : null,
      scheduled: null, prep: venue.prep, createdAt: at, status, history: path.map(s => ({ s, at: at + steps[s] * MIN })),
      reason: status === 'rejected' ? pick(reasons) : null,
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
      const r = rnd(); makeOrder(venue, customerIn(venue.city), day + m * MIN, r < .93 ? 'completed' : r < .96 ? 'rejected' : r < .985 ? 'cancelled' : 'noshow', { byPhone: rnd() < .11 });
    }
  }
  const roma = venues[0];
  // The main demo venue sells every day, so its dashboard and cash pages are never empty.
  for (let back = 60; back >= 1; back--) {
    const day = addDays(today, -back), n = 2 + Math.floor(rnd() * 2) + ([5, 6, 0].includes(new Date(day).getDay()) ? 2 : 0);
    for (let i = 0; i < n; i++) makeOrder(roma, customerIn('tuzla'), day + (11 * 60 + rnd() * 640) * MIN, 'completed', { byPhone: rnd() < .15 });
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
  // Clear wishes on a few live orders: something to add, something to leave out, a note and an allergy.
  const wish = (o, note, say = '') => {
    if (!o) return; o.note = note; const line = o.items.find(i => roma.items.find(x => x.id === i.itemId).groups.includes('pizzaExtras')) || o.items[0], dish = roma.items.find(x => x.id === line.itemId), group = dish.groups.map(id => roma.optionGroups.find(g => g.id === id)).find(g => g.type !== 'single');
    if (dish.parts.length) line.without = [{ name: dish.parts[0].name, nameEn: dish.parts[0].nameEn }]; if (dish.groups.includes('pizzaExtras')) line.note = say;
    if (group && !line.options.some(x => x.extra)) { const c = group.choices[0]; line.options.push({ name: c.name, nameEn: c.nameEn, price: c.price, extra: true }); line.unit = round2(line.unit + c.price); o.subtotal = round2(o.subtotal + line.qty * c.price); o.total = round2(o.total + line.qty * c.price); if (o.changeFrom && o.changeFrom < o.total) o.changeFrom = null; }
  };
  const liveNow = (type, status) => orders.filter(o => o.venueId === roma.id && o.type === type && o.status === status).at(-1);
  wish(liveNow('dinein', 'new'), 'ALERGIJA na orašaste plodove!', 'Narezati na 8 komada'); wish(liveNow('delivery', 'new'), 'Interfon ne radi, pozovite.'); wish(liveNow('pickup', 'new'), '', 'Dobro zapečeno');
  for (const id of ['soni-han', 'burgeraj', 'kod-nane', 'wok-kutija']) { const v = venues.find(x => x.id === id); makeOrder(v, customerIn(v.city), now - 4 * MIN, 'new'); makeOrder(v, customerIn(v.city), now - 17 * MIN, 'preparing'); }
  // Demo customer's own history, so "My orders" is never empty.
  // Seven earlier dinners at Pizzeria Roma: the next visit fills the loyalty card.
  [2, 9, 15, 23, 30, 38, 47].forEach((d, i) => makeOrder(roma, customers[0], addDays(today, -d) + (19 * 60 + i * 7) * MIN, 'completed', { type: 'dinein', table: roma.tables[i], atLeast: roma.loyalty.minSpend }));
  // Seven pickups at Kafe Panonika, where online orders earn stamps too: this card is full and can be used online.
  [4, 10, 17, 25, 33, 41, 50].forEach((d, i) => makeOrder(venues.find(v => v.id === 'kafe-panonika'), customers[0], addDays(today, -d) + (10 * 60 + i * 9) * MIN, 'completed', { type: 'pickup', atLeast: 8 }));
  [['pizzeria-roma', 3], ['soni-han', 8], ['brzi-griz', 15]].forEach(([id, d]) => makeOrder(venues.find(v => v.id === id), customers[0], addDays(today, -d) + 18 * 60 * MIN, 'completed'));
  orders.sort((a, b) => a.createdAt - b.createdAt);
  // Two internal notes, so the order history shows what they are for.
  const recent = orders.filter(o => o.venueId === roma.id && o.status === 'completed' && o.type === 'delivery').slice(-9);
  [[2, 'Kupac zvao: zadovoljan, pohvalio dostavu.'], [5, 'Zaboravljen sos. Sljedeći put dodati gratis.']].forEach(([i, text]) => { const o = recent[i]; if (o) o.notes = [{ text, at: o.history.at(-1).at + 20 * MIN }]; });

  // Loyalty cards follow from the visits above; a full card is used on the next visit.
  const cards = [], cardLog = [], luck = seededRandom(909);
  /** A new card and lines of its log. `left` is the number of stamps after the change. */
  const newCard = (v, at, d) => { const c = { id: 'k' + (cards.length + 1), no: Loyalty.newNo(luck, cards), secret: 'x' + Math.floor(luck() * 1e9).toString(36), venueId: v.id, customerId: null, name: '', phone: '', status: 'active', stamps: 0, visits: 0, redeemed: 0, saved: 0, lastAt: null, joined: at, ...d }; cards.push(c); return c; };
  const line = (v, c, at, what, by, x = {}) => cardLog.push({ id: 'y' + cardLog.length, n: 0, venueId: v.id, card: c?.id || '', no: c?.no || '', at, what, by, ...(c ? { left: c.stamps } : {}), ...x });
  for (const v of active.filter(x => x.loyalty.active)) for (const o of orders) {
    const inside = o.type === 'dinein', done = inside ? o.paidAt : o.status === 'completed' && o.history.at(-1).at, food = round2(o.subtotal - (o.promoCut || 0));
    if (o.venueId !== v.id || !done || !o.customerId) continue;
    const r = v.loyalty; let c = cards.find(x => x.venueId === v.id && x.customerId === o.customerId);
    if (c && c.stamps >= r.goal && o.customerId !== 'c1' && worksFor(r.useIn, o.type)) { // the demo customer keeps a full card
      const dish = o.items.find(i => i.itemId === r.dishId), value = r.kind === 'percent' ? round2(food * r.value / 100) : r.kind === 'amount' ? Math.min(r.value, food) : dish ? dish.unit : 0;
      if (value) { o.discount = value; o.total = round2(o.total - value); c.stamps -= r.goal; c.redeemed++; c.saved = round2(c.saved + value); line(v, c, done, 'reward', inside ? 'u' + (2 + Math.floor(luck() * 2)) : 'guest', { d: -r.goal, value, bill: o.id }); }
    }
    if (!worksFor(r.earnIn, o.type) || food < r.minSpend || c && startOfDay(c.lastAt) === startOfDay(done)) continue;
    if (!c) { c = newCard(v, done, { customerId: o.customerId }); line(v, c, done, 'new', 'auto'); }
    c.stamps++; c.visits++; c.lastAt = done; line(v, c, done, 'stamp', 'auto', { d: 1, bill: o.id, spent: food });
  }
  // Printed cards of guests without the app: [venue, name, phone, opened days ago by worker, stamps: [days ago, hour, worker, bill number, amount]].
  for (const [venueId, name, phone, opened, by, stamps] of CARD_SEED) {
    const v = venues.find(x => x.id === venueId), c = newCard(v, addDays(today, -opened) + 13 * 60 * MIN, { name, phone }); line(v, c, c.joined, 'new', by);
    for (const [days, hour, who, bill, spent] of stamps) { const at = addDays(today, -days) + hour * 60 * MIN; c.stamps++; c.visits++; line(v, c, at, 'manual', who, { d: 1, bill, spent, was: c.lastAt, ...(hour < 8 ? { late: true } : {}) }); c.lastAt = at; }
  }
  // Pizzeria Roma shows what the owner should notice: one worker, the same card, and tries that were refused.
  const friend = cards.find(c => c.venueId === roma.id && c.phone === CARD_SEED[0][2]), lost = cards.find(c => c.venueId === roma.id && c.phone === CARD_SEED[1][2]), old = Loyalty.newNo(luck, cards);
  for (const [days, hour, why, bill] of [[4, 21, 'loy.no.bill', 'R-2291'], [2, 22, 'loy.no.today', 'R-2350'], [1, 21.5, 'loy.no.bill', 'R-2350']]) line(roma, friend, addDays(today, -days) + hour * 60 * MIN, 'refused', 'u2', { why, bill, left: undefined });
  lost.old = [old]; line(roma, lost, addDays(today, -6) + 12 * 60 * MIN, 'swap', 'u1', { was: Loyalty.show(old) });
  line(roma, null, addDays(today, -30) + 9 * 60 * MIN, 'rules', 'u1', { why: '8 pečata, 10,00 KM, 10,00 KM popusta' });
  cardLog.sort((a, b) => a.at - b.at); for (const v of venues) { let n = 0; for (const e of cardLog) if (e.venueId === v.id) e.n = ++n; v.logNo = n; }

  const reviews = [];
  for (const v of active) for (let i = 0; i < 4; i++) {
    const [stars, text] = REVIEW_SEED[(active.indexOf(v) * 3 + i) % REVIEW_SEED.length], c = customerIn(v.city), reply = stars < 4 ? REPLY_SEED[1] : pick(REPLY_SEED);
    reviews.push({ id: 'r' + (reviews.length + 1), venueId: v.id, orderId: null, customerId: c.id, name: c.name, stars, text, at: now - (1 + i * 4 + rnd() * 3) * DAY, reply: i ? reply : null, seeded: true });
  }

  const complain = (i, subject, text, status, days) => { const list = orders.filter(o => o.status === 'completed' && o.type === 'delivery' && o.customerId); const o = list[list.length - 12 - i * 9]; return { id: 'p' + (i + 1), orderId: o.id, venueId: o.venueId, customerId: o.customerId, subject, text, status, at: now - days * DAY, resolution: status === 'resolved' ? 'Objekat je poklonio dostavu pri sljedećoj narudžbi.' : '' }; };
  const complaints = [
    complain(0, 'missing', 'Nedostajala je limunada, a naplaćena je.', 'open', .2), complain(1, 'late', 'Dostava je kasnila 50 minuta i hrana je bila hladna.', 'open', .8),
    complain(2, 'cash', 'Dostavljač nije imao kusur iako sam to naveo.', 'progress', 2), complain(3, 'wrong', 'Dobio sam pogrešnu pizzu.', 'resolved', 6),
  ];

  // Messages venues have already sent to their customers.
  const messages = [
    ['kafe-panonika', .12, 'all', 'Novi cheesecake je stigao', 'New cheesecake is here', 'Probajte ga uz kafu do kraja sedmice.', 'Try it with a coffee until the end of the week.'],
    ['pizzeria-roma', 1.4, 'regular', 'Hvala što ste s nama', 'Thank you for staying with us', 'Večeras pečemo do ponoći. Naručite na vrijeme.', 'We bake until midnight tonight. Order in time.'],
    ['pizzeria-roma', 11, 'all', 'Vikend je za pizzu', 'Weekends are for pizza', 'Porodična pizza za cijelo društvo, petak do nedjelje.', 'A family pizza for everyone, Friday to Sunday.'],
  ].map(([id, days, who, title, titleEn, text, textEn], i) => { const at = now - days * DAY, to = Messages.audience(venues.find(v => v.id === id), who, { customers, orders }, at).map(c => c.id); return { id: 'm' + (i + 1), venueId: id, at, who, title, titleEn, text, textEn, code: '', to, read: to.filter(c => c !== 'c1' && rnd() < .65) }; });

  // Table reservations: [venue, customer number or [name, phone], days from today, time, guests, status, note, more]. '' = about an hour from now, '-40' = 40 minutes ago.
  const bookings = [], soon = new Date(now + 75 * MIN); soon.setMinutes(soon.getMinutes() < 30 ? 30 : 60, 0, 0);
  for (const [venueId, who, days, time, guests, status, note = '', more = {}] of [
    ['pizzeria-roma', 4, 1, '19:30', 6, 'pending', 'Rođendan, donosimo tortu.'], ['pizzeria-roma', 7, 3, '20:00', 2, 'pending'],
    ['pizzeria-roma', 2, 0, '', 4, 'confirmed', 'Stolica za dijete, molimo.'], ['pizzeria-roma', ['Haris Delić', '062 555 340'], 0, '20:30', 2, 'confirmed'], ['pizzeria-roma', 5, 1, '18:00', 4, 'confirmed'], ['pizzeria-roma', 3, 2, '19:00', 3, 'confirmed'], ['pizzeria-roma', 9, 2, '19:00', 8, 'confirmed', 'Firma, jedan račun.'],
    ['pizzeria-roma', ['Amra Hadžić', '061 234 567'], 0, '-45', 2, 'seated', '', { tableId: 't2' }], ['pizzeria-roma', ['Kenan Mujić', ''], 0, '-30', 2, 'seated', '', { tableId: 't3' }],
    ['pizzeria-roma', ['Selma Kovač', ''], 0, '-25', 2, 'seated', 'Godišnjica', { tableId: 't4' }], ['pizzeria-roma', ['Ena Pašić', ''], 0, '-15', 2, 'seated', '', { tableId: 't5' }],
    ['pizzeria-roma', ['Mirza Delić', '062 444 120'], 0, '-50', 4, 'seated', '', { tableId: 't8' }], ['pizzeria-roma', ['Adnan Tufo', ''], 0, '-20', 4, 'seated', '', { tableId: 't11' }],
    ['pizzeria-roma', ['Dino Vuković', ''], 0, '-35', 5, 'seated', '', { tableId: 't15' }], ['pizzeria-roma', ['Lejla Softić', ''], 0, '-10', 3, 'seated', '', { tableId: 't19' }],
    ['pizzeria-roma', ['Ramiz Hodžić', '061 909 404'], 0, '-30', 2, 'confirmed', '', { tableId: 't7' }],
    ['pizzeria-roma', 6, -1, '19:00', 4, 'done'], ['pizzeria-roma', 8, -1, '20:00', 2, 'noshow'], ['pizzeria-roma', 2, -5, '18:30', 5, 'done'], ['pizzeria-roma', 3, -8, '20:00', 2, 'cancelled', '', { by: 'guest' }],
    ['kod-nane', 0, 2, '19:00', 4, 'confirmed', 'Kraj prozora, ako može.'], ['kod-nane', 5, 1, '13:00', 2, 'confirmed'], ['neretvanski-tanjir', 6, 1, '20:00', 6, 'confirmed'],
  ]) {
    const c = Array.isArray(who) ? null : customers[who], v = venues.find(x => x.id === venueId), [h, m] = time ? time.split(':') : [], at = time.startsWith('-') ? Math.floor((now + Number(time) * MIN) / (5 * MIN)) * 5 * MIN : time ? new Date(addDays(today, days)).setHours(h, m, 0, 0) : soon.getTime() < addDays(today, 1) - 60 * MIN ? soon.getTime() : new Date(today).setHours(19, 0, 0, 0);
    const created = status === 'pending' ? now - (25 + bookings.length * 50) * MIN : Math.min(now, at) - 2 * DAY, b = { id: 'r' + (bookings.length + 1), venueId, customerId: c?.id || null, name: c?.name || who[0], phone: c?.phone || who[1], at, guests, note, status, source: c ? 'app' : 'staff', createdAt: created, answeredAt: status === 'pending' ? 0 : created + 10 * MIN, ...more };
    if (status === 'seated') b.seatedAt = at;
    b.tableId = b.tableId || Bookings.pickTable(v, b, bookings); bookings.push(b);
  }

  return {
    version: 23, cardLog, invoices: [], invoiceNo: {}, visits: {}, log: [], planRequests: [], feedback: [], lang: 'bs', seededOn: today, nextNumber: number + 1, customerId: 'c1', guest: newGuest(), businessVenueId: 'pizzeria-roma', sound: true,
    cities: CITY_SEED.map(([id, name]) => ({ id, name, active: true })),
    types: structuredClone(TYPE_SEED), foods: structuredClone(FOOD_SEED), cuisines: structuredClone(CUISINE_SEED), filters: Object.fromEntries(FILTER_IDS.map(id => [id, true])),
    venues, customers, orders, reviews, complaints, messages, bookings,
    alerts: [{ id: 'a1', venueId: 'pizzeria-roma', kind: 'sale', items: ['capri', 'bolognese'], at: now - .6 * DAY, to: ['c1'] }, { id: 'a2', venueId: 'soni-han', kind: 'delivery', items: [], at: now - 9 * DAY, to: ['c1'] }, { id: 'a3', venueId: 'kod-nane', kind: 'delivery', items: [], at: now - .8 * DAY, to: ['c8'] }, { id: 'a4', venueId: 'neretvanski-tanjir', kind: 'delivery', items: [], at: now - .7 * DAY, to: ['c16'] }], // favourite venues with a new offer
    abuse: [
      { id: 'g1', venueId: 'vrbas-grill', kind: 'contact', where: 'notice', text: 'Naručite direktno na 065 555 120, jeftinije je.', times: 3, status: 'open', at: now - .3 * DAY },
      { id: 'g2', venueId: 'pizza-talija', kind: 'price', where: 'dish', text: 'Margarita: 18,00 KM (11,00 KM)', times: 1, status: 'open', at: now - 1.6 * DAY },
    ],
    feedFrom: now - 90 * MIN, seen: { c1: now - DAY, c8: now - DAY, c16: now - DAY, 'b:pizzeria-roma': now - 10 * MIN, admin: now - DAY }, // when each bell was last opened
    banners: [
      { id: 'b3', title: 'Spremite sitno', titleEn: 'Have your change ready', text: 'Plaćate gotovinom, tek kad hrana stigne.', textEn: 'Pay in cash, only once the food arrives.', city: '', color: '#f3c2cf', art: 'wrap', photo: null, active: true }, // Klopa's own notice; paid banners are campaigns
    ],
    promoRequests: [
      ['vrbas-grill', 'featured', 14, 49, .4, 'pending'], ['kod-mehe', 'delivery', 7, 19, .7, 'pending'],
      ['pizzeria-roma', 'featured', 30, 89, 12], ['burgeraj', 'featured', 14, 49, 2], ['kod-nane', 'featured', 30, 89, 5], ['soni-han', 'featured', 14, 49, 5], ['neretvanski-tanjir', 'featured', 30, 89, 9], ['wok-kutija', 'featured', 7, 29, 1],
      ['pizzeria-roma', 'delivery', 30, 59, 14], ['soni-han', 'delivery', 14, 35, 3], ['brzi-griz', 'delivery', 7, 19, 2], ['kod-nane', 'delivery', 30, 59, 7], ['burgeraj', 'delivery', 14, 35, 1], ['neretvanski-tanjir', 'delivery', 30, 59, 11], ['wok-kutija', 'delivery', 14, 35, 7],
      ['pizzeria-roma', 'deals', 14, 35, 5], ['soni-han', 'deals', 30, 59, 5], ['brzi-griz', 'deals', 14, 35, 2], ['kod-nane', 'deals', 14, 35, 6], ['burgeraj', 'deals', 14, 35, 1], ['wok-kutija', 'deals', 30, 59, 10],
      ['burgeraj', 'banner', 14, 139, .2, 'pending'], ['pizzeria-roma', 'banner', 14, 99, 5], ['brzi-griz', 'banner', 7, 59, 2], ['kod-nane', 'banner', 30, 249, 8], ['neretvanski-tanjir', 'banner', 14, 99, 3],
      ['pizzeria-roma', 'messages', 0, 80, 12, 'approved', 25], ['kafe-panonika', 'messages', 0, 22.5, 10, 'approved', 5], ['pizza-talija', 'featured', 7, 29, 8, 'rejected'],
      ['kod-nane', 'brand', 30, 45, 9], ['burgeraj', 'brand', 30, 45, 6], ['slatka-coska', 'brand', 14, 25, 4], ['soni-han', 'brand', 30, 45, 8], ['pizzeria-roma', 'brand', 30, 45, 7], ['kafe-panonika', 'brand', 14, 25, 3], ['neretvanski-tanjir', 'brand', 14, 25, 5], ['kafe-na-obali', 'brand', 14, 25, 2], ['wok-kutija', 'brand', 14, 25, 3],
    ].map(([venueId, kind, days, price, ago, status = 'approved', count], i) => ({ id: 'q' + (i + 1), venueId, kind, days, price, status, at: now - ago * DAY, ...(status === 'pending' ? { pos: 1, want: now - ago * DAY } : { answeredAt: now - ago * DAY }), ...(count ? { count } : {}) })),
    closings: {}, cards, table: null,
    calls: [{ id: 'w1', venueId: 'pizzeria-roma', tableId: 't9', kind: 'bill', at: now - 2 * MIN }], // guests asking for a waiter or the bill
    cart: { venueId: null, type: 'delivery', code: '', lines: [] },
    settings: { freeMonths: 3, packages: newPackages(), services: newServicePrices(), vat: { on: false, rate: 17 }, dueDays: 15,
      company: { name: 'Klopa d.o.o.', address: 'Ulica primjera 1, 75000 Tuzla', jib: '4200000000000', vatNo: '', account: '000-000-00000000-00', bank: 'Banka (primjer)', email: 'racuni@klopa.example' }, radius: 8, lateMinutes: 20, noShowLimit: 3, reviewVenues: true, english: true, demoClock: true, alertsOn: true, alertDays: 7, alertCut: 10, guardWords: ['direktno kod nas', 'bez aplikacije'],
      ads: { days: [7, 14, 30], banner: [59, 99, 179], bannerTown: { tuzla: [59, 99, 179], sarajevo: [79, 139, 249], mostar: [59, 99, 179], banjaluka: [69, 119, 209], zenica: [49, 85, 149] }, brand: [15, 25, 45], featured: [29, 49, 89], delivery: [19, 35, 59], deals: [19, 35, 59], selling: { banner: true, brand: true, featured: true, delivery: true, deals: true }, slots: { banner: 3, brand: 10, featured: 6, delivery: 5, deals: 5 }, rows: ['brand', 'delivery', 'deals', 'featured'], rowTown: { sarajevo: ['brand', 'deals', 'delivery', 'featured'] }, guestTown: 'sarajevo', auto: false }, messagePrices: [[1, 5], [5, 4.5], [10, 4], [25, 3.2], [50, 2.6], [100, 2]].map(([from, price]) => ({ from, price })) },
  };
}
