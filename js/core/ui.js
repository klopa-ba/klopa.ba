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
  channel: (o, cls = '') => `<span class="channel ${o.type} ${cls}">${icon(CHANNEL_ICON[o.type])}${o.type === 'dinein' ? t('table.n', { n: esc(o.table) }) : o.type === 'delivery' ? esc(o.zone) || t('type.delivery') : t('type.pickup')}</span>`,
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

  logo: () => `<span class="logo" aria-label="Klopa"><b>kl</b><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#cf3a1f"/><circle cx="12" cy="12" r="6" fill="#fff"/></svg><b>pa</b></span>`,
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
  beep() {
    if (!state.sound) return;
    try {
      const ctx = UI.audio ||= new AudioContext(); ctx.resume();
      [[880, 0], [1174, .16], [1568, .32]].forEach(([f, at]) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.16, ctx.currentTime + at); g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + at + .3); o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + at); o.stop(ctx.currentTime + at + .32); });
    } catch { /* sound is optional */ }
  },
};

/** Shows a message inside the form and returns false, so a form can do: if (bad) return formError(form, text) */
function formError(form, text) { const el = $('.form-error', form); if (el) { el.textContent = text; el.scrollIntoView({ block: 'nearest' }); } else UI.toast(text); return false; }
const phoneOk = text => /^\+?[\d\s/-]{8,17}$/.test(String(text).trim());

/* ---- Pieces used by several roles ---- */
const orderLine = i => `<div class="receipt-line"><span>${i.qty} × ${esc(L(i))}${i.options.length ? `<small>${i.options.map(o => esc(L(o))).join(', ')}</small>` : ''}${i.note ? `<small>„${esc(i.note)}“</small>` : ''}</span><span class="num">${km(i.qty * i.unit)}</span></div>`;
function orderReceipt(o) {
  const v = Venues.get(o.venueId);
  return `<div class="receipt-shadow"><div class="receipt"><div class="receipt-head"><strong>${esc(v?.name)}</strong><small>${o.id}, ${fmtWhen(o.createdAt)}</small></div>${o.items.map(orderLine).join('')}<div class="receipt-sep"></div>
    <div class="receipt-line"><span>${t('cart.subtotal')}</span><span class="num">${km(o.subtotal)}</span></div>${o.type === 'delivery' ? `<div class="receipt-line"><span>${t('cart.delivery')}${o.zone ? ` (${esc(o.zone)})` : ''}</span><span class="num">${km(o.fee)}</span></div>` : ''}
    ${o.discount ? `<div class="receipt-line"><span>${t('loy.receipt')}</span><span class="num">${km(-o.discount)}</span></div>` : ''}<div class="receipt-total"><span>${t('cart.cashTotal')}</span><span class="num">${km(o.total)}</span></div>${o.changeFrom ? `<div class="receipt-line"><span>${t('checkout.changeFor', { n: km(o.changeFrom) })}</span><span class="num">${km(o.changeFrom - o.total)}</span></div>` : ''}</div></div>`;
}
/** Order detail for Business and Admin. */
function orderModal(id, footer = '') {
  const o = Orders.get(id), v = Venues.get(o.venueId);
  UI.modal(`${o.id} ${UI.status(o)}`, `<div class="grid-2" style="margin:0"><div class="stack"><dl class="detail-list">
    <dt>${t('order.venue')}</dt><dd>${esc(v?.name)}, ${esc(v ? Venues.cityName(v) : '')}</dd><dt>${t('order.customer')}</dt><dd>${esc(Orders.who(o))}</dd>${o.phone ? `<dt>${t('common.phone')}</dt><dd>${esc(o.phone)}</dd>` : ''}<dt>${t('order.type')}</dt><dd>${t('type.' + o.type)}</dd>${o.table ? `<dt>${t('table.one')}</dt><dd>${esc(o.table)}</dd>` : ''}
    ${o.address ? `<dt>${t('common.address')}</dt><dd>${esc(o.address)}, ${esc(o.zone)}${o.addressNote ? `<br>${esc(o.addressNote)}` : ''}</dd>` : ''}${o.scheduled ? `<dt>${t('order.scheduled')}</dt><dd>${fmtWhen(o.scheduled)}</dd>` : ''}
    ${o.reason ? `<dt>${t('order.reason')}</dt><dd>${TEXTS['reject.' + o.reason] ? t('reject.' + o.reason) : esc(o.reason)}</dd>` : ''}</dl>${o.note ? `<p class="notice amber">${esc(o.note)}</p>` : ''}
    <div><p class="label">${t('order.history')}</p>${o.history.map(h => `<div class="receipt-line"><span>${t('status.' + h.s)}</span><span class="muted num">${fmtTime(h.at)}</span></div>`).join('')}</div></div>${orderReceipt(o)}</div>${footer ? `<div class="modal-foot">${footer}</div>` : ''}`, { wide: true });
}

Actions.close = () => UI.closeModal();
