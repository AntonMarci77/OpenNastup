// Register právnických osôb (ŠÚ SR), verejné API bez kľúča.
import { norm } from '../public/shared/rules.js';
const RPO = 'https://api.statistics.sk/rpo/v1/';
const cur = L => (L || []).filter(x => !x.validTo).at(-1) || (L || []).at(-1);
const addr = a => { if (!a) return ''; const n = [a.regNumber || '', a.buildingNumber || ''].filter(Boolean).join('/'), z = (a.postalCodes || [])[0] || ''; return `${[a.street || a.municipality?.value, n].filter(Boolean).join(' ')}, ${z.replace(/^(\d{3})(\d{2})$/, '$1 $2')} ${a.municipality?.value || ''}`.replace(/\s+/g, ' ').trim(); };
export const pick = r => { const a = cur(r.addresses), c = a?.municipality?.code || ''; return { id: r.id, name: cur(r.fullNames)?.value || '', ico: cur(r.identifiers)?.value || '', addr: addr(a), city: a?.municipality?.value || '', code: /\d{6}$/.test(c) ? c.slice(-6) : '' }; };
export const who = L => [...new Map((L || []).filter(x => !x.validTo && x.personName).map(x => { const n = [x.personName.givenNames?.join(' '), x.personName.familyNames?.join(' ')].filter(Boolean).join(' ') || x.personName.formatedName; return [n, { n, from: x.validFrom }]; })).values()];
// Register pri rýchlom písaní odpovedá 429, preto krátka pamäť na inštancii a opakovanie s odstupom.
const mem = new Map();
export async function get(u) {
  if (mem.has(u)) return mem.get(u);
  for (let i = 0; ; i++) {
    const r = await fetch(RPO + u, { signal: AbortSignal.timeout(12000) }).catch(e => ({ status: 429, e }));
    if (r.ok) { const j = await r.json(); if (mem.size > 300) mem.clear(); mem.set(u, j); return j; }
    if ((r.status !== 429 && r.status < 500) || i > 2) throw r.e || new Error('RPO ' + r.status);
    await new Promise(f => setTimeout(f, 900 * (i + 1)));
  }
}

// Existuje firma s týmto IČO a názvom? Bez toho automaticky nič neprihlasujeme.
export async function verify(ico, name, ms = 15000) {
  if (!/^\d{8}$/.test(ico || '')) return 'firma nemá platné IČO';
  let t; const late = new Promise((_, j) => { t = setTimeout(() => j(new Error('RPO čas')), ms); });
  try {
    const j = await Promise.race([get('search?' + new URLSearchParams({ identifier: ico })), late]);
    const hit = (j.results || []).filter(r => !r.termination).map(pick).find(r => r.ico === ico);
    return !hit ? 'firmu sme v registri nenašli' : norm(hit.name) !== norm(name) ? `názov firmy nesedí s registrom (${hit.name})` : '';
  } catch { return 'register firiem práve neodpovedal'; } finally { clearTimeout(t); }
}
