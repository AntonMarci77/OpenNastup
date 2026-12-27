import test from 'node:test'; import assert from 'node:assert/strict';
import * as R from '../public/shared/rules.js'; import { STEPS, clean } from '../public/shared/schema.js'; import { docList, build } from '../public/shared/docs.js';
import { readFileSync } from 'node:fs';
import { mkRC } from './pomocka.js';
import { setFirms } from '../public/shared/firms.js';
// dve vymyslené firmy: jedna bez zmlúv, druhá so zmluvami a splnomocneniami
const A = { short: 'A', name: 'A s. r. o.', addr: 'Kvetná 1, 831 02 Bratislava', ico: '99999999', contact: 'mzdy@example.com', mailBy: 'služba Resend' };
setFirms({ a: { ...A, key: 'a' }, b: { ...A, key: 'b', contracts: true, powers: true, powerDu: true, rep: 'Skúška Vymyslená', dic: '9999999999', or: 'OR' } });
const isco = JSON.parse(readFileSync(new URL('../public/data/isco.json', import.meta.url))), obce = JSON.parse(readFileSync(new URL('../public/data/obce.json', import.meta.url)));
test('rodné číslo', () => { const r = mkRC('955512001') || mkRC('955512002'); const p = R.parseRC(r); assert.ok(p.ok); assert.equal(p.sex, 'F'); assert.equal(p.dob, '1995-05-12'); assert.equal(R.parseRC(String(+r + 1)).ok, false); assert.equal(R.parseRC('123').ok, false); });
test('IBAN', () => { assert.ok(R.ibanOk('SK31 1200 0000 1987 4263 7541')); assert.ok(!R.ibanOk('SK31 1200 0000 1987 4263 7542')); });
test('NČZD 2027', () => {
  const z = 295.22; assert.equal(R.nczdOf(20000, z), 6199.62); assert.equal(R.nczdOf(27101.20, z), 6199.62); assert.equal(R.nczdOf(45700.06, z), 0);
  assert.equal(R.nczdFigures(1000, 2027).monthly, 516.64); assert.equal(R.nczdFigures(1500, 2027).due, 0);
  assert.ok(Math.abs(R.nczdFigures(3500, 2027).due - 560) < 60); assert.equal(Math.round(R.taxOf(45700.06, z)), 8683);
});
test('vyhlásenie: rada', () => {
  assert.equal(R.nczdAdvice({ start: '2027-02-01', other: 'n' }).code, 'yes'); assert.equal(R.nczdAdvice({ start: '2027-02-01', other: 'y', vyhElse: 'y' }).code, 'no');
  assert.equal(R.nczdAdvice({ start: '2027-02-01', pension: 'y', pensType: 'starobny', pensJan1: 'y' }).code, 'no'); assert.equal(R.nczdAdvice({ start: '2027-02-01', pension: 'y', pensType: 'invalidny' }).code, 'yes');
  assert.equal(R.nczdAdvice({ start: '2027-02-01', inc: '4000' }).code, 'warn');
});
test('kódy', () => { const f = q => R.iscoSearch(q, isco)[0]?.[0]; assert.equal(f('barista'), '5132001'); assert.equal(f('čašníčka'), '5131001'); assert.equal(f('upratovačka'), '9112000'); assert.equal(f('skladník'), '4321001'); assert.equal(f('tréner'), '3422001'); assert.match(f('kuchár'), /^5120/);
  assert.equal(R.obecSearch('rača', obce)[0][0], '529354'); assert.equal(R.obecSearch('Bratislava Nove Mesto', obce)[0][0], '529346'); });
test('kontroly pre mzdárku', () => {
  const has = (d, s, b = 'a') => assert.ok(R.payrollChecks({ _today: '2027-01-15', start: '2027-02-01', ...d }, b).some(c => c.t.includes(s)), s);
  has({ start: '2027-01-15' }, '§ 231 ods. 1 písm. b)'); has({ rel: 'dbps', student: 'n' }, 'je študent'); has({ rel: 'dpc', hours: '12' }, 'najviac 10 hodín'); has({ rel: 'tpp', wage: '500', wageUnit: 'm', hours: '40' }, 'minimálna hodinová');
  has({ cit: 'UA', stay: 'work', rel: 'dpc' }, 'len v pracovnom pomere'); has({ cit: 'CZ' }, '7 pracovných dní'); has({ dob: '2010-06-01' }, 'Mladistvý'); has({ role: 'kon', share: 'y' }, 'najmenej 50 %'); has({ start: '2029-01-01' }, 'nie sú overené');
});
test('odpovede na skryté otázky sa zahodia', () => { const c = clean({ role: 'emp', share: 'y', soleOwner: 'y', student: 'n', stName: 'X', cit: 'SK', stay: 'work' }, 'b'); assert.deepEqual([c.share, c.soleOwner, c.stName, c.stay], [undefined, undefined, undefined, undefined]); });
test('každá otázka má štyri jazyky', () => { for (const s of STEPS) { assert.equal(s.t.length, 4); for (const f of s.f) { if (f.l) assert.equal(f.l.filter(Boolean).length, 4, f.k); if (f.h) assert.equal(f.h.filter(Boolean).length, 4, f.k); for (const o of f.o || []) assert.equal(o[1].filter(Boolean).length, 4, f.k + o[0]); } } });
test('dokumenty', () => { const d = { role: 'kon', konType: 'vf', soleOwner: 'y', soleKon: 'y', newClient: 'y', hadEmp: 'n', share: 'y', vyh: 'y', start: '2027-02-01', wage: '60', company: { name: 'X', ico: '1' }, fn: 'A', ln: 'B' };
  assert.deepEqual(docList(d, 'b').map(x => x.id + ':' + x.how), ['dotaznik:draw', 'vyhlasenie:draw', 'vf:draw', 'schvalenie:cert', 'pmdu:draw', 'pmsp:cert']); assert.deepEqual(docList(d, 'a').map(x => x.id), ['dotaznik', 'vyhlasenie']);
  for (const x of docList(d, 'b')) assert.ok(!JSON.stringify(build(x.id, d, 'b')).match(/undefined|null,|NaN|—/), x.id); });

test('konateľ: kód zamestnania podľa zmluvy', async () => {
  process.env.APP_SECRET ||= 'len-na-skusanie-0123456789-abcdefghij'; const { regData } = await import('../lib/reg.js');
  const k = { role: 'kon', share: 'y', start: '2027-02-01', isco: '1120002', company: { name: 'X s. r. o.', ico: '1' } }, f = o => { const x = regData({ ...k, ...o }, 'b', 'r', '2027-01-15'); return [x.isco, x.hrs, x.pom]; };
  assert.deepEqual(f({ konType: 'vf' }), ['9999999', '99.99', '4']); assert.deepEqual(f({ konType: 'none' }), ['9999999', '99.99', '4']); assert.deepEqual(f({ konType: 'pz', hours: '5' }), ['1120002', '5.00', '2']); assert.deepEqual(f({ konType: 'nonepz', hours: '5' }), ['1120002', '5.00', '2']);
  const c = clean({ ...k, konType: 'vf', pos: 'riaditeľ' }, 'b'); assert.equal(c.pos, undefined); assert.ok(!R.payrollChecks(c, 'b').some(x => /Chýba (pracovná pozícia|kód)/.test(x.t)));
});
test('invalidita: percento, dátum a poistenie v nezamestnanosti', () => {
  const t = o => R.payrollChecks({ start: '2027-02-01', _today: '2027-01-15', pension: 'y', pensType: 'invalidny', ...o }, 'a').map(x => x.t).join('\n');
  assert.match(t({ pensPct: '75', invFrom: '2024-03-01' }), /75 %.*1\. 3\. 2024[\s\S]*§ 19 ods\. 3/); assert.doesNotMatch(t({ pensPct: '70' }), /PvN/); assert.match(t({}), /treba zistiť.*chýba/); assert.match(t({ pensType: 'starobny' }), /PvN/);
  assert.equal(clean({ ztp: 'n', pension: 'n', pensPct: '50', invFrom: '2024-03-01' }, 'a').pensPct, undefined);
});
test('nový zamestnávateľ: účet firmy je povinný alebo sa pošle neskôr', () => {
  const F = STEPS[0].f, q = (k, d) => { const f = F.find(x => x.k === k); return !f.show || f.show(d, 'b'); }, n = { role: 'kon', newClient: 'y', company: { name: 'X' } };
  assert.ok(F.find(x => x.k === 'coIban').req); assert.ok(q('coIban', n)); assert.ok(!q('coIban', { ...n, coNoIban: true })); assert.ok(!q('spVs', { ...n, hadEmp: 'n' })); assert.ok(q('spVs', { ...n, hadEmp: 'y' }));
  assert.ok(R.newEmployer({ ...n, hadEmp: 'n' })); assert.ok(!R.newEmployer({ ...n, hadEmp: 'y' })); assert.ok(R.payrollChecks({ ...n, hadEmp: 'n', start: '2027-02-01' }, 'b').some(x => /IBAN chýba/.test(x.t)));
});
test('návod na podpis je v každom jazyku', async () => { const { howTo } = await import('../public/shared/howto.js'); const all = new Set(); for (const l of ['sk', 'en', 'ua', 'hu']) { const g = howTo('pmsp', {}, 'b', l); assert.equal(g.ways.length, 3); assert.ok(g.ways.every(w => w.t && w.s.every(Boolean) && /mzdy@example\.com/.test(w.s.at(-1)))); all.add(g.p); } assert.equal(all.size, 4); assert.equal(howTo('dotaznik', {}, 'b', 'sk'), null); });

test('registrácie: súbory prejdú úradnými schémami', async () => {
  process.env.APP_SECRET ||= 'len-na-skusanie-0123456789-abcdefghij';
  const { regData, daysTo, lackRlfo, lack601, rlfoXml, xml601, txt601 } = await import('../lib/reg.js'), { seal, unseal } = await import('../lib/common.js');
  const { execFileSync } = await import('node:child_process'), { writeFileSync, mkdtempSync } = await import('node:fs'), dir = mkdtempSync('/tmp/x-');
  const valid = (xml, xsd) => { writeFileSync(dir + '/a.xml', xml); execFileSync('xmllint', ['--noout', '--schema', new URL('./schemas/' + xsd, import.meta.url).pathname, dir + '/a.xml'], { stdio: 'pipe' }); };
  const co = { name: 'Vzorová & syn s. r. o.', ico: '12345678', addr: 'Kvetná 12/3, 831 02 Bratislava' }, emp = { by: 'Skúšobná Mzdárka', tel: '+421900000000', mail: 'mzdy@example.com', cib: 'SK3112000000198742637541' };
  const base = { role: 'emp', rel: 'tpp', fn: 'Ľubomíra', ln: 'Vzorová', t1: 'Ing.', rc: mkRC('855512001'), dob: '1985-05-12', cit: 'SK', aC: 'SK', start: '2027-01-04', company: co, spVs: '1234567895', zpVs: '1234567890', zp: '25', hours: '40', wageUnit: 'm', wpKind: 'seat', wpCode: '529346', isco: '1120002', iban: 'SK31 1200 0000 1987 4263 7541' };
  const cases = [base, { ...base, rel: 'dvp', hours: '', wageUnit: 't', cash: true, corr: true, corrC: 'SK', corrM: 'Horná Ves', corrN: '15', corrZ: '972 48' }, { ...base, rel: 'dbps', oop: 'y' }, { ...base, rel: 'dpc', oop: 'y', mdrd: 'y' }, { ...base, role: 'kon', rel: '', konType: 'vf', share: 'y', hours: '' },
    { ...base, cit: 'UA', stay: 'none', pob: 'Ľviv', pobC: 'UA', aC: 'UA', aS: 'Vymyslená', aN: '7', aM: 'Lviv', aZ: '79000', iban: 'DE89370400440532013000', bic: 'COBADEFFXXX', ibanN: 'O. Skúšobná', wpKind: 'other', wpCountry: 'AT', wpCode: '' }];
  const codes = [];
  for (const d of cases) {
    const x = { ...regData(d, 'a', 'r', '2026-12-26'), ...emp }; assert.deepEqual(lackRlfo(x), []); valid(rlfoXml(x, '2026-12-26'), 'RLZEC-v2027.xsd'); codes.push([x.typ, x.zc, x.hrs, x.wp, x.pom]);
    if (x.zc !== '0') { assert.deepEqual(lack601(x), []); valid(xml601(x, '2026-12-26'), 'F-512.xsd'); const L = txt601(x, '2026-12-26').toString('latin1').split('\r\n'); assert.equal(L[0].split('|').length, 11); assert.equal(L[1].split('|').length, 26); assert.equal(L[2].split('|').length, 10); } else assert.ok(lack601(x).includes('zc'));
  }
  assert.deepEqual(codes, [['ZEC', '2', '40.00', '529346', '2'], ['ZECD1N', '2D', '99.99', '529346', undefined], ['ZECD3', '0', '40.00', '529346', undefined], ['ZECD2', '2D', '40.00', '529346', undefined], ['ZEC', '2', '99.99', '529346', '4'], ['ZEC', '2', '40.00', '999999', '2']]);
  assert.equal(regData({ ...base, rel: 'dpc', pension: 'y', pensType: 'starobny' }, 'a', 'r', '2026-12-26').zc, '0');
  assert.ok(lackRlfo({ ...regData({ ...base, spVs: '', rc: '' }, 'a', 'r', '2026-12-26'), ...emp }).join() === 'vs,rc');
  assert.equal(daysTo('2027-01-04', '2026-12-31'), 4);
  const t = seal({ a: 1, exp: Date.now() + 1000 }); assert.equal(unseal(t).a, 1); assert.equal(unseal(t.slice(0, -2) + 'xx'), null); assert.equal(unseal(seal({ exp: 1 })), null);
});

test('pracovné dni a lehota na potvrdenie', () => {
  const { isWorkday, workdayBetween, confirmBy } = R;
  assert.deepEqual(['2026-12-28', '2027-01-01', '2027-01-06', '2027-03-26', '2027-03-29', '2027-05-08', '2026-09-15', '2027-09-15', '2027-10-28', '2027-11-17', '2027-07-05'].map(isWorkday), [true, false, false, false, false, false, true, false, true, true, false]);
  assert.equal(workdayBetween('2026-12-23', '2026-12-28'), false); assert.equal(workdayBetween('2026-12-31', '2027-01-04'), false); assert.equal(workdayBetween('2027-01-13', '2027-01-15'), true); assert.equal(workdayBetween('2027-01-15', '2027-01-18'), false);
  assert.equal(confirmBy('2026-12-23'), '2026-12-28'); assert.equal(confirmBy('2027-01-15'), '2027-01-18'); assert.equal(confirmBy('2027-01-11'), '2027-01-14');
});
