'use strict';
/* Reusable interface parts. Every function returns an HTML string unless noted.

   How pages work (see app.js):
   - Pages.<role>.<page> = param => html
   - Actions.<name>  runs on click   for  data-act="name"     (data-id and other data-* are available)
   - Changes.<name>  runs on change  for  data-change="name"
   - Inputs.<name>   runs on typing  for  data-input="name"
   - Forms.<name>    runs on submit  for  <form data-form="name"> */
const Pages = { customer: {}, business: {}, admin: {} };
const Actions = {}, Changes = {}, Inputs = {}, Forms = {}, Mounted = {};

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** Turns {id: 5} into data-id="5" */
const data = (o = {}) => Object.entries(o).filter(([, v]) => v != null).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');

const UI = {
  btn: (label, act, { cls = '', ic = '', attrs = '', ...d } = {}) => `<button type="button" class="btn ${cls}" data-act="${act}"${data(d)} ${attrs}>${ic ? icon(ic) : ''}${label}</button>`,
  submit: (label, cls = '') => `<button type="submit" class="btn ${cls}">${label}</button>`,
  iconBtn: (ic, label, act, { cls = '', fill = false, ...d } = {}) => `<button type="button" class="icon-btn ${cls}" data-act="${act}"${data(d)} aria-label="${esc(label)}" title="${esc(label)}">${icon(ic, fill)}</button>`,
  pill: (label, tone = '') => `<span class="pill ${tone}">${label}</span>`,
  status: o => UI.pill(Orders.label(o), STATUS[o.status].tone),
  channel: (o, cls = '') => `<span class="channel ${o.type} ${cls}">${icon(CHANNEL_ICON[o.type])}${o.type === 'dinein' ? t('table.n', { n: esc(o.table) }) : o.type === 'delivery' ? zoneName(o.zone) || t('type.delivery') : t('type.pickup')}</span>`,
  count: n => n ? `<span class="count">${n > 99 ? '99+' : n}</span>` : '',
  stars: r => r.count ? `<span class="stars">★ ${num(r.avg, 1)}</span> <span class="muted">(${r.count})</span>` : `<span class="muted">${t('venue.new')}</span>`,
  starRow: n => `<span class="stars" aria-label="${n}/5">${'★'.repeat(n)}${'☆'.repeat(5 - n)}</span>`,

  field: (label, name, value = '', { type = 'text', hint = '', attrs = '' } = {}) => `<div class="field"><label for="f-${name}">${label}</label><input id="f-${name}" name="${name}" type="${type}" value="${esc(value)}" ${attrs}>${hint ? `<small>${hint}</small>` : ''}</div>`,
  money: (label, name, value, opts = {}) => UI.field(label, name, value === '' || value == null ? '' : num(value, 2), { ...opts, attrs: `inputmode="decimal" ${opts.attrs || ''}` }),
  area: (label, name, value = '', { hint = '', attrs = '' } = {}) => `<div class="field"><label for="f-${name}">${label}</label><textarea id="f-${name}" name="${name}" ${attrs}>${esc(value)}</textarea>${hint ? `<small>${hint}</small>` : ''}</div>`,
  options: (list, value) => list.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(value ?? '') ? 'selected' : ''}>${esc(l)}</option>`).join(''),
  select: (label, name, list, value, attrs = '') => `<div class="field"><label for="f-${name}">${label}</label><select id="f-${name}" name="${name}" ${attrs}>${UI.options(list, value)}</select></div>`,
  check: (label, name, value, checked) => `<label class="check"><input type="checkbox" name="${name}" value="${esc(value)}" ${checked ? 'checked' : ''}>${esc(label)}</label>`,
  toggle: (label, change, checked, d = {}, hidden = false) => `<label class="toggle"><input type="checkbox" role="switch" data-change="${change}"${data(d)} ${checked ? 'checked' : ''} ${hidden ? `aria-label="${esc(label)}"` : ''}><i></i>${hidden ? '' : `<span>${label}</span>`}</label>`,
  segment: (list, value, act, cls = '') => `<div class="segment ${cls}" role="group">${list.map(([v, l, ic]) => `<button type="button" class="${v === value ? 'active' : ''}" aria-pressed="${v === value}" data-act="${act}" data-value="${v}">${ic ? icon(ic) : ''}${l}</button>`).join('')}</div>`,
  error: () => '<p class="form-error" role="alert"></p>',

  empty: (title, text, action = '', pic = 'bowl') => `<div class="empty">${art(pic)}<h3>${title}</h3><p>${text}</p>${action}</div>`,
  kpi: (label, value, note = '') => `<div class="kpi"><span>${label}</span><b class="num">${value}</b><small>${note}</small></div>`,
  table: (heads, rows, emptyText) => rows.length ? `<div class="table-wrap" tabindex="0" role="region" data-keep-scroll="table"><table><thead><tr>${heads.map(h => `<th class="${h.startsWith?.('>') ? 'right' : ''}">${h.replace(/^>/, '')}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>` : `<p class="muted sm">${emptyText || t('common.nothing')}</p>`,

  logo: () => `<span class="logo"><img class="logo-word" src="img/logo.svg" alt="Klopa"><img class="logo-mark" src="img/icon.svg" alt="Klopa"></span>`,
  venueLogo: (v, cls = '') => `<span class="venue-logo ${cls}" style="background:${esc(v.color)}" aria-hidden="true">${esc(v.logo)}</span>`,
  cover: v => `<div class="cover" style="background:${esc(v.cover)}">${v.art.map(a => art(a)).join('')}</div>`,
  thumb: (item, cls = '') => `<span class="thumb ${cls}">${item.photo ? `<img src="${esc(item.photo)}" alt="">` : art(item.art)}</span>`,
  openPill: v => Venues.isOpen(v) ? UI.pill(t('venue.open'), 'green') : UI.pill(t('venue.closed'), 'red'),

  /* Charts: one measure, one colour, exact values on hover or keyboard focus */
  bars(list, { label, tip, unit = '' }) {
    const max = Math.max(1, ...list.map(x => x.value)), top = list.findIndex(x => x.value === max), every = Math.ceil(list.length / 8);
    return `<div class="bars" role="group" aria-label="${esc(label)}">${list.map((x, i) => `<div class="bar" tabindex="0" data-tip="${esc(tip(x))}" aria-label="${esc(tip(x))}">${i === top && x.value ? `<span class="direct">${x.show ?? x.value}${unit}</span>` : ''}<i style="height:${x.value / max * 76}%"></i><span class="axis">${(list.length - 1 - i) % every ? '' : x.label}</span></div>`).join('')}</div>`;
  },
  hbars(list, label) {
    const max = Math.max(1, ...list.map(x => x.value));
    return `<div class="hbars" role="group" aria-label="${esc(label)}">${list.map(x => `<div class="hbar" ${x.tip ? `data-tip="${esc(x.tip)}" tabindex="0"` : ''}><span>${esc(x.label)}</span><span class="track"><i style="width:${x.value / max * 100}%"></i></span><b class="num">${x.show ?? x.value}</b></div>`).join('')}</div>`;
  },

  /* ---- Modal and toast (these act on the page) ---- */
  modal(title, body, { sub = '', wide = false } = {}) {
    const el = $('#modal'); el.className = wide ? 'wide' : '';
    el.innerHTML = `<div class="modal-head"><div><h2 id="modal-title">${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div>${UI.iconBtn('x', t('common.close'), 'close')}</div><div class="modal-body">${body}</div>`;
    if (!el.open) el.showModal();
  },
  closeModal() { if ($('#modal').open) $('#modal').close(); },
  confirm(title, text, label, act, d = {}, cls = '') { UI.modal(title, `<p>${text}</p><div class="modal-foot">${UI.btn(t('common.back'), 'close', { cls: 'light' })}${UI.btn(label, act, { cls, ...d })}</div>`); },
  toast(text, alert = false) {
    const el = $('#toast'); el.textContent = text; el.className = alert ? 'alert' : '';
    try { if (el.matches(':popover-open')) el.hidePopover(); el.showPopover(); } catch { el.style.display = 'block'; }
    clearTimeout(UI.toastTimer); UI.toastTimer = setTimeout(() => { try { el.hidePopover(); } catch { el.style.display = 'none'; } }, alert ? 5000 : 3200);
  },
  /** Plays one of SOUNDS after `wait` seconds. `test` plays it even when sound is off. */
  beep(name, wait = 0, test = false) {
    if (!state.sound && !test) return;
    try {
      const ctx = UI.audio ||= new AudioContext(), [wave, volume, length, notes] = SOUNDS[name] || SOUNDS.chime; ctx.resume();
      notes.forEach(([f, at]) => { const o = ctx.createOscillator(), g = ctx.createGain(), from = ctx.currentTime + wait + at; o.type = wave; o.frequency.value = f; g.gain.setValueAtTime(volume, from); g.gain.exponentialRampToValueAtTime(.001, from + length); o.connect(g).connect(ctx.destination); o.start(from); o.stop(from + length + .02); });
    } catch { /* sound is optional */ }
  },
};

/** Alert sounds: [wave, volume, length of a note in seconds, [frequency, start]...]. A venue picks one for each kind of alert. */
const SOUNDS = {
  chime: ['sine', .16, .3, [[880, 0], [1174, .16], [1568, .32]]],
  bell: ['triangle', .3, .9, [[523, 0], [392, .35], [523, 1], [392, 1.35]]],
  knock: ['square', .1, .09, [[330, 0], [330, .14], [330, .28], [330, .7], [330, .84], [330, .98]]],
  marimba: ['sine', .28, .22, [[659, 0], [523, .13], [659, .26], [784, .39], [1046, .52]]],
  horn: ['sawtooth', .07, .34, [[294, 0], [440, .36], [294, .72], [440, 1.08]]],
};
const SOUND_FOR = ['online', 'table', 'call']; // online order, order from a table, guest calls a waiter
const newSounds = () => ({ online: 'chime', table: 'bell', call: 'knock' });

/** Shows a message inside the form and returns false, so a form can do: if (bad) return formError(form, text) */
function formError(form, text) { const el = $('.form-error', form); if (el) { el.textContent = text; el.scrollIntoView({ block: 'nearest' }); } else UI.toast(text); return false; }
/** Cuts a photo to a small square in the browser, so it fits in localStorage, and hands it over as text. */
function shrinkPhoto(file, size, done) {
  if (!file) return; const img = new Image(), url = URL.createObjectURL(file);
  img.onload = () => { const side = Math.min(img.width, img.height), c = document.createElement('canvas'); c.width = c.height = size; c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size); URL.revokeObjectURL(url); done(c.toDataURL('image/jpeg', .78)); };
  img.onerror = () => { URL.revokeObjectURL(url); UI.toast(t('menu.badPhoto')); };
  img.src = url;
}
const phoneOk = text => /^\+?[\d\s/-]{8,17}$/.test(String(text).trim());

/* ---- Pieces used by several roles ---- */
const zoneName = n => n ? t('zone.n', { n }) : '';
/** Everything that differs from the menu: size, what to add (green), what to leave out (red) and the guest's note (yellow). */
const itemExtras = i => [
  i.options.filter(o => !o.extra).map(o => esc(L(o))).join(', ').replace(/^(.+)$/, '<span class="mod">$1</span>'),
  ...i.options.filter(o => o.extra).map(o => `<span class="mod add">+ ${esc(L(o))}</span>`),
  i.without?.length ? `<span class="mod out">− ${t('dish.without')}: ${i.without.map(p => esc(L(p))).join(', ')}</span>` : '', i.note ? `<span class="mod say">„${esc(i.note)}“</span>` : ''].filter(Boolean).join('');
/** The guest's note for the whole order. Allergies are red. */
const orderNote = o => !o.note ? '' : `<p class="order-note ${/alerg|allerg/i.test(o.note) ? 'allergy' : ''}">${icon(/alerg|allerg/i.test(o.note) ? 'flag' : 'edit')}<span><strong>${t('note.guest')}</strong> ${esc(o.note)}</span></p>`;
const allergensOf = (i, v) => (byId(v?.items || [], i.itemId)?.allergens || []).map(a => ALLERGENS[a][isEnglish() ? 1 : 0].toLowerCase()).join(', ');
const driveText = d => t('drive.about', { n: d.mins, km: num(d.km, 1) });
const placePill = p => `<span class="pill place ${p}">${icon({ online: 'bike', venue: 'table', both: 'check' }[p])}${t('place.' + p)}</span>`;
const labelPills = i => (i.highlight ? `<span class="pill highlight">${esc(L(i, 'highlight'))}</span>` : '') + i.labels.map(k => DISH_LABELS[k] ? UI.pill((k === 'hot' ? icon('flame') : '') + DISH_LABELS[k][isEnglish() ? 1 : 0], DISH_LABELS[k][2]) : '').join('');
/** `type` = how this guest orders. Without it (business pages) the reduced price is always shown. */
const priceTag = (i, type = '') => !Sale.on(i) ? km(i.price) : !type || worksFor(i.saleIn, type) ? `${km(i.price)} <s>${km(i.was)}</s>` : km(i.was) + (i.saleIn === 'venue' ? ` <span class="in-venue">${t('place.herePrice', { n: km(i.price) })}</span>` : '');
/** `v` adds allergens under the dish, for staff. */
const orderLine = (i, v = null) => `<div class="receipt-line"><span>${i.qty} × ${esc(L(i))}${itemExtras(i) ? `<small>${itemExtras(i)}</small>` : ''}${v && allergensOf(i, v) ? `<small>${t('dish.allergens')}: ${allergensOf(i, v)}</small>` : ''}</span><span class="num">${km(i.qty * i.unit)}</span></div>`;
function orderReceipt(o, staff = false) {
  const v = Venues.get(o.venueId);
  return `<div class="receipt-shadow"><div class="receipt"><div class="receipt-head"><strong>${esc(v?.name)}</strong><small>${o.id}, ${fmtWhen(o.createdAt)}</small></div>${o.items.map(i => orderLine(i, staff ? v : null)).join('')}<div class="receipt-sep"></div>
    <div class="receipt-line"><span>${t('cart.subtotal')}</span><span class="num">${km(o.subtotal)}</span></div>${o.type === 'delivery' ? `<div class="receipt-line"><span>${t('cart.delivery')}${o.zone ? ` (${zoneName(o.zone)})` : ''}</span><span class="num">${o.fee ? km(o.fee) : t('free.free')}</span></div>` : ''}
    ${o.promo ? `<div class="receipt-line"><span>${t('code.one')} ${esc(o.promo)}</span><span class="num">${o.promoCut ? km(-o.promoCut) : t('code.freeRide')}</span></div>` : ''}${o.discount ? `<div class="receipt-line"><span>${t('loy.receipt')}</span><span class="num">${km(-o.discount)}</span></div>` : ''}<div class="receipt-total"><span>${o.status === 'completed' && o.type !== 'dinein' ? t(o.paidAt ? 'mix.paidOrder' : 'mix.waiting') : t('cart.cashTotal')}</span><span class="num">${km(o.total)}</span></div>${o.changeFrom ? `<div class="receipt-line"><span>${t('checkout.changeFor', { n: km(o.changeFrom) })}</span><span class="num">${km(o.changeFrom - o.total)}</span></div>` : ''}</div></div>`;
}
/** "No profile" or "entered by staff", so nobody looks for an account that does not exist. */
const sourceNote = o => o.source === 'staff' ? ` ${UI.pill(t('order.byStaff'), 'blue')}` : o.customerId ? '' : ` ${UI.pill(t('order.noProfile'))}`;
/** Order detail for Business and Admin. */
function orderModal(id, footer = '', extra = '') {
  const o = Orders.get(id), v = Venues.get(o.venueId), drive = Orders.drive(o);
  const accepted = Orders.acceptedAt(o);
  const due = o.autoCompleteAt || (accepted ? accepted + (o.prep + (o.type === 'delivery' ? o.zoneMins : 0)) * MIN : null);
  const timing = `<section class="panel order-timing"><div><span>${t('mix.placedAt')}</span><strong>${fmtWhen(o.createdAt)}</strong></div>
    <div><span>${t('mix.acceptedAt')}</span><strong>${accepted ? fmtWhen(accepted) : '—'}</strong></div>
    <div><span>${t('mix.fulfilAt')}</span><strong>${due ? fmtWhen(due) : '—'}</strong></div>
    ${Orders.isLive(o) && due ? `<div><span>${t('mix.remaining')}</span><strong data-deadline="${due}">${Math.max(0,Math.ceil((due-Date.now())/MIN))} min</strong></div>` : ''}</section>`;
  UI.modal(`${o.id} ${UI.status(o)}`, `${timing}${orderNote(o)}<div class="grid-2" style="margin:0"><div class="stack"><dl class="detail-list">
    <dt>${t('order.venue')}</dt><dd>${esc(v?.name)}, ${esc(v ? Venues.cityName(v) : '')}</dd><dt>${t('order.customer')}</dt><dd>${esc(Orders.who(o))}${sourceNote(o)}</dd>${o.phone ? `<dt>${t('common.phone')}</dt><dd>${esc(o.phone)}</dd>` : ''}<dt>${t('order.type')}</dt><dd>${t('type.' + o.type)}</dd>${o.table ? `<dt>${t('table.one')}</dt><dd>${esc(o.table)}</dd>` : ''}
    ${o.address ? `<dt>${t('common.address')}</dt><dd>${esc(o.address)}, ${zoneName(o.zone)}${o.addressNote ? `<br>${esc(o.addressNote)}` : ''}<br><a class="link" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/dir/?api=1&amp;destination=${encodeURIComponent(o.address + ', ' + Venues.cityName(v) + ', Bosnia and Herzegovina')}">${t('mix.googleDirections')} ↗</a></dd>` : ''}${drive ? `<dt>${t('drive.one')}</dt><dd>${driveText(drive)}</dd>` : ''}${o.scheduled ? `<dt>${t('order.scheduled')}</dt><dd>${fmtWhen(o.scheduled)}</dd>` : ''}
    ${o.reason ? `<dt>${t('order.reason')}</dt><dd>${esc(Orders.reason(o))}</dd>` : ''}</dl>
    <div><p class="label">${t('order.history')}</p>${o.history.map(h => `<div class="receipt-line"><span>${t('status.' + h.s)} <small class="inline">${t('order.by.' + Orders.by(o, h))}</small></span><span class="muted num">${fmtTime(h.at)}</span></div>`).join('')}</div>${extra}</div><div class="stack">${orderReceipt(o, true)}${o.pos && v ? `<div class="map-box">${CityMap.svg(v.city, { venue: v, pin: o.pos, label: t('map.where') })}</div>` : ''}</div></div>${footer ? `<div class="modal-foot">${footer}</div>` : ''}`, { wide: true });
}

Actions.close = () => UI.closeModal();
