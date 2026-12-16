'use strict';
/* Customer sign-in: Google or an email code. Only delivery and pickup need it; guests at a table order without it.
   The demo sends nothing: a real version opens Google's own sign-in and sends the code from a server. */

const DEMO_CODE = '123456';
/** One customer in each of three towns, to show that everyone sees only the venues of their own town. */
const DEMO_ACCOUNTS = ['c1', 'c8', 'c16'], demoAccounts = () => DEMO_ACCOUNTS.map(id => byId(state.customers, id)).filter(Boolean);
const DEMO_NEW_GOOGLE = { name: 'Lejla Novak', email: 'lejla.novak@example.com' };
let login = {}; // {via, email, name} while someone is signing in

const loginBox = () => `<div class="stack login-box">${UI.btn(`<b class="g-mark" aria-hidden="true">G</b>${t('login.google')}`, 'googleOpen', { cls: 'light block' })}<p class="or"><span>${t('login.or')}</span></p>
  <form class="stack" data-form="loginEmail" novalidate>${UI.field(t('login.email'), 'email', '', { type: 'email', hint: t('login.demoEmail', { n: demoAccounts().map(c => `${c.email} (${byId(state.cities, c.city).name})`).join(', ') }), attrs: 'autocomplete="email"' })}${UI.error()}${UI.submit(t('login.send'), 'block')}</form></div>`;
Actions.signInOpen = () => UI.modal(t('guest.signIn'), loginBox(), { sub: t('login.sub') });

/* ---- Google ---- */
Actions.googleOpen = () => {
  const row = (p, note) => `<button type="button" class="account-row" data-act="googlePick" data-email="${esc(p.email)}"><b class="g-mark">${esc(p.name[0])}</b><span><strong>${esc(p.name)}</strong><br><small>${esc(p.email)}</small></span>${UI.pill(note)}</button>`;
  UI.modal(t('login.google'), `<p class="sm muted">${t('login.googleDemo')}</p>${demoAccounts().map(c => row(c, c.id === state.customerId ? t('account.on') : esc(byId(state.cities, c.city).name))).join('')}${row(DEMO_NEW_GOOGLE, t(Customers.byEmail(DEMO_NEW_GOOGLE.email) ? 'login.existing' : 'login.new'))}<div class="modal-foot">${UI.btn(t('common.back'), Customers.isGuest() ? 'signInOpen' : 'close', { cls: 'light' })}</div>`, { sub: 'DEMO' });
};
Actions.googlePick = d => { login = { via: 'google', email: d.email, name: d.email === DEMO_NEW_GOOGLE.email ? DEMO_NEW_GOOGLE.name : '' }; loginNext(); };

/* ---- Email with a code ---- */
Forms.loginEmail = (d, form) => {
  const email = d.email.trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return formError(form, t('error.email'));
  login = { via: 'email', email, name: '' };
  UI.modal(t('login.codeTitle'), `<form data-form="loginCode" novalidate><p>${t('login.codeText', { n: `<strong>${esc(email)}</strong>` })}</p>${UI.field(t('login.code'), 'code', '', { hint: t('login.demoCode', { n: DEMO_CODE }), attrs: 'inputmode="numeric" maxlength="6" autocomplete="one-time-code"' })}${UI.error()}<div class="modal-foot">${UI.btn(t('login.otherEmail'), 'signInOpen', { cls: 'light' })}${UI.submit(t('login.check'))}</div></form>`);
};
Forms.loginCode = (d, form) => { if (d.code.trim() !== DEMO_CODE) return formError(form, t('login.badCode')); loginNext(); };

/* ---- A known email signs in; a new one adds a name and phone, once ---- */
function loginNext() {
  const c = Customers.byEmail(login.email); if (c) { enterProfile(c, () => Customers.signIn(c)); return; }
  UI.modal(t('login.lastTitle'), `<form data-form="loginDetails" novalidate><p class="muted">${t('login.lastText')}</p><div class="field-row">${UI.field(t('common.name'), 'name', login.name || state.guest.name, { attrs: 'autocomplete="name"' })}${UI.field(t('common.phone'), 'phone', '', { type: 'tel', attrs: 'autocomplete="tel" placeholder="061 555 110"' })}</div><label class="check"><input type="checkbox" name="offers">${t('msg.optIn')}</label>${state.guest.orders.length ? `<p class="sm muted">${t('guest.movedHint')}</p>` : ''}${UI.error()}<div class="modal-foot">${UI.submit(t('login.finish'))}</div></form>`, { sub: esc(login.email) });
}
Forms.loginDetails = (d, form) => {
  if (d.name.trim().length < 2) return formError(form, t('error.name')); if (!phoneOk(d.phone)) return formError(form, t('error.phone')); if (Customers.byPhone(d.phone)) return formError(form, t('error.phoneTaken'));
  enterProfile({ name: d.name.trim() }, () => Customers.signUp({ name: d.name.trim(), phone: d.phone.trim(), email: login.email, login: login.via, offers: Boolean(d.offers) }));
};
function enterProfile(c, signIn) {
  const other = !Customers.isGuest() && state.customerId !== c.id; if (other) Cart.clear(); // a change of account starts with an empty cart
  signIn(); login = {}; checkout = null; Browse.city = ''; Store.save(); UI.closeModal(); if (other) go('customer', 'home'); else render();
  UI.toast(t('guest.welcome', { n: c.name.split(' ')[0] }) + (Town.id() ? ' ' + t('town.showing', { n: Town.name() }) : ''));
}
Actions.signOut = () => { Customers.signOut(); checkout = null; Store.save(); go('customer', 'home'); UI.toast(t('guest.out')); };
