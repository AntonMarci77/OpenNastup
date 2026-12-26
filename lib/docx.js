// Vyplnenie úradného tlačiva SP č. 45 v jeho pôvodnom formáte DOCX (templates/SP45.docx zo socpoist.sk).
import { unzipSync, zipSync, strFromU8, strToU8 } from 'fflate';
const esc = s => String(s ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const run = (s, sz = 18) => s ? `<w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:color w:val="051A66"/><w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/></w:rPr><w:t xml:space="preserve">${esc(s)}</w:t></w:r>` : '';
const part = (s, tag) => s.match(new RegExp(`<${tag}[ >].*?</${tag}>`, 'gs')) || [];
// text na koniec odseku s popisom, v prázdnej bunke do prvého odseku; clear = najprv vyhodiť, čo v nej je
const put = (cell, s, sz, clear) => { const P = part(cell, 'w:p'), p = P.find(q => /<w:t[ >]/.test(q)) || P[0]; return cell.replace(p, () => (clear ? p.replace(/<w:r[ >].*?<\/w:r>/gs, '') : p).replace(/<\/w:p>$/, () => run(s, sz) + '</w:p>')); };
const cells = (row, list) => { const c = part(row, 'w:tc'); let i = 0; return row.replace(/<w:tc>.*?<\/w:tc>/gs, m => { const x = list[i++]; return x && c.length ? put(m, x[0], x[1], x[2]) : m; }); };
// krížik do štvorčeka: štvorčeky sú kresby Rectangle 10 (prihlásenie), 12 (právnická osoba) a 13 (fyzická osoba)
const tick = (xml, name) => xml.replace(/<mc:AlternateContent>.*?<\/mc:AlternateContent>/gs, m => m.includes(`name="${name}"`) ? m.replace(/<mc:Fallback>.*<\/mc:Fallback>/s, '').replace(/<wps:bodyPr /, () => `<wps:txbx><w:txbxContent><w:p><w:pPr><w:spacing w:before="0" w:after="0"/><w:jc w:val="center"/></w:pPr>${run('X', 18)}</w:p></w:txbxContent></wps:txbx><wps:bodyPr `).replace(/ (lIns|tIns|rIns|bIns)="\d+"/g, ' $1="0"') : m);
export function fillDocx(bytes, x, skDate) {
  const z = unzipSync(new Uint8Array(bytes)); let xml = strFromU8(z['word/document.xml']);
  const table = part(xml, 'w:tbl')[0], rows = part(table, 'w:tr'), at = t => rows.findIndex(r => part(r, 'w:t').map(s => s.replace(/<[^>]+>/g, '')).join('').startsWith(t));
  const R = { firm: at('Názov:'), addr: at('Adresa:'), vs: at('Variabilný symbol:'), ico: at('IČO/DIČ:'), emp: at('Por.č.') + 1, start: at('Dátum vzniku poistenia:'), by: at('Tlačivo vyplnil:'), sent: at('Dátum odoslania') };
  if (Object.values(R).some(i => i < 1)) throw new Error('Tlačivo SP45 má inú úpravu');
  const typ = { PVP: 6, PVN: 7, D: 8 }[x.typ], emp = [['1', 16], [x.ln, 16], [x.fn, 16], null, [x.rc, 16, true], [x.addr, 14]]; emp[typ] = ['X', 16];
  const set = { [R.firm]: [[' ' + x.firm]], [R.addr]: [[x.firmA || '']], [R.vs]: [[x.vs || '']], [R.ico]: [[' ' + (x.ico || '')]], [R.emp]: emp, [R.start]: [[' ' + skDate(x.start)]], [R.by]: [[x.by || '']], [R.sent]: [[' ' + (x.sent ? skDate(x.sent) : '')]] };
  let i = 0, t = table.replace(/<w:tr[ >].*?<\/w:tr>/gs, m => { const s = set[i++]; return s ? cells(m, s) : m; });
  t = tick(tick(t, 'Rectangle 10'), x.lf === 'FO' ? 'Rectangle 13' : 'Rectangle 12');
  z['word/document.xml'] = strToU8(xml.replace(table, () => t));
  for (const k of ['docProps/core.xml', 'docProps/app.xml']) if (z[k]) z[k] = strToU8(strFromU8(z[k]).replace(/(<(?:dc:creator|cp:lastModifiedBy|Company|Manager)>)[^<]*/g, '$1'));
  return Buffer.from(zipSync(z, { level: 6 }));
}
