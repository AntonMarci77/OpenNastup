// Nový zamestnávateľ: registračný list zamestnávateľa (RLZ, vzor platný od 1. 1. 2021) a dohoda o používaní elektronických služieb SP (EZU).
// Vyplnené tlačivá s podpisom zástupcu idú LEN mzdovému oddeleniu. Kto vypĺňa formulár, ich nedostane, inak by si cudzí podpis vedel vypýtať ktokoľvek.
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { rgb } from 'pdf-lib';
import { open, read, safe } from './pdf.js';
import { picture } from './picture.js';
import { adr, split } from './reg.js';
import { get } from './rpo.js';
import { parseRC, isKon, pzLike } from '../public/shared/rules.js';
const has = f => existsSync(fileURLToPath(new URL('../templates/' + f, import.meta.url))), INK = rgb(.02, .1, .4);
export const newForms = () => ({ rlz: has('RLZ.pdf'), ezu: has('EZU.pdf') });
const cur = L => (L || []).filter(x => !x.validTo).at(-1), digits = s => String(s ?? '').replace(/\D/g, '');

// Kód právnej formy a hlavná činnosť firmy sú v Registri právnických osôb. Keď neodpovie, polia ostanú prázdne a doplní ich mzdárka.
export async function company(ico, ms = 9000) {
  let t; const late = new Promise((_, j) => { t = setTimeout(() => j(new Error('čas')), ms); });
  try {
    return await Promise.race([late, (async () => {
      const s = await get('search?' + new URLSearchParams({ identifier: ico })), r = (s.results || []).find(x => !x.termination && (x.identifiers || []).some(i => i.value === ico)); if (!r?.id) return {};
      const e = await get('entity/' + r.id); return { pf: digits(cur(e.legalForms)?.value?.code).slice(0, 3), nace: digits(e.statisticalCodes?.mainActivity?.code).slice(0, 5) };
    })()]);
  } catch { return {}; } finally { clearTimeout(t); }
}
// 1 konateľ s. r. o., 3 spoločník v. o. s., 4 predstavenstvo a. s. a j. s. a., 5 družstvo, 6 komplementár k. s., 8 združenie a pod., 10 iné
const POS = { 112: '1', 111: '3', 121: '4', 123: '4', 125: '4', 205: '5', 113: '6', 701: '8' };
export function rlzData(d, info = {}) {
  const pf = info.pf || (/s\.? ?r\.? ?o\.?\s*$/i.test(d.company.name) ? '112' : '');
  return {
    dic: digits(d.coDic), pf, nace: info.nace || '',
    vl: d.share === 'y' && d.cit === 'SK' && d.aC === 'SK' ? '2' : '', // súkromné tuzemské, len návrh
    gp: pzLike(d) && d.share !== 'y', // § 18 ods. 1 a § 4 ods. 4 zákona 461/2003: len pracovnoprávny vzťah a nie štatutár s účasťou aspoň 50 %
    pos: isKon(d) ? POS[pf] || (pf ? '10' : '1') : '', kon: { t1: d.t1, fn: d.fn, ln: d.ln, t2: d.t2, rc: d.rc && parseRC(d.rc).ok ? digits(d.rc) : '', a: adr(d.aS, d.aN, d.aM, d.aZ, d.aC), tel: d.tel, mail: d.mail, from: d.company.konFrom },
  };
}
// Čo ešte treba doplniť alebo potvrdiť (zobrazí sa mzdárke)
export const lackRlz = x => [!x.cib && 'IBAN firmy', !x.z.dic && 'DIČ, ak už je pridelené', !x.z.nace && 'SK NACE', !x.z.pf && 'kód právnej formy', !x.z.vl && 'druh vlastníctva', !x.z.kon.rc && 'rodné číslo konateľa', !x.z.kon.from && 'dátum vzniku funkcie konateľa', !split(x.firmA).z && 'úplná adresa firmy'].filter(Boolean);
const firmAdr = s => { const a = split(s), m = /^(.*?)\s+(\d[\w/]*)$/.exec(a.st); return m ? adr(m[1], m[2], a.m, a.z, 'SK') : adr(a.st, '', a.m, a.z, 'SK'); };
const pic = async (pdf, sign) => { const p = picture(sign); if (!p) return null; try { return await (p.png ? pdf.embedPng(p.b) : pdf.embedJpg(p.b)); } catch { return null; } };
const stampSign = (pg, im, [x, y, w, h]) => { const k = Math.min(w / im.width, h / im.height); pg.drawImage(im, { x: x + (w - im.width * k) / 2, y: y + (h - im.height * k) / 2, width: im.width * k, height: im.height * k }); };

// who = { name, tel, mail, sign }: kto tlačivo vypĺňa a podpisuje. Súradnice sú z formulára zverejneného Sociálnou poisťovňou.
export async function rlzPdf(x, who, today) {
  const { pdf, reg } = await open(read('templates/RLZ.pdf')), p = pdf.getPage(0), z = x.z, a = firmAdr(x.firmA), k = z.kon;
  const t = (s, x0, y0, x1, size = 10) => { s = safe(s); while (size > 5 && reg.widthOfTextAtSize(s, size) > x1 - x0 - 6) size -= .25; p.drawText(s, { x: x0 + 4, y: y0 + 4.5, size, font: reg, color: INK }); };
  const mid = (s, x0, y0, x1, size = 10) => { s = safe(s); p.drawText(s, { x: (x0 + x1 - reg.widthOfTextAtSize(s, size)) / 2, y: y0 + 4.5, size, font: reg, color: INK }); };
  const comb = (s, x0, y0, x1, n) => { const w = (x1 - x0) / n; [...String(s || '')].slice(0, n).forEach((c, i) => p.drawText(c, { x: x0 + w * i + (w - reg.widthOfTextAtSize(c, 10)) / 2, y: y0 + 4.5, size: 10, font: reg, color: INK })); };
  const X = (x0, y0) => p.drawText('X', { x: x0 + 1.9, y: y0 + 1.4, size: 10.5, font: reg, color: INK }), day = (s, x0, y0, x1) => s && comb(s.split('-').reverse().join(''), x0, y0, x1, 8);
  const fo = /^10\d$/.test(z.pf);
  X(253, 788); X(fo ? 462 : 430, 788);
  comb(digits(x.ico), 268, 745, 350, 8); t(z.dic, 356, 745, 461); comb(digits(x.vs), 467, 745, 572, 10); t(x.firm, 21, 725, 570);
  t(who.tel || k.tel || '', 23, 700, 224); t(who.mail || k.mail || '', 232, 701, 434); X(z.gp ? 504 : 544, 703);
  if (fo) { t(k.fn, 22, 664, 127); t(k.ln, 129, 664, 301); comb(k.rc.slice(0, 6), 467, 665, 526, 6); comb(k.rc.slice(6), 537, 665, 576, 4); }
  t(a.s || a.m, 22, 625, 237); mid(a.sup, 239, 625, 303); mid(a.o, 306, 625, 370); mid(z.nace, 373, 625, 463); t(a.m, 22, 601, 303); mid(a.z, 306, 601, 370); mid(z.pf, 475, 602, 518); mid(z.vl, 529, 602, 572); t(a.c, 23, 577, 370); day(x.start, 373, 577, 463);
  t(a.s || a.m, 22, 538, 233); mid(a.sup, 235, 538, 299); mid(a.o, 302, 538, 366); t(a.m, 22, 513, 299); mid(a.z, 302, 514, 366); t(a.c, 370, 513, 571);
  const ib = String(x.cib || '').replace(/\s/g, '').toUpperCase(); if (ib.length <= 24) [29, 76, 124, 171, 219, 266].forEach((q, i) => comb(ib.slice(i * 4, i * 4 + 4), q, 471, q + 42, 4)); else t(ib, 25, 471, 312, 9);
  if (!fo) {
    t([k.t1, k.fn].filter(Boolean).join(' '), 23, 325, 138); t([k.ln, k.t2].filter(Boolean).join(', '), 142, 325, 329); comb(k.rc.slice(0, 6), 332, 326, 391, 6); comb(k.rc.slice(6), 402, 326, 441, 4);
    t(k.a.s || k.a.m, 22, 301, 231); mid(k.a.sup, 234, 300, 298); mid(k.a.o, 301, 300, 365); mid(z.pos, 409, 299, 441); t(k.a.m, 22, 275, 298); mid(k.a.z, 301, 275, 366, 9.5); t(k.a.c, 22, 250, 72); day(k.from, 119, 250, 206); t(k.tel || '', 370, 275, 571); t(k.mail || '', 370, 251, 571);
  }
  day(today, 116, 92, 203); t(who.name, 22, 29, 204); t(who.tel || '', 207, 29, 388); t(who.mail || '', 391, 29, 572);
  const im = await pic(pdf, who.sign); if (im) stampSign(p, im, [214, 74, 100, 40]);
  pdf.setTitle('Registračný list zamestnávateľa'); return Buffer.from(await pdf.save());
}
export async function ezuPdf(x, who) {
  const { pdf, reg } = await open(read('templates/EZU.pdf')), P = pdf.getPages(), H = P[0].getHeight(), ink = { font: reg, color: INK };
  const t = (s, x0, bottom, x1, size = 10) => { s = safe(s); while (size > 5 && reg.widthOfTextAtSize(s, size) > x1 - x0) size -= .25; P[0].drawText(s, { x: x0, y: H - bottom + 4.5, size, ...ink }); };
  t('Ul. 29. augusta 8 a 10, 813 63 Bratislava', 242, 175.7, 520); t('30807484', 242, 192.5, 350);
  P[0].drawLine({ start: { x: 315, y: H - 318.2 }, end: { x: 466, y: H - 318.2 }, thickness: .8, color: INK });
  t(x.firm, 110, 348, 518, 11); t(who.name && who.firm ? `${who.firm}, na základe splnomocnenia` : who.firm || '', 246, 395.5, 519);
  t(who.name || '', 404, 427.6, 519); t(who.name ? 'splnomocnenec' : '', 404, 444.4, 519); t(who.op ? 'OP ' + who.op : '', 404, 461.2, 519);
  t(x.firmA, 244, 479.5, 520); t(x.ico, 244, 496.3, 520); t(x.z.dic || '', 244, 513.1, 520);
  const im = await pic(pdf, who.sign); if (im) stampSign(P[2], im, [358, H - 153, 110, 42]);
  pdf.setTitle('Dohoda o používaní elektronických služieb SP'); return Buffer.from(await pdf.save());
}
// Skúška ide na adresu, ktorú zadal ktokoľvek, preto v nej podpis ani osobné údaje zástupcu nie sú.
export function filler(firm, test, mail) { const r = test ? {} : firm.secretRep(); return { name: firm.rep || '', firm: firm.name, tel: firm.tel(), mail, op: r.op, sign: test ? '' : firm.sign?.() || '' }; }
export const signed = w => !!picture(w.sign);
