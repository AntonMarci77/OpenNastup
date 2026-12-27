import { randomBytes } from 'node:crypto';
import { guard, closed, over, send, files, token, seal, known, log, cfg, TO, URGENT, REPLY, FROM } from '../lib/common.js';
import { payrollMail, employeeMail } from '../lib/mail.js';
import { makeDoc, spForm, forms, PNG } from '../lib/pdf.js';
import { regData, daysTo, lackRlfo, lack601, rlfoXml, xml601, name601, spFormData } from '../lib/reg.js';
import { autoPrereg } from '../lib/prereg.js';
import { newForms, company, rlzData, rlzPdf, ezuPdf, lackRlz, filler, signed } from '../lib/novy.js';
import { docList } from '../public/shared/docs.js';
import { STEPS, FILES, clean, steps, visible, reqOf } from '../public/shared/schema.js';
import { num, vsOk, emailOk, ibanOk, parseRC, ageOn, selfSigned, isKon, norm } from '../public/shared/rules.js';

const D = /^\d{4}-\d\d-\d\d$/, S = (v, n = 160) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n) : '';
export function sanitize(x) { // len známe polia a povolené hodnoty
  const d = {}, c = x.company || {};
  d.company = { name: S(c.name), ico: S(c.ico, 12).replace(/\D/g, ''), addr: S(c.addr, 200), city: S(c.city), konFrom: D.test(c.konFrom) ? c.konFrom : '' };
  for (const s of STEPS) for (const f of s.f) {
    const v = x[f.k]; if (f.np || v === undefined || f.type === 'company' || f.type === 'kids') continue;
    if (f.type === 'check') { if (v === true) d[f.k] = true; } else if (f.type === 'yn') { if (v === 'y' || v === 'n') d[f.k] = v; } else if (f.o) { if (f.o.some(o => o[0] === v)) d[f.k] = v; }
    else if (f.type === 'date') { if (D.test(v)) d[f.k] = v; } else if (f.type === 'country') { if (/^[A-Z]{2}$/.test(v)) d[f.k] = v; } else d[f.k] = S(v);
  }
  if (/^\d{7}$/.test(x.isco)) { d.isco = x.isco; d.iscoName = S(x.iscoName, 200); if (x.iscoGuess === true) d.iscoGuess = true; }
  if (/^\d{6}$/.test(x.wpCode)) d.wpCode = x.wpCode;
  d.kids = (Array.isArray(x.kids) ? x.kids : []).slice(0, 12).map(k => ({ rel: k.rel === 'sp' ? 'sp' : 'ch', fn: S(k.fn, 60), ln: S(k.ln, 60), rc: S(k.rc, 12), dob: D.test(k.dob) ? k.dob : '', bonus: k.bonus === 'y' && k.rel !== 'sp' ? 'y' : 'n', stud: k.stud === 'y' ? 'y' : 'n' })).filter(k => k.fn || k.ln || k.rc);
  if (x._kon && typeof x._kon.found === 'boolean') d._kon = { found: x._kon.found };
  return d;
}
// Verejný formulár posiela kópiu na adresu, ktorú zadal vypĺňajúci. Odkaz v textovom poli je preto takmer vždy zneužitie na rozosielanie pošty.
const LINK = /(?:https?:|ftp:|www\.|\/\/|\b[a-z0-9-]+\.(?:com|net|org|info|top|xyz|online|site|shop|link|click|ru|cn)\b(?!\S*@))/i;
export const linked = d => [...Object.entries(d).filter(([k, v]) => typeof v === 'string' && !['mail', 'mail2', 'boss'].includes(k) && LINK.test(v)).map(([k]) => k), ...(LINK.test(d.company.name + ' ' + d.company.addr) ? ['company'] : []), ...(d.kids.some(k => LINK.test(k.fn + ' ' + k.ln)) ? ['kids'] : []), ...(/https?:|www\./i.test(d.boss || '') ? ['boss'] : [])];
// Dátum musí existovať a mať rozumný rok, rovnako ako to stráži formulár v prehliadači.
export const badDates = (d, y = new Date().getFullYear()) => STEPS.flatMap(s => s.f).filter(f => f.type === 'date' && d[f.k] && (new Date(d[f.k] + 'T00:00:00Z').toJSON()?.slice(0, 10) !== d[f.k] || +d[f.k].slice(0, 4) < 1900 || +d[f.k].slice(0, 4) > (f.k === 'start' ? y + 2 : y + 80) || (f.k === 'start' && +d[f.k].slice(0, 4) < y - 1))).map(f => f.k);
// Malý súbor vie po rozbalení zabrať stovky MB pamäte. Podpis z formulára má najviac pár tisíc bodov.
const PIC = b => b.length > 33 && b.readUInt32BE(0) === 0x89504e47 && b.readUInt32BE(16) * b.readUInt32BE(20) <= 6e6;
export function missing(d, brand) {
  const m = d.company.name ? [] : ['company'];
  for (const s of steps(d, brand)) for (const f of s.f) if (!f.np && reqOf(f, d, brand) && f.type !== 'company' && visible(f, d, brand) && !d[f.k]) m.push(f.k);
  for (const s of steps(d, brand)) for (const f of s.f) if (f.pat && d[f.k] && visible(f, d, brand) && !new RegExp(f.pat).test(d[f.k].replace(/\s/g, ''))) m.push(f.k);
  if (d.spVs && !vsOk(d.spVs)) m.push('spVs');
  if (d.mail && !emailOk(d.mail)) m.push('mail'); if (d.rc && !parseRC(d.rc).ok) m.push('rc');
  if (d.iban && !ibanOk(d.iban)) m.push('iban'); if (d.coIban && !ibanOk(d.coIban)) m.push('coIban');
  if (d.pensPct && !(num(d.pensPct) > 0 && num(d.pensPct) <= 100)) m.push('pensPct');
  return m;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (!guard(req, res) || closed(res)) return;
  try {
    const b = req.body || {}, brand = cfg.pick(b.brand), firm = cfg.firms[brand], lang = firm.langs.includes(b.lang) ? b.lang : 'sk';
    if (b.website || !(b.ms > 15000)) return res.status(400).json({ error: 'bot' });
    let d = sanitize(b.d || {}); if (firm.company) d.company = { ...firm.company }; const kid = d.kids; d = clean(d, brand); d.kids = d.hasKids === 'y' ? kid : [];
    const miss = missing(d, brand); if (miss.length) return res.status(422).json({ error: 'missing', fields: miss });
    const test = b.test === true; if (test && !cfg.trial(d.mail)) return res.status(403).json({ error: 'trial' });
    if (cfg.strict) {
      const links = [...linked(d), ...badDates(d)]; if (links.length) return res.status(422).json({ error: 'missing', fields: links });
      if (over('podania', cfg.perHour(), 36e5) || over('mail ' + d.mail.toLowerCase(), 4, 36e5)) return res.status(429).json({ error: 'limit' });
    }
    const sign = PNG(b.sign), docs = docList(d, brand), agreed = Array.isArray(b.agreed) ? b.agreed : [];
    if (!sign || sign.length > 400000 || (cfg.strict && !PIC(sign)) || docs.some(x => x.how === 'draw' && !agreed.includes(x.id))) return res.status(422).json({ error: 'missing', fields: ['sign'] });

    const tz = { timeZone: 'Europe/Bratislava' }, now = new Date(), today = new Intl.DateTimeFormat('sv-SE', tz).format(now), time = new Intl.DateTimeFormat('sk-SK', { ...tz, hour: '2-digit', minute: '2-digit' }).format(now);
    const ref = `${firm.ref}${today.replace(/-/g, '').slice(2)}-${randomBytes(3).toString('hex').toUpperCase()}`;
    const later = (Array.isArray(b.later) ? b.later : []).map(k => FILES.find(f => f.k === k)).filter(Boolean);
    Object.assign(d, { _today: today, _todaySk: today.split('-').reverse().join('.'), _later: later.map(f => f.l[0]), _age: ageOn(d.dob, d.start), _files: [...new Set((Array.isArray(b.kinds) ? b.kinds : []).map(String))] });
    const who = norm(`${d.ln} ${d.fn}`).replace(/ /g, '-') || 'zamestnanec';
    const ctx = { today, sign, rep: test ? {} : firm.secretRep(), test, stamp: `Podpísané elektronicky podpisom na obrazovke, ${d._todaySk} ${time}, podanie ${ref}, e-mail ${d.mail}` };
    const out = [];
    for (const x of docs) out.push({ ...x, half: isKon(d) && ['vf', 'pz'].includes(x.id) && !selfSigned(d), filename: `${who} - ${x.id}${x.how === 'cert' ? ' NA PODPIS' : ''}.pdf`, content: await makeDoc(x, d, brand, ctx) });
    const up = files(b.files, who + ' - '), att = out.map(o => ({ filename: o.filename, content: o.content }));

    // Podklady na registráciu: hotové súbory do prílohy, ak nič nechýba. Zvyšok mzdárka doplní na stránke /sp.
    const days = daysTo(d.start, today), reg = regData(d, brand, ref, today);
    if (test) reg.test = d.mail; // skúška: všetko len tomu, kto skúša
    // Prvý zamestnanec firmy: tlačivá na jej prihlásenie. Sú podpísané zástupcom, preto idú len mzdovému oddeleniu.
    let nz = null; if (reg.first) { reg.z = rlzData(d, await company(reg.ico)); const f = newForms(), w = filler(firm, test, REPLY(brand)); nz = { docs: [f.rlz && 'registračný list zamestnávateľa', f.ezu && 'dohoda o elektronických službách'].filter(Boolean), signed: signed(w), lack: f.rlz ? lackRlz(reg) : [] };
      if (f.rlz) att.push({ filename: `${who} - registracny list zamestnavatela.pdf`, content: await rlzPdf(reg, w, today) }); if (f.ezu) att.push({ filename: `${who} - dohoda EZU.pdf`, content: await ezuPdf(reg, w) }); }
    const full = { ...reg, by: firm.by, tel: firm.tel(), mail: REPLY(brand) };
    const regUrl = `${cfg.base(req)}/sp#${brand[0]}${seal({ ...reg, exp: Math.max(now.getTime(), Date.parse(d.start)) + 30 * 864e5 })}`;
    const rl = lackRlfo(full), z6 = lack601(full), xml = { rlfo: !rl.length, zp: !z6.length, lackR: rl, lackZ: z6, none: reg.zc === '0' };
    if (xml.rlfo) att.push({ filename: `rlzec ${who}.xml`, content: Buffer.from(rlfoXml(full, today)) });
    if (xml.zp) att.push({ filename: `${name601(full, today)}_601 ${who}.xml`, content: Buffer.from(xml601(full, today)) });
    if (reg.rc && forms.sp()) att.push({ filename: `${who} - SP predbezne prihlasenie.${forms.sp()}`, content: await spForm(spFormData(reg)) });
    const isKnown = known(brand, d.company.ico), auto = await autoPrereg(d, reg, { today, known: isKnown });
    const urgent = test ? [] : days <= 3 || auto.state === 'sent' ? URGENT(brand).filter(x => !TO(brand).includes(x)) : [];
    const pm = payrollMail(d, brand, { days, today, auto, regUrl, xml, ref, docs: out, files: up, nz, noRep: !test && docs.some(x => x.id === 'pmsp') && !ctx.rep.rc, more: Math.max(0, Math.min(60, +b.more || 0)), known: isKnown, test });
    // Pri skúške sa nahraté súbory len vypíšu v e-maile. Adresu nikto neoveril, preto by sa inak dalo poslať čokoľvek komukoľvek.
    await send({ from: FROM(brand), to: test ? [d.mail] : TO(brand), ...(urgent.length ? { cc: urgent } : {}), reply_to: d.mail, subject: (test ? '[SKÚŠKA] ' : '') + pm.subject, html: pm.html, attachments: [...att, ...(test ? [] : up).map(f => ({ filename: f.name, content: f.buf }))] });
    let copy = true; // podanie je už doručené; výpadok kópie nesmie vyvolať opakované odoslanie
    try {
      const em = employeeMail(d, brand, lang, { ref, docs: out, later: later.map(f => f.l[{ sk: 0, en: 1, ua: 2, hu: 3 }[lang]]) });
      await send({ from: FROM(brand), to: [d.mail], reply_to: REPLY(brand), subject: (test ? '[SKÚŠKA] ' : '') + em.subject, html: em.html, attachments: out.map(o => ({ filename: o.filename, content: o.content })) });
    } catch (e) { copy = false; log('copy', e, ref); }
    let total = 0;
    const dl = out.filter(o => (total += o.content.length) < 2.8e6).map(o => ({ id: o.id, title: o.title, how: o.how, filename: o.filename, data: o.content.toString('base64') }));
    res.status(200).json({ ok: true, ref, token: token({ ref, brand, who, subject: (test ? '[SKÚŠKA] ' : '') + pm.subject, ...(test ? { test: d.mail } : {}) }), copy, docs: dl });
  } catch (e) { log('submit', e); res.status(500).json({ error: 'server' }); }
}
