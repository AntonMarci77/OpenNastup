import { createHmac, createHash, createCipheriv, createDecipheriv, randomBytes, timingSafeEqual } from 'node:crypto';
import cfg from '../config/firms.js';
import { setFirms } from '../public/shared/firms.js';
import { deliver } from './mailer.js';
setFirms(cfg.firms);
const F = b => cfg.firms[b];
// Adresy a prepínače sú len v nastavení (config/firms.js). Bez nich sa nič neodošle, predvolená adresa tu zámerne nie je.
export const TO = b => F(b).to(), REPLY = b => F(b).reply(), FROM = b => F(b).from();
// Kto dostane aj kópiu, keď sa nastupuje do troch dní, napr. mzdárka cez víkend.
export const URGENT = b => F(b).urgent();
// Predbežné prihlásenie ide do Sociálnej poisťovne len z ostrej verzie, inak ho dostane mzdové oddelenie s označením TEST.
export const LIVE = () => cfg.live(), SP = () => cfg.spTo();
// Voliteľný zoznam IČO klientov. Slúži len na upozornenie v e-maile a na brzdu automatického prihlásenia, do prehliadača nikdy nejde.
export const known = (b, ico) => { const L = F(b).clients(); return L.length ? L.includes(String(ico)) : null; };
export const send = m => { if (!m.to?.length) throw new Error('Nie je nastavený príjemca'); return deliver(m, cfg.mail()); };
// Chyba do záznamu servera. Verejná verzia z nej vyhodí adresy a čísla, aby sa v záznamoch neobjavili údaje zamestnanca.
export const log = (where, e, ref = '') => console.error(...[where, ref, cfg.strict ? String(e?.message || e).replace(/[^\s<>"']+@[^\s<>"']+/g, '<e-mail>').replace(/\d{4,}/g, '<číslo>').slice(0, 200) : e.message].filter(Boolean));
// Nastavenie, bez ktorého formulár nesmie nič prijať ani odoslať
export const closed = res => { if (!cfg.problems().some(p => p.lvl === 'stop')) return false; res.status(503).json({ error: 'setup' }); return true; };
const mac = s => createHmac('sha256', cfg.secret()).update(s).digest('hex').slice(0, 40);
// Token na doposlanie príloh platí 1 hodinu a len pre jedno podanie, aby cez /api/attach nemohol posielať poštu nikto iný.
export const token = p => { const s = Buffer.from(JSON.stringify({ ...p, exp: Date.now() + 36e5 })).toString('base64url'); return s + '.' + mac(s); };
export function untoken(t) {
  const [s, m] = String(t || '').split('.'); if (!s || !m) return null; const e = mac(s);
  if (m.length !== e.length || !timingSafeEqual(Buffer.from(m), Buffer.from(e))) return null;
  const p = JSON.parse(Buffer.from(s, 'base64url')); return p.exp > Date.now() ? p : null;
}
// Odkaz pre mzdárku nesie údaje zašifrované za znakom #, takže sa nedostanú do záznamov servera ani sa nikde neukladajú.
const aes = () => createHash('sha256').update('sp:' + cfg.secret()).digest();
export const seal = p => { const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', aes(), iv), e = Buffer.concat([c.update(JSON.stringify(p), 'utf8'), c.final()]); return Buffer.concat([iv, c.getAuthTag(), e]).toString('base64url'); };
export function unseal(t) { try { const b = Buffer.from(String(t || ''), 'base64url'), c = createDecipheriv('aes-256-gcm', aes(), b.subarray(0, 12), { authTagLength: 16 }); c.setAuthTag(b.subarray(12, 28)); const p = JSON.parse(Buffer.concat([c.update(b.subarray(28)), c.final()])); return p.exp > Date.now() ? p : null; } catch { return null; } }
const OKT = { pdf: [0x25, 0x50, 0x44, 0x46], jpg: [0xff, 0xd8, 0xff], png: [0x89, 0x50, 0x4e, 0x47] };
export function files(L, prefix) { // iba PDF, JPG a PNG podľa obsahu, nie podľa prípony
  return (Array.isArray(L) ? L : []).slice(0, 30).map((f, i) => {
    const buf = Buffer.from(String(f.data || ''), 'base64'), ext = Object.keys(OKT).find(k => OKT[k].every((b, j) => buf[j] === b)); if (!ext) return null;
    return { name: `${prefix}${String(f.label || 'priloha').normalize('NFC').replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 60) || 'priloha'} ${+f.n || i + 1}.${ext}`, buf };
  }).filter(Boolean);
}
const hits = new Map();
export function guard(req, res, max = 20) { // jednoduchá brzda na inštanciu, bez ukladania
  const o = req.headers.origin, host = req.headers.host; let bad = false; try { bad = o && new URL(o).host !== host; } catch { bad = true; }
  if (bad) { res.status(403).json({ error: 'origin' }); return false; }
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0] + (req.url || '').split('?')[0];
  if (over(ip, max)) { res.status(429).json({ error: 'limit' }); return false; }
  res.setHeader('Cache-Control', 'no-store'); return true;
}
// Koľkokrát sa niečo za 10 minút zopakovalo; true = už je to nad limit
export function over(key, max, ms = 6e5) { const now = Date.now(), h = (hits.get(key) || []).filter(t => now - t < ms); h.push(now); if (hits.size > 5000) hits.clear(); hits.set(key, h); return h.length > max; }
export { cfg };
