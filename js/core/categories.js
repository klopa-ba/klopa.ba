'use strict';
/* Business types, food categories and filters: the rules and the form fields that use them. */

/* ---------------- Food and drink of a venue ---------------- */
const Foods = {
  /** Categories of one dish: the one chosen for the dish, otherwise the ones that its drawing belongs to. */
  of(i) {
    if (i.food) return byId(state.foods, i.food) ? [i.food] : [];
    const kind = String(i.art).split(':')[0]; return state.foods.filter(f => f.arts.some(a => a.endsWith('*') ? kind === a.slice(0, -1) : i.art === a)).map(f => f.id);
  },
  dishes(v, id) { return v.items.filter(i => onMenu(v, i) && this.of(i).includes(id)); },
  /** From the menu, or ticked by hand (v.foods). */
  has(v, id) { return v.foods.includes(id) || this.dishes(v, id).length > 0; },
  /** Suggestions for the chosen business types. They never limit what a venue can tick. */
  suggest(types) { const ids = types.flatMap(id => byId(state.types, id)?.foods || []); return state.foods.filter(f => ids.includes('*') || ids.includes(f.id)).map(f => f.id); },
};

/* ---------------- Facts the filters use ---------------- */
/** Upper limits of the first two price ranges in KM, for the price of a typical dish. */
const PRICE_STEPS = [5, 8];
const Facts = {
  /** The middle price of the menu, without drinks and side dishes. A café with drinks only is measured by its drinks. */
  price(v) {
    const main = v.items.filter(i => !i.daily && !(i.food === '-') && !Foods.of(i).includes('coffee_drinks')), list = (main.length ? main : v.items).map(i => i.price).sort((a, b) => a - b);
    return list.length ? list[Math.floor(list.length / 2)] : null;
  },
  priceRange(v) { const p = this.price(v); return p === null ? '' : String(1 + PRICE_STEPS.filter(x => p > x).length); },
  /** Does a dish suit a diet? Vegan dishes are vegetarian too. */
  suits: (i, diet) => i.labels.includes(diet) || diet === 'vege' && i.labels.includes('vegan'),
  /** Where the customer is: null when the address in this town is not known. */
  pos: v => Addresses.current(Customers.me(), v.city)?.pos || null,
  km(v) { const pos = this.pos(v); return pos ? Venues.drive(v, pos)?.km ?? null : null; },
  /** Minutes from the order to the door; null when the venue does not deliver to this customer. */
  minutes(v) {
    if (!Venues.delivers(v)) return null; const pos = this.pos(v); if (!pos) return v.prep + Math.min(...Venues.zones(v).map(z => z.mins));
    const zone = Venues.zoneAt(v, pos); return zone ? v.prep + zone.mins : null;
  },
  /** Free delivery that this customer can really get. */
  free(v) {
    if (!Venues.delivers(v)) return false; const pos = this.pos(v), zones = pos ? [Venues.zoneAt(v, pos)].filter(Boolean) : Venues.zones(v);
    return zones.some(z => z.free || z.fee === 0);
  },
  promo: v => Marketing.fits(v, 'deals'),
};

/* ---------------- Filters ----------------
   Inside "types", "foods", "cuisines" and "price" one match is enough (OR). Services and diets must all match (AND).
   Different groups must all match (AND). */
const FILTER_EMPTY = () => ({ q: '', types: [], foods: [], services: [], cuisines: [], price: [], diets: [], open: false, free: false, promo: false, halal: false, rating: '', dist: '', time: '', prep: '' });
const ORDER_WAYS = ['menu', 'delivery', 'pickup', 'tables', 'reservations'], SERVICE_ICON = { menu:'menu', delivery: 'bike', pickup: 'bag', tables: 'table', reservations: 'calendar' }, DIETS = ['vege', 'vegan', 'gf'];
const Filters = {
  /** Is a filter switched on by Admin? */
  has: id => state.filters[id] !== false,
  count: b => b.services.length + b.cuisines.length + b.price.length + b.diets.length + [b.open, b.free, b.promo, b.halal, b.rating, b.dist, b.time, b.prep].filter(Boolean).length,
  any(b) { return Boolean(b.q.trim() || b.types.length || b.foods.length || this.count(b)); },
  /** null when the venue does not match, otherwise the dishes to show on its card. */
  match(v, b, town = Town.shown()) {
    if (town && v.city !== town || b.types.length && !b.types.some(x => v.types.includes(x))) return null;
    if (b.services.some(s => s==='menu' ? v.publicMenu===false : !Modules.on(v, s) || s === 'delivery' && !Venues.delivers(v)) || b.cuisines.length && !b.cuisines.some(x => v.cuisines.includes(x))) return null;
    if (b.open && !Venues.isOpen(v) || b.rating && Venues.rating(v).avg < Number(b.rating) || b.halal && !v.halal || b.prep && v.prep > Number(b.prep)) return null;
    if (b.price.length && !b.price.includes(Facts.priceRange(v)) || b.free && !Facts.free(v) || b.promo && !Facts.promo(v)) return null;
    if (b.time) { const m = Facts.minutes(v); if (m === null || m > Number(b.time)) return null; }
    if (b.dist) { const far = Facts.km(v); if (far !== null && far > Number(b.dist)) return null; }
    const q = fold(b.q.trim()), narrow = b.foods.length || b.diets.length;
    // Food and diet have to fit the same dish: "vegan" and "pizza" mean a vegan pizza.
    const products = venueHasMenu(v) ? v.items : [];
    const fit = narrow ? products.filter(i => onMenu(v, i) && b.diets.every(d => Facts.suits(i, d)) && (!b.foods.length || Foods.of(i).some(x => b.foods.includes(x)))) : products;
    if (narrow && !venueHasMenu(v)) return null;
    if (narrow && !fit.length && (b.diets.length || !b.foods.some(x => v.foods.includes(x)))) return null;
    if (!q) return narrow ? fit : [];
    const hits = fit.filter(i => onMenu(v, i) && fold(i.name + ' ' + i.nameEn).includes(q)); if (hits.length) return hits;
    const words = [v.name, Venues.cityName(v), ...v.types.map(x => byId(state.types, x)), ...v.cuisines.map(x => byId(state.cuisines, x)), ...state.foods.filter(f => Foods.has(v, f.id))].map(x => typeof x === 'string' ? x : x ? `${x.name} ${x.nameEn}` : '');
    return fold(words.join(' ')).includes(q) ? narrow ? fit : [] : null;
  },
  /** Categories of one row that still lead to a venue, plus the chosen ones so they can be switched off. */
  offered(kind, b, town = Town.shown()) {
    const base = Venues.listed().filter(v => this.match(v, { ...b, [kind]: [] }, town));
    return state[kind].filter(x => x.active !== false || b[kind].includes(x.id)).map(x => ({ x, on: base.some(v => this.match(v, { ...b, [kind]: [x.id] }, town)), picked: b[kind].includes(x.id) })).filter(o => o.on || o.picked);
  },
};

/* ---------------- Form fields: types, food, cuisine and halal of a venue ---------------- */
const foodChecks = (picked, v) => state.foods.map(f => {
  const n = v ? Foods.dishes(v, f.id).length : 0;
  return `<label class="check" title="${esc(L(f, 'text'))}"><input type="checkbox" name="foods" value="${f.id}" ${n || picked.includes(f.id) ? 'checked' : ''} ${n ? 'disabled' : ''}>${esc(L(f))}${n ? ` <small>${t('cat.onMenu', { n })}</small>` : ''}</label>`;
}).join('');
/** `v` is empty for a new venue: then the food is suggested as soon as a type is chosen. */
function catFields(v = null) {
  const types = v?.types || [];
  return `<fieldset class="stack tight"><legend class="label">${t('cat.types')}</legend><p class="sm muted">${t('cat.typesHint')}</p><div class="check-grid">${state.types.map(x => `<label class="check"><input type="checkbox" name="types" value="${x.id}" data-change="catTypes" ${types.includes(x.id) ? 'checked' : ''}>${esc(L(x))}</label>`).join('')}</div></fieldset>
    <fieldset class="stack tight" data-cat-foods ${v ? '' : 'hidden'}><legend class="label">${t('cat.foods')}</legend><p class="sm muted">${t(v ? 'cat.foodTick' : 'cat.foodNew')}</p><div class="check-grid">${foodChecks(v?.foods || [], v)}</div>${v ? `<div>${UI.btn(t('cat.suggest'), 'catSuggest', { ic: 'check', cls: 'light small' })}</div>` : ''}</fieldset>
    ${v ? `<fieldset class="stack tight"><legend class="label">${t('cat.cuisines')}</legend><div class="check-grid">${state.cuisines.map(x => UI.check(L(x), 'cuisines', x.id, v.cuisines.includes(x.id))).join('')}</div></fieldset>
    <div class="stack tight"><label class="check"><input type="checkbox" name="halal" ${v.halal ? 'checked' : ''}>${t('filter.halal')}</label><p class="sm muted">${t('cat.halalHint')}</p></div>` : ''}`;
}
const tickFoods = (form, ids) => $$('[name="foods"]', form).forEach(el => { if (!el.disabled) el.checked = ids.includes(el.value); });
Changes.catTypes = el => { const box = $('[data-cat-foods]', el.form), types = new FormData(el.form).getAll('types'); if (box.querySelector('[data-act="catSuggest"]')) return; box.hidden = !types.length; tickFoods(el.form, Foods.suggest(types)); };
Actions.catSuggest = (d, el) => { const all = new FormData(el.form); tickFoods(el.form, [...all.getAll('foods'), ...Foods.suggest(all.getAll('types'))]); UI.toast(t('cat.suggested')); };
/** Reads the fields. The first type stays first, because it is the one shown on the card. */
function catValues(form, v = null) {
  const all = new FormData(form), types = all.getAll('types'), old = (v?.types || []).filter(x => types.includes(x));
  return { types: [...old, ...types.filter(x => !old.includes(x))], foods: all.getAll('foods'), cuisines: all.getAll('cuisines'), halal: Boolean(all.get('halal')) };
}
