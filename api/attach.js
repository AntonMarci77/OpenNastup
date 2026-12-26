// Ďalšie prílohy k už odoslanému podaniu. Jedna požiadavka má na Verceli limit 4,5 MB, preto môžu prísť vo viacerých e-mailoch.
import { guard, closed, over, send, files, untoken, log, cfg, TO, FROM } from '../lib/common.js';
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (!guard(req, res, 40) || closed(res)) return;
  const p = untoken(req.body?.token); if (!p) return res.status(403).json({ error: 'token' });
  if (cfg.strict && over('ref' + p.ref, 12, 36e5)) return res.status(429).json({ error: 'limit' }); // jedno podanie nezahltí schránku
  try {
    const f = files(req.body.files, p.who + ' - '); if (!f.length) return res.status(400).json({ error: 'files' });
    if (p.test) return res.json({ ok: true }); // skúška: súbory sa neposielajú, adresu nikto neoveril
    await send({ from: FROM(p.brand), to: TO(p.brand), subject: `${p.subject} - ďalšie prílohy`, html: `<p style="font-family:Arial,sans-serif">Ďalšie prílohy k podaniu ${p.ref}: ${f.length}</p>`, attachments: f.map(x => ({ filename: x.name, content: x.buf })) });
    res.json({ ok: true });
  } catch (e) { log('attach', e); res.status(500).json({ error: 'server' }); }
}
