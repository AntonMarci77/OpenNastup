// Predbežné prihlásenie zamestnanca na hlasenie@socpoist.sk (§ 231 ods. 3 a 4 zákona 461/2003 Z. z.).
// Účinok má len vtedy, ak ho mzdárka do troch dní potvrdí registračným listom, inak sa naň neprihliada (§ 186 ods. 1).
import { send, TO, REPLY, FROM, SP, LIVE, log, cfg } from './common.js';
import { spForm, forms } from './pdf.js';
import { spFormData, daysTo } from './reg.js';
import { verify } from './rpo.js';
import { parseRC, ageOn, vsOk, workdayBetween } from '../public/shared/rules.js';
const sk = s => s.split('-').map(Number).reverse().join('. '), esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const spPdf = (x, today) => spForm({ ...spFormData(x), sent: today });
export const spName = x => `Prihlasenie zamestnanca ${x.ico} ${x.start}.${forms.sp()}`;
export const spType = () => forms.sp() === 'docx' ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'application/pdf';
export async function sendPrereg(x, today, auto) {
  const live = LIVE() && !x.test, pay = x.test ? [x.test] : TO(x.brand), vs = vsOk(x.vs) ? x.vs : '';
  await send({
    from: FROM(x.brand), to: live ? SP() : pay, ...(live ? { cc: pay } : {}), reply_to: REPLY(x.brand),
    subject: `${live ? '' : '[TEST, neodoslané do SP] '}Predbežné prihlásenie zamestnanca - ${x.firm}, IČO ${x.ico}`,
    html: `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5"><p>Dobrý deň,</p><p>v prílohe zasielame prihlásenie zamestnanca do registra poistencov a sporiteľov starobného dôchodkového sporenia za zamestnávateľa ${esc(x.firm)}, IČO ${esc(x.ico)}${vs ? `, variabilný symbol ${vs}` : ''}, so vznikom poistenia ${sk(x.start)}.</p><p>${auto ? 'Správu odoslala automaticky aplikácia na nástup zamestnancov podľa údajov zamestnanca. Prihlásenie potvrdí mzdové oddelenie registračným listom FO do troch dní.' : 'Prihlásenie potvrdíme registračným listom FO cez eSlužby do troch dní.'}</p><p>${esc(x.by)}</p></div>`,
    attachments: [{ filename: spName(x), content: await spPdf(x, today) }]
  });
  return live;
}
// { state: 'sent' | 'wait' | 'no', why }
export async function autoPrereg(d, x, { today, known, check = verify }) {
  const no = why => ({ state: 'no', why }), days = daysTo(d.start, today), age = ageOn(d.dob, d.start);
  if (days < 0) return no('deň nástupu už uplynul');
  if (workdayBetween(today, d.start)) return { state: 'wait' };
  if (!cfg.firms[x.brand].auto()) return no('automatické odosielanie je vypnuté');
  if (!forms.sp()) return no('v aplikácii chýba úradné tlačivo');
  if (!d.rc || !parseRC(d.rc).ok) return no('chýba rodné číslo');
  if (!x.typ) return no('zamestnanec nevedel druh zmluvy');
  if (age !== null && age < 15) return no('zamestnanec má menej ako 15 rokov');
  if (known === false) return no('firma nie je v zozname klientov');
  const bad = await check(d.company.ico, d.company.name); if (bad) return no(bad);
  try { return { state: 'sent', live: await sendPrereg({ ...x, by: `${cfg.firms[x.brand].byAuto}, automaticky` }, today, true) }; }
  catch (e) { log('prereg', e, x.ref); return no('odoslanie e-mailu zlyhalo'); }
}
