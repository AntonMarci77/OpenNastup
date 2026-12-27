# OpenNástup

**Bezplatný nástupný dotazník zamestnanca s otvoreným kódom pre slovenské mzdové kancelárie a zamestnávateľov.** Zamestnanec ho vyplní a podpíše v telefóne, mzdové oddelenie dostane e-mail s PDF, prílohami a pripravenými XML súbormi pre Sociálnu a zdravotnú poisťovňu.

[English version](README.en.md) | [Vzorové e-maily pre zamestnávateľov a zamestnancov](docs/vzorove-e-maily.md) | [Zmeny](CHANGELOG.md)

![Dotazník v telefóne: výber zamestnávateľa, účet a poisťovňa, podpis](docs/img/formular-v-telefone.png)

*Všetky ukážky sú z vymyslenej firmy a vymysleného zamestnanca.*

## Čo aplikácia robí

- Osobný dotazník v slovenčine, angličtine, ukrajinčine a maďarčine. Pýta sa len to, čo sa zamestnanca týka: študent, dôchodca, cudzinec, exekúcia, deti.
- Kontroluje rodné číslo, IBAN, dátumy a variabilné symboly. K pozícii navrhne kód SK ISCO-08, k miestu práce kód obce.
- Podpis prstom na obrazovke, fotky príloh priamo z telefónu.
- Vyhlásenie na uplatnenie nezdaniteľných častí a daňového bonusu na úradnom vzore VYH36v27 (nástup od 1. 1. 2027).
- Mzdovému oddeleniu príde e-mail s údajmi, PDF, prílohami a upozorneniami, čo ešte chýba.
- Registračný list FO pre Sociálnu poisťovňu (XML) a dávka 601 pre zdravotnú poisťovňu (XML aj text). Chýbajúce údaje mzdárka doplní na stránke, na ktorú vedie odkaz z e-mailu. Súbory nahráva do portálov sama.
- Predbežné prihlásenie do Sociálnej poisťovne e-mailom, ak si ho zapnete. [Prečítajte si, kedy platí](#predbežné-prihlásenie-do-sociálnej-poisťovne).
- Údaje sa v aplikácii neukladajú, nemá databázu. Všetko odíde e-mailom.

![E-mail pre mzdové oddelenie](docs/img/e-mail-pre-mzdy.png)

![Stránka, kde mzdárka doplní údaje a stiahne XML](docs/img/registracia-v-poistovniach.png)

## Pre koho je a pre koho nie

**Je** pre mzdovú kanceláriu, ktorá spracúva mzdy viacerým firmám, aj pre zamestnávateľa, ktorý si mzdy robí sám. Dá sa nasadiť bez programovania, treba však niekoho, kto zvládne vyplniť nastavenie a zodpovedá zaň.

**Nie je** to mzdový program. Nepočíta mzdy, nepodáva hlásenia úradom, nevedie personálne spisy a nepripravuje pracovnú zmluvu zamestnanca. Nehodí sa ani pre firmu, ktorá nechce posielať osobné údaje e-mailom.

## Dva režimy

| `REZIM` | Pre koho | Ako sa vyberie zamestnávateľ |
|---|---|---|
| `kancelaria` | mzdová kancelária | Zamestnanec vyhľadá firmu v Registri právnických osôb medzi všetkými firmami na Slovensku. Zoznam klientov sa nikde neukáže, ani keď ho do nastavenia zadáte. |
| `zamestnavatel` | jedna firma | Firma je daná nastavením, vyhľadávanie je vypnuté. |

## Čo budete potrebovať

1. **Miesto, kde aplikácia pobeží:** účet na [Vercel](https://vercel.com) (bez vlastného servera), alebo vlastný server s Dockerom či Node.js 20.6 a novším.
2. **Poštu na odosielanie:** vlastnú schránku so SMTP (napríklad `nastup@example.com` u svojho poskytovateľa), alebo účet v službe [Resend](https://resend.com).
3. **Dva tajné reťazce:** `APP_SECRET` (aspoň 32 náhodných znakov) a `SPRAVA_HESLO` (aspoň 12 znakov). Vytvorí ich generátor hesiel v správcovi hesiel. Do súborov v repozitári nepatria.

## Inštalácia na Vercel

1. Kliknite na jedno z tlačidiel. Vercel si vytvorí kópiu projektu vo vašom GitHube, nechajte ju **súkromnú**.

   Vlastná schránka (SMTP): [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FAntonMarci77%2FOpenNastup&project-name=nastup&repository-name=nastup&env=APP_SECRET,SPRAVA_HESLO,REZIM,FIRMA_NAZOV,FIRMA_ADRESA,FIRMA_ICO,FIRMA_KONTAKT,PRIJEMCOVIA,ODOSIELATEL,SMTP_SERVER,SMTP_PORT,SMTP_MENO,SMTP_HESLO&envDescription=Popis%20kazdej%20polozky%20je%20v%20README%2C%20cast%20Nastavenie&envLink=https%3A%2F%2Fgithub.com%2FAntonMarci77%2FOpenNastup%23nastavenie)

   Resend: [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FAntonMarci77%2FOpenNastup&project-name=nastup&repository-name=nastup&env=APP_SECRET,SPRAVA_HESLO,REZIM,FIRMA_NAZOV,FIRMA_ADRESA,FIRMA_ICO,FIRMA_KONTAKT,PRIJEMCOVIA,ODOSIELATEL,RESEND_API_KEY&envDescription=Popis%20kazdej%20polozky%20je%20v%20README%2C%20cast%20Nastavenie&envLink=https%3A%2F%2Fgithub.com%2FAntonMarci77%2FOpenNastup%23nastavenie)

2. Vyplňte položky, na ktoré sa Vercel spýta. Ich význam je v časti [Nastavenie](#nastavenie). `REZIM` je `kancelaria` alebo `zamestnavatel`, `SMTP_PORT` je zvyčajne `587`.
3. Po nasadení otvorte `https://vasa-adresa/kontrola` a zadajte `SPRAVA_HESLO`. Stránka ukáže, čo ešte chýba, a pošle skúšobný e-mail.
4. Vlastnú doménu pridáte vo Vercel v **Settings - Domains**. Potom doplňte premennú `ADRESA_APLIKACIE`, napríklad `https://nastup.example.com`.
5. Ďalšie položky (farba, logo, telefón) pridáte v **Settings - Environment Variables**. Zmena platí po novom nasadení (**Deployments - Redeploy**).

Bezplatný plán Hobby je [len na osobné a nekomerčné použitie](https://vercel.com/docs/limits/fair-use-guidelines) a [zmluva o spracúvaní údajov](https://vercel.com/legal/dpa) sa vzťahuje na plány Pro a Enterprise. Firma preto potrebuje plán **Pro**.

![Kontrola nastavenia ukáže, čo chýba](docs/img/kontrola-nastavenia.png)

## Inštalácia na vlastný server

**Docker.** Server potrebuje doménu nasmerovanú na svoju adresu a voľné porty 80 a 443. HTTPS vybaví priložený Caddy.

    git clone https://github.com/AntonMarci77/OpenNastup.git
    cd OpenNastup
    cp .env.example .env
    # vyplňte .env (aj DOMENA) a nastavenia.json (aj ADRESA_APLIKACIE)
    docker compose up -d --build

**Node.js bez Dockera** (Linux, macOS, Windows):

    npm ci --omit=dev
    # vytvorte .env podľa .env.example a vyplňte nastavenia.json
    npm start

Aplikácia počúva na porte 4173 (zmení ho `PORT`). Na internet ju dávajte len za HTTPS, napríklad za Caddy alebo nginx, a vtedy nastavte `PROXY=ano`, inak sa všetci návštevníci počítajú ako jeden. Bez `APP_SECRET` sa program nespustí.

Ak si ju chcete len pozrieť, stačí `npm ci` a `npm run dev`. Beží s vymyslenou firmou na `http://localhost:4173` a e-maily namiesto odoslania zapíše do priečinka `out`.

## Nastavenie

Každá položka sa dá zadať ako premenná prostredia alebo v súbore `nastavenia.json`. Premenná má prednosť. Kým chýba niečo povinné, formulár **nič neprijme a nič neodošle**, žiadna predvolená adresa v programe nie je.

| Položka | Povinná | Význam |
|---|---|---|
| `REZIM` | áno | `kancelaria` alebo `zamestnavatel` |
| `FIRMA_NAZOV` | áno | celý názov vašej firmy |
| `FIRMA_SKRATKA` | | krátky názov do hlavičky |
| `FIRMA_ADRESA` | áno | v tvare `Kvetná 3, 831 02 Bratislava` |
| `FIRMA_ICO` | áno | 8 číslic |
| `FIRMA_KONTAKT` | áno | e-mail, na ktorý sa zamestnanec môže obrátiť |
| `PRIJEMCOVIA` | áno | e-maily mzdového oddelenia oddelené čiarkou |
| `SURNE` | | kto dostane kópiu, ak sa nastupuje do troch dní |
| `ODOSIELATEL` | áno | adresa odosielateľa, napríklad `Nástup <nastup@example.com>` |
| `ADRESA_APLIKACIE` | mimo Vercel | adresa, na ktorej aplikácia beží, s `https://` |
| `MZDY_TELEFON` | | telefón mzdového oddelenia, predvyplní sa do dávky 601 |
| `FIRMA_LOGO` | | súbor v priečinku `public`, napríklad `logo.svg` |
| `FARBA` | | hlavná farba, napríklad `#2b5f75` |
| `JAZYKY` | | ktoré jazyky ponúknuť: `sk, en, ua, hu` |
| `SKUSKA_EMAILY` | | adresy, na ktoré smie ísť [skúška](#skúška) |
| `SP_PRIHLASENIE` | | `vypnute` (predvolené), `rucne`, `automaticky` |
| `KLIENTI_ICO` | | IČO klientov pre automatické prihlásenie v režime `kancelaria`. V prehliadači sa neukážu. |
| `KONATEL_ZMLUVY`, `SPLNOMOCNENIA` | | `ano` zapne [vzory zmlúv a splnomocnení](#zmluvy-konateľa-a-splnomocnenia) |
| `HOSTING` | | názov poskytovateľa servera do informácie o osobných údajoch |
| `GDPR_DOPLNOK` | | vlastný odsek do informácie o osobných údajoch |
| `LIMIT_ZA_HODINU` | | najviac podaní za hodinu, predvolene 30 |
| `ZDROJOVY_KOD` | | odkaz na zdrojový kód, ak ste program zmenili |

Tajné položky patria **len** do premenných prostredia (alebo do `.env` na vlastnom serveri): `APP_SECRET`, `SPRAVA_HESLO`, `RESEND_API_KEY` alebo `SMTP_SERVER`, `SMTP_PORT`, `SMTP_MENO`, `SMTP_HESLO`, a ak používate splnomocnenia, `ZASTUPCA_RC`, `ZASTUPCA_OP`, `ZASTUPCA_PRIHLASENIE` a `ZASTUPCA_PODPIS`. Port 465 znamená priame TLS, iný port STARTTLS. Bez šifrovania sa pošta neodošle.

Variabilné symboly zamestnávateľa v nastavení zámerne nie sú. Zamestnávateľ ich napíše zamestnancovi do [e-mailu](docs/vzorove-e-maily.md) a ten ich prepíše do dotazníka.

### Skúška

Na adrese `https://vasa-adresa/?skuska` prejdete celý formulár a všetky e-maily prídu len vám. Funguje iba pre adresy v `SKUSKA_EMAILY`. Nahraté súbory sa pri skúške neposielajú, do Sociálnej poisťovne neodíde nič.

### Zmluvy konateľa a splnomocnenia

Predvolene sú vypnuté. `KONATEL_ZMLUVY=ano` pripraví konateľovi, ktorý sa vo firme zamestnáva, zmluvu o výkone funkcie alebo pracovnú zmluvu s dokumentmi okolo nej. `SPLNOMOCNENIA=ano` pridá v režime `kancelaria` splnomocnenia pre daňový úrad, Sociálnu a zdravotnú poisťovňu; zástupcu berie z položiek `ZASTUPCA_MENO`, `ZASTUPCA_DIC`, `ZASTUPCA_REGISTER`, `ZASTUPCA_ID_FS`, `ZASTUPCA_ADRESA` a `ZASTUPCA_FUNKCIA` (predvolene konateľ). **Sú to vzory. Pred použitím si ich dajte skontrolovať právnikom**, aplikácia ich ako vzor aj označí.

### Nový zamestnávateľ

Keď je zapnuté `SPLNOMOCNENIA` a konateľ uvedie, že firma ešte nikoho nezamestnávala, mzdové oddelenie dostane okrem dotazníka aj vyplnený registračný list zamestnávateľa a dohodu o používaní elektronických služieb Sociálnej poisťovne. Konateľ dostane splnomocnenie s návodom, ako ho podpísať a kam ho poslať.

Tlačivá môže podpísať zástupca zo splnomocnenia. Jeho podpis (PNG alebo JPG najviac 45 kB, prevedený na base64) patrí do **tajnej** premennej `ZASTUPCA_PODPIS`, nikdy nie do repozitára. Podpísané tlačivá idú len mzdovému oddeleniu, človek, ktorý formulár vypĺňa, ich nedostane a v skúšobnom režime sú bez podpisu. `ZASTUPCA_PRIHLASENIE` je prihlasovacie meno zástupcu do eSlužieb, Sociálna poisťovňa ho chce v splnomocnení.

**Pozor:** splnomocnenie obsahuje osobné údaje zástupcu z `ZASTUPCA_RC`, `ZASTUPCA_OP` a `ZASTUPCA_ADRESA` a dostane ho každý, kto vo formulári uvedie, že je konateľ novej firmy. Ak to nechcete, nechajte ich prázdne a doplňte ich do splnomocnenia ručne.

## Predbežné prihlásenie do Sociálnej poisťovne

Predvolene je **vypnuté** a tlačivo číslo 45 dostane len vaše mzdové oddelenie s označením TEST. Do Sociálnej poisťovne odíde až po zapnutí `SP_PRIHLASENIE`:

- `rucne`: odošle ho mzdárka tlačidlom na svojej stránke,
- `automaticky`: odíde samo, ak medzi podaním a nástupom už nie je pracovný deň. V režime `kancelaria` len pre IČO v `KLIENTI_ICO`, lebo inak by ktokoľvek mohol prihlásiť kohokoľvek do ktorejkoľvek firmy.

**E-mail sám nestačí.** Podľa [§ 186 ods. 1 zákona č. 461/2003 Z. z.](https://static.slov-lex.sk/static/SK/ZZ/2003/461/20270101.html#paragraf-186) treba podanie poslané e-mailom potvrdiť do troch dní od jeho doručenia, inak sa naň neprihliada. Potvrdením je registračný list FO poslaný cez eSlužby. Ak ho nepošlete, zamestnanec nebol prihlásený. Pravidlá prihlásenia sú v [§ 231 toho istého zákona](https://static.slov-lex.sk/static/SK/ZZ/2003/461/20270101.html#paragraf-231).

## Osobné údaje

**Za osobné údaje zodpovedáte vy**, nie autor programu. Autor k vašej inštalácii nemá prístup a aplikácia mu nič neposiela. Cez formulár idú rodné čísla, čísla dokladov, účty, údaje o deťoch, exekúciách a zdravotnom postihnutí a fotky dokladov. Zamestnávateľ je prevádzkovateľ, mzdová kancelária zvyčajne sprostredkovateľ.

Kadiaľ údaje prejdú:

| Kto | Čo cezeň ide | Čo si vybaviť |
|---|---|---|
| vlastná schránka a jej poskytovateľ | celé e-maily aj s prílohami, zostávajú v schránke | zmluvu o spracúvaní údajov s poskytovateľom |
| [Resend](https://resend.com/security/gdpr) (USA), ak ho použijete | celé e-maily aj s prílohami. Údaje ukladá v USA bez ohľadu na región odosielania. | [zmluva](https://resend.com/legal/dpa) platí prijatím podmienok; do informácie pre zamestnancov uveďte prenos do USA |
| [Vercel](https://vercel.com/legal/dpa) (USA), ak ho použijete | každé podanie počas spracovania. Funkcie bežia vo Frankfurte (nastavenie `fra1`), firma však údaje spracúva aj v USA. | plán Pro alebo Enterprise, na ktorý sa zmluva vzťahuje |
| Štatistický úrad SR (Register právnických osôb) | len hľadaný názov alebo IČO firmy | nič |

Kto nechce prenos do USA, použije vlastný server a vlastnú schránku u európskeho poskytovateľa.

Pred spustením:

- uzatvorte zmluvy podľa čl. 28 GDPR s hostingom, poštou a (ako kancelária) so zamestnávateľmi,
- doplňte spracúvanie do záznamov (čl. 30) a zvážte posúdenie vplyvu (čl. 35),
- prečítajte si informáciu o osobných údajoch v poslednom kroku formulára a upravte ju položkami `HOSTING` a `GDPR_DOPLNOK`,
- určte, kto má prístup do schránky a kedy sa e-maily s dokladmi zmažú,
- zapnite dvojstupňové prihlásenie do schránky, GitHubu, Vercelu aj Resendu.

Odkaz v e-maile pre mzdárku obsahuje zašifrované údaje zamestnanca. **Kto má odkaz, údaje uvidí**, preto ho neposielajte ďalej. Platí 30 dní od nástupu. Ak unikne, zmeňte `APP_SECRET` a všetky staré odkazy prestanú platiť. Aplikácia do záznamov servera nepíše údaje zamestnancov, hosting si však zvyčajne zaznamená IP adresu a hľadaný názov firmy.

## Koľko to stojí

Program je zadarmo. Platíte len služby, ktoré si vyberiete (ceny overené 26. 12. 2026, bez DPH):

| Služba | Cena |
|---|---|
| Vercel Pro | [20 až 25 USD mesačne](https://vercel.com/pricing) za používateľa podľa aktuálnej ponuky |
| Resend | [zadarmo do 3 000 e-mailov mesačne a 100 denne](https://resend.com/pricing), potom od 20 USD mesačne. Jedno podanie sú aspoň dva e-maily, počíta sa každý príjemca. |
| Vlastná schránka | podľa vášho poskytovateľa. Overte si limit na veľkosť prílohy (aspoň 10 MB) a počet správ. |
| Vlastný server | najmenší virtuálny server stačí, cena podľa poskytovateľa |

## Úradné tlačivá

Vyhlásenie na uplatnenie nezdaniteľných častí a daňového bonusu je v priečinku `templates` ako nezmenený súbor [zverejnený finančnou správou](https://www.financnasprava.sk/_img/pfsedit/Dokumenty_PFS/Zverejnovanie_dok/Vzory_tlaciv/Zavisla_cinnost_5ZD/2026/2026.12.21_vyhlas_nezdan_p1.pdf).

Tlačivo číslo 45, registračný list zamestnávateľa a dohodu o elektronických službách Sociálnej poisťovne stiahne pri inštalácii `tools/stiahni.js` priamo z jej stránky a overí, že sa nezmenili. Ak sa to nepodarí, aplikácia funguje bez nich. Dajú sa doplniť ručne: stiahnite [SP45.docx](https://www.socpoist.sk/api/idsp/download/99fe9abc-10b9-4e34-b891-811871580893) [RLZ.pdf](https://www.socpoist.sk/api/idsp/download/7724d541-99ba-4006-ac51-2e85a2076099) a [EZU.pdf](https://www.socpoist.sk/api/idsp/download/b18e5c18-9d7d-435d-a87b-4b9ff1eb1173) a vložte ich pod týmito názvami do priečinka `templates` (na Verceli vo svojej kópii na GitHube cez **Add file - Upload files**).

## Čo skontrolovať každý rok

Táto verzia má **parametre roku 2027**. Každý rok treba overiť:

- životné minimum a minimálnu mzdu (`PARAMS` v `public/shared/rules.js`), od nich závisia nezdaniteľná časť a upozornenia,
- vzor vyhlásenia: tlačivo v priečinku `templates` a súradnice políčok v `lib/pdf.js`,
- schému registračného listu FO (RLZEC) a tlačivá Sociálnej poisťovne (číslo 45, registračný list zamestnávateľa, dohoda o elektronických službách),
- dátové rozhranie dávky 601 (ÚDZS, F-512) a kódy zdravotných poisťovní,
- SK ISCO-08 a kódy obcí v `public/data`,
- lehoty a znenie § 186 a § 231 zákona č. 461/2003 Z. z. a znenie dokumentov v `public/shared/docs.js`.

Ak parametre pre rok nástupu chýbajú, aplikácia na to upozorní mzdárku aj stránka `/kontrola`. Novú verziu nesľubujeme, sledujte [CHANGELOG](CHANGELOG.md).

**Číselníky od 1. 1. 2027.** Zoznamy povolaní a obcí sú podľa vyhlášok [449/2020](https://static.slov-lex.sk/static/SK/ZZ/2020/449/) a [597/2002 Z. z.](https://static.slov-lex.sk/static/SK/ZZ/2002/597/), ktoré od 1. 1. 2027 ruší [zákon č. 344/2026 Z. z.](https://static.slov-lex.sk/static/SK/ZZ/2026/344/20270101.html). Platný zoznam potom zverejňuje Štatistický úrad SR na svojom webe. Jeho stránka bola pri vydaní nedostupná, zmenu kódov sme preto neoverili. Kód pri podaní skontrolujte.

**Aktualizácia programu.** Stiahnite novú verziu a nahraďte ňou súbory okrem `nastavenia.json`, `.env` a loga. V Dockeri potom `docker compose up -d --build`, na Verceli stačí uložiť zmeny do GitHubu.

## Čo je naozaj vyskúšané

- Celý formulár v prehliadači Chrome v oboch režimoch na veľkosti telefónu: vyplnenie, podpis, odoslanie, e-maily, stránka pre mzdárku.
- XML registračného listu FO aj dávky 601 prejde úradnou schémou (RLZEC v2027, F-512).
- Odosielanie cez SMTP so šifrovaním na skúšobnom serveri, Docker s HTTPS a Node.js.
- Automatické testy bežia pri každej zmene, údaje v nich sú vymyslené.

**Vyskúšané nie je:**

- Dávka 601 nebola nahratá do portálu žiadnej zdravotnej poisťovne.
- Tlačidlá na nasadenie na Vercel. Aplikácia je pre Vercel pripravená, tlačidlá sa však pred zverejnením projektu vyskúšať nedali.
- Ukrajinské a maďarské texty sú **strojové preklady**, rodený hovoriaci ich zatiaľ neskontroloval. Právne záväzné je slovenské znenie.

## Upozornenie

Program je bezplatný a poskytuje sa **tak, ako je, bez akejkoľvek záruky a bez podpory**. Nie je to právne, daňové ani mzdové poradenstvo. Za správnosť podaní, dokumentov a za ochranu údajov zodpovedá ten, kto aplikáciu prevádzkuje. Projekt nie je spojený so Sociálnou poisťovňou, zdravotnými poisťovňami, ÚDZS ani Finančnou správou SR.

## Licencia

[GNU AGPL 3.0 alebo novšia](LICENSE), autor Anton Marci. Program môžete používať, kopírovať a meniť aj na podnikanie. Ak ho zmeníte a sprístupníte iným cez internet, musíte im ponúknuť aj svoj zdrojový kód; odkaz naň zadajte do `ZDROJOVY_KOD`. Cudzie časti sú v [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

Chyby a nápady: [CONTRIBUTING.md](CONTRIBUTING.md). Bezpečnostné chyby súkromne: [SECURITY.md](SECURITY.md).

Od toho istého autora: [OpenDenník](https://github.com/AntonMarci77/opendennik), bezplatné podvojné účtovníctvo pre malé s. r. o.
