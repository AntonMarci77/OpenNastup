// V repozitári smú byť len vymyslené alebo verejné čísla a adresy. Nový vymyslený údaj sa doplní do zoznamu.
import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { createHash } from 'node:crypto';
const NUMBERS = new Set(`99000008 99000016 99000024 99000032 99000040 9999999999 99999999 0123456789 9876543210 1234567895 1234567890 12345678 87654321 9012311234 9012311234 0000000000 00151742 00000000 35942436 35937874 36284831 055512001 855512001 955512001 955512002 0555120012 30807484`.split(' ')), IBANS = new Set(`SK3112000000198742637541 SK3112000000198742637542 DE89370400440532013000 SK0000000000000000000000`.split(' ')), MAIL = /(@(?:[\w-]+\.)*example\.(?:com|org|net)|@firma\.sk|^hlasenie@socpoist\.sk)$/i, PHONES = new Set(`+421900000000 +421900000001 0906171865 0906171723`.split(' '));
export function scan(name, text) {
  const bad = []; if (/(^|\/)package-lock\.json$|\.xsd$|^LICENSE$|^tests\/verejne\.test\.js$/.test(name)) return bad;
  text.split('\n').forEach((l, i) => {
    const at = what => bad.push(`${name}:${i + 1} ${what}`), noHash = l.replace(/[0-9a-f]{40,}|[0-9a-f]{8}-[0-9a-f-]{27}|[A-Za-z0-9+/]{60,}={0,2}|https?:\/\/[^\s'"`)]+/g, ' ');
    for (const m of noHash.matchAll(/(?<![\w.,#])(\d{6}\/?\d{3,4}|\d{8})(?![\w])/g)) if (!/^data\//.test(name) && !NUMBERS.has(m[1].replace('/', ''))) at('číslo');
    for (const m of noHash.matchAll(/\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){3,7}(?: ?[A-Z0-9]{1,3})?\b/g)) if (!IBANS.has(m[0].replace(/ /g, ''))) at('IBAN');
    for (const m of l.matchAll(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g)) if (!MAIL.test(m[0])) at('e-mail');
    for (const m of noHash.matchAll(/(?:\+421|\b09\d\d)[\d ]{6,12}\d/g)) if (!PHONES.has(m[0].replace(/ /g, ''))) at('telefón');
  }); return bad;
}
const git = existsSync(new URL('../.git', import.meta.url));
test('žiadne skutočné údaje', { skip: !git && 'kontroluje sa len v git repozitári' }, () => {
  const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: new URL('..', import.meta.url), encoding: 'utf8' }).split('\n').filter(f => f && !/\.(png|ttf|woff2|pdf|docx|ico)$/.test(f));
  assert.ok(files.length > 30); assert.deepEqual(files.flatMap(f => scan(f, readFileSync(new URL('../' + f, import.meta.url), 'utf8'))), []);
});
test('úradné vyhlásenie je nezmenený súbor finančnej správy', () => assert.equal(createHash('sha256').update(readFileSync(new URL('../templates/VYH36v27.pdf', import.meta.url))).digest('hex'), 'd4b58c6df5d57b4a90af04a7176d5434d3c1c56570d91e6225416a73721b4b97'));
