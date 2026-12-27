// Nastavenie: súbor nastavenia.json a premenné prostredia s rovnakými názvami. Premenná má prednosť. Popis každej položky je v README.
// Nič nemá predvolenú adresu: kým nastavenie nie je úplné, formulár nič neprijme a nič neodošle.
import { readFileSync, existsSync } from 'node:fs';
import { PARAMS } from '../public/shared/rules.js';
import { picture } from '../lib/picture.js';
const E = process.env, at = p => new URL('../' + p, import.meta.url), here = p => existsSync(at(p));
let file = {}, broken = ''; try { file = JSON.parse(readFileSync(new URL('../nastavenia.json', import.meta.url), 'utf8')); } catch (e) { if (e.code !== 'ENOENT') broken = 'súbor nastavenia.json sa nedá prečítať, skontrolujte úvodzovky a čiarky'; }
const SECRET = ['APP_SECRET', 'SPRAVA_HESLO', 'RESEND_API_KEY', 'SMTP_HESLO', 'ZASTUPCA_RC', 'ZASTUPCA_OP', 'ZASTUPCA_PRIHLASENIE', 'ZASTUPCA_PODPIS'];
const v = k => String(E[k] || (SECRET.includes(k) ? '' : file[k]) || '').trim(), list = s => s.split(/[,;\s]+/).filter(Boolean), yes = k => /^(ano|áno|true|1)$/i.test(v(k));
const MAIL = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]{2,}$/, ALL = ['sk', 'en', 'ua', 'hu'];
const office = () => v('REZIM').toLowerCase() === 'kancelaria', single = () => v('REZIM').toLowerCase() === 'zamestnavatel';
const sp = () => ({ rucne: 'rucne', automaticky: 'automaticky' }[v('SP_PRIHLASENIE').toLowerCase()] || 'vypnute');
const digits = s => s.replace(/\D/g, ''), sender = () => { const m = /^(?:"?([^"<]*?)"?\s*<)?([^<>\s]+)>?$/.exec(v('ODOSIELATEL')); return m && MAIL.test(m[2]) ? { name: (m[1] || '').trim(), mail: m[2] } : null; };
const short = () => v('FIRMA_SKRATKA') || v('FIRMA_NAZOV');
const smtp = () => v('SMTP_SERVER') ? { host: v('SMTP_SERVER'), port: +v('SMTP_PORT') || 587, user: v('SMTP_MENO'), pass: v('SMTP_HESLO') } : null;
const baseUrl = () => (v('ADRESA_APLIKACIE') || (E.VERCEL ? 'https://' + ((E.VERCEL_ENV === 'production' && E.VERCEL_PROJECT_PRODUCTION_URL) || E.VERCEL_URL || '') : '')).replace(/\/+$/, '');
const city = a => (/,\s*\d{3} ?\d{2}\s+(.+)$/.exec(a) || [])[1]?.trim() || '';
const icoOk = s => /^\d{8}$/.test(s) && (() => { const r = [8, 7, 6, 5, 4, 3, 2].reduce((n, w, i) => n + w * +s[i], 0) % 11; return +s[7] === (r === 0 ? 1 : r === 1 ? 0 : 11 - r); })();

// ── farby: z jednej farby firmy vzniknú všetky odtiene ──
const rgbOf = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hex = a => '#' + a.map(x => Math.round(x).toString(16).padStart(2, '0')).join('');
const mix = (h, to, k) => hex(rgbOf(h).map((x, i) => x + (rgbOf(to)[i] - x) * k)), lum = h => { const [r, g, b] = rgbOf(h).map(x => (x /= 255) <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const main = () => /^#[0-9a-f]{6}$/i.test(v('FARBA')) ? v('FARBA').toLowerCase() : '#2b5f75';
// farba použitá ako text a tlačidlo musí byť na bielej čitateľná, svetlá sa preto stmaví
const solid = () => { let c = main(); for (let i = 0; i < 30 && contrast(c, '#ffffff') < 4.6; i++) c = mix(c, '#000000', .06); return c; };
export function css() {
  const c = solid(), m = main();
  return `.firma{--bar:#fff;--bar-ink:#1d2327;--bg:${mix(c, '#ffffff', .95)};--card:#fff;--ink:#1d2327;--mute:#596168;--line:${mix(c, '#ffffff', .85)};--line2:${mix(c, '#ffffff', .62)};--main:${c};--main-h:${mix(c, '#000000', .18)};--on:#fff;--soft:${mix(c, '#ffffff', .91)};--mark:${m};--link:${c};--r:10px;--rs:7px;--head:"Fira Sans","Segoe UI",system-ui,sans-serif;--body:"Fira Sans","Segoe UI",system-ui,sans-serif}
.firma header{border-top:5px solid var(--mark);border-bottom:1px solid var(--line)}.firma .brand span{font-size:17px;font-weight:600;max-width:none;opacity:1}.firma .brand img{height:38px;max-width:180px;object-fit:contain}.firma .langs button{opacity:1;color:var(--mute)}.firma .langs button[aria-pressed=true]{color:var(--ink)}
.firma h1{font-weight:600;letter-spacing:-.01em}@media(max-width:430px){.firma .brand span{font-size:15px;max-width:150px}}
`;
}

// Čo chýba alebo nesedí. stop = formulár nič neprijme, warn = funguje, ale treba to vedieť.
export function problems() {
  const P = [], stop = (k, t) => P.push({ k, lvl: 'stop', t }), warn = (k, t) => P.push({ k, lvl: 'warn', t });
  if (broken) stop('nastavenia.json', broken);
  for (const k of SECRET) if (file[k]) stop(k, 'je zapísané v súbore nastavenia.json, ten môže byť verejný. Zmažte ho odtiaľ, zmeňte ho a zadajte ako premennú prostredia');
  const s = v('APP_SECRET'); if (s.length < 32 || new Set(s).size < 10) stop('APP_SECRET', s ? 'je príliš krátke alebo jednoduché, treba aspoň 32 náhodných znakov' : 'chýba. Je to vlastný tajný kľúč, aspoň 32 náhodných znakov. Šifrujú sa ním odkazy s údajmi zamestnancov');
  if (!office() && !single()) stop('REZIM', 'má byť kancelaria (mzdová kancelária) alebo zamestnavatel (jeden zamestnávateľ)');
  for (const [k, t] of [['FIRMA_NAZOV', 'názov firmy'], ['FIRMA_ADRESA', 'sídlo'], ['FIRMA_ICO', 'IČO'], ['FIRMA_KONTAKT', 'e-mail, na ktorý sa zamestnanec môže obrátiť']]) if (!v(k)) stop(k, 'chýba: ' + t);
  if (v('FIRMA_ADRESA') && !city(v('FIRMA_ADRESA'))) (single() ? stop : warn)('FIRMA_ADRESA', 'napíšte v tvare Kvetná 3, 831 02 Bratislava, inak sa nedá pripraviť dávka pre zdravotnú poisťovňu');
  if (v('FIRMA_ICO') && !/^\d{8}$/.test(digits(v('FIRMA_ICO')))) stop('FIRMA_ICO', 'má mať 8 číslic'); else if (v('FIRMA_ICO') && !icoOk(digits(v('FIRMA_ICO')))) warn('FIRMA_ICO', 'nesedí kontrolná číslica, overte ho');
  if (v('FIRMA_KONTAKT') && !MAIL.test(v('FIRMA_KONTAKT'))) stop('FIRMA_KONTAKT', 'nie je platný e-mail');
  const to = list(v('PRIJEMCOVIA')); if (!to.length) stop('PRIJEMCOVIA', 'chýba: e-mail mzdového oddelenia, kam chodia vyplnené dotazníky'); else if (to.some(x => !MAIL.test(x))) stop('PRIJEMCOVIA', 'obsahuje neplatný e-mail');
  if (list(v('SURNE')).some(x => !MAIL.test(x))) stop('SURNE', 'obsahuje neplatný e-mail');
  if (!sender()) stop('ODOSIELATEL', v('ODOSIELATEL') ? 'nie je platný. Tvar: Nástup <nastup@example.com>' : 'chýba: adresa, z ktorej budú e-maily odchádzať');
  const m = smtp(); if (!m && !v('RESEND_API_KEY') && !E.MAIL_OUT) stop('POSTA', 'chýba RESEND_API_KEY alebo vlastná schránka (SMTP_SERVER, SMTP_MENO, SMTP_HESLO)');
  if (m && (!m.user || !m.pass)) stop('SMTP_HESLO', 'k SMTP_SERVER chýba SMTP_MENO alebo SMTP_HESLO'); if (m && v('RESEND_API_KEY')) warn('POSTA', 'je nastavený SMTP aj Resend, použije sa SMTP');
  if (!/^https:\/\/[^/\s]+$/.test(baseUrl()) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(baseUrl())) stop('ADRESA_APLIKACIE', 'chýba alebo nezačína https://. Tvar: https://nastup.example.com, bez cesty za názvom. Vedú na ňu odkazy v e-mailoch mzdárke');
  else if (baseUrl().startsWith('http:')) warn('ADRESA_APLIKACIE', 'je len v tomto počítači, vhodná je iba na skúšanie');
  if (v('SPRAVA_HESLO').length < 12) (v('SPRAVA_HESLO') ? stop : warn)('SPRAVA_HESLO', 'heslo do stránky /kontrola má mať aspoň 12 znakov');
  if (v('FARBA') && !/^#[0-9a-f]{6}$/i.test(v('FARBA'))) warn('FARBA', 'má mať tvar #2b5f75, použije sa predvolená'); else if (contrast(main(), '#ffffff') < 4.6) warn('FARBA', 'je na biely text príliš svetlá, tlačidlá a odkazy majú jej tmavší odtieň');
  if (v('JAZYKY') && list(v('JAZYKY')).some(x => !ALL.includes(x))) warn('JAZYKY', 'pozná len sk, en, ua, hu');
  if (v('FIRMA_LOGO') && !/^https?:/.test(v('FIRMA_LOGO')) && !here('public/' + v('FIRMA_LOGO').replace(/^\/+/, ''))) { if (!E.VERCEL) warn('FIRMA_LOGO', 'súbor v priečinku public nie je'); } else if (/^https?:/.test(v('FIRMA_LOGO'))) warn('FIRMA_LOGO', 'má byť súbor v priečinku public, cudzia adresa sa nezobrazí');
  if (v('SP_PRIHLASENIE') && !/^(vypnute|rucne|automaticky)$/i.test(v('SP_PRIHLASENIE'))) warn('SP_PRIHLASENIE', 'má byť vypnute, rucne alebo automaticky. Teraz je vypnuté');
  if (sp() !== 'vypnute' && !here('templates/SP45.docx') && !here('templates/SP45.pdf')) warn('SP_PRIHLASENIE', 'je zapnuté, ale v priečinku templates chýba tlačivo SP45.docx, takže nič neodíde');
  if (sp() === 'automaticky' && office() && !list(v('KLIENTI_ICO')).length) warn('KLIENTI_ICO', 'chýba, preto sa automaticky nikto neprihlási. Bez zoznamu by ktokoľvek mohol prihlásiť kohokoľvek do ktorejkoľvek firmy');
  if (sp() !== 'vypnute' && v('REZIM')) warn('SP_PRIHLASENIE', `je zapnuté (${sp()}). Každé predbežné prihlásenie potvrďte registračným listom FO do troch dní od doručenia, inak sa naň neprihliada (§ 186 ods. 1 zákona 461/2003 Z. z.)`);
  if (yes('SPLNOMOCNENIA')) { if (single()) warn('SPLNOMOCNENIA', 'sú len pre mzdovú kanceláriu, v režime zamestnavatel sa nepoužijú'); else for (const k of ['ZASTUPCA_MENO', 'ZASTUPCA_DIC', 'ZASTUPCA_REGISTER']) if (!v(k)) stop(k, 'chýba, je potrebné do splnomocnení'); }
  if (v('ZASTUPCA_PODPIS') && !picture(v('ZASTUPCA_PODPIS'))) warn('ZASTUPCA_PODPIS', 'nie je obrázok PNG alebo JPG v tvare base64 (najviac 45 kB), tlačivá pre Sociálnu poisťovňu budú bez podpisu');
  if (yes('SPLNOMOCNENIA') && office()) for (const [f, n] of [['RLZ', 'registračný list zamestnávateľa'], ['EZU', 'dohodu o elektronických službách']]) if (!here(`templates/${f}.pdf`)) warn(`templates/${f}.pdf`, `chýba tlačivo, aplikácia nepripraví ${n}. Stiahne ho príkaz node tools/stiahni.js`);
  if (yes('KONATEL_ZMLUVY') || yes('SPLNOMOCNENIA')) warn('KONATEL_ZMLUVY', 'zmluvy a splnomocnenia sú vzory, pred použitím ich dajte skontrolovať');
  if (!here('templates/VYH36v27.pdf')) warn('templates/VYH36v27.pdf', 'chýba úradné tlačivo, vyhlásenie na NČZD a daňový bonus aplikácia neponúkne. Vráťte ho z repozitára do priečinka templates');
  const now = new Date(), y = now.getFullYear(); const first = Math.min(...Object.keys(PARAMS).map(Number));
  if (y < first) warn('ROK', `daňové parametre sú od roku ${first}. Pri skoršom nástupe aplikácia vyhlásenie na NČZD neponúkne`); else if (!PARAMS[y]) warn('ROK', `aplikácia nemá parametre na rok ${y}, aktualizujte ju`); else if (now.getMonth() === 11 && !PARAMS[y + 1]) warn('ROK', `aplikácia ešte nemá parametre na rok ${y + 1}`);
  if (E.MAIL_OUT) warn('MAIL_OUT', 'e-maily sa neodosielajú, len sa zapisujú do priečinka. Je to len na vývoj, na serveri to vypnite');
  return P;
}

const from = () => { const s = sender(); if (!s) return ''; const n = (s.name || `${short()} - nástup`).replace(/["\\\r\n]/g, ''); return `"${n}" <${s.mail}>`; };
const pub = () => {
  const L = list(v('JAZYKY')).filter(x => ALL.includes(x)), logo = v('FIRMA_LOGO') && !/^https?:/.test(v('FIRMA_LOGO')) ? { src: '/' + v('FIRMA_LOGO').replace(/^\/+/, ''), alt: short() } : null, powers = yes('SPLNOMOCNENIA') && office(), ico = digits(v('FIRMA_ICO'));
  return { key: 'firma', name: v('FIRMA_NAZOV'), short: short(), addr: v('FIRMA_ADRESA'), ico, contact: v('FIRMA_KONTAKT'), langs: L.length ? L : ALL, trial: list(v('SKUSKA_EMAILY')).length > 0,
    autoText: sp() === 'automaticky', mailBy: smtp() ? 'poštový server spoločnosti ' + v('FIRMA_NAZOV') : 'služba Resend', hosting: v('HOSTING') || (E.VERCEL ? 'Vercel' : ''), gdprMore: v('GDPR_DOPLNOK'),
    contracts: yes('KONATEL_ZMLUVY'), powers, powerDu: powers, tpl: true, noVyh: !here('templates/VYH36v27.pdf'), source: v('ZDROJOVY_KOD') || 'https://github.com/AntonMarci77/OpenNastup',
    ...(powers ? { dic: v('ZASTUPCA_DIC'), or: v('ZASTUPCA_REGISTER'), fsId: v('ZASTUPCA_ID_FS'), rep: v('ZASTUPCA_MENO'), repRole: v('ZASTUPCA_FUNKCIA') || 'konateľ' } : {}), ...(single() ? { company: { name: v('FIRMA_NAZOV'), ico, addr: v('FIRMA_ADRESA'), city: city(v('FIRMA_ADRESA')) } } : {}),
    head: { ...(logo ? { logo } : {}), text: logo ? '' : short() }, off: problems().some(p => p.lvl === 'stop') };
};
// To, čo smie vidieť prehliadač. Príjemcovia, klienti ani osobné údaje zástupcu tu nie sú.
export const browser = pub;
export const password = () => v('SPRAVA_HESLO');
export const summary = () => ({ rezim: office() ? 'mzdová kancelária' : single() ? 'jeden zamestnávateľ' : '', posta: smtp() ? `SMTP ${smtp().host}:${smtp().port}` : v('RESEND_API_KEY') ? 'Resend' : '', prijemcovia: list(v('PRIJEMCOVIA')).length, sp: sp(), klienti: list(v('KLIENTI_ICO')).length, adresa: baseUrl(), jazyky: pub().langs.join(', ') });
export default {
  strict: true, problems, pick: () => 'firma', secret: () => 'onb:' + v('APP_SECRET'), fixed: single, perHour: () => +v('LIMIT_ZA_HODINU') || 30,
  live: () => sp() !== 'vypnute' && !E.MAIL_OUT && (!E.VERCEL_ENV || E.VERCEL_ENV === 'production'), spTo: () => ['hlasenie@socpoist.sk'],
  base: baseUrl, mail: () => ({ resend: v('RESEND_API_KEY'), smtp: smtp() }), trial: mail => list(v('SKUSKA_EMAILY').toLowerCase()).includes(String(mail || '').toLowerCase()),
  get firms() {
    const c = solid();
    return { firma: { ...pub(), ref: 'N', by: v('FIRMA_NAZOV'), byAuto: v('FIRMA_NAZOV'), prereg: sp(), pdfColor: rgbOf(c).map(x => x / 255), theme: { bar: c, acc: c, bg: mix(c, '#ffffff', .95), line: mix(c, '#ffffff', .85) },
      to: () => list(v('PRIJEMCOVIA')), reply: () => v('FIRMA_KONTAKT'), from, urgent: () => list(v('SURNE')), clients: () => office() ? list(v('KLIENTI_ICO')) : [], tel: () => v('MZDY_TELEFON'),
      secretRep: () => ({ addr: v('ZASTUPCA_ADRESA'), rc: v('ZASTUPCA_RC'), op: v('ZASTUPCA_OP'), login: v('ZASTUPCA_PRIHLASENIE') }), sign: () => v('ZASTUPCA_PODPIS'), auto: () => sp() === 'automaticky' && (single() || list(v('KLIENTI_ICO')).length > 0) } };
  },
};
