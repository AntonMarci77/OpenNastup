// Pravidlá spoločné pre formulár (prehliadač) aj server. Bez závislostí.
// Zdroje (znenie účinné 1. 1. 2027, overené 26. 12. 2026 na static.slov-lex.sk):
//   595/2003 § 11, 15, 33, 36; 461/2003 § 4, 138a, 227a, 231, 232, 232a; 580/2004 § 11, 16a, 23, 24;
//   311/2001 § 11, 41, 43, 103, 223 až 228a; 5/2004 § 21, 23a, 23b; 513/1991 § 66, 125, 132; 40/1964 § 22, 40.

// Ročné parametre. Nový rok = nový riadok; kým chýba, použije sa posledný známy a mzdárka dostane upozornenie.
export const PARAMS = {
  2027: { zm: 295.22, minM: 972, minH: 5.586, oop: 300, vyh: 'VYH36v27' }, // ŽM opatrenie 155/2026 Z. z.
};
export const paramsFor = y => PARAMS[y] || PARAMS[Math.max(...Object.keys(PARAMS).map(Number))];

export const EU = 'AT BE BG CY CZ DE DK EE ES FI FR GR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK IS LI NO CH'.split(' ');
export const isThird = c => !!c && !EU.includes(c);
export const isForeign = c => !!c && c !== 'SK';

import { has } from './firms.js';
const pad = n => String(n).padStart(2, '0');
export const skDate = iso => /^\d{4}-\d\d-\d\d$/.test(iso || '') ? iso.split('-').reverse().map((x, i) => i < 2 ? String(+x) : x).join('. ') : '';
export const round2 = n => Math.round((n + Number.EPSILON) * 100) / 100;
export const eur = n => { const [a, b] = round2(+n).toFixed(2).split('.'); return a.replace(/\B(?=(\d{3})+$)/g, '\u00a0') + ',' + b + '\u00a0€'; };
export const num = v => { const n = parseFloat(String(v ?? '').replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) ? n : null; };

// Rodné číslo: 9 číslic do 31. 12. 1953, potom 10 číslic deliteľných 11 (do r. 1985 aj výnimka so zvyškom 10).
export function parseRC(raw) {
  const s = String(raw || '').replace(/[\s/]/g, '');
  if (!/^\d{9,10}$/.test(s)) return { ok: false };
  let yy = +s.slice(0, 2), mm = +s.slice(2, 4), dd = +s.slice(4, 6);
  const sex = mm > 50 ? 'F' : 'M';
  if (mm > 50) mm -= 50;
  if (mm > 20) mm -= 20;
  const year = s.length === 9 ? 1900 + yy : (yy >= 54 ? 1900 + yy : 2000 + yy);
  const d = new Date(Date.UTC(year, mm - 1, dd));
  if (d.getUTCMonth() !== mm - 1 || d.getUTCDate() !== dd) return { ok: false };
  let ok = true;
  if (s.length === 10) {
    const r = +s.slice(0, 9) % 11;
    ok = (+s % 11 === 0) || (r === 10 && s[9] === '0');
  } else if (yy > 53) ok = false;
  return { ok, sex, dob: `${year}-${pad(mm)}-${pad(dd)}`, fmt: s.slice(0, 6) + '/' + s.slice(6) };
}

export function ibanOk(raw) {
  const v = String(raw || '').replace(/\s/g, '').toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(v) || (/^(SK|CZ)/.test(v) && v.length !== 24)) return false;
  let r = 0;
  for (const c of v.slice(4) + v.slice(0, 4)) for (const x of (c >= 'A' ? String(c.charCodeAt(0) - 55) : c)) r = (r * 10 + +x) % 97;
  return r === 1;
}
export const ibanFmt = v => String(v || '').replace(/\s/g, '').toUpperCase().replace(/(.{4})(?=.)/g, '$1 ');
const BANKS = { '0200': 'VÚB', '0720': 'NBS', '0900': 'Slovenská sporiteľňa', 1100: 'Tatra banka', 1111: 'UniCredit Bank', 3000: 'SZRB', 5600: 'Prima banka', 6500: '365.bank', 7500: 'ČSOB', 8180: 'Štátna pokladnica', 8330: 'Fio banka', 8360: 'mBank' };
export const bankOf = v => { const s = String(v || '').replace(/\s/g, ''); return /^SK/i.test(s) ? (BANKS[s.slice(4, 8)] || '') : ''; };
export const emailOk = v => /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]{2,}$/.test(v || '');

export function ageOn(dob, on) {
  if (!dob || !on) return null;
  const a = dob.split('-').map(Number), b = on.split('-').map(Number);
  return b[0] - a[0] - (b[1] < a[1] || (b[1] === a[1] && b[2] < a[2]) ? 1 : 0);
}

// ── druh vzťahu ──
export const DOHODY = ['dbps', 'dpc', 'dvp', 'dpcs'];
// Variabilný symbol zamestnávateľa v SP (IČZ): 10 číslic, deliteľné 11. Kontroluje to aj validátor na esluzby.socpoist.sk.
export const vsOk = v => { const s = String(v || '').replace(/\s/g, ''); return /^\d{10}$/.test(s) && +s % 11 === 0; };
export const isDohoda = d => DOHODY.includes(d.rel);
export const isKon = d => d.role === 'kon';
// Zmluva o výkone funkcie (aj už podpísaná). Konateľ v klasifikácii zamestnaní nie je, Sociálna poisťovňa preto žiada kód 9999999
// (stanovisko SP k evidencii analytických údajov, podnikajte.sk 1/2023; poučenie k registračnému listu FO). Pri pracovnej zmluve platí kód skutočnej práce.
export const konVf = d => isKon(d) && ['vf', 'none'].includes(d.konType);
export const ISCO_NONE = '9999999';
// Firma, ktorá ešte nikoho nezamestnávala: treba ju najprv prihlásiť do registra zamestnávateľov
export const newEmployer = d => isKon(d) && d.newClient === 'y' && d.hadEmp === 'n';
export const pzLike = d => isKon(d) && ['pz', 'nonepz'].includes(d.konType);
export const year = d => +(d.start || '').slice(0, 4) || new Date().getFullYear();
export const PENS_OLD = ['starobny', 'predcasny', 'vysluhovy', 'zahranicny']; // § 11 ods. 6 ZDP
export const kids = d => (d.kids || []).filter(k => k && (k.fn || k.ln || k.rc));
export const bonusKids = d => kids(d).filter(k => k.bonus === 'y');

// ── NČZD: daň podľa § 15 písm. a) bod 1 a § 11 ods. 2 ──
export function taxOf(base, zm) {
  const cut = [154.8, 212.4, 264].map(k => round2(k * zm)), r = [.19, .25, .30, .35];
  let t = 0, lo = 0;
  for (let i = 0; i < 4; i++) { const hi = i < 3 ? cut[i] : Infinity; if (base > lo) t += (Math.min(base, hi) - lo) * r[i]; lo = hi; }
  return t;
}
export function nczdOf(base, zm) {
  return base <= round2(91.8 * zm) ? round2(21 * zm) : Math.max(0, round2(round2(51.6 * zm) - base / 3));
}
const EMPLOYEE_RATE = 0.144; // SP 9,4 % + ZP 5 %, bez stropov; len na orientačný odhad
export function nczdFigures(grossMonth, y) {
  const zm = paramsFor(y).zm, base = round2(grossMonth * 12 * (1 - EMPLOYEE_RATE)), full = round2(21 * zm), real = nczdOf(base, zm);
  return { base, full, monthly: round2(full / 12), real, limit: round2(91.8 * zm), zero: round2(154.8 * zm),
    grossLimit: Math.floor(round2(91.8 * zm) / 12 / (1 - EMPLOYEE_RATE)), due: Math.max(0, Math.round(taxOf(base - real, zm) - taxOf(base - full, zm))) };
}
// Odporúčanie k vyhláseniu: 'yes' podpísať, 'warn' možno, ale hrozí doplatok, 'no' nepodpisovať.
export function nczdAdvice(d) {
  const f = nczdFigures(num(d.inc) || 0, year(d)), r = { f, code: 'yes', why: [] };
  if (d.nonres === 'y') return { ...r, code: 'no', why: ['nonres'] };
  if (d.vyhElse === 'y') return { ...r, code: 'no', why: ['else'] };
  if (d.pension === 'y' && PENS_OLD.includes(d.pensType) && d.pensJan1 !== 'n') return { ...r, code: 'no', why: ['pension'] };
  if (d.inc && f.base > f.limit) { r.code = 'warn'; r.why.push('high'); }
  if (d.other === 'y' && d.vyhElse === 'x') { r.code = 'warn'; r.why.push('unsure'); }
  if (d.other === 'y' && d.vyhElse === 'n') r.why.push('one');
  if (!r.why.length) r.why.push('ok');
  return r;
}
export const canVyh = d => nczdAdvice(d).code !== 'no';
// Mama 4+ detí, § 11 ods. 13 až 15 (otec len výnimočne)
export const canMom = d => year(d) >= 2027 && d.mom4 === 'y' && d.nonres !== 'y';

// ── kontroly pre mzdárku ──
// Vracia [{lvl:'stop'|'todo'|'info', t}] po slovensky. Ide do e-mailu, nie zamestnancovi.
export function payrollChecks(d, brand) {
  const o = [], stop = t => o.push({ lvl: 'stop', t }), todo = t => o.push({ lvl: 'todo', t }), info = t => o.push({ lvl: 'info', t });
  const y = year(d), P = paramsFor(y), today = d._today || new Date().toISOString().slice(0, 10);
  const age = ageOn(d.dob, d.start), third = isThird(d.cit), rc = parseRC(d.rc);
  if (!PARAMS[y]) todo(`Rok nástupu ${y}: v aplikácii nie sú overené parametre pre tento rok, sumy a vzor vyhlásenia skontrolujte.`);

  if (d.start && d.start <= today) stop(`Nástup ${skDate(d.start)} je dnes alebo už bol. Prihláška do SP musí odísť pred začatím výkonu práce (§ 231 ods. 1 písm. b) zákona 461/2003).`);
  if (d.rc && !rc.ok) todo('Rodné číslo neprešlo kontrolným súčtom, overte ho podľa dokladu.');
  if (rc.dob && d.dob && rc.dob !== d.dob) stop(`Dátum narodenia ${skDate(d.dob)} nesedí s rodným číslom (podľa RČ ${skDate(rc.dob)}).`);
  if (!d.rc) todo('Bez slovenského rodného čísla: na prihlášku treba pohlavie, dátum a miesto narodenia, štátnu príslušnosť, prípadne pridelené BIČ/IČSZ.');

  for (const [k, n] of [['pos', 'pracovná pozícia'], ['isco', 'kód SK ISCO-08'], ['wage', 'mzda alebo odmena'], ['hours', 'týždenný pracovný čas'], ['wpCode', 'obec miesta výkonu práce']])
    if (!d[k] && !(k === 'hours' && (d.rel === 'dvp' || konVf(d))) && !(['pos', 'isco'].includes(k) && konVf(d))) todo(`Chýba ${n}, zamestnanec údaj nevedel. Doplní zamestnávateľ${d.boss ? ` (kontakt: ${d.boss})` : ''}.`);
  if (d.iscoGuess) todo(`Kód SK ISCO-08 je návrh podľa názvu pozície „${d.pos}“, potvrďte ho.`);
  if (!d.rel && !isKon(d)) todo('Druh pracovnoprávneho vzťahu zamestnanec nevedel.');

  const w = num(d.wage), h = num(d.hours);
  if (w && !isKon(d) || (pzLike(d) && w)) {
    const perH = d.wageUnit === 'h' ? w : (d.wageUnit === 'm' && h ? w / (h * 52 / 12) : null);
    if (perH !== null && perH < P.minH - 0.005) stop(`Mzda vychádza na ${perH.toFixed(2).replace('.', ',')} € za hodinu, minimálna hodinová mzda ${y} je ${String(P.minH).replace('.', ',')} € (1. stupeň náročnosti).`);
  }
  if (d.rel === 'dpc' && h > 10) stop('Dohoda o pracovnej činnosti: najviac 10 hodín týždenne (§ 228a ods. 1 ZP).');
  if (d.rel === 'dbps' && h > 20) stop('Dohoda o brigádnickej práci študentov: najviac 20 hodín týždenne v priemere (§ 227 ods. 2 ZP).');
  if (isDohoda(d) && !d.end) todo('Dohoda musí mať dobu trvania, najviac 12 mesiacov (sezónna 8). Zamestnanec koniec neuviedol.');

  if (d.rel === 'dbps') {
    if (d.student !== 'y') stop('Dohoda o brigádnickej práci študentov, ale zamestnanec neuviedol, že je študent (§ 227 ods. 1 ZP).');
    if (d.stLevel === 'vs' && d.stForm === 'ext') stop('Externé štúdium na VŠ na dohodu o brigádnickej práci študentov nestačí, treba dennú formu (§ 227 ods. 1 ZP).');
    if (age !== null && age >= 26) stop('Zamestnanec už dovŕšil 26 rokov, dohodu o brigádnickej práci študentov s ním uzatvoriť nemožno (§ 227 ods. 1 ZP).');
    if (d.student === 'y' && !d._files?.includes('student')) todo('Chýba potvrdenie o štúdiu, je neoddeliteľnou súčasťou dohody (§ 228 ods. 2 ZP).');
  }
  if (d.student === 'y' && d.stCountry === 'SK') info('Štatút žiaka alebo študenta sa dá overiť podľa rodného čísla na www.potvrdeniaonavsteveskoly.sk (register ministerstva školstva).' + (d.stConsent ? ' Zamestnanec s overením súhlasí.' : ''));
  if (d.student === 'y' && d.stCountry && d.stCountry !== 'SK') todo(`Študuje v zahraničí (${d.stCountry}), overiť len z potvrdenia školy; preklad podľa potreby.`);

  if (age !== null && age < 15) stop('Mladší ako 15 rokov: práca je zakázaná, výnimky len s povolením inšpektorátu práce (§ 11 ods. 4 a 5 ZP).');
  else if (age !== null && age < 18) todo('Mladistvý: pred zmluvou lekárske vyšetrenie a vyjadrenie zákonného zástupcu (§ 41 ods. 3 a 4 ZP).');

  if (d.cit && d.cit !== 'SK') {
    todo(`Cudzinec (${d.cit}): informačná karta o nástupe na úrad práce do 7 pracovných dní${third ? ' s kópiou zmluvy a dokladu o pobyte' : ''} (§ 23b ods. 2 zákona 5/2004).`);
    if (third) {
      const free = FREE_STAY.includes(d.stay);
      if (!d._files?.includes('stay')) stop('Tretia krajina: kópiu platného dokladu o pobyte treba mať pred prijatím do zamestnania (§ 23b ods. 1 písm. a) zákona 5/2004).');
      if (d.stayTo && d.start && d.stayTo < d.start) stop(`Doklad o pobyte platí len do ${skDate(d.stayTo)}, teda končí pred nástupom.`);
      if (!free) {
        todo('Účel pobytu podľa zamestnanca nie je medzi výnimkami § 23a. Overte potvrdenie o možnosti obsadenia voľného pracovného miesta alebo povolenie na zamestnanie na tohto zamestnávateľa.');
        if (isDohoda(d)) stop('Tretia krajina s povoľovacím režimom: zamestnať možno len v pracovnom pomere, nie na dohodu (§ 21 ods. 2 zákona 5/2004).');
      }
      if (d.stay === 'family' && d.stay9 !== 'y') todo('Zlúčenie rodiny: bez povolenia až po 9 mesiacoch nepretržitého pobytu, okrem výnimiek (§ 23a ods. 1 písm. c)).');
      if (d.stay === 'study') todo('Pobyt na účel štúdia: spolu u všetkých zamestnávateľov najviac 80 hodín mesačne pri VŠ, 40 pri SŠ (§ 23a ods. 1 písm. e)).');
    }
  }
  if (d.nonres === 'y') todo('Podľa odpovedí je asi daňovým nerezidentom: overte rezidenciu. Mesačne sa NČZD ani daňový bonus neuplatňuje (§ 36 ods. 6 ZDP).');
  if (d.wpCountry && d.wpCountry !== 'SK') stop(`Práca mimo SR (${d.wpCountry}): najprv určiť uplatniteľnú legislatívu (A1), až potom prihlasovať do SP a ZP.`);
  if (d.workAbroad === 'y') todo(`Pracuje alebo podniká aj v inom štáte (${d.workAbroadC || 'neuvedené'}): určiť uplatniteľnú legislatívu (A1) pred prihlásením.`);
  if (d.zp === 'new') todo('Zamestnanec ešte nemá zdravotnú poisťovňu. Prihlášku podáva sám do 8 dní (§ 6 ods. 1 zákona 580/2004), pripomeňte mu to.');
  if (d.zp === 'foreign') todo('Zahraničná zdravotná poisťovňa: overte S1/A1 a či má byť poistený v SR.');

  const pct = num(d.pensPct), pctT = pct === null ? '' : String(pct).replace('.', ',') + ' %';
  if (d.pension === 'y') {
    if (['starobny', 'predcasny'].includes(d.pensType)) info('Priznaný starobný alebo predčasný starobný dôchodok: poistenie v nezamestnanosti sa na zamestnanca nevzťahuje, PvN sa neplatí (§ 19 ods. 3 písm. b) zákona 461/2003).');
    if (d.pensType === 'invalidny') {
      todo(`Invalidný dôchodok, ${pct === null ? 'mieru poklesu treba zistiť' : 'miera poklesu ' + pctT}, ${d.invFrom ? 'invalidita uznaná od ' + skDate(d.invFrom) : 'dátum uznania invalidity chýba'}: iné sadzby poistného podľa rozhodnutia.`);
      if (pct !== null && pct <= 40) todo('Na invalidný dôchodok treba pokles nad 40 %, zadané percento overte podľa rozhodnutia.');
      if (pct > 70) info(`Pokles nad 70 %: poistenie v nezamestnanosti sa na zamestnanca nevzťahuje, PvN sa neplatí (§ 19 ods. 3 písm. b) zákona 461/2003).`);
      if (!d._files?.includes('pension')) todo('Chýba rozhodnutie o invalidnom dôchodku.');
    }
    if (d.pensType === 'predcasny') stop('Predčasný starobný dôchodok: pred prihlásením overte vplyv zamestnania na jeho výplatu.');
    if (isDohoda(d) && d.rel !== 'dbps') info('Dôchodca na dohode: výnimka podľa § 4 ods. 1 písm. b) a § 227a zákona 461/2003.');
  }
  if (d.oop === 'y') info(`Uplatňuje odvodovú odpočítateľnú položku ${P.oop} € mesačne (§ 138a a § 227a). SP treba oznámiť najneskôr prvý pracovný deň po oznámení (§ 231 ods. 1 písm. e)).`);
  if (d.ztp === 'y') todo('Zdravotné postihnutie: polovičná sadzba zdravotného poistenia, potrebný doklad' + (d._files?.includes('ztp') ? ' (priložený).' : ' (zatiaľ chýba).') + (pct !== null && d.pensType !== 'invalidny' ? ` Pokles schopnosti ${pctT}${d.invFrom ? ', uznaný od ' + skDate(d.invFrom) : ''}.` : ''));
  if (d.zpMin === 'y') info('Viac zamestnávateľov: neuplatňuje dopočet do minimálneho preddavku na ZP (§ 16a ods. 5), oznámenie v prílohe.');
  else if (d.other === 'y' && d.otherKind !== 'szco') info('Viac zamestnávateľov: o neuplatnení dopočtu do minimálneho preddavku na ZP môže rozhodnúť do 8 dní (§ 16a ods. 5).');
  if (d.exe === 'y') todo('Zrážky zo mzdy alebo exekúcia: vyžiadať potvrdenie od predchádzajúceho zamestnávateľa' + (d.exeInfo ? ` (${d.exeInfo}).` : '.'));
  if (age !== null) { const e = y - +d.dob.slice(0, 4); if (!isDohoda(d) && !isKon(d) && (e >= 33 || d.childCare === 'y')) info(`Dovolenka 5 týždňov (§ 103 ods. 2 ZP): ${e >= 33 ? 'v roku nástupu má aspoň 33 rokov' : 'trvale sa stará o dieťa'}.`); }

  if (isKon(d)) {
    if (konVf(d)) info(`Zmluva o výkone funkcie: kód SK ISCO-08 je ${ISCO_NONE}, konateľ v klasifikácii zamestnaní nie je.`);
    if (d.share === 'y') info('Štatutár s účasťou najmenej 50 %: vyznačiť v prihláške (§ 231 ods. 1 písm. o) zákona 461/2003).');
    if (d._kon && d._kon.found === false) todo('Meno zamestnanca sa v registri medzi konateľmi firmy nenašlo, overte.');
    if (has(brand, 'contracts') && ['vf', 'pz'].includes(d.konType)) todo('Schválenie zmluvy konateľa valným zhromaždením alebo jediným spoločníkom nie je podpísané v aplikácii. Pri jedinom spoločníkovi treba na rozhodnutí o odmene úradne osvedčený podpis (§ 66 ods. 6 a § 132 ods. 1 ObZ).');
    if (has(brand, 'contracts') && ['vf', 'pz'].includes(d.konType) && !selfSigned(d)) todo('Za spoločnosť má zmluvu podpísať iná oprávnená osoba, jej podpis chýba.');
  }
  if (d.newClient === 'y') {
    if (newEmployer(d)) todo('Nový zamestnávateľ: registračný list zamestnávateľa do SP najneskôr deň pred nástupom prvého zamestnanca (§ 231 ods. 1 písm. a) zákona 461/2003), do ZP do 8 pracovných dní. Postup je nižšie.');
    todo('Splnomocnenie pre SP a ZP čaká na overený alebo kvalifikovaný podpis konateľa.');
    if (!d.coIban) todo('Firma ešte nemá účet, IBAN chýba. Treba ho do registračného listu zamestnávateľa a do dávky pre zdravotnú poisťovňu.');
  }

  if (isKon(d) && has(brand, 'tpl') && (has(brand, 'contracts') && ['vf', 'pz'].includes(d.konType) || d.newClient === 'y')) todo('Zmluva, rozhodnutie a splnomocnenia sú vzory z aplikácie. Pred použitím skontrolujte, či sedia na túto firmu.');
  if (has(brand, 'noVyh') && canVyh(d)) todo('Vyhlásenie na uplatnenie NČZD a daňového bonusu dajte zamestnancovi podpísať zvlášť, v aplikácii chýba úradné tlačivo.');
  if (d.vyh === 'y') {
    const a = nczdAdvice(d);
    if (a.why.includes('high')) info(`Podpísal vyhlásenie napriek upozorneniu na krátenie NČZD: odhad doplatku ${a.f.due} € ročne pri príjme ${d.inc} € mesačne.`);
    if (a.why.includes('unsure')) todo('Nevie, či nemá podpísané vyhlásenie u iného zamestnávateľa. Overiť pred uplatnením NČZD.');
    if (d.prevThisMonth === 'y') info('V mesiaci nástupu si NČZD uplatnil u predchádzajúceho zamestnávateľa, u vás až od nasledujúceho mesiaca (§ 36 ods. 1 ZDP).');
  }
  if (bonusKids(d).length && d.vyh === 'y' && !d._files?.includes('kids')) todo('Daňový bonus: chýbajú rodné listy detí. Preukázať treba do konca mesiaca nástupu (§ 36 ods. 1 ZDP).');
  if (canMom(d) && d.mom === 'y') todo('NČZD podľa § 11 ods. 13 (4 a viac detí): overiť podmienky a doklady.');
  for (const l of d._later || []) todo('Pošle dodatočne: ' + l);
  return o;
}
// Účel pobytu, pri ktorom netreba potvrdenie ani povolenie (§ 23a), prípadne za splnenia ďalšej podmienky
export const FREE_STAY = ['perm', 'family', 'eufam', 'study', 'research', 'slovak', 'asylum', 'temp', 'grad'];

// ── konateľ: kto podpisuje za spoločnosť ──
export const selfSigned = d => d.soleKon === 'y' && d.soleOwner === 'y';
export const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

// ── návrh kódu zamestnania ──
const SYN = { brigadnik: 'pomocny pracovnik', trener: 'sportovy trener', predavacka: 'predavac obchodnej prevadzke', predavac: 'predavac obchodnej prevadzke', riaditel: 'manazer', administrativna: 'vseobecny administrativny', administrativny: 'vseobecny administrativny', uctovnik: 'odborny pracovnik uctovnictva', servirka: 'casnik servirka', it: 'programator softver', programator: 'vyvojar softver programator', developer: 'vyvojar softver', kuchar: 'sefkuchara', kucharka: 'kuchar sefkuchara', skladnik: 'sklade skladnik', recepcna: 'recepcny', uctovnicka: 'odborny pracovnik uctovnictva', asistentka: 'asistent administrativny', sofer: 'vodic', grafik: 'graficky dizajner', doktor: 'lekar', zubar: 'zubny lekar', konatel: 'vykonny riaditel', manazer: 'manazer riadiaci', marketing: 'marketing', fotograf: 'fotograf', upratovac: 'upratovacka', straznik: 'pracovnik fyzickej ochrany majetku', sbs: 'pracovnik fyzickej ochrany majetku' };
const stem = w => w.length > 5 ? w.slice(0, Math.max(5, w.length - 2)) : w;
const masc = w => w.replace(/icka$/, 'ik').replace(/(ar|er|or|ir|ent|ant|ist)ka$/, '$1'); // čašníčka -> čašník, trénerka -> tréner
let rare; // zriedkavejšie slovo rozhoduje viac: „digitálnych“ viac ako „riaditeľ“
const weigh = (list, st) => { rare ||= new Map(); if (!rare.has(st)) { const n = list.filter(r => (r[2] || (r[2] = norm(r[1]))).split(' ').some(x => x.startsWith(st))).length; rare.set(st, n ? 0.35 + Math.log(list.length / n) / Math.log(list.length) : 1); } return rare.get(st); };
export function iscoSearch(q, list, n = 8) {
  const nq = norm(q); if (nq.length < 2) return [];
  if (/^\d{3,7}$/.test(nq)) return list.filter(r => r[0].startsWith(nq)).slice(0, n);
  const words = nq.split(' ').flatMap(w => [w, masc(w), ...(SYN[w] || SYN[masc(w)] || '').split(' ')]).filter(w => w.length > 1), first = nq.split(' ')[0];
  return list.map(r => {
    const t = r[2] || (r[2] = norm(r[1])), tw = t.split(' ');
    let s = 0; for (const w of new Set(words)) { const st = stem(w); if (tw.includes(w)) s += 4 * weigh(list, st); else if (tw.some(x => x.startsWith(st))) s += 3 * weigh(list, st); else if (t.includes(st)) s += 1; }
    if (s && (tw[0].startsWith(stem(first)) || tw[0].startsWith(stem(masc(first))))) s += 2;
    return [s - (s ? tw.length * 0.08 : 0) - (s && r[0].endsWith('999') ? 0.4 : 0), r];
  }).filter(x => x[0] > 0.5).sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]);
}
export function obecSearch(q, list, n = 8) {
  const w = norm(q).split(' ').filter(Boolean); if (!w.length || norm(q).length < 2) return [];
  return list.map(r => { const t = r[3] || (r[3] = norm(r[1])); return [w.every(x => t.split(' ').some(y => y.startsWith(x))) ? (t === norm(q) || t.endsWith('cast ' + norm(q)) ? 3 : t.startsWith(w[0]) ? 2 : 1) : 0, r]; })
    .filter(x => x[0]).sort((a, b) => b[0] - a[0] || a[1][1].localeCompare(b[1][1], 'sk')).slice(0, n).map(x => x[1]);
}

// ── pracovné dni: zákon 241/1993 Z. z. v znení od 29. 10. 2026 (výnimka § 4b platí len na rok 2026) ──
const iso = t => new Date(t).toISOString().slice(0, 10), DAY = 864e5;
const easter = y => { const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), q = h + l - 7 * m + 114; return Date.UTC(y, Math.floor(q / 31) - 1, q % 31 + 1); };
export function isWorkday(s) {
  const t = Date.parse(s), w = new Date(t).getUTCDay(), y = +s.slice(0, 4), md = s.slice(5), e = easter(y);
  if (!w || w === 6 || s === iso(e - 2 * DAY) || s === iso(e + DAY)) return false;
  return !['01-01', '01-06', '05-01', '07-05', '08-29', '11-01', '12-24', '12-25', '12-26', ...(y === 2026 ? [] : ['05-08', '09-15'])].includes(md);
}
// Celý pracovný deň medzi dneškom a nástupom, v ktorom sa dá poslať riadny registračný list
export const workdayBetween = (today, start) => { for (let t = Date.parse(today) + DAY; t < Date.parse(start); t += DAY) if (isWorkday(iso(t))) return true; return false; };
// Tri dni na potvrdenie (§ 186 ods. 1 a § 29 ods. 2 zákona 461/2003): ak koniec padne na voľný deň, posúva sa na najbližší pracovný
export const confirmBy = today => { let t = Date.parse(today) + 3 * DAY; while (!isWorkday(iso(t))) t += DAY; return iso(t); };
