// Vyhľadanie firmy v Registri právnických osôb (ŠÚ SR). Hľadá medzi všetkými firmami na Slovensku,
// preto výsledok nič nehovorí o tom, kto je klientom.
import { guard, closed, log, cfg } from '../lib/common.js';
import { get, pick, who } from '../lib/rpo.js';
export default async function handler(req, res) {
  if (!guard(req, res, 150) || closed(res)) return;
  if (cfg.fixed?.()) return res.status(404).json({ error: 'off' }); // jeden zamestnávateľ: vyhľadávanie je vypnuté
  try {
    const { q, id } = req.query;
    if (id) { if (!/^\d+$/.test(id)) return res.status(400).json({ error: 'id' }); const e = await get('entity/' + id); return res.json({ ...pick(e), kon: who(e.statutoryBodies), own: who(e.stakeholders), ownAll: (e.stakeholders || []).filter(x => !x.validTo).length }); }
    const s = String(q || '').trim().slice(0, 80), ico = s.replace(/\s/g, '');
    if (s.length < 3) return res.json([]);
    const j = await get('search?' + new URLSearchParams(/^\d{6,8}$/.test(ico) ? { identifier: ico.padStart(8, '0') } : { fullName: s, onlyActive: 'true' }));
    res.json((j.results || []).filter(r => !r.termination).map(pick).slice(0, 12));
  } catch (e) { log('company', e); res.status(502).json({ error: 'register' }); }
}
