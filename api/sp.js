// Stránka /sp: mzdárka doplní chýbajúce údaje, stiahne XML pre SP a ZP alebo jedným potvrdením odošle predbežné prihlásenie.
import { guard, closed, unseal, log, REPLY, LIVE, cfg } from '../lib/common.js';
import { sendPrereg, spPdf, spName, spType } from '../lib/prereg.js';
import { forms } from '../lib/pdf.js';
import { TYPES, lackRlfo, lack601, rlfoXml, xml601, txt601, name601 } from '../lib/reg.js';
import { newForms, rlzPdf, ezuPdf, filler } from '../lib/novy.js';
import { vsOk } from '../public/shared/rules.js';
const day = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Bratislava' }).format(new Date());
const D = v => String(v || '').replace(/[\s/]/g, ''), T = (v, n) => String(v || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
function merge(x, b) { // len polia, ktoré mzdárka smie doplniť alebo opraviť
  const iso = /^\d{4}-\d\d-\d\d$/.test(b.start) && !isNaN(Date.parse(b.start)) ? b.start : '';
  return { ...x, vs: D(b.vs), zpn: D(b.zpn), cib: D(b.cib).toUpperCase(), tel: T(b.tel, 20), mail: REPLY(x.brand), by: T(b.by, 50), rc: D(b.rc), bic2: D(b.bic2), typ: TYPES[b.typ] ? b.typ : '', start: iso, wp: D(b.wp), isco: D(b.isco), hrs: /^\d{1,2}([.,]\d{1,2})?$/.test(T(b.hrs, 6)) ? parseFloat(T(b.hrs, 6).replace(',', '.')).toFixed(2) : '', zp: D(b.zp), zc: T(b.zc, 2), br: D(b.br), seq: /^\d{1,6}$/.test(b.seq) ? String(+b.seq) : '1', cud: b.cud === true, tr: b.tr === true, lf: b.lf === 'FO' ? 'FO' : 'PO', ...(x.z ? { z: { ...x.z, dic: D(b.dic).slice(0, 10), nace: D(b.nace).replace(/\D/g, '').slice(0, 5), pf: D(b.pf).slice(0, 3), vl: D(b.vl).slice(0, 1) } } : {}) };
}
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (!guard(req, res, 60) || closed(res)) return;
  const b = req.body || {}, p = unseal(b.t); if (!p) return res.status(403).json({ error: 'token' });
  try {
    const { exp, ...x } = p, today = day(), live = LIVE() && !x.test;
    if (!b.go) return res.json({ ...x, today, live, ...(forms.sp() ? {} : { noForm: true }), ...(p.z ? { nf: newForms() } : {}) });
    const y = merge(x, b), file = (name, data, type) => res.json({ name, type, data: Buffer.from(data).toString('base64') });
    if (b.go === 'rlz' || b.go === 'ezu') { if (!y.z || !newForms()[b.go]) return res.status(400).json({ error: 'form' }); const w = filler(cfg.firms[x.brand], !!x.test, REPLY(x.brand)); return b.go === 'rlz' ? file(`registracny list zamestnavatela ${x.ico}.pdf`, await rlzPdf(y, w, today), 'application/pdf') : file(`dohoda EZU ${x.ico}.pdf`, await ezuPdf(y, w), 'application/pdf'); }
    if (b.go === 'rlfo') { const m = lackRlfo(y); return m.length ? res.status(422).json({ miss: m }) : file(`rlzec ${x.ico} ${y.start}.xml`, rlfoXml(y, today), 'application/xml'); }
    if (b.go === 'xml601' || b.go === 'txt601') { const m = lack601(y); if (m.length) return res.status(422).json({ miss: m }); return b.go === 'xml601' ? file(`${name601(y, today)}_601.xml`, xml601(y, today), 'application/xml') : file(`${name601(y, today)}.601`, txt601(y, today), 'application/octet-stream'); }
    if (!forms.sp()) return res.status(400).json({ error: 'form' });
    const m = [!/^\d{9,10}$/.test(y.rc) && 'rc', y.vs && !vsOk(y.vs) && 'vs', !y.typ && 'typ', !y.start && 'start', y.by.length < 3 && 'by'].filter(Boolean);
    if (m.length) return res.status(422).json({ miss: m });
    if (b.go === 'preview') return file(spName(y), await spPdf(y, today), spType());
    if (b.go !== 'send') return res.status(400).json({ error: 'go' });
    await sendPrereg(y, today, false);
    res.json({ ok: true, live, at: new Intl.DateTimeFormat('sk-SK', { timeZone: 'Europe/Bratislava', dateStyle: 'medium', timeStyle: 'short' }).format(new Date()) });
  } catch (e) { log('sp', e); res.status(500).json({ error: 'server' }); }
}
