// Texty dokumentov v blokoch. Ten istý zdroj vykreslí náhľad v telefóne (HTML) aj výsledné PDF na serveri,
// takže zamestnanec podpisuje presne to, čo vidí. Dokumenty sú po slovensky.
// Bloky: h1, h2, p, c (na stred), kv [[názov, hodnota]], li [], sig [{who, line, by:'emp'|null}], note
import { skDate, eur, num, parseRC, ibanFmt, isKon, konVf, ISCO_NONE, isDohoda, isThird, isForeign, nczdAdvice, canVyh, canMom, selfSigned, bonusKids, kids, year, paramsFor, bankOf } from './rules.js';
import { STEPS, FILES, steps, visible } from './schema.js';
import { BRANDS, has, fill } from './firms.js';

export const fullName = d => [[d.t1, d.fn, d.ln].filter(Boolean).join(' '), d.t2].filter(Boolean).join(', ');
export const addrOf = d => `${[d.aS, d.aN].filter(Boolean).join(' ')}, ${d.aZ || ''} ${d.aM || ''}`.replace(/\s+/g, ' ').trim() + (d.aC && d.aC !== 'SK' ? ', ' + d.aC : '');
const rcOrDob = d => d.rc ? parseRC(d.rc).fmt || d.rc : skDate(d.dob);
const co = d => d.company || {};
const coLine = d => `${co(d).name}, ${co(d).addr || ''}`.replace(/, $/, '');
const payDay = d => +d.coPay >= 1 && +d.coPay <= 31 ? +d.coPay : 30;
const place = d => d.wpKind === 'home' ? `domáca kancelária zamestnanca${d.wp ? ', ' + d.wp : ''}` : d.wpKind === 'seat' ? `sídlo spoločnosti, ${co(d).addr || ''}` : [d.wpA, d.wp].filter(Boolean).join(', ') || d.wpCountry || '';
const dots = '........................';

// Ktoré dokumenty vzniknú. how: 'draw' = podpíše sa prstom v aplikácii, 'cert' = treba overený alebo kvalifikovaný podpis mimo aplikácie
export function docList(d, brand) {
  const L = [], add = (id, title, how = 'draw') => L.push({ id, title, how });
  add('dotaznik', 'Osobný dotazník');
  if (d.vyh === 'y' && canVyh(d) && year(d) >= 2027 && !has(brand, 'noVyh')) add('vyhlasenie', 'Vyhlásenie na uplatnenie nezdaniteľných častí a daňového bonusu');
  if (d.oop === 'y') add('oop', 'Oznámenie o uplatnení odvodovej odpočítateľnej položky');
  if (d.zpMin === 'y') add('zpmin', 'Oznámenie zamestnanca o neuplatňovaní dopočtu do minimálneho preddavku');
  if (has(brand, 'contracts') && isKon(d)) {
    if (d.konType === 'vf') add('vf', 'Zmluva o výkone funkcie konateľa');
    if (d.konType === 'pz') add('pz', 'Pracovná zmluva');
    if (['vf', 'pz'].includes(d.konType)) add('schvalenie', d.soleOwner === 'y' ? 'Rozhodnutie jediného spoločníka' : 'Rozhodnutie valného zhromaždenia', 'cert');
  }
  if (has(brand, 'powers') && isKon(d)) {
    if (d.newClient === 'y') { if (has(brand, 'powerDu')) add('pmdu', 'Plná moc pre daňový úrad'); add('pmsp', 'Splnomocnenie pre Sociálnu poisťovňu a zdravotné poisťovne', 'cert'); }
  }
  return L;
}

const fmtVal = (f, d) => {
  const v = d[f.k];
  if (f.type === 'date') return skDate(v);
  if (f.type === 'country' && v) { try { return `${new Intl.DisplayNames(['sk'], { type: 'region' }).of(v)} (${v})`; } catch { return v; } }
  if (f.type === 'yn') return v === 'y' ? 'áno' : v === 'n' ? 'nie' : '';
  if (f.type === 'check') return v ? 'áno' : '';
  if (f.type === 'rc') return parseRC(v).fmt || v || '';
  if (f.type === 'iban') return v ? ibanFmt(v) + (bankOf(v) ? ` (${bankOf(v)})` : '') : '';
  if (f.o) return (f.o.find(o => o[0] === v) || [])[1]?.[0] || '';
  if (f.type === 'isco') return [v, d.isco ? `SK ISCO-08 ${d.isco}${d.iscoName && d.iscoName !== v ? ' ' + d.iscoName : ''}` : ''].filter(Boolean).join(' | ');
  if (f.type === 'obec') return v ? `${v}${d.wpCode ? ` | kód obce ${d.wpCode}` : ''}` : '';
  return String(v ?? '');
};
// Všetky vyplnené odpovede po krokoch, pre e-mail aj PDF
export function answers(d, brand) {
  const out = [];
  for (const s of steps(d, brand)) {
    const rows = [];
    for (const f of s.f) {
      if (f.np || !visible(f, d, brand)) continue;
      if (f.type === 'company') { rows.push(['Zamestnávateľ', co(d).name], ['IČO', co(d).ico], ['Sídlo', co(d).addr]); continue; }
      if (f.type === 'kids') {
        kids(d).forEach((k, i) => rows.push([k.rel === 'sp' ? 'Manžel/ka' : `Dieťa ${i + 1}`, `${k.fn || ''} ${k.ln || ''}, ${k.rc || 'bez RČ'}${k.rel === 'sp' ? '' : `, bonus ${k.bonus === 'y' ? 'áno' : 'nie'}${k.stud === 'y' ? ', študent' : ''}`}`]));
        continue;
      }
      const v = fmtVal(f, d);
      if (v !== '') rows.push([fill(f.l[0], brand).replace(/\?$/, ''), v]); else if (f.nd || f.req) rows.push([fill(f.l[0], brand).replace(/\?$/, ''), 'nevyplnené']);
    }
    if (rows.length) out.push([s.t[0], rows]);
  }
  return out;
}
// Údaje presne pre registračný list FO, aby ich mzdárka nehľadala
export function rlfo(d) {
  const rc = parseRC(d.rc);
  const typ = isKon(d) ? 'konateľ' : ({ tpp: 'pracovný pomer', dpc: 'DoPČ', dvp: 'DoVP', dbps: 'DoBPŠ', dpcs: 'DoPČ sezónna' })[d.rel] || '';
  return [
    ['Miesto výkonu práce (kód obce)', d.wpCode ? `${d.wpCode} ${d.wp}` : ''],
    ['Druh vykonávanej práce (SK ISCO-08)', konVf(d) ? `${ISCO_NONE} (konateľ, v klasifikácii zamestnaní nie je)` : d.isco ? `${d.isco} ${d.iscoName || ''}${d.iscoGuess ? ' (návrh, potvrdiť)' : ''}` : ''],
    ['Rozsah pracovného času týždenne', num(d.hours) !== null ? num(d.hours).toFixed(2).replace('.', ',') : d.rel === 'dvp' || konVf(d) ? '99,99 (rozsah nie je určený)' : ''],
    ['Právny vzťah', typ], ['Vznik právneho vzťahu', skDate(d.start)],
    ['Štatutár s účasťou aspoň 50 %', isKon(d) ? (d.share === 'y' ? '1 (áno)' : '0 (nie)') : '0 (nie)'],
    ['Pohlavie', { F: 'žena', M: 'muž' }[d.sex || rc.sex] || ''],
    ['Výplata', d.cash ? 'v hotovosti' : ibanFmt(d.iban)],
    ['Dátum oznámenia uplatnenia OOP', d.oop === 'y' ? d._todaySk || '' : ''],
  ].filter(r => r[1]);
}

export const gdpr = b => [
  { h2: 'Informácia o spracúvaní osobných údajov' },
  { p: b.company ? `Prevádzkovateľom vašich údajov je váš zamestnávateľ ${b.name}, ${b.addr}, IČO ${b.ico}.` : `Prevádzkovateľom vašich údajov je váš zamestnávateľ uvedený v dotazníku. ${b.name}, ${b.addr}, IČO ${b.ico}, ich spracúva pre neho ako sprostredkovateľ pri vedení miezd a personalistiky.` },
  { p: 'Údaje potrebujeme na uzatvorenie a plnenie zmluvy a na splnenie povinností podľa predpisov o sociálnom a zdravotnom poistení, dani z príjmov, službách zamestnanosti a Zákonníka práce (čl. 6 ods. 1 písm. b) a c) GDPR). Na ich spracúvanie sa preto nevyžaduje súhlas. Údaje o zdravotnom stave (ZŤP, invalidita) spracúvame, lebo to ukladá pracovné právo a právo sociálneho zabezpečenia (čl. 9 ods. 2 písm. b) GDPR).' },
  { p: 'Príjemcami sú Sociálna poisťovňa, zdravotné poisťovne, daňový úrad, úrad práce a ďalšie orgány, ak to vyžaduje zákon. Mzdové a personálne doklady sa uchovávajú počas zákonných lehôt. Aplikácia vyplnené údaje neukladá do databázy, posiela ich e-mailom mzdovému oddeleniu a vám; e-maily technicky doručuje ' + b.mailBy + '.' + (b.hosting ? ` Aplikácia beží na serveroch poskytovateľa ${b.hosting}.` : '') + (b.autoText ? ' Ak do nástupu nie je žiadny pracovný deň, aplikácia hneď po odoslaní pošle Sociálnej poisťovni predbežné prihlásenie s vaším menom, rodným číslom a dňom nástupu.' : '') },
  { p: `Máte právo na prístup k údajom, opravu, obmedzenie spracúvania, vymazanie po uplynutí zákonných lehôt a právo podať sťažnosť Úradu na ochranu osobných údajov SR. Kontakt: ${b.contact}.` },
  ...(b.gdprMore ? [{ p: b.gdprMore }] : []),
];

function declarations(d) {
  const L = ['Vyhlasujem, že uvedené údaje sú úplné a pravdivé a každú ich zmenu bez zbytočného odkladu oznámim zamestnávateľovi.', 'Oboznámil(a) som sa s informáciou o spracúvaní osobných údajov.', 'Súhlasím, aby som vyhlásenie k dani, oznámenia a ich zmeny doručoval(a) zamestnávateľovi elektronickými prostriedkami (§ 36 ods. 6 a 7 zákona č. 595/2003 Z. z.).'];
  if (!d.cash) L.push(konVf(d) ? 'Žiadam o poukazovanie odmeny na uvedený účet.' : 'Žiadam o poukazovanie mzdy na uvedený účet (§ 130 ods. 8 Zákonníka práce).');
  if (d.ePay === 'y') L.push('Súhlasím s doručovaním výplatnej pásky na uvedený e-mail.');
  if (d.stConsent) L.push('Súhlasím s overením môjho štatútu študenta podľa rodného čísla na portáli www.potvrdeniaonavsteveskoly.sk.');
  return L;
}

export function build(id, d, brand, ctx = {}) {
  const B = BRANDS[brand], today = ctx.today || new Date().toISOString().slice(0, 10), C = co(d), nm = fullName(d), T = skDate(today), city = B.city || dots;
  const sigEmp = who => ({ who, by: 'emp' });
  const person = [['Meno a priezvisko', nm], ['Rodné číslo', d.rc ? parseRC(d.rc).fmt || d.rc : ''], ['Dátum narodenia', skDate(d.dob)], ['Trvalý pobyt', addrOf(d)]].filter(r => r[1]);
  const firm = [['Obchodné meno', C.name], ['Sídlo', C.addr], ['IČO', C.ico], ['DIČ', d.coDic]].filter(r => r[1]);

  if (id === 'dotaznik') return [
    { h1: 'Osobný dotazník' }, { c: `${C.name || ''}${C.ico ? ', IČO ' + C.ico : ''}` },
    ...answers(d, brand).flatMap(([t, rows]) => [{ h2: t }, { kv: rows }]),
    { h2: 'Vyhlásenia zamestnanca' }, { li: declarations(d) }, { p: `Dňa ${T}` }, { sig: [sigEmp(nm)] }, ...gdpr(B),
  ];

  if (id === 'vyhlasenie') { // náhľad; PDF sa vypĺňa do úradného vzoru FR SR
    const a = [['Priezvisko a meno', nm], ['Rodné číslo alebo dátum narodenia', rcOrDob(d)], ['Trvalý pobyt', addrOf(d)], ['Zamestnávateľ', coLine(d)]];
    return [{ h1: 'Vyhlásenie' }, { c: `podľa § 36 ods. 6 zákona č. 595/2003 Z. z. o dani z príjmov, úradný vzor ${paramsFor(year(d)).vyh}` }, { kv: a },
      { li: ['Uplatňujem si NČZD na daňovníka podľa § 11 ods. 2 písm. a) zákona.',
        ...(d.mom === 'y' && canMom(d) ? ['Som daňovníkom s neobmedzenou daňovou povinnosťou (rezidentom) a uplatňujem si NČZD podľa § 11 ods. 13 zákona.'] : []),
        ...(bonusKids(d).length ? ['Som daňovníkom s neobmedzenou daňovou povinnosťou (rezidentom), ktorému zdaniteľné príjmy plynú len zo zdrojov na území SR, a uplatňujem si daňový bonus na dieťa (deti) žijúce so mnou v domácnosti: ' + bonusKids(d).map(k => `${k.fn} ${k.ln}`).join(', ') + '.'] : [])] },
      { p: 'Vyhlasujem, že spĺňam zákonom ustanovené podmienky a že za rovnaké obdobie neuplatňujem nárok na NČZD na daňovníka a daňový bonus u iného zamestnávateľa a že nárok na daňový bonus na tie isté osoby súčasne za rovnaké obdobie neuplatňuje iný daňovník. Zmenu podmienok oznámim zamestnávateľovi najneskôr v posledný deň kalendárneho mesiaca, v ktorom nastala.' },
      { note: 'Podpíšete úradné tlačivo, ktoré dostanete v PDF.' }, { sig: [sigEmp(nm)] }];
  }

  if (id === 'oop') {
    const st = d.rel === 'dbps', dn = st ? 'dohodu o brigádnickej práci študentov' : d.rel === 'dvp' ? 'dohodu o vykonaní práce' : 'dohodu o pracovnej činnosti';
    const why = st ? '' : d.mdrd === 'y' ? 'Som na materskej, otcovskej alebo rodičovskej dovolenke.' : 'Som poberateľom dôchodku podľa § 4 ods. 1 písm. b) zákona.';
    const before = today <= d.start;
    return [{ h1: 'Oznámenie a čestné vyhlásenie' }, { c: 'o uplatnení odvodovej odpočítateľnej položky podľa § 227a zákona č. 461/2003 Z. z. o sociálnom poistení' },
      { h2: 'Zamestnanec' }, { kv: person }, { h2: 'Určené zamestnávateľovi' }, { kv: firm.slice(0, 3) },
      { p: `Oznamujem Vám, že ${dn}, ktorú som s Vami uzatvoril(a) s dňom nástupu ${skDate(d.start)}, si ${before ? 'od vzniku tejto dohody' : 'od prvého dňa kalendárneho mesiaca nasledujúceho po mesiaci, v ktorom Vám bolo doručené toto oznámenie,'} určujem podľa § 227a zákona ako dohodu, na ktorú sa bude uplatňovať odvodová odpočítateľná položka.` },
      ...(why ? [{ p: why }] : []),
      { p: `Beriem na vedomie, že v jednom kalendárnom mesiaci môžem určiť najviac jednu dohodu, že položka je ${paramsFor(year(d)).oop} eur za kalendárny mesiac (§ 138a zákona) a že ukončenie jej uplatňovania${d.mdrd === 'y' ? ' alebo skončenie dovolenky' : ''} musím zamestnávateľovi písomne oznámiť.` },
      { p: 'Čestne vyhlasujem, že spĺňam podmienky uplatňovania práva podľa § 227a zákona a všetky uvedené skutočnosti sú pravdivé.' }, { p: `Dňa ${T}` }, { sig: [sigEmp(nm)] }];
  }

  if (id === 'zpmin') return [{ h1: 'Oznámenie zamestnanca' }, { c: 'o neuplatňovaní si dopočtu preddavku na poistné do sumy minimálneho preddavku podľa § 16a ods. 5 zákona č. 580/2004 Z. z. o zdravotnom poistení' },
    { h2: 'Zamestnanec' }, { kv: person }, { h2: 'Zamestnávateľ' }, { kv: firm.slice(0, 3) },
    { p: `Oznamujem, že mám súčasne viacerých zamestnávateľov${d.otherN ? ` (${d.otherN})` : ''} a rozhodol(a) som sa, že postup podľa § 16a ods. 4 zákona (navýšenie preddavku do sumy minimálneho preddavku) si u tohto zamestnávateľa neuplatním odo dňa ${skDate(d.start)}.` },
    { p: 'Beriem na vedomie, že zmenu tejto skutočnosti oznámim zamestnávateľovi do ôsmich dní odo dňa zmeny a že prípadný rozdiel do minimálneho poistného sa vyrovná v ročnom zúčtovaní poistného.' }, { p: `Dňa ${T}` }, { sig: [sigEmp(nm)] }, { note: 'Prevzaté zamestnávateľom dňa: ' + dots }];

  const wage = num(d.wage), coSig = selfSigned(d) ? { who: `${C.name}, ${nm}, konateľ`, by: 'emp' } : { who: `${C.name}\n(iná osoba oprávnená konať za spoločnosť)`, by: null };

  if (id === 'vf') {
    const from = C.konFrom ? skDate(C.konFrom) : dots, back = C.konFrom && d.start > C.konFrom;
    return [{ h1: 'Zmluva o výkone funkcie konateľa spoločnosti' },
      { h2: 'Spoločnosť' }, { kv: [...firm, ['Zastúpená', selfSigned(d) ? `${nm}, konateľ` : dots]] }, { p: '(ďalej len „spoločnosť“)' },
      { h2: 'Konateľ' }, { kv: person }, { p: '(ďalej len „konateľ“)' },
      { p: 'uzatvárajú podľa § 66 ods. 6 zákona č. 513/1991 Zb. Obchodný zákonník v znení neskorších predpisov (ďalej len „ObZ“), v spojení s § 133 a nasl. a pri primeranom použití § 566 a nasl. ObZ, túto zmluvu:' },
      { h2: 'Článok I. Úvodné ustanovenia a predmet zmluvy' }, { li: [`Deň vzniku funkcie konateľa spoločnosti je ${from}.`, 'Konateľ vyslovil súhlas s ustanovením do funkcie a zaväzuje sa vykonávať ju osobne, riadne a svedomito. Vyhlasuje, že mu nie sú známe dôvody, ktoré by mu vo výkone funkcie bránili.', 'Predmetom zmluvy je činnosť konateľa vykonávaná za odmenu pre spoločnosť, v jej mene a na jej účet.'], num: 1 },
      { h2: 'Článok II. Povinnosti konateľa' }, { li: ['Konateľ sa riadi zásadami a pokynmi spoločnosti a touto zmluvou v rámci platných právnych predpisov.', 'Konateľ je povinný konať s odbornou starostlivosťou a v súlade so záujmami spoločnosti a všetkých jej spoločníkov a rozhodovať o všetkých záležitostiach spoločnosti, pokiaľ ich zákon alebo spoločenská zmluva nezveruje valnému zhromaždeniu.'], num: 1 },
      { h2: 'Článok III. Povinnosti spoločnosti' }, { li: ['Spoločnosť včas odovzdá konateľovi veci a informácie potrebné na výkon jeho činnosti, pokiaľ z ich povahy nevyplýva, že si ich má zaobstarať sám.'], num: 1 },
      { h2: 'Článok IV. Odmena konateľa' }, { li: [`Za výkon funkcie patrí konateľovi mesačná odmena ${wage !== null ? eur(wage) : dots} brutto s účinnosťou od ${skDate(d.start)}. Odmena je splatná do ${payDay(d)}. dňa nasledujúceho kalendárneho mesiaca${d.cash ? ' v hotovosti' : ' prevodom na účet konateľa'}, ak sa strany nedohodnú inak.`, ...(back ? ['Odmena je dohodnutá aj s prihliadnutím na obdobie odo dňa vzniku funkcie do účinnosti tejto zmluvy a zahŕňa aj toto obdobie.'] : []), 'Konateľ má nárok na náhradu výdavkov účelne vynaložených pre spoločnosť. Pri pracovnej ceste má nárok na cestovné náhrady podľa príslušných právnych predpisov.'], num: 1 },
      { h2: 'Článok V. Trvanie a skončenie zmluvy' }, { li: ['Zmluva sa uzatvára na dobu neurčitú.', 'Zmluva zaniká dohodou strán alebo písomnou výpoveďou bez udania dôvodu a bez výpovednej doby, a to dňom jej doručenia druhej strane. Výpoveď spoločnosti musí vychádzať z uznesenia valného zhromaždenia.', 'Konateľ sa môže funkcie vzdať spôsobom a s účinkami podľa § 66 ods. 2 ObZ. Dňom účinnosti vzdania sa funkcie táto zmluva zaniká.', 'Valné zhromaždenie môže konateľa kedykoľvek odvolať. Dňom účinnosti odvolania táto zmluva zaniká.', 'Zmluva zaniká aj smrťou konateľa, stratou alebo obmedzením jeho spôsobilosti na právne úkony a stratou bezúhonnosti, ak ju výkon funkcie vyžaduje.'], num: 1 },
      { h2: 'Článok VI. Záverečné ustanovenia' }, { li: ['Vzťahy neupravené touto zmluvou sa spravujú Obchodným zákonníkom.', 'Zmluva podlieha schváleniu valným zhromaždením spoločnosti (§ 66 ods. 6 ObZ). Strany sa dohodli, že ju možno schváliť aj po podpise.', 'Každá strana dostane jedno vyhotovenie zmluvy. Zmluva môže byť podpísaná aj elektronicky.', 'Strany zmluvu prečítali, porozumeli jej obsahu a uzatvárajú ju slobodne a vážne.'], num: 1 },
      { p: `V ${city} dňa ${T}` }, { sig: [sigEmp(`${nm}, konateľ`), coSig] }];
  }

  if (id === 'pz') {
    const h = num(d.hours), full = h !== null && h >= 40;
    return [{ h1: 'Pracovná zmluva' }, { h2: 'Zamestnávateľ' }, { kv: firm }, { h2: 'Zamestnanec' }, { kv: [...person, ['Číslo dokladu', d.docN]] },
      { p: 'uzatvárajú podľa § 42 a nasl. zákona č. 311/2001 Z. z. Zákonník práce v znení neskorších predpisov túto pracovnú zmluvu:' },
      { li: [`Deň nástupu do práce: ${skDate(d.start)}.`, `Druh práce: ${d.pos || 'riadiaci pracovník obchodných činností spoločnosti'}. Stručná charakteristika: riadenie obchodných činností spoločnosti, vedenie obchodných partnerov a súvisiaca administratíva.`, `Miesto výkonu práce: ${place(d) || dots}.`, `Pracovný pomer sa uzatvára na dobu ${d.end ? 'určitú do ' + skDate(d.end) : 'neurčitú'}.`,
        `Mzdové podmienky: ${d.wageUnit === 'h' ? 'hodinová' : 'mesačná'} hrubá mzda ${wage !== null ? eur(wage) : dots}, splatná pozadu do ${payDay(d)}. dňa nasledujúceho kalendárneho mesiaca${d.cash ? '' : ', prevodom na účet zamestnanca'}.`,
        `Ustanovený týždenný pracovný čas u zamestnávateľa je 40 hodín.${full ? '' : ` Dohodnutý kratší týždenný pracovný čas zamestnanca je ${h !== null ? String(h).replace('.', ',') + ' hod.' : dots} (§ 49 Zákonníka práce). Pracovný čas si zamestnanec rozvrhuje po dohode so zamestnávateľom.`}`,
        'Výmera dovolenky sa spravuje § 103 Zákonníka práce.', 'Skúšobná doba je tri mesiace (§ 45 Zákonníka práce).', 'Skončenie pracovného pomeru a dĺžka výpovednej doby sa spravujú § 59 a nasl. Zákonníka práce; neplatnosť skončenia možno uplatniť na súde do dvoch mesiacov (§ 77). Prestávky, odpočinok a práca nadčas sa spravujú § 91 až 97 a § 121 Zákonníka práce.', 'Zamestnávateľ a zamestnanec dodržiavajú povinnosti z tejto zmluvy, vnútorných predpisov a pracovnoprávnych predpisov. Každá strana dostane jedno vyhotovenie. Zmluva môže byť podpísaná aj elektronicky.'], num: 1 },
      { p: `V ${city} dňa ${T}` }, { sig: [sigEmp(`${nm}, zamestnanec`), coSig] }];
  }

  if (id === 'schvalenie') {
    const what = d.konType === 'vf' ? `zmluvu o výkone funkcie konateľa uzatvorenú medzi spoločnosťou a konateľom ${nm}, vrátane mesačnej odmeny ${wage !== null ? eur(wage) : dots} brutto od ${skDate(d.start)}` : `uzatvorenie pracovnej zmluvy medzi spoločnosťou a konateľom ${nm} s dňom nástupu ${skDate(d.start)} a ${d.wageUnit === 'h' ? 'hodinovou' : 'mesačnou'} hrubou mzdou ${wage !== null ? eur(wage) : dots}`;
    return d.soleOwner === 'y' ? [{ h1: 'Rozhodnutie jediného spoločníka' }, { c: 'pri výkone pôsobnosti valného zhromaždenia podľa § 132 ods. 1 Obchodného zákonníka' }, { h2: 'Spoločnosť' }, { kv: firm.slice(0, 3) }, { h2: 'Jediný spoločník' }, { kv: person },
      { p: `Jediný spoločník podľa § 66 ods. 6 a § 125 ods. 1 písm. f) Obchodného zákonníka schvaľuje ${what}.` }, { p: `V ${dots} dňa ${dots}` }, { sig: [{ who: `${nm}, jediný spoločník\n(úradne osvedčený podpis)`, by: null }] }]
      : [{ h1: 'Uznesenie valného zhromaždenia' }, { h2: 'Spoločnosť' }, { kv: firm.slice(0, 3) },
        { p: `Valné zhromaždenie podľa § 66 ods. 6 a § 125 ods. 1 písm. f) Obchodného zákonníka schvaľuje ${what}.` }, ...(d.soleKon === 'y' ? [{ p: `Valné zhromaždenie poveruje podpisom zmluvy za spoločnosť: ${dots}${dots}` }] : []),
        { p: `Hlasovanie: za ${dots} proti ${dots} zdržali sa ${dots}` }, { p: `V ${dots} dňa ${dots}` }, { sig: [{ who: 'Predseda valného zhromaždenia', by: null }, { who: 'Zapisovateľ', by: null }] }];
  }

  const N = B; // splnomocnenec je firma, ktorá formulár prevádzkuje
  if (id === 'pmdu') return [{ h1: 'Plná moc' }, { h2: 'Splnomocniteľ' }, { kv: [...firm, ['V zastúpení', `${nm}, konateľ`]] }, { c: 'týmto udeľuje plnú moc' },
    { h2: 'Splnomocnencovi' }, { kv: [['Názov spoločnosti', N.name], ['Sídlo', N.addr], ['IČO', N.ico], ['DIČ', N.dic], ['ID používateľa zástupcu', N.fsId]] }, { p: 'na zastupovanie pri správe daní podľa § 9 zákona č. 563/2009 Z. z. o správe daní (daňový poriadok), a to:' },
    { li: ['na neobmedzený prístup k službám portálu FS', 'na prijímanie písomností doručovaných elektronickými prostriedkami', 'na elektronickú komunikáciu v rozsahu všeobecné podávanie', 'na elektronickú komunikáciu v rozsahu všetkých agend', 'na úplný prístup k spisu subjektu (prezeranie údajov a vytváranie výstupov)', 'na úplný prístup k osobnému účtu (prezeranie údajov a vytváranie výstupov)', 'na správu rolí na prístup do eKasa zóny (Administrátor, Účtovník, Prevádzkar, Technik)', 'na doručovanie elektronických úradných dokumentov do schránky splnomocnenca na ÚPVS (www.slovensko.sk)', 'na zastupovanie subjektu v oblasti spotrebných daní a autorizáciu subjektu pre spotrebné dane'] },
    { p: `V ${city} dňa ${T}` }, { sig: [sigEmp(`${C.name}\n${nm}, konateľ`)] }];

  if (id === 'pmsp') {
    const r = ctx.rep || {};
    return [{ h1: 'Splnomocnenie' }, { h2: 'Splnomocniteľ' }, { kv: [...firm, ...(d.spVs ? [['Variabilný symbol v SP', d.spVs]] : []), ['Konateľ', nm], ['Rodné číslo konateľa', d.rc ? parseRC(d.rc).fmt || d.rc : skDate(d.dob)]] },
      { p: 'týmto podľa § 31 a nasl. zákona č. 40/1964 Zb. Občiansky zákonník splnomocňuje' },
      { h2: 'Splnomocnenca' }, { kv: [['Spoločnosť', N.name], ['Sídlo', N.addr], ['IČO', N.ico], ['Zapísaná', N.or], ['V zastúpení', `${N.rep}, ${N.repRole || 'konateľ'}`], ['Bydlisko', r.addr], ['Rodné číslo', r.rc], ['Číslo OP', r.op], ['Prihlasovacie meno do eSlužieb SP', r.login], ...(ctx.test ? [['Osobné údaje zástupcu', 'v skúške sa nevypisujú']] : [])].filter(x => x[1]) },
      { p: 'na zastupovanie pred Sociálnou poisťovňou a zdravotnými poisťovňami vo všetkých činnostiach a úkonoch, ktoré súvisia s plnením povinností zamestnávateľa podľa § 231 zákona č. 461/2003 Z. z. o sociálnom poistení a podľa § 20 a § 24 zákona č. 580/2004 Z. z. o zdravotnom poistení, najmä na registráciu splnomocniteľa vrátane podpísania registračného listu zamestnávateľa, uzatvorenie dohody o používaní elektronických služieb, zasielanie registračných listov fyzických osôb, oznámení, mesačných výkazov poistného a príspevkov a evidenčných listov dôchodkového poistenia elektronicky.' },
      { p: 'Splnomocnenec je oprávnený konať vo všetkých súvisiacich veciach a splnomocniť v uvedenom rozsahu ďalšiu osobu. Splnomocnenie platí odo dňa podpisu do jeho písomného odvolania alebo vypovedania.' },
      { p: `V ${dots} dňa ${dots}` }, { sig: [{ who: `${C.name}\n${nm}, konateľ\n(úradne osvedčený alebo kvalifikovaný elektronický podpis)`, by: null }] },
      { p: 'Plnomocenstvo prijímam.' }, { sig: [{ who: `${N.name}\n${N.rep}, ${N.repRole || 'konateľ'}`, by: null }] }];
  }
  return [];
}
