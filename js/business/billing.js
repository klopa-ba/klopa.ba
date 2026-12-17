'use strict';
/* Business: package, price list, requests and invoices. The invoice itself is shared with Admin. */

/* ---------------- Printing ---------------- */
/** Prints one piece of HTML. `cls` = 'page' for A4, empty for a narrow receipt. */
function printHtml(html, cls = '') {
  const el = document.createElement('div'); el.className = `print-receipt ${cls}`; el.innerHTML = html;
  UI.closeModal(); document.body.append(el); document.body.classList.add('printing'); window.print(); document.body.classList.remove('printing'); el.remove();
}

/* ---------------- Lines of a bill ---------------- */
function billLine(x) {
  if (x.k === 'manual') return [esc(x.text), ''];
  if (x.k === 'ad') return [`${t('mkt.kind.' + x.kind)}, ${Marketing.what(x)}`, fmtFull(x.at)];
  const dates = x.days === x.of ? '' : `${fmtFull(x.start)} – ${fmtFull(addDays(x.stop, -1))}, ${t('bill.days', { a: x.days, b: x.of })}`, free = x.paid === x.days ? '' : x.paid ? t('bill.partFree', { n: plural(x.days - x.paid, 'days') }) : t('bill.free');
  return [esc(Subs.name(x.k, x.ref)), [dates, free].filter(Boolean).join('. ')];
}
/** Rows with a total, used on the page and in previews. Lines written by hand can be deleted from a draft. */
function billRows(lines, rate = Billing.rate(), invoice = null) {
  const s = Billing.totals(lines, rate), row = (a, b, cls = '') => `<div class="bill-row ${cls}"><span>${a}</span><small></small><b class="num">${b}</b></div>`;
  return `<div class="bill">${lines.map((x, n) => { const [a, b] = billLine(x); return `<div class="bill-row"><span>${a}${b ? `<small>${b}</small>` : ''}</span><small class="num">${x.price ? `${km(x.price)}/${t('common.mo')}` : ''}</small><b class="num">${km(x.amount)}</b>${invoice?.status === 'draft' && x.k === 'manual' ? UI.iconBtn('trash', t('common.delete'), 'invoiceLineOff', { id: invoice.id, n }) : ''}</div>`; }).join('') || `<p class="muted sm">${t('bill.empty')}</p>`}
    ${s.rate ? row(t('bill.net'), km(s.net), 'sub') + row(t('bill.vat', { n: num(s.rate) }), km(s.vat), 'sub') : ''}${row(t('mkt.total'), km(s.total), 'total')}</div>`;
}
const invoicePill = i => { const s = Billing.status(i); return UI.pill(t('inv.status.' + s), INVOICE_TONE[s]); };

/** The invoice as a document. The same HTML is shown on the page and printed. */
function invoiceDoc(i) {
  const from = i.seller || state.settings.company, to = i.buyer || Billing.buyer(Venues.get(i.venueId)), rate = Billing.sum(i).rate;
  const party = (p, title) => `<div><small>${title}</small><strong>${esc(p.name)}</strong><span>${esc(p.address)}</span>${p.jib ? `<span>${t('crm.jib')}: ${esc(p.jib)}</span>` : ''}${p.vatNo ? `<span>${t('crm.vatNo')}: ${esc(p.vatNo)}</span>` : ''}${p.email ? `<span>${esc(p.email)}</span>` : ''}</div>`;
  return `<article class="invoice"><header>${UI.logo()}<div><h2>${t('inv.one')} ${i.no ? esc(i.no) : `(${t('inv.status.draft').toLowerCase()})`}</h2><p>${monthName(i.month)}</p></div></header>
    <div class="invoice-sides">${party(from, t('inv.from'))}${party(to, t('inv.to'))}<div><small>${t('inv.dates')}</small>${i.sentAt ? `<span>${t('inv.date')}: ${fmtFull(i.sentAt)}</span><span>${t('inv.due')}: <strong>${fmtFull(i.due)}</strong></span>` : `<span>${t('inv.noDate')}</span>`}${i.paidAt ? `<span>${t('inv.paidOn')}: ${fmtFull(i.paidAt)}</span>` : ''}</div></div>
    ${billRows(i.lines, rate, Route.role === 'admin' ? i : null)}
    <footer><p>${t('inv.account')}: <strong>${esc(from.account)}</strong>${from.bank ? `, ${esc(from.bank)}` : ''}. ${i.no ? t('inv.ref', { n: esc(i.no) }) : ''}</p>${rate ? '' : `<p>${t('inv.noVat')}</p>`}</footer></article>`;
}
Actions.invoicePrint = d => printHtml(invoiceDoc(Billing.get(d.id)).replace(/<button.*?<\/button>/gs, ''), 'page');
/** Invoices of one venue. The venue itself does not see drafts. */
const invoiceList = v => UI.table([t('inv.no'), t('inv.month'), t('inv.due'), '>' + t('mkt.total'), t('common.status'), ''], (Route.role === 'business' ? Crm.invoices(v) : Billing.of(v)).map(i => `<tr><td><strong>${esc(i.no) || '–'}</strong></td><td>${monthName(i.month)}</td><td>${i.due ? fmtFull(i.due) : '–'}</td><td class="right num">${km(Billing.sum(i).total)}</td><td>${invoicePill(i)}</td><td class="right"><a class="btn light small" href="#${Route.role}/invoice/${i.id}">${t('adm.open')}</a></td></tr>`), t('inv.none'));

/* ---------------- Page ---------------- */
const serviceList = ids => `<ul class="ticks">${ids.map(id => `<li>${icon('check')}${t('svc.' + id)}</li>`).join('')}</ul>`;
/** The lines a venue pays for now, with the dates. */
const subRows = v => Subs.active(v).map(s => `<div class="list-line"><span class="grow"><strong>${esc(Subs.name(s.kind, s.ref))}</strong><br><small>${s.to ? t('sub.until', { n: fmtFull(addDays(s.to, -1)) }) : t('sub.since', { n: fmtFull(s.from) })}</small></span>${s.to ? UI.pill(t('sub.ends'), 'amber') : ''}<b class="num">${km(s.price)}/${t('common.mo')}</b></div>`).join('');

Pages.business.billing = () => {
  const v = myVenue(), now = Subs.package(v), extras = Subs.extras(v), key = monthKey(Date.now()), lines = Billing.lines(v, key), open = v.status === 'active', has = id => Subs.has(v, id);
  const ask = (kind, ref, label, cls = 'light small') => Asks.waiting(v).some(r => r.kind === kind && r.ref === ref) ? UI.pill(t('ask.waiting'), 'amber') : UI.btn(label, 'planAsk', { kind, ref, cls, attrs: open ? '' : 'disabled' });
  const packs = state.settings.packages.map(p => `<article class="plan ${p.id === now ? 'mine' : ''}"><div class="row between"><h3>${esc(L(p))}</h3>${p.id === now ? UI.pill(t('sub.mine'), 'green') : ''}</div><p class="plan-price"><b class="num">${km(p.price)}</b> / ${t('common.month')}</p>${serviceList(p.services)}${p.id === now ? '' : ask('package', p.id, t('ask.package'), 'block')}</article>`).join('');
  const single = SERVICES.filter(s => s.id !== 'menu').map(s => { const ends = Subs.endsAt(v, s.id); return `<div class="list-line svc-line"><span class="feed-ic ${has(s.id) ? 'green' : ''}">${icon(s.icon)}</span><span class="grow"><strong>${t('svc.' + s.id)}</strong><br><small>${t('svc.text.' + s.id)}</small></span><span class="num">${km(state.settings.services[s.id])}/${t('common.mo')}</span>${ends ? UI.pill(t('sub.until', { n: fmtDate(addDays(ends, -1)) }), 'amber') : !has(s.id) ? ask('on', s.id, t('ask.one')) : extras.includes(s.id) ? ask('off', s.id, t('ask.stop')) : UI.pill(t('sub.inPackage'), 'green')}</div>`; }).join('');
  const off = MODULES.filter(m => !channels.includes(m.id) && Modules.paid(v, m.id) && !Modules.on(v, m.id));
  return workTitle(t('biz.billing'), t('bill.sub')) + `<div class="stack">
    <div class="grid-2" style="margin:0"><section class="panel"><div class="panel-head"><h2>${t('sub.now')}</h2>${Plans.isFree(v) ? UI.pill(Plans.text(v), 'green') : ''}</div>${subRows(v) || `<p class="muted sm">${t('sub.none')}</p>`}<small class="under">${t('sub.rule')}</small></section>
      <section class="panel"><div class="panel-head"><div><h2>${t('mkt.bill')}</h2><p>${t('bill.until', { n: monthName(key) })}</p></div></div>${billRows(lines)}<small class="under">${t('promo.payNote')}</small></section></div>
    <a class="btn light" href="#business/services">${t('mix.setup')}</a>
    <details><summary class="link">${t('mix.advanced')}</summary><section><h2 style="margin-bottom:12px">${t('sub.packages')}</h2><div class="plans">${packs}</div></section>
    <section class="panel"><div class="panel-head"><div><h2>${t('sub.single')}</h2><p>${t('sub.singleSub')}</p></div></div>${single}</section>
    ${off.length ? `<section class="panel"><div class="panel-head"><div><h2>${t('mod.offList')}</h2><p>${t('mod.offListSub')}</p></div></div>${off.map(m => `<div class="list-line svc-line"><span class="feed-ic">${icon(m.icon)}</span><span class="grow"><strong>${t(m.label)}</strong><br><small>${t('mod.text.' + m.id)}</small></span>${ask('module', m.id, t('ask.one'))}</div>`).join('')}</section>` : ''}
    <section class="panel row between wrap"><div class="grow"><h2>${t('bill.extra')}</h2><p class="sm muted">${t('bill.extraText')}</p></div><span class="row wrap"><a class="btn light small" href="#business/marketing">${t('mkt.title')}</a><a class="btn light small" href="#business/messages">${t('msg.title')}</a></span></section>
    </details><section class="panel"><h2 style="margin-bottom:10px">${t('inv.mine')}</h2>${invoiceList(v)}</section></div>`;
};
/** A request; nothing changes until Admin confirms it. Admin goes straight to the package page. */
Actions.planAsk = d => {
  if (Route.role==='business' && ['orders','tables','pickup','delivery','reservations'].includes(d.ref)) return go('business','services');
  const v = myVenue(); if (Route.role === 'admin') { go('admin', 'venue', `${v.id}~package`); return; }
  const price = ['off', 'module'].includes(d.kind) ? '' : km(Subs.price(d.kind === 'package' ? 'package' : 'service', d.ref));
  UI.confirm(esc(Asks.text(d)), `${price ? `<strong>${price} / ${t('common.month')}</strong>${Billing.rate() ? ` ${t('bill.noVat')}` : ''}<br>` : ''}${t({ off: 'ask.offText', module: 'ask.moduleText' }[d.kind] || 'ask.text')}`, t('ask.send'), 'planAskYes', { kind: d.kind, ref: d.ref });
};
Actions.planAskYes = d => { const ok = Asks.add(myVenue(), d.kind, d.ref); Store.save(); UI.closeModal(); render(); if (ok) UI.toast(t('ask.sent')); };
Pages.business.invoice = id => {
  const i = Billing.get(id), back = `<a class="back" href="#business/billing">${icon('back')}${t('biz.billing')}</a>`;
  return i?.venueId === myVenue().id && i.sentAt ? back + workTitle(`${t('inv.one')} ${esc(i.no)}`, '', `${invoicePill(i)}${UI.btn(t('inv.print'), 'invoicePrint', { id, ic: 'printer', cls: 'light' })}`) + invoiceDoc(i) : back + UI.empty(t('common.nothing'), t('inv.gone'));
};
