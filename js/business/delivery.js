'use strict';
/* Business: delivery zones on the city map. Zones are only numbers: 1, 2 and 3. */

const ZoneEdit = { brush: '1', undo: [], test: null, venueId: null };
const ZONE_TOOLS = ['1', '2', '3', '0', 'move', 'test'];
/** Remembers the state before a change, for the Undo button. */
const zoneStep = v => { ZoneEdit.undo.push({ area: v.area, pos: v.pos }); if (ZoneEdit.undo.length > 30) ZoneEdit.undo.shift(); };
const zoneSize = (v, n) => v.area.split(String(n)).length - 1;
/** Radius of a circle as large as zones 1 to n together: the starting value of "fill by distance". */
const zoneReach = (v, n) => Math.sqrt(ZONES.filter(z => z <= n).reduce((s, z) => s + zoneSize(v, z), 0) * CityMap.cellArea / Math.PI);

Pages.business.delivery = () => {
  const v = myVenue(), e = ZoneEdit; if (e.venueId !== v.id) Object.assign(e, { venueId: v.id, undo: [], test: null });
  const testing = e.brush === 'test', x = e.test ? Cart.price(v, 'delivery', [], e.test) : null, attrs = testing ? pinAttrs('zoneTest', e.test) : e.brush === 'move' ? pinAttrs('venueMove', v.pos) : `data-paint="${e.brush}"`;
  const tool = k => `<button class="zone-tool ${e.brush === k ? 'active' : ''}" aria-pressed="${e.brush === k}" data-act="zoneBrush" data-value="${k}">${'123'.includes(k) ? `<i class="zone-key z${k}">${k}</i>` : icon({ 0: 'trash', move: 'store', test: 'pin' }[k])}${t('zone.tool' + ('123'.includes(k) ? '' : '.' + k), { n: k })}</button>`;
  return workTitle(t('biz.delivery'), t('zone.sub'), UI.toggle(t(v.delivery ? 'zone.on' : 'zone.off'), 'venueService', v.delivery, { key: 'delivery' })) + (v.delivery && !Venues.delivers(v) ? `<p class="notice red" style="margin-bottom:16px">${t('zone.noneDrawn')}</p>` : '') +
    `<div class="grid-2 wide-left"><section class="panel stack"><div class="zone-tools" role="group" aria-label="${t('zone.tools')}">${ZONE_TOOLS.map(tool).join('')}</div>
      <p class="sm muted">${t('zone.help.' + ('123'.includes(e.brush) ? 'paint' : e.brush), { n: e.brush, km: state.settings.radius })}</p>
      <div class="map-box">${CityMap.svg(v.city, { venue: v, pin: testing ? e.test : null, bad: x?.outside, attrs, label: t('zone.mapLabel'), id: 'zone-map' })}</div>${testing && e.test ? rideFacts(v, x, true) : ''}
      <div class="row between wrap"><span class="sm muted">${t('zone.autosave')}</span>${UI.btn(t('zone.undo'), 'zoneUndo', { cls: 'light small', attrs: e.undo.length ? '' : 'disabled' })}</div></section>
    <div class="stack"><form class="panel stack" data-form="zoneRings"><div><h2>${t('zone.rings')}</h2><p class="sm muted">${t('zone.ringsSub')}</p></div><div class="field-row ring-row">${ZONES.map(n => UI.field(`${t('zone.n', { n })} (km)`, 'r' + n, zoneSize(v, n) ? num(zoneReach(v, n), 1) : '', { attrs: 'inputmode="decimal" placeholder="–"' })).join('')}</div>${UI.error()}<div>${UI.submit(t('zone.ringsBtn'), 'light')}</div></form>
      <form class="panel stack" data-form="zonePrices" novalidate><div><h2>${t('zone.prices')}</h2><p class="sm muted">${t('zone.pricesSub')}</p></div>${v.zones.map(z => `<fieldset class="zone-price"><legend><i class="zone-key z${z.n}">${z.n}</i>${t('zone.n', { n: z.n })} <small>${zoneSize(v, z.n) ? `${num(zoneSize(v, z.n) * CityMap.cellArea, 1)} km²` : t('zone.notDrawn')}</small></legend>${UI.money(t('zone.fee'), 'fee' + z.n, z.fee)}${UI.money(t('zone.min'), 'min' + z.n, z.min)}${UI.field(t('set.zoneMins'), 'mins' + z.n, z.mins, { type: 'number', attrs: 'min="0" max="120"' })}${UI.money(t('zone.free'), 'free' + z.n, z.free ?? '', { attrs: `placeholder="${t('zone.never')}"` })}</fieldset>`).join('')}${UI.error()}<div>${UI.submit(t('common.save'))}</div></form></div></div>`;
};
Actions.zoneBrush = d => { ZoneEdit.brush = d.value; render(); };
Actions.zoneUndo = () => { const last = ZoneEdit.undo.pop(); if (!last) return; Object.assign(myVenue(), last); Store.save(); render(); };
MapPins.zoneTest = p => { ZoneEdit.test = p; render(); };
MapPins.venueMove = p => { const v = myVenue(); zoneStep(v); v.pos = p; Store.save(); render(); };

/* Painting: drag over the map. The zones are redrawn at once and saved when the finger or mouse lifts. */
let painting = false, lastPoint = null;
function paintAt(e) {
  const el = $('#zone-map'), v = myVenue(); if (!el) return;
  const to = CityMap.point(el, e), from = lastPoint || to, digit = el.dataset.paint, steps = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 8) || 1, area = [...v.area]; lastPoint = to;
  for (let s = 0; s <= steps; s++) { // a fast stroke leaves no gaps
    const i = CityMap.cellAt([from[0] + (to[0] - from[0]) * s / steps, from[1] + (to[1] - from[1]) * s / steps]);
    if (digit === '0' || CityMap.distance(v.pos, CityMap.center(i)) <= state.settings.radius) area[i] = digit;
    else if (!paintAt.told) { paintAt.told = true; UI.toast(t('zone.tooFar', { n: state.settings.radius })); }
  }
  const next = area.join(''); if (next !== v.area) { v.area = next; $('.zone-layer', el).innerHTML = CityMap.zoneLayer(next, v.pos); }
}
document.addEventListener('pointerdown', e => { if (!e.target.closest?.('svg[data-paint]') || e.button) return; e.preventDefault(); Store.pull(); zoneStep(myVenue()); painting = true; lastPoint = null; paintAt.told = false; paintAt(e); });
document.addEventListener('pointermove', e => { if (painting) paintAt(e); });
for (const name of ['pointerup', 'pointercancel']) document.addEventListener(name, () => { if (!painting) return; painting = false; if (ZoneEdit.undo.at(-1)?.area === myVenue().area) ZoneEdit.undo.pop(); Store.save(); render(); });

Forms.zoneRings = (d, form) => {
  const v = myVenue(), radii = ZONES.map(n => d['r' + n].trim() ? parseMoney(d['r' + n]) : 0), used = radii.filter(Boolean), max = state.settings.radius;
  if (!used.length || radii.some(r => !(r >= 0 && r <= max)) || used.some((r, i) => i && r <= used[i - 1])) return formError(form, t('error.rings', { n: max }));
  zoneStep(v); v.area = CityMap.rings(v.pos, radii); Store.save(); render(); UI.toast(t('zone.ringsDone'));
};
Forms.zonePrices = (d, form) => {
  const v = myVenue(), zones = ZONES.map(n => ({ n, fee: parseMoney(d['fee' + n]), min: parseMoney(d['min' + n]), mins: Number(d['mins' + n]), free: d['free' + n].trim() ? parseMoney(d['free' + n]) : null }));
  if (zones.some(z => !(z.fee >= 0) || !(z.min >= 0) || !(z.mins >= 0 && z.mins <= 120) || z.free !== null && !(z.free > 0))) return formError(form, t('error.zones'));
  const before = Alerts.offers(v); v.zones = zones; saved(Alerts.send(v, before));
};
