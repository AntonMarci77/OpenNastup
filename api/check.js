// Stránka /kontrola: po zadaní hesla ukáže, čo v nastavení chýba, a pošle skúšobný e-mail mzdovému oddeleniu. Tajné hodnoty nikdy nevypisuje.
import { createHash, timingSafeEqual } from 'node:crypto';
import { guard, over, send, log, cfg, TO, FROM, REPLY } from '../lib/common.js';
import { get } from '../lib/rpo.js';
import { password, summary } from '../config/firms.js';
const h = s => createHash('sha256').update(String(s)).digest();
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (!guard(req, res, 20)) return;
  const b = req.body || {}, pw = password();
  if (pw.length < 12) return res.status(503).json({ error: 'password' });
  if (over('kontrola', 60) || !timingSafeEqual(h(b.password || ''), h(pw))) return res.status(403).json({ error: 'denied' });
  const problems = cfg.problems();
  if (b.go !== 'mail') { let register = true; try { await Promise.race([get('search?identifier=00151742'), new Promise((_, no) => setTimeout(no, 6000))]); } catch { register = false; } return res.json({ problems, summary: summary(), register, node: process.versions.node }); }
  if (problems.some(p => p.lvl === 'stop')) return res.status(503).json({ error: 'setup' });
  try {
    await send({ from: FROM('firma'), to: TO('firma'), reply_to: REPLY('firma'), subject: 'Skúšobný e-mail z nástupného dotazníka', html: '<p style="font-family:Arial,sans-serif">Dobrý deň,</p><p style="font-family:Arial,sans-serif">odosielanie pošty funguje. Na túto adresu budú chodiť vyplnené nástupné dotazníky.</p>', attachments: [] });
    res.json({ ok: true, count: TO('firma').length });
  } catch (e) { log('kontrola', e); res.status(502).json({ error: 'mail', why: String(e.message).replace(/[^\s<>]+@[^\s<>]+/g, '<e-mail>').slice(0, 200) }); }
}
