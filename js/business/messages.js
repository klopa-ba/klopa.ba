'use strict';
/* Business: messages to customers. They arrive in the customer's notifications, so there is no SMS or email cost. */

let messageDraft = null, buyCount = 10;
const newMessage = () => messageDraft ||= { who: 'all', title: '', text: '', code: '' };
const messagePreview = (v, m) => `<ul class="feed"><li class="new"><div class="feed-main"><span class="feed-ic">${UI.venueLogo(v)}</span><span class="grow"><strong>${esc(m.title || t('msg.titlePh'))}</strong><span class="feed-text">${esc(v.name)}: ${esc(m.text || t('msg.textPh'))}</span>${m.code ? `<span class="pill amber">${t('code.one')}: ${esc(m.code)}</span>` : ''}</span><time class="num">${fmtTime(Date.now())}</time></div></li></ul>`;

const sentMessages = v => `<section class="panel"><div class="panel-head"><div><h2>${t('msg.sent')}</h2><p>${t('msg.sentSub')}</p></div></div>${UI.table([t('common.date'), t('msg.one'), t('msg.who'), '>' + t('msg.got'), '>' + t('msg.read'), '>' + t('msg.ordered'), '>' + t('rep.revenue')], Messages.of(v).map(x => `<tr><td>${fmtWhen(x.at)}</td><td><strong>${esc(L(x, 'title'))}</strong><small class="wrap-text">${esc(L(x, 'text'))}${x.code ? ` (${esc(x.code)})` : ''}</small></td><td>${t('msg.who.' + x.who)}</td><td class="right num">${x.to.length}</td><td class="right num">${x.read.length}</td><td class="right num">${Messages.ordered(x)}</td><td class="right num">${km(Messages.sales(x))}</td></tr>`), t('msg.none'))}</section>`;

/** Total for the chosen number, and a hint when a bigger amount is cheaper. */
function buyTotal() {
  if (!MessageShop.valid(buyCount)) return `<p class="bad sm">${t('msg.badCount', { n: MESSAGE_MAX })}</p>`;
  const more = MessageShop.better(buyCount);
  return `<div class="row between"><span>${plural(buyCount, 'messages')} × ${km(MessageShop.unit(buyCount))}</span><strong class="buy-total num">${km(MessageShop.total(buyCount))}</strong></div>${more ? `<button type="button" class="link" data-act="buyCount" data-n="${more}">${t('msg.better', { n: plural(more, 'messages'), p: km(MessageShop.total(more)) })}</button>` : ''}`;
}
const buyBox = v => `<form class="panel stack" data-form="messagesBuy" id="buy-messages" novalidate><div class="row between"><h2>${t('msg.buyTitle')}</h2>${UI.pill(t('msg.have', { n: plural(v.messagesLeft, 'messages') }), v.messagesLeft ? 'green' : 'amber')}</div>
    ${UI.field(t('msg.howMany'), 'count', buyCount || '', { type: 'number', attrs: `data-input="buyCount" min="1" max="${MESSAGE_MAX}" inputmode="numeric"` })}
    <div><p class="label">${t('msg.priceList')}</p><div class="price-list" id="price-list">${priceRows()}</div></div>
    <div id="buy-total" class="stack tight">${buyTotal()}</div><button class="btn" type="submit" ${v.status !== 'active' || v.adsBlocked ? 'disabled' : ''}>${t('msg.buy')}</button><small>${t('msg.buyNote')}</small></form>`;
const priceRows = () => state.settings.messagePrices.map((p, i, all) => `<button type="button" data-act="buyCount" data-n="${p.from}" class="${buyCount >= p.from && !(buyCount >= all[i + 1]?.from) ? 'active' : ''}"><span>${t('msg.from', { n: p.from })}</span><b class="num">${km(p.price)}</b></button>`).join('');
const showBuy = () => { $('#buy-total').innerHTML = buyTotal(); $('#price-list').innerHTML = priceRows(); };
Inputs.buyCount = el => { buyCount = Number(el.value); showBuy(); };
Actions.buyCount = d => { buyCount = Number(d.n); $('#f-count').value = buyCount; showBuy(); };
Forms.messagesBuy = () => { if (MessageShop.valid(buyCount)) UI.confirm(t('msg.buyAsk', { n: plural(buyCount, 'messages') }), t('msg.buyAskText', { n: km(MessageShop.total(buyCount)) }), t('msg.buy'), 'messagesBuyYes'); else showBuy(); };
Actions.messagesBuyYes = () => { const n = buyCount, ok = MessageShop.buy(myVenue(), n); Store.save(); UI.closeModal(); render(); if (ok) UI.toast(t('msg.bought', { n: plural(n, 'messages') })); };

Pages.business.messages = () => {
  const v = myVenue(), m = newMessage(), left = Messages.left(v), codes = v.promos.filter(p => Promos.status(v, p) === 'on'), count = Messages.audience(v, m.who).length, off = v.status !== 'active' || !left || !count;
  if (m.code && !codes.some(p => p.code === m.code)) m.code = '';
  return workTitle(t('msg.title'), t('msg.sub')) + `${v.adsBlocked ? `<div class="spaced">${adsBlockedNote(v)}</div>` : ''}<div class="grid-2 wide-left"><div class="stack"><form class="panel stack" data-form="message" novalidate><h2>${t('msg.new')}</h2>
      <fieldset class="stack tight place-choice"><legend class="label">${t('msg.who')}</legend><div class="radio-cards">${AUDIENCES.map(k => `<label class="radio-card"><input type="radio" name="who" value="${k}" data-change="messageWho" ${m.who === k ? 'checked' : ''}><span><strong>${t('msg.who.' + k)} (${Messages.audience(v, k).length})</strong><br><small>${t('msg.hint.' + k)}</small></span></label>`).join('')}</div></fieldset>
      ${UI.field(t('msg.titleLabel'), 'title', m.title, { attrs: `data-input="message" maxlength="50" placeholder="${t('msg.titlePh')}"` })}${UI.area(t('msg.textLabel'), 'text', m.text, { attrs: `data-input="message" maxlength="160" placeholder="${t('msg.textPh')}"` })}
      ${UI.select(t('msg.code'), 'code', [['', t('msg.noCode')], ...codes.map(p => [p.code, `${p.code} (${Promos.text(p)})`])], m.code, 'data-change="messageCode"')}${UI.error()}
      <div class="row between wrap"><button class="btn" type="submit" ${off ? 'disabled' : ''}>${icon('send')}${t('msg.send', { n: plural(count, 'customers') })}</button>${left ? '' : `<small class="bad">${t(v.adsBlocked ? 'guard.stopped' : 'msg.limit')}</small>`}</div></form>
      <section class="panel stack tight"><h2>${t('msg.preview')}</h2><div id="message-preview">${messagePreview(v, m)}</div></section></div>
    <div class="stack">${buyBox(v)}<p class="notice">${t('msg.consent')}</p></div></div>
    ${sentMessages(v)}`;
};
Inputs.message = el => { const m = newMessage(); m[el.name] = el.value; $('#message-preview').innerHTML = messagePreview(myVenue(), m); };
Changes.messageWho = el => { newMessage().who = el.value; render(); };
Changes.messageCode = el => { newMessage().code = el.value; render(); };
Forms.message = (d, form) => {
  const v = myVenue(), m = newMessage(), n = Messages.audience(v, m.who).length; if (!n || !Messages.left(v)) { render(); return; }
  if (d.title.trim().length < 3) return formError(form, t('msg.needTitle')); if (d.text.trim().length < 5) return formError(form, t('msg.needText'));
  const stop = Guard.check(v, 'message', [d.title, d.text]); if (stop) return formError(form, stop);
  Object.assign(m, { title: d.title, text: d.text });
  UI.confirm(t('msg.confirm', { n: plural(n, 'customers') }), `<strong>${esc(d.title.trim())}</strong><br>${esc(d.text.trim())}<br><br><small>${t('msg.willLeave', { n: plural(Messages.left(v) - 1, 'messages') })}</small>`, t('msg.go'), 'messageSend');
};
Actions.messageSend = () => {
  const v = myVenue(), d = newMessage(); if (v.status !== 'active' || !Messages.left(v) || !d.title.trim()) { UI.closeModal(); render(); return; }
  const m = Messages.send(v, { who: d.who, title: d.title.trim(), text: d.text.trim(), code: d.code }); messageDraft = null; Store.save(); UI.closeModal(); render(); UI.toast(t('msg.done', { n: plural(m.to.length, 'customers') }));
};
