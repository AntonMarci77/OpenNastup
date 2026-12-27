// Stiahne úradné tlačivá a schémy z ich pôvodných stránok a overí ich odtlačok. Vyhlásenie VYH36v27 je priamo v priečinku templates.
//   node tools/stiahni.js            tlačivá (spúšťa sa samo po npm install)
//   node tools/stiahni.js --schemy   aj schémy XML na testy (dávka 601 je zverejnená v PDF, na jej prevod treba pdftotext z balíka poppler-utils)
import { createHash } from 'node:crypto'; import { existsSync, mkdirSync, readFileSync, writeFileSync, mkdtempSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const FILES = [
  { to: 'templates/SP45.docx', sha: 'ecf68ab163e3dd707b2a2c7ba4d019b16fb26b1620038bb66dde6318d2572aeb', name: 'Tlačivo č. 45 (Sociálna poisťovňa)', url: 'https://www.socpoist.sk/api/idsp/download/99fe9abc-10b9-4e34-b891-811871580893' },
  { to: 'templates/RLZ.pdf', sha: '3f1f39c5e57e863df494aef62ccc1c26a417d96d092953fe9d946cbb34a82f10', name: 'Registračný list zamestnávateľa (Sociálna poisťovňa)', url: 'https://www.socpoist.sk/api/idsp/download/7724d541-99ba-4006-ac51-2e85a2076099' },
  { to: 'templates/EZU.pdf', sha: '71bb55e9b746aca800d9362a41280ab4ccf0a2c62c6dcf5c431be3a35a01b2eb', name: 'Dohoda o používaní elektronických služieb (Sociálna poisťovňa)', url: 'https://www.socpoist.sk/api/idsp/download/b18e5c18-9d7d-435d-a87b-4b9ff1eb1173' },
  { to: 'tests/schemas/RLZEC-v2027.xsd', sha: '19539fd6f42548d721e60b1939ecafb96d3a7519e384e2e98bd58bb815e130b0', name: 'Schéma registračného listu (Sociálna poisťovňa)', url: 'https://www.socpoist.sk/sites/default/files/2026-11/RLZEC-v2027.xsd', test: 1 },
  { to: 'tests/schemas/F-512.xsd', sha: '133c3ea3cabfc1b7fd2f8732619e3da48f9709226314806047d4ce537056a9bb', name: 'Schéma dávky 601, F-512 (ÚDZS)', url: 'https://www.udzs-sk.sk/wp-content/uploads/2025/12/MU_12_14_2014_F_512_Datove-rozhranie-pre-XML-format-davky-601.pdf', test: 1, pdf: 1 },
];
const at = p => new URL('../' + p, import.meta.url), schemas = process.argv.includes('--schemy'), quiet = process.argv.includes('--po-instalacii');
function fromPdf(buf) { // XSD je v PDF ako text, treba vynechať hlavičky a päty strán
  const d = mkdtempSync(join(tmpdir(), 'xsd-')); writeFileSync(d + '/a.pdf', buf);
  const t = execFileSync('pdftotext', ['-layout', d + '/a.pdf', '-'], { encoding: 'utf8' }).replace(/\f/g, '\n').split('\n').filter(l => l.trim() && !/Úrad pre dohľad nad|Žellova 2|Strana \d+ z \d+|Dátové rozhranie pre XML formát|Metodické usmernenie|účinnosť k/.test(l)).join('\n');
  return Buffer.from(t.slice(t.indexOf('<?xml'), t.indexOf('</xs:schema>') + 12) + '\n');
}
let bad = 0;
for (const f of FILES) {
  if ((f.test && !schemas) || existsSync(at(f.to))) continue;
  try {
    const r = await fetch(f.url, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error('odpoveď ' + r.status);
    let b = Buffer.from(await r.arrayBuffer()); if (createHash('sha256').update(b).digest('hex') !== f.sha) throw new Error('súbor sa na stránke úradu zmenil, počkajte na novú verziu aplikácie');
    if (f.pdf) b = fromPdf(b); mkdirSync(new URL('.', at(f.to)), { recursive: true }); writeFileSync(at(f.to), b); console.log(`stiahnuté: ${f.name}`);
  } catch (e) { bad++; console.log(`NESTIAHNUTÉ: ${f.name} - ${e.cause?.code || e.message}\n  Stiahnite ho ručne a uložte ako ${f.to}: ${f.url}`); }
}
process.exitCode = bad && !quiet ? 1 : 0;
