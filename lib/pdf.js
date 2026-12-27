// PDF z blokov (docs.js) a vyplnenie úradného vzoru VYH36v27. Nič sa neukladá na disk.
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PDFDocument, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { build } from '../public/shared/docs.js';
import { BRANDS } from '../public/shared/firms.js';
import { fillDocx } from './docx.js';
import { parseRC, skDate, bonusKids, kids, canMom } from '../public/shared/rules.js';

const at = p => fileURLToPath(new URL('../' + p, import.meta.url));
const file = {}; export const read = p => file[p] || (file[p] = readFileSync(at(p)));
const INK = rgb(.09, .13, .12), MUTE = rgb(.36, .4, .39), LINE = rgb(.82, .85, .84);
const PNG = s => /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(s || '') ? Buffer.from(s.split(',')[1], 'base64') : null;

export async function open(bytes) {
  const pdf = bytes ? await PDFDocument.load(bytes) : await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const reg = await pdf.embedFont(read('fonts/FiraSans-Regular.ttf'), { subset: true }), bold = await pdf.embedFont(read('fonts/FiraSans-SemiBold.ttf'), { subset: true });
  return { pdf, reg, bold };
}
export const safe = s => String(s ?? '').replace(/[\u200b-\u200f\ufeff]/g, '').replace(/[\t\r]/g, ' ');
function wrap(text, font, size, w) {
  const out = [];
  for (const para of safe(text).split('\n')) {
    let line = '';
    for (let word of para.split(' ')) {
      while (font.widthOfTextAtSize(word, size) > w) { let i = word.length; while (i > 1 && font.widthOfTextAtSize(word.slice(0, i), size) > w) i--; if (line) { out.push(line); line = ''; } out.push(word.slice(0, i)); word = word.slice(i); }
      const t = line ? line + ' ' + word : word;
      if (font.widthOfTextAtSize(t, size) > w) { out.push(line); line = word; } else line = t;
    }
    out.push(line);
  }
  return out;
}

export async function renderBlocks(blocks, { brand, title, sign, stamp }) {
  const { pdf, reg, bold } = await open(); const A = [595.28, 841.89], M = 56, W = A[0] - 2 * M, col = rgb(...BRANDS[brand].pdfColor);
  pdf.setTitle(title); pdf.setLanguage('sk'); pdf.setProducer('Onboarding ' + BRANDS[brand].short);
  let pg, y; const np = () => { pg = pdf.addPage(A); y = A[1] - M; }; np();
  const need = h => { if (y - h < 62) np(); };
  const img = sign ? await pdf.embedPng(sign) : null; let signed = false;
  const para = (t, { f = reg, s = 10, c = INK, x = M, w = W, lh = 1.42, center } = {}) => { for (const l of wrap(t, f, s, w)) { need(s * lh); y -= s * lh; pg.drawText(l, { x: center ? M + (W - f.widthOfTextAtSize(l, s)) / 2 : x, y, size: s, font: f, color: c }); } };
  blocks.forEach((b, i) => {
    if (b.h1) { need(60); para(b.h1, { f: bold, s: 17, c: col, center: true }); y -= 4; }
    if (b.c) { para(b.c, { s: 10, c: MUTE, center: true }); y -= 6; }
    if (b.h2) { const nx = blocks[i + 1] || {}; need(nx.sig ? 110 : 52); y -= 8; para(b.h2, { f: bold, s: 11, c: col }); y -= 3; }
    if (b.p) { para(b.p); y -= 5; }
    if (b.note) { para(b.note, { s: 9, c: MUTE }); y -= 4; }
    if (b.kv) for (const [k, v] of b.kv) {
      const kw = 168, kl = wrap(k, reg, 9, kw - 10), vl = wrap(v, reg, 10, W - kw), h = Math.max(kl.length * 12, vl.length * 13.5) + 4;
      need(h); kl.forEach((l, j) => pg.drawText(l, { x: M, y: y - 11 - j * 12, size: 9, font: reg, color: MUTE })); vl.forEach((l, j) => pg.drawText(l, { x: M + kw, y: y - 11 - j * 13.5, size: 10, font: reg, color: INK }));
      y -= h; pg.drawLine({ start: { x: M, y: y - 1 }, end: { x: M + W, y: y - 1 }, thickness: .5, color: LINE });
    }
    if (b.kv) y -= 6;
    if (b.li) { b.li.forEach((t, j) => { const m = b.num ? `${j + 1}.` : '-'; const ls = wrap(t, reg, 10, W - 20); need(Math.min(ls.length, 2) * 14.2); ls.forEach((l, q) => { need(14.2); y -= 14.2; if (!q) pg.drawText(m, { x: M, y, size: 10, font: reg, color: INK }); pg.drawText(l, { x: M + 20, y, size: 10, font: reg, color: INK }); }); y -= 3; }); y -= 3; }
    if (b.sig) {
      const cw = 215, sh = 80 + 12 * Math.max(2, ...b.sig.map(s => wrap(s.who, reg, 9, cw).length)); need(sh); const top = y;
      b.sig.forEach((s, j) => {
        const x = b.sig.length > 1 ? M + j * (W - cw) : M + W - cw;
        if (s.by === 'emp' && img) { const k = Math.min((cw - 20) / img.width, 48 / img.height); pg.drawImage(img, { x: x + (cw - img.width * k) / 2, y: top - 58, width: img.width * k, height: img.height * k }); signed = true; }
        pg.drawLine({ start: { x, y: top - 62 }, end: { x: x + cw, y: top - 62 }, thickness: .7, color: INK });
        wrap(s.who, reg, 9, cw).forEach((l, q) => pg.drawText(l, { x: x + (cw - reg.widthOfTextAtSize(l, 9)) / 2, y: top - 75 - q * 12, size: 9, font: reg, color: MUTE }));
      });
      y = top - sh;
    }
  });
  const pages = pdf.getPages();
  pages.forEach((p, i) => { p.drawText(safe(signed && stamp ? stamp : ''), { x: M, y: 34, size: 7.5, font: reg, color: MUTE }); const t = `${i + 1} / ${pages.length}`; p.drawText(t, { x: A[0] - M - reg.widthOfTextAtSize(t, 7.5), y: 34, size: 7.5, font: reg, color: MUTE }); });
  return Buffer.from(await pdf.save());
}

// Úradný vzor VYH36v27: súradnice zmerané na tlačive zverejnenom FR SR 21. 12. 2026
export async function vyhlasenie(d, { sign, today, stamp }) {
  const { pdf, reg } = await open(read('templates/VYH36v27.pdf')); const [p, p2] = pdf.getPages(), H = p.getHeight();
  const t = (s, x, top, w, size = 9.5, pg = p) => { s = safe(s); while (size > 6 && reg.widthOfTextAtSize(s, size) > w) size -= .25; pg.drawText(s, { x, y: H - top, size, font: reg, color: rgb(.02, .1, .4) }); };
  const X = top => p.drawText('X', { x: 510.2, y: H - top, size: 11, font: reg, color: rgb(.02, .1, .4) });
  const MAR = { s: 'slobodný/á', m: 'ženatý/vydatá', r: 'rozvedený/á', v: 'vdovec/vdova' }, idn = (rc, dob) => rc ? parseRC(rc).fmt || rc : skDate(dob);
  t(d.ln, 82, 212, 172); t(d.fn, 265, 212, 102); t(idn(d.rc, d.dob), 378, 216, 155);
  t(d.t1 || '', 160, 228.4, 55, 9); t(d.t2 || '', 309, 228.4, 60, 9); t(MAR[d.mar] || '', 438, 228.4, 98, 9);
  t(d.aS || '', 108, 252.4, 158, 9); t(d.aN || '', 374, 252.4, 62, 9); t(d.aZ || '', 465, 252.4, 70, 9);
  t(d.aM || '', 108, 264.4, 158, 9); t(d.aC === 'SK' || !d.aC ? 'Slovenská republika' : d.aC, 294, 264.4, 240, 9);
  t(`${d.company.name}, ${d.company.addr || ''}`, 82, 287.5, 452);
  X(348);
  const grid = (list, tops) => list.forEach((k, i) => { const r = i % 2 ? 1 : 0, q = Math.floor(i / 2); if (tops[q]) { t(`${k.fn} ${k.ln}`, r ? 312 : 80, tops[q], r ? 150 : 158, 9); t(idn(k.rc, k.dob), r ? 470 : 244, tops[q], 62, 8.5); } });
  if (d.mom === 'y' && canMom(d)) { X(460.5); grid(kids(d).filter(k => k.rel !== 'sp').slice(0, 4), [518.8, 530.6]); }
  const bk = bonusKids(d);
  if (bk.length) { X(590.5); grid(bk.slice(0, 4), [650.8, 662.8]); }
  t(skDate(today), 104, 781, 140); 
  const img = sign && await pdf.embedPng(sign);
  const put = (pg, x, y, w, h) => { const k = Math.min(w / img.width, h / img.height); pg.drawImage(img, { x: x + (w - img.width * k) / 2, y, width: img.width * k, height: img.height * k }); };
  if (img) put(p, 360, H - 782, 140, 40);
  if (bk.length > 4) { // ďalšie deti patria do časti VI. s vlastným dátumom a podpisom (poznámka 5 tlačiva)
    t('Ďalšie deti na daňový bonus (§ 33): ' + bk.slice(4).map(k => `${k.fn} ${k.ln} ${idn(k.rc, k.dob)}`).join('; '), 82, 362, 450, 9, p2); t('Dňa ' + skDate(today), 82, 462, 120, 9, p2); if (img) put(p2, 360, H - 466, 130, 34);
  }
  if (stamp && img) p.drawText(safe(stamp), { x: 71, y: 22, size: 7, font: reg, color: MUTE });
  pdf.setTitle('Vyhlásenie VYH36v27'); return Buffer.from(await pdf.save());
}

// Tlačivo SP č. 45 „Prihlásenie a odhlásenie zamestnanca e-mailom alebo faxom“ (socpoist.sk/formulare)
// Úradné tlačivo je DOCX (templates/SP45.docx). Ak je v priečinku jeho PDF podoba SP45.pdf, vypĺňa sa tá.
export const forms = { vyh: () => existsSync(at('templates/VYH36v27.pdf')), sp: () => existsSync(at('templates/SP45.pdf')) ? 'pdf' : existsSync(at('templates/SP45.docx')) ? 'docx' : '' };
export async function spForm(x) {
  if (forms.sp() !== 'pdf') return fillDocx(read('templates/SP45.docx'), x, skDate);
  const { pdf, reg } = await open(read('templates/SP45.pdf')), p = pdf.getPage(0), c = rgb(.02, .1, .4);
  const t = (s, X, y, w, size = 9.5) => { s = safe(s); while (size > 5.5 && reg.widthOfTextAtSize(s, size) > w) size -= .25; p.drawText(s, { x: X, y, size, font: reg, color: c }); };
  t('X', 50.5, 760, 12, 11); t('X', 108.5, 671.5, 12, 11);
  t(x.firm, 134, 641, 410); t(x.firmA, 134, 628.2, 410); t(x.vs || '', 134, 615.5, 200); t(x.ico, 134, 604, 200);
  const y = 319.4; t('1', 50, y, 20); t(x.ln, 78, y, 71); t(x.fn, 154.5, y, 57); t(x.rc, 254.5, y, 62); t(x.addr || '', 321.5, y, 150); t('X', { PVP: 483.5, PVN: 510.5, D: 537 }[x.typ], y, 12, 10);
  t(skDate(x.start), 168, 138, 150); t(x.by || '', 126, 125, 380); t(x.sent ? skDate(x.sent) : '', 170, 99.3, 80);
  pdf.setTitle('Prihlásenie zamestnanca e-mailom'); return Buffer.from(await pdf.save());
}

export async function makeDoc(doc, d, brand, ctx) {
  const sign = doc.how === 'draw' ? ctx.sign : null;
  if (doc.id === 'vyhlasenie') return vyhlasenie(d, { sign, today: ctx.today, stamp: ctx.stamp });
  return renderBlocks(build(doc.id, d, brand, ctx), { brand, title: doc.title, sign, stamp: ctx.stamp });
}
export { PNG };
