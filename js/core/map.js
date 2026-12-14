'use strict';
/* City map: drawing, distances and delivery zones.
   The map is split into small hexagons. A venue stores one digit per hexagon: 0 = no delivery, 1-3 = zone. */

const ZONES = [1, 2, 3];
const CityMap = {
  W: 640, H: 420, KM: 40, R: 14, COLS: 27, ROWS: 21,
  get cells() { return this.COLS * this.ROWS; },
  get cellW() { return this.R * Math.sqrt(3); },
  /** Size of one hexagon in square kilometres. */
  get cellArea() { return 1.5 * Math.sqrt(3) * (this.R / this.KM) ** 2; },

  center(i) { const r = Math.floor(i / this.COLS), c = i % this.COLS; return [this.cellW * (c + .5 * (r & 1)), 1.5 * this.R * r]; },
  cellAt([x, y]) {
    let best = 0, least = Infinity; const row = Math.round(y / (1.5 * this.R));
    for (let r = Math.max(0, row - 1); r <= Math.min(this.ROWS - 1, row + 1); r++) {
      const c = Math.min(this.COLS - 1, Math.max(0, Math.round(x / this.cellW - .5 * (r & 1)))), i = r * this.COLS + c, [a, b] = this.center(i), d = (a - x) ** 2 + (b - y) ** 2;
      if (d < least) { least = d; best = i; }
    }
    return best;
  },
  /** Straight line between two points, in km. */
  distance: (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) / CityMap.KM,
  /** Digits for zones that follow the distance from `pos`. A radius of 0 leaves the zone out. */
  rings(pos, radii) {
    return Array.from({ length: this.cells }, (_, i) => { const d = this.distance(pos, this.center(i)); return radii.findIndex(r => r > 0 && d <= r) + 1; }).join('');
  },
  middle: () => [320, 210],

  /* ---- Drawing ---- */
  corner(i, n) { const [x, y] = this.center(i), a = (n * 60 - 90) * Math.PI / 180; return `${(x + this.R * Math.cos(a)).toFixed(1)} ${(y + this.R * Math.sin(a)).toFixed(1)}`; },
  /** Neighbours in the order NE, E, SE, SW, W, NW; null outside the map. */
  neighbours(i) {
    const r = Math.floor(i / this.COLS), c = i % this.COLS, o = r & 1, at = (a, b) => b < 0 || b >= this.ROWS || a < 0 || a >= this.COLS ? null : b * this.COLS + a;
    return [at(c + o, r - 1), at(c + 1, r), at(c + o, r + 1), at(c + o - 1, r + 1), at(c - 1, r), at(c + o - 1, r - 1)];
  },
  zoneLayer(area, from) {
    if (!area) return '';
    const fill = { 1: '', 2: '', 3: '' }, list = { 1: [], 2: [], 3: [] }; let lines = '';
    for (let i = 0; i < area.length; i++) {
      const z = area[i]; if (!fill.hasOwnProperty(z)) continue;
      list[z].push(i); fill[z] += 'M' + [0, 1, 2, 3, 4, 5].map(n => this.corner(i, n)).join('L') + 'Z';
      this.neighbours(i).forEach((n, side) => { const other = n === null ? '0' : area[n]; if (other === '0' || z < other) lines += `M${this.corner(i, side)}L${this.corner(i, (side + 1) % 6)}`; });
    }
    // The number stands above the venue, in the middle of the zone's depth.
    const label = z => {
      if (!list[z].length) return '';
      const at = from || this.middle(), all = list[z].map(i => { const [x, y] = this.center(i); return { x, y, d: Math.hypot(x - at[0], y - at[1]), a: Math.atan2(y - at[1], x - at[0]) }; }), inside = all.filter(p => p.x > 20 && p.x < this.W - 20 && p.y > 20 && p.y < this.H - 20), pool = inside.length ? inside : all;
      const mean = pool.reduce((s, p) => s + p.d, 0) / pool.length, best = pool.reduce((a, b) => Math.abs(a.d - mean) + Math.abs(a.a + 2.2) * 45 <= Math.abs(b.d - mean) + Math.abs(b.a + 2.2) * 45 ? a : b);
      return `<g class="zone-no z${z}"><circle cx="${best.x.toFixed(1)}" cy="${best.y.toFixed(1)}" r="11"/><text x="${best.x.toFixed(1)}" y="${(best.y + 4.5).toFixed(1)}">${z}</text></g>`;
    };
    return ZONES.map(z => `<path class="zone z${z}" d="${fill[z]}"/>`).join('') + `<path class="zone-line" d="${lines}"/>` + ZONES.map(label).join('');
  },
  pin: ([x, y], bad) => `<g class="map-pin ${bad ? 'bad' : ''}" transform="translate(${x} ${y})"><path d="M0 0C-4-9-11-14-11-22a11 11 0 1 1 22 0C11-14 4-9 0 0Z"/><circle cy="-22" r="4.500"/></g>`,
  shop: (v) => `<g class="map-shop" transform="translate(${v.pos[0]} ${v.pos[1]})"><circle r="12" fill="${esc(v.color)}"/><path d="M-5.500-1V5.500H5.500V-1M-7-5.500H7L6-1H-6Z"/></g>`,
  /** `attrs` makes it react to taps: data-act="mapPin" places a pin, data-paint paints zones. */
  svg(city, { venue = null, area = venue?.area || '', pin = null, bad = false, attrs = '', label = '', id = '' } = {}) {
    const m = CITY_MAPS[city] || MAP_DEFAULT, key = 'streets-' + esc(city), live = Boolean(attrs);
    return `<svg class="city-map ${live ? 'live' : ''}" ${id ? `id="${id}"` : ''} viewBox="0 0 ${this.W} ${this.H}" role="${live ? 'application' : 'img'}" aria-label="${esc(label)}" ${live ? 'tabindex="0"' : ''} ${attrs}>
      <defs><pattern id="${key}" width="26" height="20" patternUnits="userSpaceOnUse" patternTransform="rotate(${m.angle})"><path d="M0 0H26M0 0V20M13 10H26M13 10V20" class="map-street"/></pattern></defs>
      <rect width="${this.W}" height="${this.H}" class="map-land"/>${m.parks.map(d => `<path class="map-park" d="${d}"/>`).join('')}<path class="map-built" d="${m.built}"/><path d="${m.built}" fill="url(#${key})"/>
      ${m.water.map(d => `<path class="map-water" d="${d}"/>`).join('')}<path class="map-river" d="${m.river}" stroke-width="${m.width}"/>${m.roads.map((d, i) => `<path class="map-road ${i ? 'small' : ''}" d="${d}"/>`).join('')}
      <g class="zone-layer">${this.zoneLayer(area, venue?.pos)}</g>${venue ? this.shop(venue) : ''}${pin ? this.pin(pin, bad) : ''}
      <g class="map-scale" transform="translate(${this.W - 64} ${this.H - 14})"><path d="M0-5V0H40V-5"/><text x="20" y="-5">1 km</text></g></svg>`;
  },
  /** Map coordinates of a mouse or finger event. */
  point(el, e) {
    const r = el.getBoundingClientRect(), fit = (n, max) => Math.min(max - 4, Math.max(4, Math.round(n)));
    return [fit((e.clientX - r.left) / r.width * this.W, this.W), fit((e.clientY - r.top) / r.height * this.H, this.H)];
  },
};

/* ---- Placing a pin: MapPins.<name>(point) decides what happens with it ---- */
const MapPins = {};
const pinAttrs = (name, pin) => `data-act="mapPin" data-for="${name}"${pin ? ` data-x="${pin[0]}" data-y="${pin[1]}"` : ''}`;
Actions.mapPin = (d, el, e) => { if (e?.clientX != null) MapPins[d.for](CityMap.point(el, e)); };
/** Arrow keys move the pin by 250 m, for people who do not use a mouse. */
document.addEventListener('keydown', e => {
  const el = e.target.closest?.('svg[data-act=mapPin]'), step = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[e.key]; if (!el || !step) return;
  e.preventDefault(); const at = el.dataset.x ? [Number(el.dataset.x), Number(el.dataset.y)] : CityMap.middle();
  MapPins[el.dataset.for]([Math.min(636, Math.max(4, at[0] + step[0])), Math.min(416, Math.max(4, at[1] + step[1]))]);
});
