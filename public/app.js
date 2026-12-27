import { STEPS, FILES, YN, steps, visible, reqOf, clean } from './shared/schema.js';
import { docList, build } from './shared/docs.js';
import { howTo } from './shared/howto.js';
import { BRANDS, setFirms, has, fill } from './shared/firms.js';
import { FIRMS } from './firm.js';
import * as R from './shared/rules.js';
import { el, brandHead } from './el.js';
setFirms(FIRMS);

const brand = document.body.dataset.brand, B = BRANDS[brand], app = document.getElementById('app');
const LANGS = [['sk', 'SK'], ['en', 'EN'], ['ua', 'UA'], ['hu', 'HU']].filter(x => B.langs.includes(x[0])), LOC = { sk: 'sk', en: 'en', ua: 'uk', hu: 'hu' };
const Q = new URLSearchParams(location.search), trial = Q.has('skuska'); // ?skuska: všetko príde len na e-mail toho, kto skúša; ?jazyk=ua otvorí jazyk
const KEY = 'onb-' + (trial ? 'skuska-' : '') + brand, store = { get() { try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch { return {}; } }, set(v) { try { sessionStorage.setItem(KEY, JSON.stringify(v)); } catch { /* súkromný režim */ } }, del() { try { sessionStorage.removeItem(KEY); } catch { /* nič */ } } };
const saved = store.get(); // rozpísané údaje prežijú prepnutie do fotoaparátu, po zatvorení karty zmiznú
let lang = saved.lang || LANGS.map(x => x[0]).find(x => x === Q.get('jazyk')) || ({ uk: 'ua', ru: 'ua', hu: 'hu', en: 'en', sk: 'sk', cs: 'sk' })[(navigator.language || 'sk').slice(0, 2)] || 'en';
if (!LANGS.some(x => x[0] === lang)) lang = LANGS[0][0];
let d = saved.d || { cit: 'SK', aC: 'SK', corrC: 'SK', kids: [] }, at = saved.at || 'firm', errs = {}, agreed = new Set(), later = new Set(saved.later || []), signed = false, busy = false, done = null;
const ups = []; let upN = 0; const T0 = Date.now() - (saved.d ? 60000 : 0);
const li = () => ({ sk: 0, en: 1, ua: 2, hu: 3 })[lang], L = a => { const s = a[li()] ?? a[0]; return typeof s === 'string' ? fill(s, brand) : s; };
if (B.company) d.company = { ...B.company }; // jeden zamestnávateľ: firma je daná nastavením
const save = () => store.set({ lang, d, at, later: [...later] });

const U = {
  trial: ['Skúška. Mzdovému oddeleniu ani do Sociálnej poisťovne nič neodíde, všetko príde len na e-mail, ktorý zadáte. Píšte vymyslené údaje.', 'Trial. Nothing goes to the payroll department or to Sociálna poisťovňa, everything comes only to the e-mail you enter. Use made-up details.', 'Тест. Нічого не надійде до відділу зарплат чи до Sociálna poisťovňa, усе прийде лише на вказаний вами e-mail. Вводьте вигадані дані.', 'Próba. Semmi nem megy a bérosztálynak vagy a Sociálna poisťovňa részére, minden csak az Ön által megadott e-mail-címre érkezik. Kitalált adatokat írjon be.'],
  h1: ['Nástupný dotazník', 'Onboarding form', 'Анкета працівника', 'Belépési kérdőív'],
  lead: ['Vyplníte ho v telefóne asi za 10 minút. Pripravte si doklad totožnosti, IBAN a kartičku poisťovne.', 'It takes about 10 minutes on your phone. Have your ID, IBAN and health insurance card ready.', 'Заповнення в телефоні займе близько 10 хвилин. Підготуйте документ, IBAN і картку медстрахування.', 'Telefonon kb. 10 perc. Készítse elő az okmányát, IBAN számát és a biztosítási kártyáját.'],
  next: ['Ďalej', 'Next', 'Далі', 'Tovább'], back: ['Späť', 'Back', 'Назад', 'Vissza'], send: ['Podpísať a odoslať', 'Sign and send', 'Підписати і надіслати', 'Aláírás és küldés'], sending: ['Odosielam...', 'Sending...', 'Надсилаю...', 'Küldés...'],
  pick: ['Vyberte', 'Select', 'Виберіть', 'Válasszon'], optional: ['nepovinné', 'optional', "необов'язково", 'nem kötelező'], nd: ['ak neviete, nechajte prázdne', "leave empty if you don't know", 'якщо не знаєте, залиште порожнім', 'ha nem tudja, hagyja üresen'],
  e_req: ['Vyplňte toto pole.', 'Please fill this in.', 'Заповніть це поле.', 'Töltse ki ezt a mezőt.'], e_opt: ['Vyberte jednu možnosť.', 'Please choose an option.', 'Виберіть варіант.', 'Válasszon egy lehetőséget.'],
  e_list: ['Ťuknite na jednu z možností pod poľom, alebo pole nechajte prázdne.', 'Tap one of the options below the field, or leave the field empty.', 'Торкніться одного з варіантів під полем або залиште поле порожнім.', 'Koppintson az egyik lehetőségre a mező alatt, vagy hagyja üresen a mezőt.'],
  chosen: ['Vybrané', 'Selected', 'Вибрано', 'Kiválasztva'], choose: ['Ťuknite na najbližšiu možnosť', 'Tap the closest option', 'Торкніться найближчого варіанта', 'Koppintson a legközelebbi lehetőségre'], noneFits: ['Nič z toho nesedí', 'None of these fit', 'Нічого не підходить', 'Egyik sem megfelelő'],
  yours: ['Napísali ste:', 'You wrote:', 'Ви написали:', 'Ön ezt írta:'], preset: ['Predvyplnili sme ju. Ak robíte niečo iné, zmeňte ju.', 'We filled this in for you. Change it if you do something else.', 'Ми заповнили це за вас. Якщо робите щось інше, змініть.', 'Ezt mi töltöttük ki. Ha mást csinál, módosítsa.'], later2: ['Zaradenie doplní mzdové oddelenie.', 'The payroll department will complete the classification.', 'Класифікацію доповнить відділ зарплат.', 'A besorolást a bérosztály egészíti ki.'],
  e_pat: ['Údaj nemá správny tvar, skontrolujte ho.', 'This does not have the right format, please check it.', 'Неправильний формат, перевірте.', 'Az adat formátuma nem megfelelő, ellenőrizze.'],
  e_rc: ['Rodné číslo nie je správne. Skontrolujte ho podľa dokladu.', 'The birth number is not valid. Check it against your ID.', 'Номер неправильний. Перевірте за документом.', 'A személyi szám hibás. Ellenőrizze az okmányon.'], e_dob: ['Dátum nesedí s rodným číslom.', 'The date does not match the birth number.', 'Дата не збігається з номером.', 'A dátum nem egyezik a személyi számmal.'],
  e_iban: ['IBAN nie je správny, asi je v ňom preklep.', 'The IBAN is not valid, there may be a typo.', 'IBAN неправильний, можливо помилка.', 'Az IBAN hibás, talán elírás.'], e_mail: ['E-mail nie je správny.', 'The e-mail is not valid.', 'E-mail неправильний.', 'Az e-mail hibás.'], e_mail2: ['E-maily sa nezhodujú.', 'The e-mails do not match.', 'E-mail не збігаються.', 'Az e-mailek nem egyeznek.'],
  e_pct: ['Zadajte percento od 1 do 100.', 'Enter a percentage from 1 to 100.', 'Введіть відсоток від 1 до 100.', 'Adjon meg 1 és 100 közötti százalékot.'],
  e_num: ['Zadajte číslo.', 'Enter a number.', 'Введіть число.', 'Számot adjon meg.'], e_date: ['Skontrolujte rok v dátume.', 'Check the year in the date.', 'Перевірте рік у даті.', 'Ellenőrizze az évszámot.'], e_firm: ['Vyberte firmu zo zoznamu.', 'Pick the company from the list.', 'Виберіть фірму зі списку.', 'Válassza ki a céget a listából.'],
  e_kid: ['Pri každej osobe vyplňte meno, priezvisko a rodné číslo alebo dátum narodenia.', 'For each person fill in first name, surname and birth number or date of birth.', 'Для кожної особи вкажіть ім’я, прізвище та номер або дату народження.', 'Minden személynél adja meg a nevet és a személyi számot vagy születési dátumot.'],
  e_file: ['Pridajte súbor alebo označte, že ho pošlete neskôr.', 'Add a file or tick that you will send it later.', 'Додайте файл або позначте, що надішлете пізніше.', 'Adjon hozzá fájlt, vagy jelölje, hogy később küldi.'], e_agree: ['Otvorte dokument a potvrďte, že ho podpisujete.', 'Open the document and confirm you are signing it.', 'Відкрийте документ і підтвердьте підпис.', 'Nyissa meg a dokumentumot, és erősítse meg az aláírást.'], e_sign: ['Podpíšte sa do poľa.', 'Please sign in the box.', 'Підпишіться у полі.', 'Írja alá a mezőben.'],
  s_none: ['Nič sme nenašli. Skúste IČO alebo časť názvu.', 'Nothing found. Try the IČO or part of the name.', 'Нічого не знайдено. Спробуйте IČO або частину назви.', 'Nincs találat. Próbálja az IČO-t vagy a név részét.'], s_err: ['Register teraz neodpovedá. Zadajte firmu ručne.', 'The register is not responding. Enter the company manually.', 'Реєстр не відповідає. Введіть фірму вручну.', 'A nyilvántartás nem válaszol. Adja meg kézzel.'], s_wait: ['Hľadám...', 'Searching...', 'Шукаю...', 'Keresés...'],
  manual: ['Zadať firmu ručne', 'Enter the company manually', 'Ввести фірму вручну', 'Cég megadása kézzel'], change: ['Zmeniť', 'Change', 'Змінити', 'Módosítás'], m_name: ['Názov firmy', 'Company name', 'Назва фірми', 'Cégnév'], m_addr: ['Sídlo firmy', 'Registered office', 'Адреса фірми', 'Székhely'],
  kid: ['Dieťa', 'Child', 'Дитина', 'Gyermek'], spouse: ['Manžel/ka', 'Spouse', 'Чоловік/дружина', 'Házastárs'], addKid: ['Pridať dieťa', 'Add a child', 'Додати дитину', 'Gyermek hozzáadása'], addSp: ['Pridať manžela/ku', 'Add spouse', 'Додати чоловіка/дружину', 'Házastárs hozzáadása'], del: ['Odstrániť', 'Remove', 'Видалити', 'Törlés'], bonus: ['Chcem na toto dieťa daňový bonus u nás', 'I want the tax bonus for this child here', 'Хочу податковий бонус на цю дитину тут', 'Kérem az adóbónuszt erre a gyermekre itt'], stud: ['Dieťa študuje po skončení povinnej školy', 'The child studies after compulsory school', 'Дитина навчається після обов’язкової школи', 'A gyermek a kötelező iskola után tanul'], noRc: ['Dátum narodenia, ak nemá rodné číslo', 'Date of birth, if there is no birth number', 'Дата народження, якщо немає номера', 'Születési dátum, ha nincs személyi szám'],
  bonusTo: ['Bonus je 100 € mesačne na dieťa do 15 rokov a 50 € do 18 rokov, najviac do zákonného percenta základu dane. Na to isté dieťa ho môže mať len jeden rodič.', 'The bonus is € 100 a month for a child under 15 and € 50 under 18, capped at a legal percentage of the tax base. Only one parent can claim it for the same child.', 'Бонус 100 € на місяць на дитину до 15 років і 50 € до 18, не більше законного відсотка бази. На одну дитину лише один з батьків.', 'A bónusz havi 100 € 15 év alatt és 50 € 18 év alatt, legfeljebb az adóalap törvényes százalékáig. Egy gyermekre csak az egyik szülő kérheti.'],
  cam: ['Odfotiť', 'Take a photo', 'Сфотографувати', 'Fényképezés'], file: ['Vybrať súbor', 'Choose a file', 'Вибрати файл', 'Fájl kiválasztása'], later: ['Pošlem neskôr', 'I will send it later', 'Надішлю пізніше', 'Később küldöm'], f_big: ['Súbor je príliš veľký (PDF najviac 3 MB). Odfoťte dokument alebo ho pošlite neskôr e-mailom.', 'The file is too large (PDF up to 3 MB). Take a photo or send it later by e-mail.', 'Файл завеликий (PDF до 3 МБ). Сфотографуйте або надішліть пізніше.', 'A fájl túl nagy (PDF legfeljebb 3 MB). Fényképezze le, vagy küldje később.'], f_type: ['Tento súbor nevieme otvoriť. Použite fotku JPG, PNG alebo PDF.', 'We cannot open this file. Use a JPG or PNG photo, or a PDF.', 'Не вдається відкрити файл. Використайте JPG, PNG або PDF.', 'A fájl nem nyitható meg. Használjon JPG, PNG vagy PDF fájlt.'], f_lead: ['Fotku urobte zhora, celý doklad, bez odleskov. Viac strán pridajte postupne.', 'Take the photo from above, whole document, no glare. Add more pages one by one.', 'Фотографуйте зверху, весь документ, без відблисків. Сторінки додавайте по черзі.', 'Felülről fényképezze, a teljes okmányt, tükröződés nélkül. Több oldalt egyenként adjon hozzá.'],
  portal: ['Potvrdenie o štúdiu si viete stiahnuť hneď: otvorte portál ministerstva školstva, zadajte rodné číslo a uložené PDF pridajte v prílohách.', 'You can download your confirmation of study right away: open the ministry portal, enter your birth number and add the saved PDF in the attachments.', 'Довідку про навчання можна завантажити одразу: відкрийте портал міністерства, введіть номер і додайте PDF у додатках.', 'Az iskolalátogatási igazolás azonnal letölthető: nyissa meg a minisztérium portálját, írja be személyi számát, és csatolja a PDF-et.'],
  portalB: ['Otvoriť portál', 'Open the portal', 'Відкрити портал', 'Portál megnyitása'],
  check: ['Skontrolujte údaje', 'Check your details', 'Перевірте дані', 'Ellenőrizze az adatokat'], edit: ['Upraviť', 'Edit', 'Змінити', 'Szerkesztés'], docs: ['Dokumenty', 'Documents', 'Документи', 'Dokumentumok'], docsL: ['Prečítajte si každý dokument a potvrďte ho. Podpis nižšie sa vloží do všetkých potvrdených dokumentov.', 'Read each document and confirm it. Your signature below is placed in every confirmed document.', 'Прочитайте кожен документ і підтвердьте. Підпис нижче буде вставлено в усі підтверджені документи.', 'Olvassa el és erősítse meg az egyes dokumentumokat. Az aláírás mindegyikbe bekerül.'],
  agree: ['Prečítal(a) som a podpisujem tento dokument', 'I have read and sign this document', 'Я прочитав(ла) і підписую цей документ', 'Elolvastam és aláírom ezt a dokumentumot'], cert: ['Tento dokument sa tu nepodpisuje. Po odoslaní ho dostanete v PDF.', 'This document is not signed here. You will get it as a PDF after sending the form.', 'Цей документ тут не підписується. Після надсилання отримаєте його у PDF.', 'Ezt a dokumentumot nem itt írja alá. Az elküldés után PDF-ben kapja meg.'], certH: ['Ako ho podpísať', 'How to sign it', 'Як його підписати', 'Hogyan írja alá'],
  sig: ['Váš podpis', 'Your signature', 'Ваш підпис', 'Az Ön aláírása'], sigL: ['Podpíšte sa prstom alebo myšou.', 'Sign with your finger or mouse.', 'Підпишіться пальцем або мишею.', 'Írja alá ujjal vagy egérrel.'], clear: ['Vymazať podpis', 'Clear signature', 'Стерти підпис', 'Aláírás törlése'],
  gdpr: ['Ako spracúvame vaše údaje', 'How we process your data', 'Як ми обробляємо ваші дані', 'Hogyan kezeljük adatait'],
  x_net: ['Nepodarilo sa odoslať. Skontrolujte internet a skúste znova, údaje ostali vyplnené.', 'Sending failed. Check your connection and try again, your answers are kept.', 'Не вдалося надіслати. Перевірте інтернет і спробуйте знову, дані збережено.', 'A küldés nem sikerült. Ellenőrizze az internetet és próbálja újra, az adatok megmaradtak.'], x_part: ['Dotazník sme dostali, ale časť príloh sa neodoslala. Pošlite ich prosím na', 'We received the form, but some attachments were not sent. Please e-mail them to', 'Анкету отримано, але частина додатків не надіслана. Надішліть їх на', 'A kérdőív megérkezett, de néhány melléklet nem. Kérjük, küldje el ide:'],
  ok: ['Hotovo, dotazník sme dostali', 'Done, we have your form', 'Готово, анкету отримано', 'Kész, megkaptuk a kérdőívet'], okC: ['Kópiu sme poslali na', 'We sent a copy to', 'Копію надіслано на', 'A másolatot elküldtük ide:'], okN: ['Kópiu e-mailom sa nepodarilo poslať, stiahnite si dokumenty tu.', 'The e-mail copy could not be sent, please download the documents here.', 'Копію не вдалося надіслати, завантажте документи тут.', 'A másolatot nem sikerült elküldeni, töltse le itt.'], okL: ['Ešte nám pošlite', 'Please still send us', 'Ще надішліть', 'Küldje még el'], okS: ['Treba podpísať mimo aplikácie', 'To be signed outside the app', 'Підписати поза застосунком', 'Az alkalmazáson kívül aláírandó'], ref: ['Číslo podania', 'Reference', 'Номер подання', 'Hivatkozási szám'],
  kw: ['Ak vám {firma} neporadil inak, zadajte 60 € mesačne.', 'Unless {firma} advised otherwise, enter € 60 a month.', 'Якщо {firma} не порадив інакше, вкажіть 60 € на місяць.', 'Ha a {firma} mást nem tanácsolt, adjon meg havi 60 €-t.'],
  noVyh: ['Tlačivo na nezdaniteľnú časť a daňový bonus vám dá podpísať mzdové oddelenie samostatne.', 'The payroll department will give you the form for the tax allowance and child bonus separately.', 'Форму на неоподатковувану частину та бонус на дітей надасть відділ зарплат окремо.', 'Az adómentes részre és a gyermekbónuszra vonatkozó nyomtatványt a bérosztály külön adja.'],
  setup: ['Formulár ešte nie je nastavený. Kontaktujte, prosím, svojho zamestnávateľa.', 'This form has not been set up yet. Please contact your employer.', 'Форму ще не налаштовано. Зверніться до свого роботодавця.', 'Az űrlap még nincs beállítva. Kérjük, forduljon munkáltatójához.'],
  noTrial: ['Skúšobný režim je vypnutý. Zapína sa v nastavení aplikácie.', 'Trial mode is switched off. It is enabled in the settings of the app.', 'Тестовий режим вимкнено. Він вмикається в налаштуваннях.', 'A próbaüzem ki van kapcsolva. Az alkalmazás beállításaiban kapcsolható be.'],
  x_trial: ['Na tento e-mail sa skúšobné podanie poslať nedá, nie je v nastavení aplikácie.', 'A trial cannot be sent to this e-mail, it is not listed in the settings of the app.', 'На цей e-mail тест надіслати не можна, його немає в налаштуваннях.', 'Erre az e-mailre nem küldhető próba, nincs a beállításokban.'],
  x_limit: ['Formulár je teraz preťažený. Skúste to o hodinu, údaje ostali vyplnené.', 'The form is overloaded right now. Try again in an hour, your answers are kept.', 'Форма зараз перевантажена. Спробуйте за годину, дані збережено.', 'Az űrlap most túlterhelt. Próbálja egy óra múlva, a válaszai megmaradtak.'],
  y26: ['Pri nástupe v roku 2026 vám tlačivo na daň pošle mzdové oddelenie samostatne.', 'For a start in 2026 the payroll department sends the tax form separately.', 'Для початку у 2026 році податкову форму надішле відділ зарплат окремо.', '2026-os kezdésnél az adónyomtatványt a bérosztály külön küldi.'],
};
const u = k => L(U[k]);
const ADV = {
  t: { yes: ['Vyhlásenie sa vám oplatí podpísať', 'Signing the declaration pays off for you', 'Вам вигідно підписати заяву', 'Önnek megéri aláírni'], warn: ['Zvážte, či podpísať', 'Think twice before signing', 'Подумайте, чи підписувати', 'Fontolja meg az aláírást'], no: ['Vyhlásenie u nás nepodpisujte', 'Do not sign the declaration with us', 'Не підписуйте заяву у нас', 'Nálunk ne írja alá'] },
  ok: [f => `Každý mesiac sa vám nezdaní ${f.m}, na dani tak zaplatíte asi o ${f.s} menej. Bez podpisu dostanete peniaze späť až po skončení roka.`, f => `${f.m} of your pay is tax-free each month, so you pay about ${f.s} less tax. Without signing you get the money back only after the year ends.`, f => `Щомісяця не оподатковується ${f.m}, податок менший приблизно на ${f.s}. Без підпису гроші повернуться лише після кінця року.`, f => `Havonta ${f.m} adómentes, így kb. ${f.s}-val kevesebb adót fizet. Aláírás nélkül csak az év végén kapja vissza.`],
  one: [() => 'Podpísať ho môžete len u jedného zamestnávateľa naraz. Vyberte toho, kde zarábate viac.', () => 'You can sign it with only one employer at a time. Choose the one where you earn more.', () => 'Підписати можна лише в одного роботодавця. Виберіть того, де заробляєте більше.', () => 'Egyszerre csak egy munkáltatónál írhatja alá. Azt válassza, ahol többet keres.'],
  else: [() => 'Už ho máte podpísané inde. Ak by ste ho podpísali aj u nás, daňovú výhodu by ste čerpali dvakrát a po roku by ste ju vracali. Ak to chcete zmeniť, najprv vyhlásenie u druhého zamestnávateľa odvolajte.', () => 'You have already signed it elsewhere. Signing here too would give you the allowance twice and you would have to pay it back after the year. To switch, first withdraw it at the other employer.', () => 'Ви вже підписали в іншому місці. Якщо підпишете і тут, пільга буде подвійною і після року її доведеться повернути. Щоб змінити, спершу відкличте там.', () => 'Már máshol aláírta. Ha itt is aláírja, kétszer kapná a kedvezményt, és év végén vissza kellene fizetnie. Váltáshoz előbb ott vonja vissza.'],
  unsure: [() => 'Najprv si overte u druhého zamestnávateľa, či ste ho nepodpísali tam. Dva podpisy znamenajú doplatok dane.', () => 'First check with your other employer whether you signed it there. Two signatures mean extra tax to pay.', () => 'Спершу перевірте в іншого роботодавця, чи не підписали там. Два підписи означають доплату податку.', () => 'Előbb kérdezze meg a másik munkáltatót, nem írta-e alá ott. Két aláírás adóhátralékot jelent.'],
  pension: [() => 'Kto k 1. januáru poberal starobný, predčasný alebo výsluhový dôchodok, túto časť mesačne neuplatňuje. Ak je váš ročný dôchodok nižší ako nezdaniteľná časť, rozdiel si uplatníte po skončení roka.', () => 'If you were receiving an old-age, early or service pension on 1 January, you do not claim this monthly. If your yearly pension is lower than the allowance, you claim the difference after the year ends.', () => 'Хто на 1 січня отримував пенсію за віком, дострокову або за вислугу, щомісяця не застосовує. Якщо річна пенсія менша, різницю застосуєте після року.', () => 'Aki január 1-jén öregségi, előrehozott vagy szolgálati nyugdíjat kapott, havonta nem kérheti. Ha az éves nyugdíj kisebb az adómentes résznél, a különbözetet év végén kérheti.'],
  nonres: [() => 'Ako daňový nerezident si ju mesačne uplatniť nemôžete, len po skončení roka v daňovom priznaní.', () => 'As a tax non-resident you cannot claim it monthly, only after the year in a tax return.', () => 'Як податковий нерезидент ви не можете застосовувати щомісяця, лише після року в декларації.', () => 'Adóügyi külföldiként havonta nem kérheti, csak év végén a bevallásban.'],
  high: [f => `Od príjmu približne ${f.g} hrubého mesačne sa ročná nezdaniteľná časť znižuje. Ak podpíšete, po ročnom zúčtovaní alebo daňovom priznaní budete podľa zadaného príjmu doplácať asi ${f.due}. Celkovo zaplatíte rovnakú daň, len v inom čase. Ak nechcete doplácať, nepodpisujte.`, f => `From about ${f.g} gross a month the yearly allowance shrinks. If you sign, you will owe about ${f.due} after the annual settlement or tax return, based on the income you entered. The total tax is the same, only the timing differs. If you do not want to owe tax, do not sign.`, f => `Від доходу приблизно ${f.g} брутто на місяць річна пільга зменшується. Якщо підпишете, після річного розрахунку доплатите близько ${f.due}. Загальний податок однаковий, відрізняється лише час. Якщо не хочете доплачувати, не підписуйте.`, f => `Kb. havi bruttó ${f.g} felett az éves adómentes rész csökken. Ha aláírja, az éves elszámolás után kb. ${f.due} hátraléka lesz. Az összes adó ugyanannyi, csak az időpont más. Ha nem akar pótolni, ne írja alá.`],
};
const DOCX = {
  dotaznik: ['Všetky vaše odpovede a informácia o osobných údajoch.', 'All your answers and the data protection notice.', 'Усі ваші відповіді та інформація про дані.', 'Az összes válasza és az adatvédelmi tájékoztató.'],
  vyhlasenie: ['Uplatňujete si ním nižšiu daň každý mesiac, prípadne bonus na deti.', 'Claims lower monthly tax and, if selected, the child bonus.', 'Застосовує нижчий щомісячний податок і бонус на дітей.', 'Alacsonyabb havi adót és gyermekbónuszt kér vele.'],
  oop: ['Oznamujete, že výnimku z odvodov chcete na tejto dohode.', 'Notifies that you want the contribution relief on this agreement.', 'Повідомляє, що пільга зі внесків діє на цю угоду.', 'Bejelenti, hogy a járulékkedvezményt erre kéri.'],
  zpmin: ['Oznamujete, že máte viac zamestnávateľov a odvod do minima tu netreba dopĺňať.', 'Notifies that you have several employers and no top-up to the minimum is needed here.', 'Повідомляє, що у вас кілька роботодавців і доплата до мінімуму тут не потрібна.', 'Bejelenti, hogy több munkáltatója van, itt nem kell kiegészítés.'],
  vf: ['Zmluva medzi vami ako konateľom a firmou o odmene.', 'Agreement between you as director and the company on your fee.', 'Договір між вами як директором і фірмою про винагороду.', 'Szerződés Ön mint ügyvezető és a cég között a díjazásról.'], pz: ['Pracovná zmluva medzi vami a firmou.', 'Employment contract between you and the company.', 'Трудовий договір між вами і фірмою.', 'Munkaszerződés Ön és a cég között.'],
  schvalenie: ['Zmluvu konateľa musí schváliť valné zhromaždenie alebo jediný spoločník.', 'The director contract must be approved by the general meeting or the sole shareholder.', 'Договір директора мають затвердити загальні збори або єдиний учасник.', 'Az ügyvezetői szerződést a közgyűlésnek vagy az egyedüli tulajdonosnak jóvá kell hagynia.'], pmdu: ['{firma} bude firmu zastupovať na daňovom úrade.', '{firma} will represent the company at the tax office.', '{firma} представлятиме фірму в податковій.', 'A {firma} képviseli a céget az adóhivatalnál.'], pmsp: ['{firma} bude firmu zastupovať v Sociálnej poisťovni a zdravotných poisťovniach.', '{firma} will represent the company at the social and health insurers.', '{firma} представлятиме фірму в соціальному та медичному страхуванні.', 'A {firma} képviseli a céget a társadalom- és egészségbiztosítóknál.'],
};

// ── pomôcky ──
let names; const country = c => { names ||= {}; names[lang] ||= new Intl.DisplayNames([LOC[lang]], { type: 'region' }); return names[lang].of(c); };
const CC = 'SK CZ UA HU PL AT DE RO RS VN BG HR SI IT FR ES PT GB IE NL BE LU DK SE NO FI IS EE LV LT CH LI GR CY MT TR GE AM AZ MD BY RU KZ UZ KG TJ TM BA ME MK AL XK IN NP BD LK PK AF IR IQ SY LB IL JO PS AE SA YE QA KW EG TN MA DZ LY NG GH CM KE ET UG TZ ZA CN TW KR JP MN TH PH ID MY SG KH LA MM US CA MX CU BR AR CL CO PE EC VE BO PY UY DO GT HN AU NZ'.split(' ');
const cache = {}; const data = n => cache[n] ||= fetch(`/data/${n}.json`).then(r => r.json()).catch(e => { delete cache[n]; throw e; });
const debounce = (f, t) => { let h; return (...a) => { clearTimeout(h); h = setTimeout(() => f(...a), t); }; };
const cur = () => { const S = steps(d, brand); let i = S.findIndex(s => s.id === at); if (i < 0) i = 0; return [S, i]; };
const kon = () => { const c = d.company; if (!R.isKon(d) || !c?.kon) return; const w = R.norm(`${d.fn} ${d.ln}`).split(' '), hit = c.kon.find(k => { const t = R.norm(k.n).split(' '); return w.every(x => t.includes(x)); }); d._kon = c.kon.length ? { found: !!hit } : undefined; c.konFrom = hit?.from || ''; };

function set(k, v, re) { d[k] = v; delete errs[k]; if (k === 'rc') { const p = R.parseRC(v); if (p.ok && !d.dob) { d.dob = p.dob; re = true; } } save(); if (re) refresh(); }
// Po zmene odpovede sa len ukážu alebo skryjú otázky, klávesnica v telefóne ostane otvorená.
function refresh() { const a = document.activeElement?.id; const y = scrollY; draw(); if (a) document.getElementById(a)?.focus({ preventScroll: true }); scrollTo(0, y); }
// Prekreslenie uprostred ťuknutia by ťuknutie zahodilo (ďalšie pole, voľba, Ďalej). Počká sa, kým sa dokončí.
let pressed = false, waiting = false;
const flush = () => { if (waiting) { waiting = false; refresh(); } };
addEventListener('mousedown', () => { pressed = true; }, true);
for (const e of ['mouseup', 'dragend', 'blur']) addEventListener(e, ev => { if (e === 'blur' && ev.target !== window) return; pressed = false; setTimeout(flush); }, true);
const soon = () => { waiting = true; if (!pressed) setTimeout(flush); };

// ── polia ──
function wrapF(f, body, group) {
  const req = reqOf(f, d, brand), e = errs[f.k], id = 'f-' + f.k;
  const lab = f.l && el(group ? 'legend' : 'label', group ? {} : { htmlFor: id }, L(f.l), !req && f.type !== 'check' ? el('span', { className: 'opt', text: ` (${f.nd ? u('nd') : u('optional')})` }) : null);
  const h = f.k === 'wage' && R.isKon(d) && has(brand, 'contracts') ? u('kw') : f.h && L(f.h), hint = h && el('p', { className: 'hint', id: id + '-h', text: h });
  return el(group ? 'fieldset' : 'div', { className: `f${f.w ? ' h' : ''}${['date', 'email', 'tel', 'iban', 'sel'].includes(f.type) ? ' wide' : ''}${e ? ' bad' : ''}`, 'data-k': f.k }, lab, group && hint, body, !group && hint, e && el('p', { className: 'err', role: 'alert', text: e }));
}
const inp = (f, a = {}) => el('input', { id: 'f-' + f.k, type: 'text', value: d[f.k] || '', placeholder: f.ph || '', autocomplete: f.ac || 'off', inputmode: f.mode, 'aria-describedby': f.h && 'f-' + f.k + '-h', oninput: e => set(f.k, e.target.value), ...a });
const deps = f => STEPS.some(s => s.f.some(x => x.k !== f.k && (x.show || typeof x.req === 'function') && String(x.show || '') .concat(String(x.req || '')).includes('.' + f.k)));

const F = {
  text: f => wrapF(f, inp(f, { onchange: () => deps(f) && soon() })),
  num: f => wrapF(f, inp(f, { inputmode: 'decimal', onchange: soon })),
  tel: f => wrapF(f, inp(f, { type: 'tel', inputmode: 'tel' })),
  email: f => wrapF(f, inp(f, { type: 'email', inputmode: 'email', autocapitalize: 'none', spellcheck: false })),
  rc: f => wrapF(f, inp(f, { inputmode: 'numeric', maxLength: 11, oninput: e => { const c = e.target.value.replace(/\D/g, '').slice(0, 10); e.target.value = c.length > 6 ? c.slice(0, 6) + '/' + c.slice(6) : c; set(f.k, e.target.value, c.length === 10 && !d.dob && R.parseRC(c).ok); } })),
  iban: f => { const n = R.bankOf(d[f.k]), b = el('p', { className: 'hint', text: n }); const w = wrapF(f, inp(f, { autocapitalize: 'characters', spellcheck: false, placeholder: 'SK00 0000 0000 0000 0000 0000', oninput: e => { const v = e.target.value, p = e.target.selectionStart === v.length; if (p) e.target.value = R.ibanFmt(v); set(f.k, e.target.value); b.textContent = R.bankOf(e.target.value); } })); w.append(b); return w; },
  date: f => wrapF(f, inp(f, { type: 'date', min: '1920-01-01', max: '2099-12-31', onchange: e => { const v = e.target.value; set(f.k, v); if (!v || v >= '1000') soon(); } })),
  check: f => el('div', { className: 'f', 'data-k': f.k }, el('label', { className: 'chk' }, el('input', { type: 'checkbox', id: 'f-' + f.k, checked: !!d[f.k], onchange: e => set(f.k, e.target.checked, true) }), el('span', { text: L(f.l) })), f.h && el('p', { className: 'hint', text: L(f.h) })),
  opt: f => wrapF(f, el('div', { className: 'opts' }, f.o.map((o, i) => el('label', {}, el('input', { type: 'radio', name: f.k, id: `f-${f.k}${i ? '-' + i : ''}`, value: o[0], checked: d[f.k] === o[0], onchange: () => { set(f.k, o[0]); if (f.k === 'role' && o[0] === 'kon') konDefaults(); if (f.k === 'wpKind') seat(); refresh(); } }), el('span', { text: L(o[1]) })))), true),
  yn: f => F.opt({ ...f, o: YN }),
  sel: f => wrapF(f, el('select', { id: 'f-' + f.k, onchange: e => { d[f.k] = e.target.value; if (f.k === 'konType') konDefaults(); set(f.k, e.target.value, true); } }, el('option', { value: '', text: u('pick') }), f.o.map(o => el('option', { value: o[0], text: L(o[1]), selected: d[f.k] === o[0] })))),
  country: f => wrapF(f, el('select', { id: 'f-' + f.k, onchange: e => set(f.k, e.target.value, true) }, el('option', { value: '', text: u('pick') }), CC.map(c => el('option', { value: c, text: country(c), selected: d[f.k] === c })))),
  company: companyF, isco: iscoF, obec: obecF, kids: kidsF, files: filesF, advice: adviceF, sign: signF,
  portal: () => el('div', { className: 'f' }, el('div', { className: 'box' }, el('p', { text: u('portal') }), el('a', { className: 'lnk', href: 'https://www.potvrdeniaonavsteveskoly.sk/', target: '_blank', rel: 'noopener noreferrer', text: u('portalB') }))),
};
function konDefaults() { d.konType ||= 'vf'; if (!d.pos && !R.konVf(d)) { d.pos = 'konateľ, výkonný riaditeľ'; d.isco = '1120002'; d.iscoName = 'Výkonný riaditeľ'; d.iscoGuess = true; d._isco = 'auto'; } d.wageUnit ||= 'm'; save(); }
async function seat() {
  if (d.wp && !d._wpAuto) return; const O = await data('obce').catch(() => null); if (!O) return; let r = null;
  if (d.wpKind === 'seat') r = O.find(x => x[0] === d.company?.code) || only(O, d.company?.city); else if (d.wpKind === 'home') { d.wpCountry ||= d.aC || 'SK'; r = only(O, d.aM); }
  d.wp = r ? r[1] : ''; d.wpCode = r ? r[0] : ''; d._wpAuto = true; save(); refresh();
}
const only = (O, n) => { const m = O.filter(x => R.norm(x[1]) === R.norm(n)); return m.length === 1 ? m[0] : null; };

function companyF(f) {
  if (B.company) return wrapF({ ...f, h: null, l: STEPS[0].t }, el('div', { className: 'picked' }, el('div', {}, el('b', { text: B.company.name }), el('small', { text: `IČO ${B.company.ico}, ${B.company.addr}` }))));
  const c = d.company, box = el('div'), out = el('div', { 'aria-live': 'polite' });
  if (c?.name && !c.edit) return wrapF(f, el('div', { className: 'picked' }, el('div', {}, el('span', { className: 'ok', text: u('chosen') }), el('b', { text: c.name }), el('small', { text: [c.ico && 'IČO ' + c.ico, c.addr].filter(Boolean).join(', ') })), el('button', { type: 'button', className: 'lnk', text: u('change'), onclick: () => { d.company = null; save(); refresh(); } })));
  if (c?.edit) { const m = (k, l, a) => el('div', { className: 'f' }, el('label', { htmlFor: 'm-' + k, text: l }), el('input', { id: 'm-' + k, value: c[k] || '', oninput: e => { c[k] = e.target.value; delete errs.company; save(); }, ...a })); return wrapF(f, el('div', { className: 'grid' }, m('name', u('m_name')), m('ico', 'IČO', { inputmode: 'numeric' }), m('addr', u('m_addr')))); }
  const show = L2 => out.replaceChildren(L2.length ? el('div', { className: 'list' }, L2.map(r => el('button', { type: 'button', onclick: () => choose(r) }, r.name, el('small', { text: `IČO ${r.ico}, ${r.addr}` })))) : el('p', { className: 'hint', text: u('s_none') }));
  let n = 0; const go = debounce(async q => { const my = ++n; if (q.trim().length < 3) return out.replaceChildren(); out.replaceChildren(el('p', { className: 'hint', text: u('s_wait') })); try { const r = await fetch('/api/company?q=' + encodeURIComponent(q)); if (!r.ok) throw 0; const j = await r.json(); if (my === n) show(j); } catch { if (my === n) out.replaceChildren(el('p', { className: 'err', text: u('s_err') })); } }, 600);
  const choose = async r => { d.company = { ...r }; delete errs.company; save(); refresh(); try { const j = await (await fetch('/api/company?id=' + r.id)).json(); if (d.company?.id === r.id && j.kon) { d.company.kon = j.kon; save(); } } catch { /* nepovinné overenie */ } };
  box.append(el('input', { id: 'f-company', type: 'search', placeholder: 'ABC s. r. o. / 12345678', autocomplete: 'off', oninput: e => go(e.target.value) }), out, el('button', { type: 'button', className: 'lnk', text: u('manual'), onclick: () => { d.company = { edit: true }; save(); refresh(); document.getElementById('m-name')?.focus(); } }));
  return wrapF(f, box);
}
// Vybraná možnosť nahradí pole, aby bolo na prvý pohľad jasné, že výber prebehol.
const picked = (f, title, sub, change) => wrapF({ ...f, h: null }, el('div', { className: 'picked' }, el('div', {}, el('span', { className: 'ok', text: u('chosen') }), el('b', { text: title }), sub && el('small', { text: sub })), el('button', { type: 'button', className: 'lnk', id: 'f-' + f.k, text: u('change'), onclick: () => { change(); save(); refresh(); const n = document.getElementById('f-' + f.k); n?.focus(); n?.select?.(); } })));
const options = (out, items) => out.replaceChildren(items.length ? el('div', {}, el('p', { className: 'lab pickh', text: u('choose') }), el('div', { className: 'list' }, items)) : '');
const settle = f => { save(); refresh(); document.querySelector(`[data-k="${f.k}"] .picked`)?.scrollIntoView({ block: 'nearest' }); document.getElementById('f-' + f.k)?.focus({ preventScroll: true }); };
function iscoF(f) {
  if (d._isco && d.pos) return picked(f, d._isco === 'pick' ? d.iscoName : d.pos, d._isco === 'pick' ? (R.norm(d.pos) !== R.norm(d.iscoName) ? `${u('yours')} ${d.pos}` : '') : d._isco === 'auto' ? u('preset') : u('later2'), () => { delete d._isco; });
  const out = el('div', { 'aria-live': 'polite' });
  const run = async q => {
    if (R.norm(q).length < 2) { delete d.isco; delete d.iscoName; delete d.iscoGuess; save(); return out.replaceChildren(); }
    const I = await data('isco').catch(() => []), r = R.iscoSearch(q, I), top = r[0]; if (q !== (d.pos || '')) return;
    if (top) { d.isco = top[0]; d.iscoName = top[1]; d.iscoGuess = true; } else { delete d.isco; delete d.iscoName; delete d.iscoGuess; } save();
    options(out, [...r.map(x => el('button', { type: 'button', text: x[1], onclick: () => { d.isco = x[0]; d.iscoName = x[1]; delete d.iscoGuess; if (R.norm(d.pos).length < 4 || R.norm(x[1]).includes(R.norm(d.pos))) d.pos = x[1]; d._isco = 'pick'; delete errs.pos; settle(f); } })), el('button', { type: 'button', className: 'other', text: u('noneFits'), onclick: () => { d._isco = 'none'; delete errs.pos; settle(f); } })]);
  }, go = debounce(run, 200);
  const w = wrapF(f, inp(f, { oninput: e => { set(f.k, e.target.value); go(e.target.value); } })); w.append(out); if (d.pos) run(d.pos); return w;
}
function obecF(f) {
  if (d.wpCode && d.wp) return picked(f, d.wp, '', () => { delete d.wpCode; delete d._wpAuto; });
  const out = el('div', { 'aria-live': 'polite' });
  const go = async (q, own) => { const O = await data('obce').catch(() => []), r = R.obecSearch(q, O); if (own && q !== (d.wp || '')) return; options(out, r.map(x => el('button', { type: 'button', onclick: () => { d.wp = x[1]; d.wpCode = x[0]; delete d._wpAuto; delete errs.wp; settle(f); } }, x[1], el('small', { text: x[2] })))); };
  if (d.wp) go(d.wp, true); else if (d.wpKind === 'seat' && d.company?.city) go(d.company.city);
  const w = wrapF(f, inp(f, { oninput: e => { set(f.k, e.target.value); delete d._wpAuto; go(e.target.value, true); } })); w.append(out); return w;
}
function kidsF(f) {
  d.kids ||= []; if (!d.kids.length) d.kids.push({ rel: 'ch', ln: d.ln || '' });
  const ch = (k, key, l, a = {}) => el('div', { className: 'f h' }, el('label', { htmlFor: `k${d.kids.indexOf(k)}-${key}`, text: l }), el('input', { id: `k${d.kids.indexOf(k)}-${key}`, value: k[key] || '', autocomplete: 'off', oninput: e => { k[key] = e.target.value; delete errs.kids; save(); }, ...a }));
  const cb = (k, key, l) => el('label', { className: 'chk f' }, el('input', { type: 'checkbox', checked: k[key] === 'y', onchange: e => { k[key] = e.target.checked ? 'y' : 'n'; save(); refresh(); } }), el('span', { text: l }));
  const add = rel => { d.kids.push({ rel, ln: d.ln || '' }); save(); refresh(); };
  const fl = k => k;
  return el('div', { className: 'f' + (errs.kids ? ' bad' : ''), 'data-k': 'kids' }, el('p', { className: 'hint', text: u('bonusTo'), style: 'margin:0 0 12px' }),
    d.kids.map((k, i) => el('div', { className: 'kid' }, el('div', { className: 'top' }, el('b', { text: k.rel === 'sp' ? u('spouse') : u('kid') }), el('button', { type: 'button', className: 'lnk', text: u('del'), onclick: () => { d.kids.splice(i, 1); if (!d.kids.length) d.hasKids = 'n'; save(); refresh(); } })),
      el('div', { className: 'grid' }, ch(k, 'fn', L(STEPS[1].f[0].l)), ch(k, 'ln', L(STEPS[1].f[1].l)), ch(fl(k), 'rc', L(['Rodné číslo', 'Birth number', 'Ідентифікаційний номер', 'Személyi szám']), { inputmode: 'numeric', maxLength: 11 }), !k.rc && ch(k, 'dob', u('noRc'), { type: 'date' }), k.rel !== 'sp' && cb(k, 'bonus', u('bonus')), k.rel !== 'sp' && cb(k, 'stud', u('stud'))))),
    errs.kids && el('p', { className: 'err', role: 'alert', text: errs.kids }), el('div', { className: 'opts' }, el('button', { type: 'button', className: 'btn sec', text: u('addKid'), onclick: () => add('ch') }), !d.kids.some(k => k.rel === 'sp') && el('button', { type: 'button', className: 'btn sec', text: u('addSp'), onclick: () => add('sp') })));
}
function adviceF() {
  if (R.year(d) < 2027 || has(brand, 'noVyh')) return el('div', { className: 'f' }, el('div', { className: 'box', text: u(has(brand, 'noVyh') ? 'noVyh' : 'y26') }));
  if (d.other === 'y' && d.otherKind !== 'szco' && !d.vyhElse) return el('span');
  const a = R.nczdAdvice(d), e = x => R.eur(x).replace(/,00/, ''), f = { m: e(a.f.monthly), s: e(Math.round(a.f.monthly * .19)), g: e(Math.floor(a.f.grossLimit / 10) * 10), due: e(a.f.due) };
  return el('div', { className: 'f', 'aria-live': 'polite' }, el('div', { className: 'box' + (a.code === 'warn' ? ' warn' : a.code === 'no' ? ' no' : '') }, el('p', {}, el('b', { text: L(ADV.t[a.code]) })), a.why.map(w => el('p', { text: L(ADV[w])(f) })), a.code === 'yes' && !a.why.includes('ok') && el('p', { text: L(ADV.ok)(f) })));
}

// ── prílohy: fotku zmenšíme v telefóne, aby prešla e-mailom ──
const askFiles = () => { d._age = R.ageOn(d.dob, d.start); return FILES.filter(f => f.show(d, brand)); };
async function shrink(file) {
  const h = new Uint8Array(await file.slice(0, 5).arrayBuffer()); if (h[0] === 0x25 && h[1] === 0x50) { if (file.size > 3e6) throw 'f_big'; return file; }
  let b; try { b = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { throw 'f_type'; }
  for (const [max, q] of [[1900, .8], [1600, .7], [1300, .6]]) { const k = Math.min(1, max / Math.max(b.width, b.height)), c = el('canvas', { width: Math.round(b.width * k), height: Math.round(b.height * k) }), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height); const o = await new Promise(r => c.toBlob(r, 'image/jpeg', q)); if (o && o.size < 1.2e6) return o; }
  throw 'f_big';
}
function filesF() {
  return el('div', { className: 'f' }, el('p', { className: 'hint', text: u('f_lead'), style: 'margin:0 0 14px' }), askFiles().map(f => {
    const mine = ups.filter(x => x.kind === f.k), add = async e => { const L2 = [...e.target.files]; e.target.value = ''; for (const x of L2) { try { const b = await shrink(x); ups.push({ id: ++upN, kind: f.k, label: f.l[0], name: x.name, blob: b, url: b.type === 'image/jpeg' ? URL.createObjectURL(b) : '' }); later.delete(f.k); delete errs['u-' + f.k]; } catch (m) { errs['u-' + f.k] = U[m] ? u(m) : u('f_type'); } } save(); refresh(); };
    return el('div', { className: 'up' + (errs['u-' + f.k] ? ' bad' : ''), 'data-k': 'u-' + f.k }, el('div', { className: 'lab' }, L(f.l), !f.must && el('span', { className: 'opt', text: ` (${u('optional')})` })),
      el('div', { className: 'row' }, el('label', { className: 'btn sec' }, u('cam'), el('input', { type: 'file', accept: 'image/*', capture: 'environment', 'aria-label': `${u('cam')}: ${L(f.l)}`, onchange: add })), el('label', { className: 'btn sec' }, u('file'), el('input', { type: 'file', accept: 'image/*,application/pdf', multiple: true, 'aria-label': `${u('file')}: ${L(f.l)}`, onchange: add }))),
      mine.length ? el('ul', { className: 'files' }, mine.map(x => el('li', {}, x.url ? el('img', { src: x.url, alt: '' }) : el('i', { text: 'PDF' }), el('span', { text: x.name }), el('button', { type: 'button', className: 'lnk', text: u('del'), onclick: () => { ups.splice(ups.indexOf(x), 1); refresh(); } })))) : f.must && el('label', { className: 'chk' }, el('input', { type: 'checkbox', checked: later.has(f.k), onchange: e => { e.target.checked ? later.add(f.k) : later.delete(f.k); delete errs['u-' + f.k]; save(); refresh(); } }), el('span', { text: `${u('later')} (${B.contact})` })),
      errs['u-' + f.k] && el('p', { className: 'err', role: 'alert', text: errs['u-' + f.k] }));
  }));
}

// ── kontrola a podpis ──
const guide = (id, open) => { const g = howTo(id, d, brand, lang); return g && el('div', { className: 'guide' }, el('b', { text: u('certH') }), el('p', { text: g.p }), g.ways.map((w, i) => w.t ? el('details', { open: open || i === 0 }, el('summary', { text: w.t }), el('ol', {}, w.s.map(s => el('li', { text: s })))) : w.s.map(s => el('p', { text: s })))); };
const html = blocks => el('div', { className: 'paper', lang: 'sk', tabIndex: 0 }, blocks.map(b => b.h1 ? el('h4', { text: b.h1 }) : b.h2 ? el('h5', { text: b.h2 }) : b.c ? el('p', { className: 'c', text: b.c }) : b.p ? el('p', { text: b.p }) : b.note ? el('p', { className: 'hint', text: b.note }) : b.kv ? el('table', {}, b.kv.map(r => el('tr', {}, el('td', { text: r[0] }), el('td', { text: r[1] })))) : b.li ? el(b.num ? 'ol' : 'ul', {}, b.li.map(t => el('li', { text: t }))) : b.sig ? b.sig.map(s => el('div', { className: 's', text: s.who })) : null));
const showVal = f => { const v = d[f.k]; if (f.type === 'yn') return L((YN.find(o => o[0] === v) || [0, ['']])[1]); if (f.o) return L((f.o.find(o => o[0] === v) || [0, ['']])[1]); if (f.type === 'date') return R.skDate(v); if (f.type === 'country') return v && country(v); if (f.type === 'check') return v ? '✓' : ''; if (f.type === 'company') return v?.name; if (f.type === 'kids') return R.kids(d).map(k => `${k.fn || ''} ${k.ln || ''}`).join(', '); if (f.type === 'isco') return [v, d.isco].filter(Boolean).join(', '); if (f.type === 'iban') return R.ibanFmt(v); return v; };
let pad = null, strokes = [];
function signF() {
  kon(); const c = clean(d, brand), docs = docList(c, brand), today = new Date().toLocaleDateString('sv-SE');
  const sum = el('div', { className: 'sum' }, steps(d, brand).filter(s => !['docs', 'sign'].includes(s.id)).map(s => { const rows = s.f.filter(f => !f.np && visible(f, d, brand)).map(f => [f, showVal(f)]).filter(r => r[1]); return rows.length ? [el('h3', {}, L(s.t), el('button', { type: 'button', className: 'lnk', text: u('edit'), 'aria-label': `${u('edit')}: ${L(s.t)}`, onclick: () => goTo(s.id) })), el('dl', {}, rows.flatMap(([f, v]) => [el('dt', { text: L(f.type === 'company' && B.company ? STEPS[0].t : f.l).replace(/\?$/, '') }), el('dd', { text: v })]))] : []; }));
  const dl = docs.map(x => el('details', { className: 'doc', 'data-k': 'a-' + x.id, ontoggle: e => { if (e.target.open) open.add(x.id); else open.delete(x.id); }, open: open.has(x.id) }, el('summary', {}, x.title, el('small', { text: L(DOCX[x.id]) })), html(build(x.id, c, brand, { today }))));
  const items = docs.map((x, i) => el('div', { 'data-k': 'a-' + x.id }, dl[i], el('div', { className: 'agree' + (errs['a-' + x.id] ? ' bad' : '') }, x.how === 'cert' ? el('div', {}, el('p', { className: 'hint', text: u('cert'), style: 'margin:0' }), guide(x.id)) : el('label', { className: 'chk' }, el('input', { type: 'checkbox', checked: agreed.has(x.id), onchange: e => { e.target.checked ? agreed.add(x.id) : agreed.delete(x.id); delete errs['a-' + x.id]; } }), el('span', { text: u('agree') })), errs['a-' + x.id] && el('p', { className: 'err', role: 'alert', text: errs['a-' + x.id] }))));
  const cv = el('canvas', { 'aria-label': u('sig'), role: 'img' }); pad = cv;
  requestAnimationFrame(() => initPad(cv));
  return el('div', { className: 'f' }, el('h2', { text: u('check'), style: 'margin-top:0' }), sum, el('h2', { text: u('docs') }), el('p', { className: 'hint', text: u('docsL') }), items,
    el('h2', { text: u('sig') }), el('p', { className: 'hint', text: u('sigL'), style: 'margin:0 0 8px' }), el('div', { className: 'pad' + (errs.sign ? ' bad' : ''), 'data-k': 'sign' }, cv), errs.sign && el('p', { className: 'err', role: 'alert', text: errs.sign }), el('button', { type: 'button', className: 'lnk', text: u('clear'), onclick: () => { strokes = []; signed = false; paint(); } }),
    el('input', { className: 'hp', tabIndex: -1, autocomplete: 'off', name: 'website', id: 'website', 'aria-hidden': 'true' }), errs.send && el('p', { className: 'err', role: 'alert', text: errs.send }));
}
const open = new Set();
function paint(cv = pad, w = cv.clientWidth, h = cv.clientHeight, k = devicePixelRatio || 1, ox = 0, oy = 0) { const x = cv.getContext('2d'); cv.width = w * k; cv.height = h * k; x.scale(k, k); x.lineWidth = 2.4; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#10204a'; for (const s of strokes) { x.beginPath(); s.forEach(([a, b], i) => { if (!i) { x.moveTo(a - ox, b - oy); x.lineTo(a - ox + .1, b - oy); } else { const p = s[i - 1]; x.quadraticCurveTo(p[0] - ox, p[1] - oy, (p[0] + a) / 2 - ox, (p[1] + b) / 2 - oy); } }); x.stroke(); } }
function initPad(cv) {
  if (!cv.clientWidth) return; paint(cv); let s = null; const p = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.onpointerdown = e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); s = [p(e)]; strokes.push(s); paint(cv); }; cv.onpointermove = e => { if (!s) return; s.push(p(e)); paint(cv); };
  cv.onpointerup = cv.onpointercancel = () => { s = null; signed = strokes.reduce((n, q) => n + q.length, 0) > 12; if (signed) delete errs.sign; };
}
function signPng() { const P = strokes.flat(), xs = P.map(a => a[0]), ys = P.map(a => a[1]), x0 = Math.min(...xs) - 6, y0 = Math.min(...ys) - 6, c = document.createElement('canvas'); paint(c, Math.max(...xs) - x0 + 6, Math.max(...ys) - y0 + 6, 2.5, x0, y0); return c.toDataURL('image/png'); }

// ── kontrola kroku ──
function check(s) {
  const e = {}; const now = new Date().getFullYear();
  for (const f of s.f) {
    if (!visible(f, d, brand)) continue; const v = d[f.k];
    if (f.type === 'company') { if (!v?.name || (v.edit && !(v.ico || v.addr))) e.company = u('e_firm'); continue; }
    if (f.type === 'kids') { if (!R.kids(d).length || d.kids.some(k => !k.fn || !k.ln || (!k.dob && !R.parseRC(k.rc).ok))) e.kids = u('e_kid'); continue; }
    if (f.type === 'files') { for (const x of askFiles()) if (x.must && !ups.some(q => q.kind === x.k) && !later.has(x.k)) e['u-' + x.k] = u('e_file'); continue; }
    if (reqOf(f, d, brand) && !String(v ?? '').trim()) { e[f.k] = u(['yn', 'opt', 'sel', 'country'].includes(f.type) ? 'e_opt' : 'e_req'); continue; }
    if (!v) continue;
    if ((f.type === 'isco' && !d._isco) || (f.type === 'obec' && !d.wpCode)) { e[f.k] = u('e_list'); continue; }
    if (f.pat && !new RegExp(f.pat).test(String(v).replace(/\s/g, ''))) e[f.k] = u('e_pat'); if (f.k === 'spVs' && !e.spVs && !R.vsOk(v)) e.spVs = u('e_pat');
    if (f.type === 'rc' && !R.parseRC(v).ok) e[f.k] = u('e_rc'); if (f.type === 'iban' && !R.ibanOk(v)) e[f.k] = u('e_iban'); if (f.type === 'email' && !R.emailOk(v)) e[f.k] = u('e_mail'); if (f.type === 'num' && !(R.num(v) > 0)) e[f.k] = u('e_num'); if (f.k === 'pensPct' && !e.pensPct && R.num(v) > 100) e.pensPct = u('e_pct');
    if (f.type === 'date') { const y = +v.slice(0, 4); if (y < 1920 || (f.k === 'dob' && y > now - 13) || (f.k === 'start' && (y < now - 1 || y > now + 2))) e[f.k] = u('e_date'); }
  }
  if (s.id === 'me' && d.rc && d.dob && !e.rc && !e.dob && R.parseRC(d.rc).dob !== d.dob && visible(s.f.find(f => f.k === 'rc'), d, brand)) e.dob = u('e_dob');
  if (s.id === 'addr' && !e.mail2 && d.mail && (d.mail || '').trim().toLowerCase() !== (d.mail2 || '').trim().toLowerCase()) e.mail2 = u('e_mail2');
  return e;
}
const focusErr = () => { const k = Object.keys(errs)[0], n = k && app.querySelector(`[data-k="${k}"]`); if (n) { n.scrollIntoView({ block: 'center' }); n.querySelector('input,select,button')?.focus({ preventScroll: true }); } };
function goTo(id) { at = id; errs = {}; save(); draw(); scrollTo(0, 0); }
function next() { const [S, i] = cur(); errs = check(S[i]); if (Object.keys(errs).length) { draw(); return focusErr(); } kon(); goTo(S[i + 1].id); }

const b64 = b => new Promise((r, j) => { const f = new FileReader(); f.onload = () => r(f.result.split(',')[1]); f.onerror = j; f.readAsDataURL(b); });
async function submit() {
  if (busy) return; const [S] = cur(); errs = {};
  for (const s of S) { const e = s.id === 'sign' ? {} : check(s); if (Object.keys(e).length) { at = s.id; errs = e; draw(); return focusErr(); } }
  const c = clean(d, brand), docs = docList(c, brand);
  for (const x of docs) if (x.how === 'draw' && !agreed.has(x.id)) errs['a-' + x.id] = u('e_agree'); if (!signed) errs.sign = u('e_sign');
  if (Object.keys(errs).length) { refresh(); return focusErr(); }
  const web = document.getElementById('website')?.value || '', sign = signPng(); busy = true; draw();
  try {
    const asked = new Set(askFiles().map(f => f.k)), all = []; const cnt = {};
    for (const x of ups.filter(x => asked.has(x.kind))) all.push({ kind: x.kind, label: x.label, n: cnt[x.kind] = (cnt[x.kind] || 0) + 1, data: await b64(x.blob) });
    const packs = [[]]; let size = 0; for (const f of all) { if (size + f.data.length > 3.9e6 && packs.at(-1).length) { packs.push([]); size = 0; } packs.at(-1).push(f); size += f.data.length; }
    const { kon: _k, edit: _e, ...firm } = c.company, post = (p, o) => fetch(p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) });
    const r = await post('/api/submit', { brand, lang, test: trial, website: web, ms: Date.now() - T0, d: { ...c, company: firm, _kon: d._kon }, sign, agreed: [...agreed], later: [...later].filter(k => asked.has(k) && !cnt[k]), kinds: Object.keys(cnt), files: packs[0], more: all.length - packs[0].length });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { if (j.error === 'missing' && j.fields?.length) { const s = S.find(q => q.f.some(f => j.fields.includes(f.k))); if (s && s.id !== 'sign') { busy = false; at = s.id; errs = Object.fromEntries(j.fields.map(k => [k, u('e_req')])); draw(); return focusErr(); } } throw new Error(j.error); }
    let part = false; for (const p of packs.slice(1)) { let ok = false; for (let t = 0; t < 3 && !ok; t++) try { ok = (await post('/api/attach', { token: j.token, files: p })).ok; } catch { /* skúsi znova */ } part ||= !ok; }
    done = { ...j, part, mail: c.mail, later: [...later].filter(k => asked.has(k) && !cnt[k]).map(k => L(FILES.find(f => f.k === k).l)) }; store.del(); busy = false; draw(); scrollTo(0, 0);
  } catch (e) { busy = false; errs = { send: u({ trial: 'x_trial', limit: 'x_limit', setup: 'setup' }[e.message] || 'x_net') }; refresh(); app.querySelector('.err')?.scrollIntoView({ block: 'center' }); }
}
function doneV() {
  const link = x => { const a = Uint8Array.from(atob(x.data), c => c.charCodeAt(0)); return el('a', { className: 'btn sec', href: URL.createObjectURL(new Blob([a], { type: 'application/pdf' })), download: x.filename, text: x.title }); }, cert = done.docs.filter(x => x.how === 'cert');
  return el('div', { className: 'card done' }, el('h1', { text: u('ok'), tabIndex: -1, id: 'done' }), el('p', { text: done.copy ? `${u('okC')} ${done.mail}.` : u('okN') }), done.part && el('p', { className: 'err', text: `${u('x_part')} ${B.contact}` }),
    done.later.length ? [el('h2', { text: `${u('okL')} (${B.contact})` }), el('ul', {}, done.later.map(t => el('li', { text: t })))] : null,
    cert.length ? [el('h2', { text: u('okS') }), cert.map(x => el('div', { className: 'todo' }, el('div', { className: 'dl' }, link(x)), guide(x.id, true)))] : null,
    el('h2', { text: u('docs') }), el('div', { className: 'dl' }, done.docs.filter(x => x.how === 'draw').map(link)), el('p', { className: 'hint', text: `${u('ref')} ${done.ref}` }));
}

// Odstránenie aktívneho poľa spustí jeho change; bez zámku by sa stránka vykreslila dvakrát.
let drawing = false;
function draw() { if (drawing) return; drawing = true; try { if (app.contains(document.activeElement)) document.activeElement.blur(); paintPage(); } finally { drawing = false; } }
function paintPage() {
  document.documentElement.lang = LOC[lang]; document.title = `${u('h1')} | ${B.short}`;
  document.querySelector('.langs').replaceChildren(...LANGS.map(([k, t]) => el('button', { type: 'button', text: t, 'aria-pressed': String(k === lang), onclick: () => { lang = k; errs = {}; save(); refresh(); } })));
  document.querySelector('.nav')?.remove();
  if (done) { app.replaceChildren(doneV()); document.getElementById('done').focus(); return; }
  if (B.off || (trial && !B.trial)) return app.replaceChildren(el('div', { className: 'card' }, el('h1', { text: u('h1') }), el('p', { text: u(B.off ? 'setup' : 'noTrial') })));
  const [S, i] = cur(), s = S[i]; at = s.id;
  const fields = s.f.filter(f => visible(f, d, brand)).map(f => F[f.type](f));
  app.replaceChildren(...(trial ? [el('div', { className: 'box warn', style: 'margin-bottom:16px' , text: u('trial') })] : []), el('div', { className: 'prog' }, el('b', { text: L(s.t) }), el('span', { text: `${i + 1} / ${S.length}` })), el('div', { className: 'track' }, el('i', { style: `width:${(i + 1) / S.length * 100}%` })),
    ...(i === 0 ? [el('h1', { text: u('h1') }), el('p', { className: 'lead', text: u('lead') })] : []),
    el('form', { className: 'card', novalidate: true, onsubmit: e => { e.preventDefault(); if (s.id !== 'sign') next(); } }, el('div', { className: 'grid' }, fields), el('button', { type: 'submit', hidden: true })));
  const last = i === S.length - 1;
  document.body.append(el('div', { className: 'nav' }, el('div', { className: 'in' }, i > 0 && el('button', { type: 'button', className: 'btn sec', text: u('back'), disabled: busy, onclick: () => goTo(S[i - 1].id) }), el('button', { type: 'button', className: 'btn', text: last ? (busy ? u('sending') : u('send')) : u('next'), disabled: busy, onclick: last ? submit : next }))));
}
brandHead(B);
addEventListener('resize', debounce(() => pad?.isConnected && paint(), 150));
draw();
