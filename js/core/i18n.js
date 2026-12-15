'use strict';
/* Language and formatting. Interface texts live in data/texts.js as key: [Bosnian, English]. */

let state = null; // the whole demo state; filled by store.js

const isEnglish = () => state?.lang === 'en';
const missingTexts = new Set();

/** t('cart.total') or t('home.found', {n: 5}) */
function t(key, params = {}) {
  const entry = TEXTS[key];
  if (!entry) { if (!missingTexts.has(key)) { missingTexts.add(key); console.warn('Missing text:', key); } return key; }
  return entry[isEnglish() ? 1 : 0].replace(/\{(\w+)\}/g, (_, name) => params[name] ?? '');
}
/** Language version of stored content: L(item, 'desc') uses item.descEn in English when it exists. A guest who reads the menu in a third language gets item.tr.de.desc first. */
const L = (obj, field = 'name') => (state?.menuLang && Route.role === 'customer' && obj?.tr?.[state.menuLang]?.[field]) || (isEnglish() && obj?.[field + 'En']) || obj?.[field] || '';

/** Counted noun: plural(3, 'orders') -> "3 narudžbe". Bosnian has three forms. */
function plural(n, noun) {
  const forms = PLURALS[noun][isEnglish() ? 1 : 0].split('|');
  if (isEnglish()) return `${n} ${forms[n === 1 ? 0 : 1]}`;
  const one = n % 10 === 1 && n % 100 !== 11, few = n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14);
  return `${n} ${forms[one ? 0 : few ? 1 : 2]}`;
}

/** Money is always KM: 1234.5 -> "1.234,50 KM" */
function km(value) {
  const [whole, cents] = Math.abs(round2(Number(value) || 0)).toFixed(2).split('.');
  return (value < 0 ? '−' : '') + whole.replace(/\B(?=(\d{3})+$)/g, '.') + ',' + cents + ' KM';
}
/** Whole number with dots: 11.575 */
const whole = n => num(n).replace(/\B(?=(\d{3})+$)/g, '.');
const num = (value, digits = 0) => Number(value).toFixed(digits).replace('.', ',');
/** Reads "12,50" and "12.50" */
const parseMoney = text => { const n = Number(String(text ?? '').trim().replace(',', '.')); return Number.isFinite(n) ? round2(n) : NaN; };

const DAYS = [['Nedjelja', 'Ponedjeljak', 'Utorak', 'Srijeda', 'Četvrtak', 'Petak', 'Subota'], ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']];
const MONTHS = [['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'], ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']];
const MONTH_NAMES = [['januar', 'februar', 'mart', 'april', 'maj', 'juni', 'juli', 'august', 'septembar', 'oktobar', 'novembar', 'decembar'], ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']];
/** '2026-11' -> "novembar 2026." */
const monthName = key => { const [y, m] = key.split('-'); return `${MONTH_NAMES[isEnglish() ? 1 : 0][m - 1]} ${y}${isEnglish() ? '' : '.'}`; };
const fmtFull = ts => { const d = new Date(ts); return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}.`; };
const dayName = i => DAYS[isEnglish() ? 1 : 0][i];
const fmtTime = ts => { const d = new Date(ts); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const fmtDate = ts => { const d = new Date(ts), m = MONTHS[isEnglish() ? 1 : 0][d.getMonth()]; return isEnglish() ? `${d.getDate()} ${m}` : `${d.getDate()}. ${m}`; };
function fmtDay(ts) {
  const diff = Math.round((startOfDay(ts) - startOfDay()) / DAY);
  return diff === 0 ? t('day.today') : diff === -1 ? t('day.yesterday') : diff === 1 ? t('day.tomorrow') : fmtDate(ts);
}
const fmtWhen = ts => `${fmtDay(ts)}, ${fmtTime(ts)}`;
