// OpenNástup na vlastnom serveri alebo v počítači: node --env-file=.env bin/start.js   (Vercel tento súbor nepoužíva)
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { readFileSync } from 'node:fs'; import { extname, join, normalize, sep } from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url)), pub = join(root, 'public'), MAX = 4.5e6, proxy = /^(ano|áno|1|true)$/i.test(process.env.PROXY || '');
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
const V = JSON.parse(readFileSync(join(root, 'vercel.json'))), HEAD = V.headers?.[0]?.headers || [], API = { submit: 1, attach: 1, company: 1, sp: 1, firm: 1, check: 1 };
const REWRITE = Object.fromEntries((V.rewrites || []).map(r => [r.source, r.destination]));
async function handle(q, r) {
  for (const h of HEAD) r.setHeader(h.key, h.value);
  r.status = c => { r.statusCode = c; return r; }; r.json = o => { r.setHeader('Content-Type', 'application/json; charset=utf-8'); r.end(JSON.stringify(o)); return r; };
  let u; try { u = new URL(REWRITE[(q.url || '').split('?')[0]] || q.url, 'http://x'); } catch { return r.status(400).end(); }
  // Adresa návštevníka: bez proxy tá zo spojenia, za proxy posledná, ktorú doplnila proxy. Hlavičku od návštevníka neberieme.
  const chain = String(q.headers['x-forwarded-for'] || '').split(',').map(s => s.trim()).filter(Boolean); q.headers['x-forwarded-for'] = (proxy && chain.at(-1)) || q.socket.remoteAddress || '';
  const m = /^\/api\/([a-z]+)$/.exec(u.pathname);
  if (m) {
    if (!Object.hasOwn(API, m[1])) return r.status(404).json({ error: 'path' });
    const ch = []; let n = 0; for await (const c of q) { if ((n += c.length) > MAX) { r.setHeader('Connection', 'close'); return r.status(413).json({ error: 'size' }); } ch.push(c); }
    try { q.body = n ? JSON.parse(Buffer.concat(ch)) : {}; } catch { return r.status(400).json({ error: 'json' }); }
    q.query = Object.fromEntries(u.searchParams);
    return (await import(pathToFileURL(join(root, 'api', m[1] + '.js')))).default(q, r);
  }
  if (q.method !== 'GET' && q.method !== 'HEAD') return r.status(405).end();
  let p; try { p = decodeURIComponent(u.pathname); } catch { return r.status(400).end(); }
  if (p === '/') p = '/index.html'; else if (!extname(p)) p += '.html';
  const f = normalize(join(pub, p)); if (!f.startsWith(pub + sep) || p.includes('\0') || /[\\/]\./.test(p)) return r.status(404).end();
  try { const b = await readFile(f); r.setHeader('Content-Type', T[extname(f)] || 'application/octet-stream'); r.setHeader('Cache-Control', /\/(assets|data)\//.test(p) ? 'public, max-age=86400' : 'no-cache'); r.end(q.method === 'HEAD' ? undefined : b); } catch { r.status(404).end('404'); }
}
export function start(port = +process.env.PORT || 4173, host = process.env.HOST || undefined) {
  const s = http.createServer((q, r) => handle(q, r).catch(e => { console.error('server', e.name); if (!r.headersSent) r.status(500).json({ error: 'server' }); else r.destroy(); }));
  s.requestTimeout = 120000; s.headersTimeout = 20000; return new Promise((ok, no) => { s.once('error', no); s.listen(port, host, () => ok(s)); });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { default: cfg } = await import('../config/firms.js'), P = cfg.problems();
  // Bez vlastného tajného kľúča sa program nespustí vôbec, ostatné chyby ukáže stránka /kontrola a formulár dovtedy nič neprijme.
  if (P.some(p => p.k === 'APP_SECRET')) { console.error('Program sa nespustil. APP_SECRET ' + P.find(p => p.k === 'APP_SECRET').t); process.exit(1); }
  const s = await start().catch(e => { console.error(e.code === 'EADDRINUSE' ? 'Program sa nespustil. Port už používa iný program, zadajte iný v premennej PORT.' : 'Program sa nespustil: ' + e.message); process.exit(1); }); console.log(`Beží na http://localhost:${s.address().port}`);
  for (const p of P) console.log(`${p.lvl === 'stop' ? 'TREBA' : 'POZOR'} ${p.k}: ${p.t}`);
}
