'use strict';
/* Banners at the top of the home page. Venues pay for them (a campaign of the kind 'banner'); Klopa's own notices are in state.banners.
   Both have {title, titleEn, text, textEn, art, color, photo}. */

const BANNER_COLORS = ['#f6c66a', '#c5d6a4', '#f3c2cf', '#a8d5d3', '#e9a27c', '#d6c6ea'];
let bannerPhoto = null; // photo in the open form

const bannerInside = (b, paid) => `${paid ? `<small class="banner-ad">${t('home.ad')}</small>` : ''}<strong>${esc(L(b, 'title')) || t('ban.titleHere')}</strong><span>${esc(L(b, 'text'))}</span>${b.photo ? `<img class="shot" src="${esc(b.photo)}" alt="">` : art(b.art)}`;
const bannerBox = (b, paid = true, cls = '') => `<div class="banner ${cls}" style="background:${esc(b.color)}">${bannerInside(b, paid)}</div>`;

const Banners = {
  /** The banner of a venue that is shown now. */
  of: v => Marketing.all(v, 'banner').find(c => Marketing.state(c) === 'active')?.banner,
  /** The newest one, to start the next request from it. */
  last: v => state.promoRequests.filter(r => v && r.venueId === v.id && r.banner).sort((a, b) => b.at - a.at)[0]?.banner,
  /** What the customer sees in a town ('' = no town): paid ones by position, then Klopa's own. */
  shown(town) {
    const paid = Marketing.show('banner', town).map(v => ({ v, b: this.of(v) })).filter(x => x.b);
    return [...paid, ...state.banners.filter(b => b.active && (!b.city || b.city === town)).map(b => ({ b }))];
  },
  html: town => Banners.shown(town).map(({ v, b }) => v ? `<a class="banner" style="background:${esc(b.color)}" data-via="banner" data-id="${v.id}" href="#customer/venue/${v.id}">${bannerInside(b, true)}</a>` : bannerBox(b, false)).join(''),
  /** The same fields for a venue, for a campaign and for Klopa's own banner, with a live preview. */
  fields(b) {
    const x = { color: BANNER_COLORS[0], art: 'pizza', title: '', titleEn: '', text: '', textEn: '', ...b }; bannerPhoto = x.photo || null; const type = 'data-input="bannerDraw"';
    return `<div class="stack banner-form"><div data-banner-view>${bannerBox(x)}</div><div class="field-row">${UI.field(t('ban.titleBs'), 'title', x.title, { attrs: `maxlength="40" ${type}` })}${UI.field(t('ban.titleEn'), 'titleEn', x.titleEn, { attrs: 'maxlength="40"' })}</div><div class="field-row">${UI.field(t('ban.textBs'), 'text', x.text, { attrs: `maxlength="70" ${type}` })}${UI.field(t('ban.textEn'), 'textEn', x.textEn, { attrs: 'maxlength="70"' })}</div>
      <div class="field-row">${UI.select(t('menu.drawing'), 'art', Art.kinds.map(a => [a, artLabel(a)]), x.art, 'data-change="bannerArt"')}<div class="field"><label for="f-bannerFile">${t('ban.photo')}</label><input id="f-bannerFile" type="file" accept="image/*" data-change="bannerPhoto"></div></div>
      <fieldset class="stack tight"><legend class="label">${t('ban.color')}</legend><div class="swatches">${BANNER_COLORS.map((c, i) => `<label><input type="radio" name="color" value="${c}" data-change="bannerDraw" ${c === x.color ? 'checked' : ''}><i style="background:${c}"></i><span class="sr-only">${t('ban.color')} ${i + 1}</span></label>`).join('')}</div></fieldset></div>`;
  },
  read(form) { const e = form.elements, text = k => e[k].value.trim(); return { title: text('title'), titleEn: text('titleEn'), text: text('text'), textEn: text('textEn'), art: e.art.value, color: e.color.value || BANNER_COLORS[0], photo: bannerPhoto }; },
};
const drawBanner = form => { const b = Banners.read(form); $('[data-banner-view]', form).innerHTML = bannerBox({ ...b, titleEn: '', textEn: '' }, form.dataset.form !== 'banner'); };
Inputs.bannerDraw = el => drawBanner(el.form);
Changes.bannerDraw = el => drawBanner(el.form);
Changes.bannerArt = el => { bannerPhoto = null; $('#f-bannerFile').value = ''; drawBanner(el.form); };
Changes.bannerPhoto = el => { const form = el.form; shrinkPhoto(el.files[0], 360, photo => { bannerPhoto = photo; if (form.isConnected) drawBanner(form); }); };
