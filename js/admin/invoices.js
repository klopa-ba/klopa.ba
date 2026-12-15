'use strict';
/* Admin: invoices at the end of the month, and the price list with packages. */

/* ---------------- Invoices ---------------- */
let billMonth = ''; // '2026-11'; empty = the month that is ready for invoices
const billMonths = () => Array.from({ length: 6 }, (_, i) => monthKey(addMonths(monthStart(), -i)));
Pages.admin.invoices = () => {
  const now = monthKey(Date.now()), key = billMonth || billMonths()[1], live = key === now, list = state.invoices.filter(i => i.month === key).sort((a, b) => (a.no || 'x').localeCompare(b.no || 'x')), wait = Billing.waiting(key), drafts = list.filter(i => i.status === 'draft'), part = test => sum(list.filter(test), i => Billing.sum(i).total);
  const head = workTitle(t('adm.invoices'), t('inv.sub'), list.length ? UI.btn(t('rep.csv'), 'invoicesCsv', { month: key, ic: 'download', cls: 'light' }) : '') + `<div class="filter-bar"><select class="input" id="bill-month" aria-label="${t('inv.month')}" data-change="billMonth">${UI.options(billMonths().map(k => [k, monthName(k) + (k === now ? ` (${t('inv.running')})` : '')]), key)}</select></div>`;
  if (live) {
    const rows = state.venues.filter(v => !['pending', 'rejected'].includes(v.status)).map(v => ({ v, lines: Billing.lines(v, key) })).map(x => ({ ...x, sum: Billing.totals(x.lines) })).filter(x => x.lines.length).sort((a, b) => b.sum.total - a.sum.total), plans = x => sum(x.lines.filter(l => l.k !== 'ad'), l => l.amount), ads = x => sum(x.lines.filter(l => l.k === 'ad'), l => l.amount);
    return head + `<p class="notice spaced">${t('inv.liveText', { n: monthName(key), d: fmtFull(Subs.nextMonth()) })}</p><div class="kpis">${UI.kpi(t('inv.expected'), km(sum(rows, x => x.sum.total)), plural(rows.filter(x => x.sum.total).length, 'venues'))}${UI.kpi(t('inv.plans'), km(sum(rows, plans)), t('inv.net'))}${UI.kpi(t('inv.ads'), km(sum(rows, ads)), t('inv.net'))}</div>` +
      UI.table([t('order.venue'), t('adm.plan'), '>' + t('inv.plans'), '>' + t('inv.ads'), '>' + t('mkt.total'), ''], rows.map(x => `<tr><td><strong>${esc(x.v.name)}</strong></td><td>${esc(Subs.text(x.v))}${Plans.isFree(x.v) ? `<small>${Plans.text(x.v)}</small>` : ''}</td><td class="right num">${km(plans(x))}</td><td class="right num">${ads(x) ? km(ads(x)) : '–'}</td><td class="right num"><strong>${km(x.sum.total)}</strong></td><td class="right"><a class="btn light small" href="#admin/venue/${encodeURIComponent(x.v.id + '~package')}">${t('common.details')}</a></td></tr>`));
  }
  return head + (wait.length ? `<section class="panel spaced attention row between wrap"><div class="grow"><h2>${t('inv.ready', { n: plural(wait.length, 'venues') })}</h2><p class="sm muted">${wait.map(v => esc(v.name)).join(', ')}</p></div>${UI.btn(t('inv.prepare', { n: wait.length }), 'invoicesPrepare', { month: key })}</section>` : '') +
    (drafts.length ? `<section class="panel spaced row between wrap"><div class="grow"><h2>${t('inv.drafts', { n: drafts.length })}</h2><p class="sm muted">${t('inv.draftsText')}</p></div>${UI.btn(t('inv.sendAll', { n: drafts.length }), 'invoicesSend', { month: key, ic: 'send' })}</section>` : '') +
    `<div class="kpis">${UI.kpi(t('inv.all'), km(part(() => true)), plural(list.length, 'invoices'))}${UI.kpi(t('inv.status.paid'), km(part(i => i.status === 'paid')), plural(list.filter(i => i.status === 'paid').length, 'invoices'))}${UI.kpi(t('inv.open'), km(part(i => i.status === 'sent')), plural(list.filter(i => i.status === 'sent').length, 'invoices'))}${UI.kpi(t('inv.status.overdue'), km(part(i => Billing.status(i) === 'overdue')), t('inv.overdueAll', { n: km(sum(state.invoices.filter(i => Billing.status(i) === 'overdue'), i => Billing.sum(i).total)) }))}</div>` +
    UI.table([t('inv.no'), t('order.venue'), t('inv.date'), t('inv.due'), '>' + t('mkt.total'), t('common.status'), ''], list.map(i => `<tr><td><strong>${esc(i.no) || '–'}</strong></td><td>${esc(Venues.get(i.venueId)?.name)}</td><td>${i.sentAt ? fmtFull(i.sentAt) : '–'}</td><td>${i.due ? fmtFull(i.due) : '–'}</td><td class="right num">${km(Billing.sum(i).total)}</td><td>${invoicePill(i)}</td><td class="right"><span class="row nowrap end">${i.status === 'draft' ? UI.btn(t('inv.send'), 'invoiceSend', { id: i.id, cls: 'small' }) : i.status === 'sent' ? UI.btn(t('inv.pay'), 'invoicePay', { id: i.id, cls: 'green small' }) : ''}<a class="btn light small" href="#admin/invoice/${i.id}">${t('adm.open')}</a></span></td></tr>`), t('inv.none'));
};
Changes.billMonth = el => { billMonth = el.value; render(); };
Actions.invoicesPrepare = d => { const n = Billing.prepare(d.month); Store.save(); render(); UI.toast(t('inv.prepared', { n: plural(n, 'invoices') })); };
const draftsOf = key => state.invoices.filter(i => i.month === key && i.status === 'draft');
Actions.invoicesSend = d => { const list = draftsOf(d.month); UI.confirm(t('inv.sendTitle'), t('inv.sendText', { n: plural(list.length, 'invoices'), s: km(sum(list, i => Billing.sum(i).total)) }), t('inv.sendAll', { n: list.length }), 'invoicesSendYes', { month: d.month }); };
Actions.invoicesSendYes = d => { const list = draftsOf(d.month); list.forEach(i => Billing.send(i)); Store.save(); UI.closeModal(); render(); UI.toast(t('inv.sentN', { n: plural(list.length, 'invoices') })); };
Actions.invoiceSend = d => { const i = Billing.get(d.id); if (i.status !== 'draft') return; Billing.send(i); Store.save(); render(); UI.toast(t('inv.sentOne', { n: i.no, e: i.buyer.email || Venues.get(i.venueId).name })); };
Actions.invoicePay = d => { const i = Billing.get(d.id); if (i.status !== 'sent') return; Billing.pay(i); Store.save(); render(); UI.toast(t('inv.paidOne', { n: i.no })); };
Actions.invoiceUnpay = d => { const i = Billing.get(d.id); Object.assign(i, { status: 'sent', paidAt: null }); Store.save(); render(); };
Actions.invoicesCsv = d => {
  const money = x => num(x, 2), list = state.invoices.filter(i => i.month === d.month);
  saveCsv(`klopa-${d.month}.csv`, [[t('inv.no'), t('inv.month'), t('order.venue'), t('crm.company'), t('crm.jib'), t('crm.vatNo'), `${t('bill.net')} (KM)`, `${t('inv.vatShort')} (KM)`, `${t('mkt.total')} (KM)`, t('inv.date'), t('inv.due'), t('common.status'), t('inv.paidOn')],
    ...list.map(i => { const s = Billing.sum(i), b = i.buyer || Billing.buyer(Venues.get(i.venueId)); return [i.no, i.month, Venues.get(i.venueId)?.name, b.name, b.jib, b.vatNo, money(s.net), money(s.vat), money(s.total), i.sentAt ? isoDay(i.sentAt) : '', i.due ? isoDay(i.due) : '', t('inv.status.' + Billing.status(i)), i.paidAt ? isoDay(i.paidAt) : ''].map(x => x ?? ''); })]);
};

Pages.admin.invoice = id => {
  const i = Billing.get(id), back = `<a class="back" href="#admin/invoices">${icon('back')}${t('adm.invoices')}</a>`; if (!i) return back + UI.empty(t('common.nothing'), t('inv.gone'));
  const v = Venues.get(i.venueId), missing = i.status === 'draft' && !(v.crm.company && v.crm.jib && v.crm.email), own = !state.settings.company.jib || !state.settings.company.account;
  const acts = { draft: UI.btn(t('common.delete'), 'invoiceDelete', { id, cls: 'danger' }) + UI.btn(t('inv.send'), 'invoiceSend', { id, ic: 'send' }), sent: UI.btn(t('inv.pay'), 'invoicePay', { id, cls: 'green' }), paid: UI.btn(t('inv.unpay'), 'invoiceUnpay', { id, cls: 'light' }) }[i.status];
  return back + workTitle(`${t('inv.one')} ${esc(i.no) || ''}`, `<a class="link" href="#admin/venue/${encodeURIComponent(v.id + '~package')}">${esc(v.name)}</a>`, `${invoicePill(i)}${UI.btn(t('inv.print'), 'invoicePrint', { id, ic: 'printer', cls: 'light' })}${acts}`) +
    (missing ? `<p class="notice spaced">${t('inv.missing')} <a class="link" href="#admin/venue/${encodeURIComponent(v.id + '~data')}">${t('setup.do')}</a></p>` : '') + (own ? `<p class="notice spaced">${t('inv.ownMissing')} <a class="link" href="#admin/settings">${t('setup.do')}</a></p>` : '') + invoiceDoc(i) +
    (i.status === 'draft' ? `<form class="panel stack invoice-add" data-form="invoiceLine" data-id="${id}" novalidate><div><h2>${t('inv.addLine')}</h2><p class="sm muted">${t('inv.addLineText')}</p></div><div class="field-row">${UI.field(t('inv.lineText'), 'text', '', { attrs: 'maxlength="80"' })}${UI.money(t('inv.lineAmount'), 'amount', '')}</div>${UI.error()}<div>${UI.submit(t('common.add'), 'light')}</div></form>` : '');
};
Forms.invoiceLine = (d, form) => {
  const i = Billing.get(form.dataset.id), raw = d.amount.trim().replace('−', '-'), minus = raw.startsWith('-'), amount = (minus ? -1 : 1) * parseMoney(raw.replace(/^-/, '')); if (i.status !== 'draft') return render();
  if (d.text.trim().length < 2) return formError(form, t('error.lineText')); if (!amount || Math.abs(amount) > 10000) return formError(form, t('error.price')); if (round2(Billing.sum(i).net + amount) < 0) return formError(form, t('error.negative'));
  i.lines.push({ k: 'manual', text: d.text.trim(), amount: round2(amount) }); Store.save(); render();
};
Actions.invoiceLineOff = d => { const i = Billing.get(d.id), left = i.lines.filter((_, n) => n !== Number(d.n)); if (i.status !== 'draft') return; if (sum(left, x => x.amount) < 0) { UI.toast(t('error.negative')); return; } i.lines = left; Store.save(); render(); };
Actions.invoiceDelete = d => UI.confirm(t('inv.deleteTitle'), t('inv.deleteText'), t('common.delete'), 'invoiceDeleteYes', { id: d.id }, 'danger');
Actions.invoiceDeleteYes = d => { const i = Billing.get(d.id); if (i?.status === 'draft') Billing.remove(i); Store.save(); UI.closeModal(); go('admin', 'invoices'); UI.toast(t('common.deleted')); };

/* ---------------- Price list: packages, services, places on the home page, messages ---------------- */
const priceCell = (name, value, label) => `<input class="input num" name="${name}" value="${value}" inputmode="decimal" aria-label="${label}">`;
Pages.admin.plans = () => {
  const s = state.settings, users = id => state.venues.filter(v => v.status === 'active' && Subs.package(v) === id).length;
  return workTitle(t('adm.plans'), t('plans.sub')) + `<form class="stack" data-form="packages" novalidate><div class="plans">${s.packages.map(p => `<section class="plan stack tight"><div class="field-row">${UI.field(t('common.nameBs'), `${p.id}-name`, p.name)}${UI.field(t('common.nameEn'), `${p.id}-nameEn`, p.nameEn)}</div>${UI.money(`${t('plans.price')} (KM)`, `${p.id}-price`, p.price)}<fieldset class="stack tight"><legend class="label">${t('plans.inside')}</legend>${SERVICES.map(x => `<label class="check"><input type="checkbox" name="${p.id}-services" value="${x.id}" ${p.services.includes(x.id) ? 'checked' : ''} ${x.id === 'menu' ? 'disabled' : ''}>${t('svc.' + x.id)}</label>`).join('')}</fieldset><small>${t('plans.users', { n: plural(users(p.id), 'venues') })}</small></section>`).join('')}</div>
    <div class="grid-2" style="margin:0"><section class="panel stack"><div><h2>${t('sub.single')}</h2><p class="sm muted">${t('plans.singleSub')}</p></div><div class="price-grid two">${SERVICES.map(x => `<span>${t('svc.' + x.id)}</span>${priceCell('svc-' + x.id, num(s.services[x.id], 2), t('svc.' + x.id))}`).join('')}</div>${UI.field(t('plat.freeMonths'), 'freeMonths', s.freeMonths, { type: 'number', attrs: 'min="0" max="24"' })}</section>
      <section class="panel stack"><h2>${t('adm.marketing')}</h2><p class="sm">${t('plans.adsMoved')}</p><div><a class="btn light" href="#admin/marketing/settings">${t('mk.tab.settings')}</a></div></section></div>
    <p class="notice">${t('plans.rule')}</p>${UI.error()}<div class="save-bar">${UI.submit(t('common.save'))}</div></form>`;
};
Forms.packages = (d, form) => {
  const s = state.settings, data = new FormData(form), bad = p => !(p >= 0 && p < 10000), packages = s.packages.map(p => ({ id: p.id, name: d[`${p.id}-name`].trim(), nameEn: d[`${p.id}-nameEn`].trim(), price: parseMoney(d[`${p.id}-price`]), services: ['menu', ...data.getAll(`${p.id}-services`)] }));
  const services = Object.fromEntries(SERVICES.map(x => [x.id, parseMoney(d['svc-' + x.id])])), freeMonths = Number(d.freeMonths);
  if (packages.some(p => p.name.length < 2)) return formError(form, t('error.name')); if ([...packages.map(p => p.price), ...Object.values(services)].some(bad)) return formError(form, t('error.price'));
  if (d.freeMonths === '' || !Number.isInteger(freeMonths) || freeMonths < 0 || freeMonths > 24) return formError(form, t('error.freeMonths'));
  Object.assign(s, { packages, services, freeMonths }); Subs.sync(); Store.save(); render(); UI.toast(t('common.saved'));
};
