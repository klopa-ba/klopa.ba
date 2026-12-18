'use strict';
/* Start-up: router, demo bar, event handling and live sync between browser tabs. */

const Route = { role: 'customer', page: 'home', param: '' };
const Layouts = { customer: customerLayout, business: workspaceLayout, admin: workspaceLayout, changes: changesLayout };

/* ---------------- Demo bar (always on top) ---------------- */
const demoBar = () => `<div class="demo-bar"><span class="demo-tag">DEMO</span><div class="role-switch" role="group" aria-label="${t('demo.roles')}">${['customer', 'business', 'admin', 'changes'].map(r => `<button class="${Route.role === r ? 'active' : ''}" aria-pressed="${Route.role === r}" data-act="role" data-to="${r}">${t('demo.' + r)}${r === 'changes' ? UI.count(newChanges()) : ''}</button>`).join('')}</div><button class="demo-reset demo-examples" data-act="examples">${t("mix.sample")}</button><button class="demo-reset" data-act="resetAsk">${t('demo.reset')}</button></div>`;
const langSwitch = () => state.settings.english ? `<div class="segment lang-switch" role="group" aria-label="${t('nav.language')}">${['bs', 'en'].map(l => `<button class="${state.lang === l ? 'active' : ''}" aria-pressed="${state.lang === l}" data-act="lang" data-to="${l}">${l.toUpperCase()}</button>`).join('')}</div>` : '';

const lastPage = {}; // where each role was left, so switching roles returns to the same place
Actions.role = d => { const [page, param] = lastPage[d.to] || ['home']; go(d.to, page, param); };
Actions.lang = d => { Langs.set(d.to); Store.save(); render(); };
Actions.resetAsk = () => UI.confirm(t('demo.resetTitle'), t('demo.resetText'), t('demo.reset'), 'resetYes', {}, 'danger');
Actions.resetYes = () => { Store.reset(); checkout = null; cashDay = null; Object.assign(Browse, FILTER_EMPTY(), { city: '', sort: 'top' }); venueQuery = ''; messageDraft = null; billMonth = ''; AdminVenues.only = ''; Loy.venueId = ''; Loy.tab = 'cards'; Object.assign(Mkt, { days: 30, kind: '', status: 'live', city: '', q: '', view: 'list', msgQ: '' }); adSeen.clear(); Browse.via = null; Feed.last = null; Entry.clear(); OrderHistory.clear(); Board.filter = ''; Board.reset(); Object.keys(lastPage).forEach(k => delete lastPage[k]); UI.closeModal(); go('customer', 'home'); UI.toast(t('demo.resetDone')); };

/* ---------------- Router: #role/page/param ---------------- */
function go(role, page = 'home', param = '', keepSelection = false) {
  if (!keepSelection && role === 'business' && Route.role === 'admin' && Route.page === 'venue') { state.businessVenueId = myVenue().id; Store.save(); } // from the venue page in Admin: continue with the same venue
  const hash = `#${role}/${page}${param ? '/' + encodeURIComponent(param) : ''}`;
  if (location.hash === hash) { render(); return; }
  location.hash = hash; route();
}
let routed = null;
function route() {
  if (routed === location.hash) return; // already handled by go()
  routed = location.hash;
  let [role, page, param] = location.hash.slice(1).split('/');
  // Direct venue link: index.html?venue=pizzeria-roma
  const query = new URLSearchParams(location.search), direct = query.get('venue');
  if (!role && direct) {
    [role, page, param] = ['customer', query.has('menu') ? 'menu' : query.has('reserve') ? 'reserve' : query.get('daily') ? 'daily' : query.get('rate') ? 'rate' : 'venue', direct];
    if (query.get('lang')) { Langs.set(query.get('lang')); Store.save(); } // link or QR code for one language
    // QR code on a table: index.html?venue=pizzeria-roma&t=CODE
    const code = query.get('t'), v = Venues.get(direct);
    if (code) { if (Store.first) Customers.signOut(); /* someone who just scanned the code on their own phone has no profile yet */ const ok = Tables.enter(v, code); Store.save(); setTimeout(() => UI.toast(ok ? t('table.welcome', { n: Tables.session(v.id).name }) : t('table.badCode')), 50); }
  }
  // Legacy QR codes and bookmarks are section links within the shop profile.
  const section = role === 'customer' && ['menu','reserve'].includes(page) ? page : '';
  if (section) page = 'venue';
  if (!Pages[role]) role = 'customer'; if (!Pages[role][page]) page = 'home';
  if (role !== Route.role) Board.reset(); if (role !== 'changes') LogSeen.from = null;
  try { param = param ? decodeURIComponent(param) : ''; } catch { page = 'home'; param = ''; }
  Object.assign(Route, { role, page, param }); lastPage[role] = [page, Route.param];
  UI.closeModal(); render(); window.scrollTo(0, 0);
  if (section) Actions.profileJump({id:section});
}

/** Draws the current page. Keeps the cursor, scroll position and open scroll areas. */
function render() {
  const active = document.activeElement, focusId = active?.id && $('#app').contains(active) ? active.id : null;
  let caret = null; try { caret = focusId ? active.selectionStart : null; } catch { /* some inputs have no caret */ }
  const scrolls = $$('[data-keep-scroll]').map(el => [el.dataset.keepScroll, el.scrollLeft]), y = window.scrollY;
  if (Route.role === 'customer') Cart.prune();
  document.documentElement.lang = state.lang;
  $('#app').innerHTML = demoBar() + Layouts[Route.role](Pages[Route.role][Route.page](Route.param));
  if (StreetMap.active && !StreetMap.active.getContainer().isConnected) {
    StreetMap.active.remove(); StreetMap.active = null;
  }
  document.title = `Klopa · ${$('#app h1')?.textContent || t('demo.' + Route.role)}`;
  scrolls.forEach(([k, left]) => { const el = $(`[data-keep-scroll="${k}"]`); if (el) el.scrollLeft = left; });
  if (window.scrollY !== y) window.scrollTo(0, y);
  if (focusId) { const el = document.getElementById(focusId); el?.focus({ preventScroll: true }); try { if (caret != null) el?.setSelectionRange(caret, caret); } catch { /* no caret */ } }
  Mounted[`${Route.role}/${Route.page}`]?.();
}

/* ---------------- Events: one listener each, details in Actions / Changes / Inputs / Forms ---------------- */
/** Takes over another tab's changes first, so no tab overwrites newer data. */
const fresh = run => { Store.pull(); run(); };
document.addEventListener('click', e => {
  const ad = e.target.closest('[data-via]'); if (ad) { Browse.via = { id: ad.dataset.id, kind: ad.dataset.via }; Track.add(Venues.get(ad.dataset.id), 'c' + AD_KEY[ad.dataset.via]); Store.save(); } // opened from a paid row on the home page
  const biz = e.target.closest('a[href^="#business/"]'); if (biz && Route.role === 'admin' && Route.page === 'venue') { state.businessVenueId = myVenue().id; Store.save(); }
  const el = e.target.closest('[data-act]');
  if (el && !el.disabled) { if (el.tagName !== 'INPUT') e.preventDefault(); fresh(() => Actions[el.dataset.act]?.(el.dataset, el, e)); return; }
  if (e.target.closest('.side-nav a')) $('#workspace')?.classList.remove('nav-open');
});
document.addEventListener('change', e => { const n = e.target.dataset?.change; if (n) fresh(() => Changes[n]?.(e.target)); });
document.addEventListener('input', e => { const n = e.target.dataset?.input; if (n) Inputs[n]?.(e.target); });
document.addEventListener('submit', e => { e.preventDefault(); const form = e.target, n = form.dataset.form; if (n) fresh(() => Forms[n]?.(Object.fromEntries(new FormData(form)), form)); });
$('#modal').addEventListener('click', e => { if (e.target !== e.currentTarget) return; const r = e.target.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) UI.closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') $('#workspace')?.classList.remove('nav-open'); });
window.addEventListener('hashchange', route);

/* ---------------- Live updates ---------------- */
/** True while someone is typing, so a background refresh never wipes a half-filled form. */
const isTyping = () => $('#modal').open || Boolean($('#geo-zone-editor[data-dirty], .klopa-floor-frame.floor-workspace') || document.activeElement?.closest?.('#app form'));
let waitingRender = false;
function syncTabs() {
  if (Store.pull()) {
    waitingRender = true;
    const frame=$('.klopa-floor-frame.floor-workspace');
    const v=frame && Venues.get(frame.dataset.venue);
    if (v) tellFloorFrame(frame,'refresh',{day:floorEngineDay(v,Number(frame.dataset.at))});
  }
  if (!waitingRender) return;
  if (Route.role === 'business') Board.announce(); else if (Route.role !== 'changes') Feed.announce();
  if (!isTyping()) { waitingRender = false; render(); }
}
window.addEventListener('storage', syncTabs);
const tableReminderSlots = new Map();
function remindTableStaff() {
  if (Route.role !== 'business') return;
  const v = myVenue(), interval = Math.max(1, v.qrRules?.reminder ?? 2);
  const pending = [...Tables.calls(v).filter(c=>(c.status||'new')==='new'), ...myOrders().filter(o=>o.type==='dinein' && o.status==='new').map(o=>({id:o.id,at:o.createdAt}))];
  const active = new Set(pending.map(c=>c.id));
  for (const id of tableReminderSlots.keys()) if (!active.has(id)) tableReminderSlots.delete(id);
  let ring = false;
  for (const c of pending) {
    const slot = Math.floor((Date.now()-c.at)/(interval*MIN));
    if (slot > (tableReminderSlots.get(c.id) ?? 0)) { tableReminderSlots.set(c.id,slot); ring = true; }
  }
  if (ring) UI.beep(v.sounds.table || v.sounds.call);
  $$('[data-table-wait]').forEach(box=>{
    const at=Number(box.dataset.tableWait), attention=tableAttention(at,v);
    box.classList.toggle('warn',attention==='warn'); box.classList.toggle('late',attention==='late');
    box.classList.toggle('qr-overdue',attention==='late');
    const timer=box.querySelector('[data-table-timer]');
    if (timer) { timer.className='timer '+attention; timer.textContent=Math.max(0,Math.floor((Date.now()-at)/MIN))+' min'; }
  });
}
setInterval(() => {
  syncTabs(); Subs.sync(); cardTick(); remindTableStaff();
  if (Orders.syncTimed()) { Store.save(); if (!isTyping()) render(); else waitingRender = true; }
  if (Tables.syncRequests()) {
    Store.save();
    if (!isTyping()) render(); else waitingRender = true;
  }
  $$('[data-deadline]').forEach(el => { el.textContent = Math.max(0,Math.ceil((Number(el.dataset.deadline)-Date.now())/MIN)) + ' min'; });
  $$('[data-elapsed]').forEach(el => { el.textContent = Math.max(0,Math.floor((Date.now()-Number(el.dataset.elapsed))/MIN)) + ' min'; });
  // Waiting-time counters tick without redrawing the page.
  $$('[data-wait]').forEach(el => {
    const o = Orders.get(el.dataset.wait); if (!o) return;
    if (el.closest('[data-table-wait]')) return;
    const wait = Orders.wait(o); el.textContent = `${Orders.waitMins(o)} min`; el.className = `timer ${wait}`;
    const box = el.closest('.ticket, .table-card'); box?.classList.toggle('late', wait === 'late'); box?.classList.toggle('warn', wait === 'warn');
  });
}, 1500);

Store.load();
route();
if (!['business', 'changes'].includes(Route.role)) Feed.announce(); // remembers the newest entry, so only later ones are announced
