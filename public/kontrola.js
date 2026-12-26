// Kontrola nastavenia: heslo ostáva len v pamäti tejto stránky.
import { el, brandHead } from './el.js';
import { FIRMS } from './firm.js';
brandHead(FIRMS.firma);
const app = document.getElementById('app'); let password = '';
const post = async o => { const r = await fetch('/api/check', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password, ...o }) }); return { ok: r.ok, s: r.status, j: await r.json().catch(() => ({})) }; };
const WHY = { password: 'Najprv nastavte SPRAVA_HESLO, aspoň 12 znakov, a aplikáciu znova nasaďte.', denied: 'Nesprávne heslo alebo príliš veľa pokusov.', limit: 'Príliš veľa pokusov, skúste to o 10 minút.' };
const line = (cls, k, t) => el('div', { className: 'box ' + cls, style: 'margin:8px 0' }, el('b', { text: k }), el('p', { text: t }));
function login(msg) {
  const i = el('input', { type: 'password', id: 'p', autocomplete: 'current-password' });
  app.replaceChildren(el('h1', { text: 'Kontrola nastavenia' }), el('form', { className: 'card', onsubmit: async e => { e.preventDefault(); password = i.value; await show(); } }, el('div', { className: 'f' }, el('label', { htmlFor: 'p', text: 'Heslo správy (SPRAVA_HESLO)' }), i, msg && el('p', { className: 'err', role: 'alert', text: msg })), el('button', { type: 'submit', className: 'btn', style: 'margin-top:14px', text: 'Skontrolovať' }))); i.focus();
}
async function show() {
  const r = await post({}).catch(() => ({ s: 0, j: {} })); if (!r.ok) return login(WHY[r.j.error] || 'Server neodpovedal, skúste to znova.');
  const { problems: P, summary: S, register } = r.j, stop = P.filter(p => p.lvl === 'stop'), warn = P.filter(p => p.lvl === 'warn'), out = el('p', { 'aria-live': 'polite', className: 'hint' });
  const mail = el('button', { type: 'button', className: 'btn', disabled: stop.length > 0, text: 'Poslať skúšobný e-mail', onclick: async () => { mail.disabled = true; out.textContent = 'Odosielam...'; const q = await post({ go: 'mail' }).catch(() => ({ j: {} })); mail.disabled = false; out.textContent = q.ok ? `Odoslané, počet príjemcov: ${q.j.count}. Skontrolujte aj priečinok so spamom.` : 'Neodoslalo sa. ' + (q.j.why || 'Skontrolujte prihlasovacie údaje k pošte.'); } });
  app.replaceChildren(el('h1', { text: stop.length ? `Chýba ešte ${stop.length} ${stop.length === 1 ? 'položka' : stop.length < 5 ? 'položky' : 'položiek'}` : 'Formulár je pripravený' }),
    el('p', { className: 'lead', text: stop.length ? 'Kým to nedoplníte, formulár nič neprijme ani neodošle.' : 'Povinné nastavenie je úplné. Pošlite skúšobný e-mail a potom si vyplňte jeden skúšobný dotazník.' }),
    stop.length ? el('div', { className: 'card' }, el('h2', { style: 'margin-top:0', text: 'Treba doplniť' }), stop.map(p => line('no', p.k, p.t))) : '',
    warn.length || !register ? el('div', { className: 'card', style: 'margin-top:14px' }, el('h2', { style: 'margin-top:0', text: 'Dobré vedieť' }), warn.map(p => line('warn', p.k, p.t)), !register && line('warn', 'Register právnických osôb', 'teraz neodpovedá, firma sa vo formulári nedá vyhľadať')) : '',
    el('div', { className: 'card', style: 'margin-top:14px' }, el('h2', { style: 'margin-top:0', text: 'Ako je to nastavené' }), el('div', { className: 'sum' }, el('dl', {}, [['Režim', S.rezim], ['Adresa aplikácie', S.adresa], ['Pošta', S.posta], ['Príjemcov', String(S.prijemcovia)], ['Predbežné prihlásenie do SP', S.sp], ['Klientov v zozname', String(S.klienti)], ['Jazyky', S.jazyky]].flatMap(([a, b]) => [el('dt', { text: a }), el('dd', { text: b || 'nenastavené' })])))),
    el('div', { className: 'card', style: 'margin-top:14px' }, el('h2', { style: 'margin-top:0', text: 'Skúška pošty' }), el('p', { className: 'hint', style: 'margin:0 0 12px', text: 'E-mail príde len na adresy v PRIJEMCOVIA.' }), mail, out),
    el('button', { type: 'button', className: 'lnk', text: 'Skontrolovať znova', onclick: show }));
}
login();
