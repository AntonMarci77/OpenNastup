// Registrácie nového zamestnanca: RLFO pre Sociálnu poisťovňu (schéma RLZEC v2027, socpoist.sk), dávka 601 pre zdravotnú
// poisťovňu (formuláre ÚDZS F-511 a F-512 k MU 12/14/2014) a predbežné prihlásenie e-mailom (§ 231 ods. 3 a 4 zákona 461/2003).
// Nič neodchádza samo: formulár môže vyplniť ktokoľvek na internete na ktorékoľvek IČO, preto podanie vždy potvrdí mzdárka.
import { vsOk, parseRC, isKon, konVf, newEmployer, ISCO_NONE, isForeign, isDohoda, num } from '../public/shared/rules.js';

export const TYPES = { ZEC: '1', ZECN: '2', ZECD1: '3', ZECD1N: '4', ZECD2: '5', ZECD2N: '6', ZECD3: '7', ZECD3N: '8', ZECDVSP: '23' };
export const ZP = { 24: ['35942436', 'Dôvera'], 25: ['35937874', 'VšZP'], 27: ['36284831', 'Union'] };
export const pv = t => t === 'ZEC' ? 'PVP' : t === 'ZECN' ? 'PVN' : 'D';
export const daysTo = (start, today) => Math.round((Date.parse(start) - Date.parse(today)) / 864e5);
const digits = s => String(s || '').replace(/\D/g, ''), PO = /(s\.? ?r\.? ?o\.?|a\.? ?s\.?|spol\.|k\.? ?s\.?|v\.? ?o\.? ?s\.?|o\.? ?z\.?|n\.? ?o\.?|družstvo|združenie|nadácia|OÜ|GmbH)\s*$/i;

export function typZec(d) {
  const t = isKon(d) ? 'ZEC' : { tpp: 'ZEC', dvp: 'ZECD1', dpc: 'ZECD2', dbps: 'ZECD3', dpcs: 'ZECDVSP' }[d.rel] || '';
  return d.wageUnit === 't' && t && t !== 'ZECDVSP' ? t + 'N' : t; // odmena až za celú úlohu nie je pravidelný mesačný príjem
}
// § 10b ods. 1 písm. a) zákona 580/2004: brigádnici a dohodári s dôchodkom sa zdravotnej poisťovni neoznamujú
export const zpCode = d => isKon(d) || d.rel === 'tpp' ? '2' : !d.rel ? '' : d.rel === 'dbps' || (isDohoda(d) && d.pension === 'y' && ['starobny', 'predcasny', 'invalidny'].includes(d.pensType)) ? '0' : '2D';

const house = (n, street) => { // 1234/56A = súpisné/orientačné; jedno číslo pri ulici je orientačné, bez ulice súpisné
  const [a, b] = String(n || '').split('/').map(s => s.trim()), sup = /^\d{1,5}$/.test(a) && +a > 0 ? a : '';
  return b ? { sup, o: b.slice(0, 5) } : street ? { sup: '', o: (a || '').slice(0, 5) } : { sup, o: '' };
};
export const adr = (s, n, m, z, c) => ({ s: s || '', ...house(n, s), m: m || '', z: c === 'SK' ? digits(z) : z || '', c: c || 'SK' });

export function regData(d, brand, ref, today) {
  const r = parseRC(d.rc), fo = isForeign(d.cit), typ = typZec(d), noStay = fo && (d.stay ? d.stay === 'none' : d.aC !== 'SK' && !d.stayA);
  const h = num(d.hours), out = d.wpCountry && d.wpCountry !== 'SK' && ['other', 'home'].includes(d.wpKind);
  const x = {
    brand, ref, firm: d.company.name, firmA: d.company.addr || '', ico: d.company.ico, lf: PO.test(d.company.name) ? 'PO' : 'FO',
    vs: digits(d.spVs), zpn: digits(d.zpVs), cib: String(d.coIban || '').replace(/\s/g, ''),
    fn: d.fn, ln: d.ln, t1: d.t1, rc: d.rc && r.ok ? digits(d.rc) : '', dob: d.dob, sex: d.sex || r.sex || '',
    typ, start: d.start, pom: typ !== 'ZEC' ? '' : konVf(d) ? '4' : '2', share: d.share === 'y' && isKon(d), first: newEmployer(d),
    wp: out ? '999999' : d.wpCode || '', isco: konVf(d) ? ISCO_NONE : d.isco || '', hrs: h !== null ? h.toFixed(2) : d.rel === 'dvp' || konVf(d) ? '99.99' : '',
    cash: !!d.cash, iban: String(d.iban || '').replace(/\s/g, ''), bic: d.bic, ibn: d.ibanN,
    oop: d.oop === 'y' ? today : '', md: d.oop === 'y' && d.mdrd === 'y' && ['dvp', 'dpc'].includes(d.rel) && d.pension !== 'y',
    zp: ZP[d.zp] ? d.zp : '', zc: zpCode(d)
  };
  if (fo) Object.assign(x, { bn: d.bn, pob: d.pob, pobC: d.pobC, cit: d.cit, cud: noStay });
  if (d.aC !== 'SK') x.a = adr(d.aS, d.aN, d.aM, d.aZ, d.aC);
  if (d.corr) x.k = adr(d.corrS, d.corrN, d.corrM, d.corrZ, d.corrC);
  for (const k of Object.keys(x)) if (x[k] === '' || x[k] === undefined || x[k] === false) delete x[k];
  return x;
}

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const el = (n, v, a = '') => v === '' || v === undefined || v === null ? '' : `<${n}${a}>${Array.isArray(v) ? v.join('') : esc(v)}</${n}>`;
const dmy = s => String(s).split('-').reverse().join('.'), cut = (s, n) => String(s || '').trim().slice(0, n).trim(), b = v => v ? '1' : '0';
const pretty = s => { let d = 0; return s.replace(/></g, '>\n<').split('\n').map(l => { if (/^<\//.test(l)) d--; const o = '  '.repeat(Math.max(0, d)) + l; if (/^<[^/?!][^>]*>$/.test(l) && !/\/>$/.test(l)) d++; return o; }).join('\n') + '\n'; };
const adresa = a => [el('ulica', cut(a.s, 30)), el('supCislo', a.sup && +a.sup), a.s ? el('oCislo', a.o) : '', el('obec', cut(a.m, 50)), el('psc', cut(a.z, 13)), el('stat', a.c)];
export const split = s => { const m = /^(.*),\s*(\d{3} ?\d{2})\s+(.+)$/.exec(s || ''); return m ? { st: m[1].trim(), z: digits(m[2]), m: m[3].trim() } : { st: '', z: '', m: '' }; };

// Čo chýba, aby súbor prešiel kontrolou portálu
export const lackRlfo = x => [!vsOk(x.vs) && 'vs', !/^\d{9,10}$/.test(x.rc || '') && 'rc', !TYPES[x.typ] && 'typ', !x.start && 'start', !/^\d{6}$/.test(x.wp || '') && 'wp', !/^\d{7}$/.test(x.isco || '') && 'isco', !/^\d{1,2}\.\d\d$/.test(x.hrs || '') && 'hrs', !(x.by || '').trim() && 'by'].filter(Boolean);
export const lack601 = x => [!ZP[x.zp] && 'zp', !/^\d{1,10}$/.test(x.zpn || '') && 'zpn', !/^\d{9,10}$/.test(x.rc || '') && !/^\d{10}$/.test(x.bic2 || '') && 'rc', !['2', '2D', '2P', '2Y'].includes(x.zc) && 'zc', !x.start && 'start', !/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(x.cib || '') && 'cib', !/^\+?\d{8,14}$/.test((x.tel || '').replace(/\s/g, '')) && 'tel', !(x.by || '').trim() && 'by', !split(x.firmA).z && 'firmA'].filter(Boolean);

export function rlfoXml(x, today) {
  const zec = [
    el('ucet', x.cash ? [el('sposobVyplaty', '1')] : x.iban ? [el('iban', x.iban), x.iban.startsWith('SK') ? '' : el('bic', cut(x.bic, 11)), el('sposobVyplaty', '0'), x.iban.startsWith('SK') ? '' : el('nazovPrijemcu', cut(x.ibn, 255))] : ''),
    el('datVznikPoist', dmy(x.start)), /^ZECD/.test(x.typ) ? el('datVznikPV', dmy(x.start)) : '', el('datOznUplatnOop', x.oop && dmy(x.oop)), el('miestoVykonuPrace', x.wp), el('druhVykonavanejPrace', x.isco), el('rozsahPracovnehoCasu', x.hrs)
  ];
  const real = parseRC(x.rc).ok, dopl = [
    ...(x.cud ? [ /* bez príznaku „bez pobytu v SR“ ich kontrola SP odmietne */ el('rodPriezvisko', cut(x.bn, 36)), el('miestoNarodenia', cut(x.pob, 50)), el('statP', x.cit), el('statNarodenia', x.pobC), el('pohlavie', { M: '1', F: '2' }[x.sex])] : []),
    el('zamSUcastou', b(x.share)), el('par7ods2', '0'), el('zecPomer', x.typ === 'ZEC' ? x.pom || '2' : ''), x.typ === 'ZECDVSP' ? '' : el('trener', b(x.tr)), x.md ? el('uplatnOopMdOdRd', '1') : ''
  ];
  const N = 'http://socpoist.sk/xsd/rlzec2027';
  return '<?xml version="1.0" encoding="UTF-8"?>\n' + pretty(el('spRegListZec', [
    el('typDoc', 'RLZEC0001'),
    el('zamestnavatel', [el('identifikacia', [el('variabilnySymbol', x.vs), x.ico ? el('identifikator', [el('ico', x.ico)]) : '', el('nazov', cut(x.firm, 144))])]),
    el('zoznamRLZec', [el('regListyZec', [el('regListZec', [
      el('identFO', [el('rc', x.rc), el('priezvisko', cut(x.ln, 36)), el('meno', cut(x.fn, 24)), el('datumNarodenia', x.dob && dmy(x.dob)), el('priznakCudzinec', b(x.cud))]),
      el('typRegListuFO', [el('prihlaska', [el('identFODopl', dopl), x.cud && x.a ? el('adresa', adresa(x.a)) : '', x.k ? el('korAdresa', [el('adresa', adresa(x.k))]) : '', el('typPoistPrihl', [el('zecPrihl', zec, ` typZec="${x.typ}"`)])])])
    ], ' typRL="PA"')])]),
    el('vystavenie', [el('zostavil', cut(x.by, 30)), `<tel>${esc(cut(x.tel, 50))}</tel>`, `<mail>${esc(cut(x.mail, 255))}</mail>`, el('datumVyst', dmy(today))])
  ], ` xmlns="${N}" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="${N} RLZEC-v2027.xsd"`));
}

const who601 = x => { const a = split(x.firmA), ymd = x.start.replace(/-/g, ''); return { a, ymd, code: x.zp + (/^\d\d$/.test(x.br || '') ? x.br : '00'), st: cut(a.st || a.m, 35), m: cut(a.m, 25), t: x.t1 && x.t1.trim().length > 2 ? cut(x.t1, 12) : '', tel: (x.tel || '').replace(/\s/g, ''), person: /^\d{9,10}$/.test(x.rc || '') }; };
export function xml601(x, today) {
  const q = who601(x), sent = today.replace(/-/g, '');
  return '<?xml version="1.0" encoding="UTF-8"?>\n' + pretty(el('davka601', [
    el('Identification', [el('PatternOfBatch', 'N'), el('TypeOfBatch', '601'), el('IDCode', x.ico), el('IDCodeReceiver', ZP[x.zp][0]), el('CodeOfHealthInsuranceCompanyWithBranch', q.code), el('DateOfSending', sent), el('SerialNumberOfBatch', x.seq || '1'), el('NumberOfRecords', '1')]),
    el('CorporateBody', [el('CodeOfPayerSec', x.zpn), el('CodeOfHealthInsuranceCompany', x.zp), el('CodeOfBranchOfHealthInsuranceCompany', q.code.slice(2)), el('MonthOfChange', x.start.slice(5, 7)), el('YearOfChange', x.start.slice(2, 4)), el('CorporateBodyFullName', cut(x.firm, 60)), el('CompanyIDCode', x.ico), el('LegalForm', x.lf || 'PO'),
      el('Address', [el('Town', q.m), el('StreetNumber', q.st), el('PostalCode', q.a.z)]), el('Telephone', q.tel), el('Email', cut(x.mail, 75)), '<BankAccount></BankAccount>', el('ResponsiblePerson', cut(x.by, 50)), el('IBAN', x.cib)]),
    el('PersonData', [el('SerialNumberOfLine', '1'), q.person ? el('IdentificationNumberOfInsured', x.rc) : el('NonSemanticIdentificationNumber', x.bic2), el('Title', q.t), el('Name', cut(x.fn, 24)), el('Surname', cut(x.ln, 36)), el('CodeOfChange', x.zc), el('ValidationOfChange', 'Z'), el('DateOfChange', q.ymd)])
  ]));
}
let L2; const latin2 = s => { L2 ||= new Map([...Array(256).keys()].map(i => [new TextDecoder('iso-8859-2').decode(Uint8Array.of(i)), i])); return Buffer.from([...s].map(c => L2.get(c) ?? L2.get(c.normalize('NFD')[0]) ?? 63)); };
export function txt601(x, today) {
  const q = who601(x), sent = today.replace(/-/g, ''), c = s => String(s ?? '').replace(/[|\r\n]/g, ' ');
  return latin2([
    ['N', '601', x.ico, ZP[x.zp][0], q.code, sent, x.seq || '1', '1', '1', '1'],
    [x.zpn, x.zp, q.code.slice(2), x.start.slice(5, 7), x.start.slice(2, 4), cut(x.firm, 60), x.ico, '', '', '', x.lf || 'PO', q.m, '', q.st, q.a.z, '', q.tel, '', cut(x.mail, 75), '', '', '', '', cut(x.by, 50), x.cib],
    ['1', q.person ? x.rc : '', q.t, cut(x.fn, 24), cut(x.ln, 36), x.zc, 'Z', q.ymd, q.person ? '' : x.bic2]
  ].map(r => r.map(c).join('|') + '|\r\n').join(''));
}
export const name601 = (x, today) => x.ico + today.replace(/-/g, '').slice(2);
export const spFormData = x => ({ ...x, rc: x.rc && parseRC(x.rc).ok ? parseRC(x.rc).fmt || x.rc : x.rc || '', typ: pv(x.typ), addr: x.cud && x.a ? [[x.a.s, [x.a.sup, x.a.o].filter(Boolean).join('/')].filter(Boolean).join(' '), [x.a.z, x.a.m].filter(Boolean).join(' '), x.a.c].filter(Boolean).join(', ') : '' });
