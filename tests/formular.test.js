// Celý formulár s vymysleným nastavením. Sieť je nahradená, nikam sa nič neodošle.
import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs'; import { mkRC } from './pomocka.js';
const S = { REZIM: 'kancelaria', FIRMA_NAZOV: 'Vymyslená mzdová, s. r. o.', FIRMA_SKRATKA: 'Vymyslená mzdová', FIRMA_ADRESA: 'Kvetná 12, 831 02 Bratislava', FIRMA_ICO: '99000008', FIRMA_KONTAKT: 'kontakt@example.com', PRIJEMCOVIA: 'mzdy@example.com', ODOSIELATEL: 'nastup@example.com', APP_SECRET: 'len-na-skusanie-0123456789-abcdefghij', SPRAVA_HESLO: 'skusobne-heslo-1', RESEND_API_KEY: 're_vymysleny', ADRESA_APLIKACIE: 'https://nastup.example.com', LIMIT_ZA_HODINU: '1000' };
const KEYS = [...Object.keys(S), 'SP_PRIHLASENIE', 'KLIENTI_ICO', 'SKUSKA_EMAILY', 'KONATEL_ZMLUVY', 'SPLNOMOCNENIA', 'ZASTUPCA_MENO', 'ZASTUPCA_DIC', 'ZASTUPCA_REGISTER', 'ZASTUPCA_RC', 'ZASTUPCA_OP', 'ZASTUPCA_PODPIS', 'SURNE', 'MAIL_OUT', 'VERCEL_ENV', 'VERCEL'];
let mails = [], logs = [], reject = ''; const firm = { fullNames: [{ value: 'Vzorový klient s. r. o.' }], identifiers: [{ value: '99000016' }] };
globalThis.fetch = async (u, o) => { u = String(u); if (u.startsWith('https://api.statistics.sk/')) return new Response(JSON.stringify({ results: [firm] })); assert.equal(u, 'https://api.resend.com/emails'); if (reject) return new Response(JSON.stringify({ message: reject }), { status: 422 }); mails.push(JSON.parse(o.body)); return new Response('{}'); };
console.error = (...a) => logs.push(a.join(' '));
const { setFirms } = await import('../public/shared/firms.js'), { default: cfg, browser } = await import('../config/firms.js'), H = {}; for (const n of ['submit', 'attach', 'sp', 'company', 'check', 'firm']) H[n] = (await import(`../api/${n}.js`)).default;
const set = (o = {}) => { for (const k of KEYS) delete process.env[k]; Object.assign(process.env, o); setFirms(cfg.firms); mails = []; logs = []; reject = ''; };
let ip = 0; const call = async (n, body, query = {}, method = 'POST', headers = {}) => { const r = { s: 200, status(c) { r.s = c; return r; }, json(o) { r.j = o; return r; }, setHeader() {}, end(t) { r.t = t; return r; } }; await H[n]({ method, url: '/api/' + n, headers: { host: 'nastup.example.com', 'x-forwarded-for': 'ip' + ip++, ...headers }, body, query }, r); return r; };
const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10), png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', pdf = Buffer.from('%PDF-1.4 vymyslené').toString('base64');
const D = { company: { name: 'Vzorový klient s. r. o.', ico: '99000016', addr: 'Dlhá 1, 811 01 Bratislava' }, role: 'emp', rel: 'dbps', fn: 'Skúška', ln: 'Vymyslená', rc: mkRC('055512001'), dob: '2005-05-12', cit: 'SK', aC: 'SK', aN: '1', aM: 'Bratislava', aZ: '831 02', mail: 'skuska@example.org', tel: '+421900000000', pob: 'Bratislava', mar: 's', docT: 'op', docN: 'XX000000', edu: '3', ePay: 'y', start: day(20), wpKind: 'x', cash: true, zp: '25', student: 'n', other: 'n', pension: 'n', ztp: 'n', state: 'no', mdrd: 'n', oop: 'n', childCare: 'n', exe: 'n', hasKids: 'n', vyh: 'n' };
let person = 0; const submit = (o = {}, b = {}, headers) => call('submit', { brand: 'x', lang: 'sk', ms: 20000, d: { ...D, mail: `skuska${person++}@example.org`, ...o }, sign: png, agreed: ['dotaznik', 'vyhlasenie', 'vf', 'pmdu'], files: [{ label: 'Doklad', data: pdf }], ...b }, {}, 'POST', headers);
const link = () => mails.map(m => /href="([^"]+)\/sp#f([\w-]+)"/.exec(m.html)).find(Boolean);

test('bez nastavenia formulár nič neprijme a nič neodošle', async () => {
  set(); for (const n of ['submit', 'attach', 'sp']) assert.equal((await call(n, {})).s, 503, n); assert.equal((await call('company', {}, { q: 'Vzor' }, 'GET')).s, 503); assert.equal(browser().off, true);
  for (const k of ['PRIJEMCOVIA', 'ODOSIELATEL', 'APP_SECRET', 'FIRMA_KONTAKT', 'RESEND_API_KEY', 'ADRESA_APLIKACIE', 'REZIM']) { const o = { ...S }; delete o[k]; set(o); assert.equal((await submit()).s, 503, k); }
  for (const s of ['dev', 'kratke', 'a'.repeat(40)]) { set({ ...S, APP_SECRET: s }); assert.equal((await submit()).s, 503, s); } assert.equal(mails.length, 0);
});
test('mzdová kancelária: podanie príde len nastaveným príjemcom', async () => {
  set(S); const r = await submit({}, {}, { host: 'utocnik.example' }); assert.equal(r.s, 200); assert.deepEqual(mails.map(m => m.to), [['mzdy@example.com'], [`skuska${person - 1}@example.org`]]);
  assert.equal(link()[1], 'https://nastup.example.com'); assert.match(mails[0].from, /nastup@example\.com/); assert.ok(mails[0].attachments.some(a => /Doklad/.test(a.filename))); assert.ok(!mails[1].attachments.some(a => /Doklad/.test(a.filename)));
  assert.equal((await call('attach', { token: r.j.token, files: [{ label: 'Ďalší', data: pdf }] })).s, 200); assert.deepEqual(mails[2].to, ['mzdy@example.com']);
});
test('zoznam klientov ani príjemcovia sa v prehliadači neukážu', async () => {
  set({ ...S, KLIENTI_ICO: '99000024,99000032', SPLNOMOCNENIA: 'ano', ZASTUPCA_MENO: 'Vymyslený Zástupca', ZASTUPCA_DIC: '9999999999', ZASTUPCA_REGISTER: 'OR', ZASTUPCA_RC: 'tajne-rc' });
  const t = (await call('firm', {}, { f: 'js' }, 'GET')).t; assert.match(t, /Vymyslený Zástupca/); for (const x of ['99000024', 'mzdy@example.com', 'tajne-rc', 're_vymysleny', S.APP_SECRET, S.SPRAVA_HESLO]) assert.ok(!t.includes(x), x);
  const j = JSON.stringify((await call('company', {}, { q: 'Vzorový' }, 'GET')).j); assert.ok(!/klientov|known/.test(j));
});
test('Sociálna poisťovňa: bez zapnutia nič neodíde ani ručne', async () => {
  const soon = { start: day(0) }; set(S); assert.equal((await submit(soon)).s, 200); assert.ok(!mails.some(m => m.to.includes('hlasenie@socpoist.sk')));
  const t = link()[2], f = { t, go: 'send', rc: D.rc, typ: 'ZECD3', start: soon.start, by: 'Skúšobná Mzdárka' }; assert.equal((await call('sp', { t })).j.live, false);
  if (!existsSync(new URL('../templates/SP45.docx', import.meta.url))) return; mails = []; const r = await call('sp', f); assert.deepEqual([r.s, r.j.live, mails[0].to, /TEST/.test(mails[0].subject)], [200, false, ['mzdy@example.com'], true]);
  set({ ...S, SP_PRIHLASENIE: 'automaticky' }); await submit(soon); assert.ok(!mails.some(m => m.to.includes('hlasenie@socpoist.sk')), 'kancelária bez zoznamu klientov');
  set({ ...S, SP_PRIHLASENIE: 'automaticky', KLIENTI_ICO: '99000024' }); await submit(soon); assert.ok(!mails.some(m => m.to.includes('hlasenie@socpoist.sk')), 'cudzia firma');
  set({ ...S, SP_PRIHLASENIE: 'automaticky', KLIENTI_ICO: '99000016' }); await submit(soon); const m = mails.find(m => m.to.includes('hlasenie@socpoist.sk')); assert.ok(m); assert.deepEqual(m.cc, ['mzdy@example.com']); assert.ok(m.attachments[0].filename.endsWith('.docx'));
  set({ ...S, SP_PRIHLASENIE: 'automaticky', KLIENTI_ICO: '99000016', VERCEL_ENV: 'preview' }); await submit(soon); assert.ok(!mails.some(m => m.to.includes('hlasenie@socpoist.sk')), 'skúšobné nasadenie');
  set({ ...S, SP_PRIHLASENIE: 'rucne', KLIENTI_ICO: '99000016' }); await submit(soon); assert.ok(!mails.some(m => m.to.includes('hlasenie@socpoist.sk')), 'ručný režim sám neposiela');
});
test('jeden zamestnávateľ: firma je daná nastavením', async () => {
  set({ ...S, REZIM: 'zamestnavatel' }); assert.equal((await call('company', {}, { q: 'Vzor' }, 'GET')).s, 404); assert.equal((await submit()).s, 200); assert.match(mails[0].subject, /^Vymyslená mzdová, s\. r\. o\. - /); assert.ok(!mails[0].html.includes('Vzorový klient'));
  const { gdpr } = await import('../public/shared/docs.js'); assert.match(gdpr(cfg.firms.firma)[1].p, /^Prevádzkovateľom vašich údajov je váš zamestnávateľ Vymyslená mzdová/); assert.ok(!JSON.stringify(gdpr(cfg.firms.firma)).includes('sprostredkovateľ'));
});
test('zmluvy konateľa a splnomocnenia sú vypnuté, zástupca je z nastavenia', async () => {
  const { docList, build } = await import('../public/shared/docs.js'), k = { ...D, role: 'kon', konType: 'vf', soleOwner: 'y', soleKon: 'y', newClient: 'y', share: 'y' };
  set(S); assert.deepEqual(docList(k, 'firma').map(x => x.id), ['dotaznik']);
  set({ ...S, KONATEL_ZMLUVY: 'ano', SPLNOMOCNENIA: 'ano', ZASTUPCA_MENO: 'Vymyslený Zástupca', ZASTUPCA_DIC: '9999999999', ZASTUPCA_REGISTER: 'OR' }); assert.deepEqual(docList(k, 'firma').map(x => x.id), ['dotaznik', 'vf', 'schvalenie', 'pmdu', 'pmsp']); assert.match(JSON.stringify(build('pmsp', k, 'firma', { rep: {} })), /Vymyslený Zástupca/);
});
test('prvý zamestnanec firmy: podpísané tlačivá dostane len mzdové oddelenie', { skip: !existsSync(new URL('../templates/RLZ.pdf', import.meta.url)) || !existsSync(new URL('../templates/EZU.pdf', import.meta.url)) }, async () => {
  const cfgOn = { ...S, SPLNOMOCNENIA: 'ano', ZASTUPCA_MENO: 'Vymyslený Zástupca', ZASTUPCA_DIC: '9999999999', ZASTUPCA_REGISTER: 'OR', ZASTUPCA_OP: 'tajne-op', ZASTUPCA_PODPIS: png, SKUSKA_EMAILY: 'test@example.com' }, k = { role: 'kon', rel: '', konType: 'vf', share: 'y', newClient: 'y', hadEmp: 'n', coIban: 'SK3112000000198742637541' };
  const forms = m => m.attachments.filter(a => /registracny list zamestnavatela|dohoda EZU/.test(a.filename)), size = m => forms(m).reduce((n, a) => n + a.content.length, 0);
  set(cfgOn); assert.equal((await submit({ ...k, coIban: '' })).s, 422); assert.equal((await submit(k)).s, 200); assert.equal(forms(mails[0]).length, 2); assert.equal(forms(mails[1]).length, 0); assert.match(mails[0].html, /s podpisom splnomocnenca/); assert.match(mails[0].html, /9999999/); const full = size(mails[0]);
  set({ ...cfgOn, ZASTUPCA_PODPIS: 'nie je obrázok' }); assert.ok(cfg.problems().some(p => p.k === 'ZASTUPCA_PODPIS')); assert.equal((await submit(k)).s, 200); assert.match(mails[0].html, /bez podpisu/); assert.ok(size(mails[0]) < full);
  set(cfgOn); assert.equal((await submit({ ...k, mail: 'test@example.com' }, { test: true })).s, 200); assert.match(mails[0].html, /v skúške bez podpisu/); assert.ok(size(mails[0]) < full); const t = (await call('firm', {}, { f: 'js' }, 'GET')).t; assert.ok(!t.includes('tajne-op') && !t.includes(png.slice(30, 60)));
});
test('skúška ide len na povolené adresy a bez nahratých súborov', async () => {
  set(S); assert.equal((await submit({}, { test: true })).s, 403); set({ ...S, SKUSKA_EMAILY: 'Test@example.com' }); assert.equal((await submit({ mail: 'iny@example.org' }, { test: true })).s, 403);
  assert.equal((await submit({ mail: 'test@example.com' }, { test: true })).s, 200); assert.ok(mails.every(m => m.to.join() === 'test@example.com' && !m.attachments.some(a => /Doklad/.test(a.filename))));
});
test('zneužitie: odkazy v údajoch, opakovanie, cudzia stránka', async () => {
  set(S); for (const o of [{ fn: 'Vyhrali ste https://x.example' }, { ln: 'www.podvod.sk' }, { company: { name: 'Klikni na podvod.com', ico: '', addr: 'x' } }, { other: 'y', otherKind: 'emp', vyhElse: 'n', otherN: 'http://x' }]) assert.equal((await submit(o)).s, 422, JSON.stringify(o)); assert.equal(mails.length, 0);
  let s; for (let i = 0; i < 5; i++) s = (await submit({ mail: 'obet@example.org' })).s; assert.equal(s, 429); assert.equal((await submit({}, {}, { origin: 'https://cudzia.example' })).s, 403); assert.equal((await submit({}, { website: 'x' })).s, 400);
});
test('zneužitie: obrázková bomba, nezmyselné dátumy, vložené HTML', async () => {
  const big = Buffer.from(png.split(',')[1], 'base64'); big.writeUInt32BE(9000, 16); big.writeUInt32BE(9000, 20);
  for (const b of [big, Buffer.from('toto nie je obrázok, len text dlhší ako hlavička')]) { set(S); const r = await submit({}, { sign: 'data:image/png;base64,' + b.toString('base64') }); assert.deepEqual([r.s, r.j.fields, mails.length], [422, ['sign'], 0]); }
  for (const start of ['2027-02-31', '0001-01-01', '9999-12-31', '2027-13-01']) { set(S); const r = await submit({ start }); assert.deepEqual([r.s, r.j.fields, mails.length], [422, ['start'], 0], start); }
  const X = `<img src=x onerror=alert(1)>"'&]]>`; set(S); assert.equal((await submit({ fn: 'A' + X, pob: X, aS: X, company: { name: 'F' + X, ico: '99000016', addr: 'Dlhá ' + X + ', 811 01 Bratislava' } })).s, 200); for (const m of mails) assert.ok(!m.html.includes('<img src=x'));
});
test('v zázname servera nie sú údaje zamestnanca', async () => { set(S); reject = 'Invalid to: skuska@example.org, 0555120012'; assert.equal((await submit()).s, 500); assert.ok(logs.length && !/@example|\d{4}/.test(logs.join()), logs.join()); });
test('kontrola: heslo a žiadne tajomstvá v odpovedi', async () => {
  set({ ...S, SPRAVA_HESLO: 'kratke' }); assert.equal((await call('check', { password: 'kratke' })).s, 503); set(S); assert.equal((await call('check', { password: 'zle' })).s, 403);
  const r = await call('check', { password: S.SPRAVA_HESLO }); assert.equal(r.s, 200); assert.deepEqual(r.j.problems.filter(p => p.lvl === 'stop'), []); const t = JSON.stringify(r.j); for (const x of [S.APP_SECRET, S.SPRAVA_HESLO, S.RESEND_API_KEY, S.PRIJEMCOVIA]) assert.ok(!t.includes(x));
  assert.equal((await call('check', { password: S.SPRAVA_HESLO, go: 'mail' })).s, 200); assert.deepEqual(mails[0].to, ['mzdy@example.com']);
});
test('odkaz pre mzdárku: iný kľúč ho neotvorí', async () => { set(S); await submit(); const t = link()[2]; assert.equal((await call('sp', { t })).s, 200); set({ ...S, APP_SECRET: 'iny-tajny-kluc-9876543210-zyxwvutsrq' }); assert.equal((await call('sp', { t })).s, 403); });
test('server: hlavičky, cesty mimo priečinka, veľkosť', async () => {
  set(S); const http = await import('node:http'), { start } = await import('../bin/start.js'), s = await start(0, '127.0.0.1'), port = s.address().port;
  const get = (path, o = {}) => new Promise((ok, no) => { const q = http.request({ port, path, method: o.method || 'GET', headers: o.headers }, r => { let t = ''; r.on('data', c => { t += c; }); r.on('end', () => ok({ s: r.statusCode, h: r.headers, t })); }); q.on('error', no); q.end(o.body); });
  const i = await get('/'); assert.equal(i.s, 200); assert.match(i.h['content-security-policy'], /default-src 'self'/); assert.match((await get('/firm.js')).t, /^export const FIRMS/); assert.match((await get('/firm.css')).t, /^\.firma\{/); for (const p of ['/kontrola', '/sp', '/data/isco.json']) assert.equal((await get(p)).s, 200, p);
  for (const p of ['/../nastavenia.json', '/%2e%2e/nastavenia.json', '/..%2fnastavenia.json', '/..%5cnastavenia.json', '/.env', '/api/../config/firms', '/api/constructor', '/assets/%00']) assert.ok((await get(p)).s >= 400, p);
  assert.equal((await get('/api/submit', { method: 'POST', body: 'x{' })).s, 400); assert.equal((await get('/api/submit', { method: 'POST', body: 'x'.repeat(4600000) }).catch(() => ({ s: 413 }))).s, 413); s.close(); s.closeAllConnections();
});
test('úradné tlačivo SP 45 sa vyplní', { skip: !existsSync(new URL('../templates/SP45.docx', import.meta.url)) }, async () => {
  const { fillDocx } = await import('../lib/docx.js'), { unzipSync, strFromU8 } = await import('fflate'), { skDate } = await import('../public/shared/rules.js');
  const z = unzipSync(new Uint8Array(fillDocx(readFileSync(new URL('../templates/SP45.docx', import.meta.url)), { firm: 'A & B', firmA: 'Dlhá 1', ico: '99000016', ln: 'Vymyslená', fn: 'Skúška', rc: 'xx', typ: 'D', start: '2027-01-18', by: 'Mzdárka', lf: 'PO' }, skDate))), t = strFromU8(z['word/document.xml']); for (const x of ['A &amp; B', '99000016', 'Vymyslená', '18. 1. 2027', 'Mzdárka']) assert.ok(t.includes(x), x); assert.ok(!/creator>[^<]/.test(strFromU8(z['docProps/core.xml'])));
});
