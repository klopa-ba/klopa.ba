'use strict';
/* The page "Promjene": a timeline of all updates for everyone who works on Klopa. The text is in js/data/changelog.js. */

const LOG_AREAS = ['customer', 'business', 'admin', 'demo'], LOG_KINDS = { new: 'green', change: 'blue', fix: 'amber', remove: 'red' };
/** How many updates this browser has already seen. Kept apart from the demo data, so "Resetuj demo" does not clear it. */
const LogSeen = {
  key: 'klopa-changes-seen', area: '', from: null, // from = seen before this visit of the page
  get() { try { const n = Number(localStorage.getItem(this.key) ?? CHANGELOG.length - 1); return Number.isInteger(n) ? Math.min(n, CHANGELOG.length) : 0; } catch { return CHANGELOG.length; } },
  set() { try { localStorage.setItem(this.key, CHANGELOG.length); } catch { /* storage is off */ } },
};
const newChanges = () => Route.role === 'changes' ? 0 : CHANGELOG.length - LogSeen.get();

const changesLayout = body => `<header class="site-head"><div class="inner"><a href="#customer/home">${UI.logo()}</a><span class="grow"></span>${langSwitch()}</div></header><main>${body}</main>`;
Pages.changes = {
  home() {
    LogSeen.from ??= LogSeen.get(); const all = CHANGELOG.map((x, i) => ({ ...x, n: CHANGELOG.length - i })), list = all.map(x => ({ ...x, items: x.items.filter(i => !LogSeen.area || i[0] === LogSeen.area) })).filter(x => x.items.length), word = (x, key) => isEnglish() && x[key + 'En'] || x[key] || '';
    const when = iso => fmtFull(new Date(iso + 'T12:00').getTime());
    return `<div class="page narrow"><div class="page-title"><h1>${t('log.title')}</h1><p class="muted">${t('log.sub', { n: when(all[0].date) })}</p></div>
      <div class="row wrap log-filter" role="group" aria-label="${t('log.area')}">${['', ...LOG_AREAS].map(a => `<button type="button" class="chip ${a === LogSeen.area ? 'active' : ''}" aria-pressed="${a === LogSeen.area}" data-act="logArea" data-id="${a}">${t(a ? 'log.' + a : 'log.all')}</button>`).join('')}</div>
      <ol class="log-line">${list.map(x => `<li class="${x.n > LogSeen.from ? 'fresh' : ''}"><div class="log-when"><time datetime="${x.date}">${when(x.date)}</time><small>${t('log.no', { n: x.n })}</small></div><section class="panel"><div class="row between wrap"><h2>${esc(word(x, 'title'))}</h2>${x.n > LogSeen.from ? UI.pill(t('log.fresh'), 'red') : ''}</div>
        <ul class="log-items">${x.items.map(([area, kind, bs, en, link]) => `<li><span class="log-tags">${UI.pill(t('log.kind.' + kind), LOG_KINDS[kind])}<small>${t('log.' + area)}</small></span><p>${esc(isEnglish() ? en : bs)}${link ? ` <a class="link" href="${link}">${t('log.open')}</a>` : ''}</p></li>`).join('')}</ul>${x.note ? `<p class="notice">${esc(word(x, 'note'))}</p>` : ''}</section></li>`).join('')}</ol></div>`;
  },
};
Mounted['changes/home'] = () => LogSeen.set();
Actions.logArea = d => { LogSeen.area = d.id; render(); };
