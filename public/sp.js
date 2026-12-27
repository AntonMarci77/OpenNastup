// Mzdárka z e-mailu: doplniť, čo chýba, stiahnuť XML pre SP a ZP, prípadne odoslať predbežné prihlásenie.
// Údaje zamestnanca sú zašifrované v odkaze za #. Údaje firmy si pamätá len tento prehliadač.
import { el, brandHead } from './el.js';
import { FIRMS } from './firm.js';
const app = document.getElementById('app'), raw = location.hash.slice(1), t = raw.slice(1), B = Object.values(FIRMS).find(f => f.key[0] === raw[0]) || Object.values(FIRMS).at(-1);
document.body.className = B.key; brandHead(B);
const post = async o => { const r = await fetch('/api/sp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ t, ...o }) }); return { ok: r.ok, s: r.status, j: await r.json().catch(() => ({})) }; };
const say = (h, ...p) => app.replaceChildren(el('div', { className: 'card done' }, el('h1', { text: h, tabIndex: -1 }), p.map(x => el('p', { text: x }))));
const sk = s => s.split('-').map(Number).reverse().join('. ');
const store = { get: k => { try { return JSON.parse(localStorage.getItem('reg-' + k)) || {}; } catch { return {}; } }, set: (k, v) => { try { localStorage.setItem('reg-' + k, JSON.stringify(v)); } catch { /* bez pamäte */ } } };
const TYP = [['', 'Vyberte'], ['ZEC', '1 - pravidelný príjem'], ['ZECN', '2 - nepravidelný príjem'], ['ZECD1', '3 - DoVP, pravidelný'], ['ZECD1N', '4 - DoVP, nepravidelný'], ['ZECD2', '5 - DoPČ, pravidelný'], ['ZECD2N', '6 - DoPČ, nepravidelný'], ['ZECD3', '7 - DoBPŠ, pravidelný'], ['ZECD3N', '8 - DoBPŠ, nepravidelný'], ['ZECDVSP', '23 - DoPČ, sezónna práca']];
const ZC = [['', 'Vyberte'], ['2', '2 - zamestnanec'], ['2D', '2D - dohoda'], ['2P', '2P - odpočítateľná položka'], ['2Y', '2Y - nepravidelný príjem'], ['0', 'neoznamuje sa']];

const r = await post({}).catch(() => ({ ok: false }));
if (!r.ok) say(r.s === 403 ? 'Odkaz už neplatí' : 'Údaje sa nepodarilo načítať', r.s === 403 ? 'Zamestnanca prihláste priamo v eSlužbách Sociálnej poisťovne. Údaje máte v e-maile.' : 'Skúste stránku otvoriť znova.');
else {
  const x = r.j, co = store.get(x.ico), me = store.get('me'), I = {}, late = x.start < x.today;
  const inp = (id, label, val, o = {}) => { I[id] = el('input', { id, value: val ?? '', type: o.type || 'text', inputMode: o.num ? 'numeric' : 'text', autocomplete: 'off', placeholder: o.ph || '' }); return wrap(id, label, o); };
  const sel = (id, label, val, L, o = {}) => { I[id] = el('select', { id }, L.map(([v, s]) => el('option', { value: v, text: s, selected: v === (val ?? '') }))); return wrap(id, label, o); };
  const chk = (id, label, val) => { I[id] = el('input', { id, type: 'checkbox', checked: !!val }); return el('div', { className: 'f', id: 'w-' + id }, el('label', { className: 'chk' }, I[id], el('span', { text: label }))); };
  const wrap = (id, label, o) => el('div', { className: 'f' + (o.half ? ' h' : ''), id: 'w-' + id }, el('label', { htmlFor: id, text: label }), I[id], o.h && el('p', { className: 'hint', text: o.h }));
  const zpNum = () => x.zpn || co['zp' + (I.zp?.value || x.zp)] || '';
  const firm = [
    inp('vs', 'Variabilný symbol pre Sociálnu poisťovňu', x.vs || co.vs, { num: 1, ph: '10 číslic', h: x.first ? 'Nová firma ho dostane po prihlásení do registra zamestnávateľov, najneskôr deň pred nástupom.' : x.vs ? 'Uviedol ho zamestnanec z e-mailu od firmy, overte ho.' : '' }),
    sel('zp', 'Zdravotná poisťovňa', x.zp, [['', 'Vyberte'], ['25', 'VšZP'], ['24', 'Dôvera'], ['27', 'Union']], { half: 1 }), inp('br', 'Kód pobočky ZP', '00', { half: 1, num: 1 }),
    inp('zpn', 'Variabilný symbol pre zdravotnú poisťovňu', x.zpn || co['zp' + x.zp], { num: 1, h: 'Číslo platiteľa poistného v tejto poisťovni.' }),
    inp('cib', 'IBAN zamestnávateľa', x.cib || co.cib), inp('tel', 'Telefón', me.tel, { half: 1 }), inp('by', 'Vyplnil', me.by, { half: 1 }),
    ...(x.z ? [inp('dic', 'DIČ', x.z.dic, { half: 1, num: 1 }), inp('nace', 'SK NACE', x.z.nace, { half: 1, num: 1, h: 'Činnosť s najväčším počtom zamestnancov.' }), inp('pf', 'Kód právnej formy', x.z.pf, { half: 1, num: 1, h: 's. r. o. 112, a. s. 121, j. s. a. 125' }), sel('vl', 'Druh vlastníctva', x.z.vl, [['', 'Vyberte'], ['2', '2 - súkromné tuzemské'], ['7', '7 - zahraničné'], ['8', '8 - medzinárodné, súkromné'], ['1', '1 - medzinárodné, verejné'], ['3', '3 - družstevné'], ['6', '6 - združenia, strany, cirkvi'], ['4', '4 - štátne'], ['5', '5 - územná samospráva']], { half: 1 })] : [])
  ];
  const emp = [
    inp('rc', 'Rodné číslo', x.rc, { half: 1, num: 1, h: x.rc ? '' : 'Bez rodného čísla dočasné číslo od Sociálnej poisťovne.' }), !x.rc && inp('bic2', 'BIČ pre zdravotnú poisťovňu', '', { half: 1, num: 1, h: 'Prideľuje ÚDZS, ak nemá rodné číslo.' }),
    inp('start', 'Vznik poistenia', x.start, { type: 'date', half: 1 }), inp('hrs', 'Hodín týždenne', (x.hrs || '').replace('.', ','), { half: 1, h: 'Neurčený rozsah: 99,99' }),
    sel('typ', 'Typ zamestnanca', x.typ, TYP), sel('zc', 'Kód pre zdravotnú poisťovňu', x.zc, ZC),
    inp('wp', 'Kód miesta práce', x.wp, { half: 1, num: 1, h: 'Celá SR 500000, mimo SR 999999' }), inp('isco', 'Kód SK ISCO-08', x.isco, { half: 1, num: 1, h: 'Nie je v zozname: 9999999' }),
    x.cit && chk('cud', 'Nemá na Slovensku žiaden druh pobytu', x.cud), chk('tr', 'Tréner zapísaný v registri fyzických osôb v športe', false), x.lf === 'FO' && chk('fo', 'Zamestnávateľ je fyzická osoba', true)
  ];
  const err = el('p', { className: 'err', role: 'alert', id: 'err' });
  const body = go => ({ go, ...Object.fromEntries(Object.entries(I).map(([k, n]) => [k, n.type === 'checkbox' ? n.checked : n.value])), lf: I.fo ? (I.fo.checked ? 'FO' : 'PO') : x.lf, seq: String(co.seq || 1) });
  const remember = () => { store.set('me', { by: I.by.value.trim(), tel: I.tel.value.trim() }); store.set(x.ico, { ...co, vs: I.vs.value.trim(), cib: I.cib.value.trim(), ...(I.zp.value && I.zpn.value ? { ['zp' + I.zp.value]: I.zpn.value.trim() } : {}) }); };
  I.zp.addEventListener('change', () => { I.zpn.value = co['zp' + I.zp.value] || (I.zp.value === x.zp ? x.zpn || '' : ''); });
  const btns = [], run = (go, cls, text) => { const n = el('button', { type: 'button', className: 'btn' + cls, text }); btns.push(n); n.onclick = async () => {
    err.textContent = ''; app.querySelectorAll('.bad').forEach(q => q.classList.remove('bad')); btns.forEach(q => { q.disabled = true; });
    const q = await post(body(go)).catch(() => ({})); btns.forEach(z => { z.disabled = false; });
    if (!q.ok) {
      const m = q.j?.miss || []; if (!m.length) { err.textContent = 'Nepodarilo sa. Skúste to znova.'; return; }
      m.forEach(k => document.getElementById('w-' + k)?.classList.add('bad')); err.textContent = m.includes('zc') && I.zc.value === '0' ? 'Tohto zamestnanca zdravotnej poisťovni neoznamujete.' : m.includes('firmA') ? 'Adresa firmy z registra nie je úplná, dávku vytvorte v mzdovom programe.' : 'Doplňte alebo opravte označené údaje.';
      const f = document.getElementById(m[0]); f?.focus({ preventScroll: true }); (f?.closest('.f') || err).scrollIntoView({ block: 'center' }); return;
    }
    remember();
    if (go === 'send') return say(q.j.live ? 'Odoslané Sociálnej poisťovni' : 'Skúšobne odoslané', x.test ? `${q.j.at}. Tlačivo prišlo na váš e-mail, do Sociálnej poisťovne neodišlo nič.` : `${q.j.at}. Kópia s tlačivom prišla aj mzdovému oddeleniu, odložte si ju ako dôkaz.`, 'Do troch dní pošlite riadny registračný list FO cez eSlužby, inak predbežné prihlásenie nestačí.');
    const a = el('a', { href: URL.createObjectURL(new Blob([Uint8Array.from(atob(q.j.data), c => c.charCodeAt(0))], { type: q.j.type })), download: q.j.name }); document.body.append(a); a.click(); a.remove();
  }; return n; };
  app.replaceChildren(el('h1', { text: 'Registrácia v poisťovniach' }),
    el('div', { className: 'picked', style: 'margin:12px 0 18px' }, el('span', {}, `${x.ln} ${x.fn}`, el('small', { text: `${x.firm}, IČO ${x.ico}` }), el('small', { text: `Nástup ${sk(x.start)}` }))),
    !late ? '' : el('div', { className: 'box no', style: 'margin-bottom:18px', text: `Deň nástupu ${sk(x.start)} už uplynul. Prihlásenie do Sociálnej poisťovne malo odísť pred začatím práce.` }),
    el('div', { className: 'card' }, el('h2', { style: 'margin-top:0', text: 'Zamestnávateľ' }), el('div', { className: 'grid' }, firm), el('h2', { text: 'Zamestnanec' }), el('div', { className: 'grid' }, emp), err),
    !x.nf || !(x.nf.rlz || x.nf.ezu) ? '' : el('div', { className: 'card', style: 'margin-top:14px' }, el('h2', { style: 'margin-top:0', text: 'Prihlásenie nového zamestnávateľa' }), el('p', { className: 'hint', text: `Do Sociálnej poisťovne najneskôr deň pred nástupom prvého zamestnanca.${x.test ? ' V skúške sú tlačivá bez podpisu.' : ''}` }), el('div', { className: 'dl' }, x.nf.rlz && run('rlz', '', 'Registračný list zamestnávateľa (PDF)'), x.nf.ezu && run('ezu', '', 'Dohoda o elektronických službách (PDF)'))),
    el('div', { className: 'card', style: 'margin-top:14px' }, el('h2', { style: 'margin-top:0', text: 'Stiahnuť súbory' }), el('p', { className: 'hint', text: 'Nahrajte ich v eSlužbách a v portáli zdravotnej poisťovne. Pri zdravotnej poisťovni stačí jeden z formátov.' }), el('div', { className: 'dl' }, run('rlfo', '', 'Registračný list FO (XML)'), run('xml601', '', 'Dávka 601 (XML)'), run('txt601', ' sec', 'Dávka 601 (textový formát)'))),
    x.noForm ? '' : el('div', { className: 'card', style: 'margin-top:14px' }, el('h2', { style: 'margin-top:0', text: 'Nedostanete sa do eSlužieb?' }), el('p', { className: 'hint', text: 'Predbežné prihlásenie e-mailom zachová lehotu, napríklad cez víkend. Do troch dní treba poslať registračný list FO.' }), el('div', { className: 'dl' }, run('send', '', x.live ? 'Odoslať predbežné prihlásenie do SP' : x.test ? 'Odoslať skúšobne na váš e-mail' : 'Odoslať skúšobne mzdovému oddeleniu'), run('preview', ' sec', 'Pozrieť tlačivo'))));
}
