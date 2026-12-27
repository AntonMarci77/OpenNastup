# OpenNástup

**Free, open-source employee onboarding form for Slovak payroll offices and employers.** The employee fills it in and signs it on a phone. The payroll department receives an e-mail with the PDFs, the attachments and ready XML files for the Social Insurance Agency (Sociálna poisťovňa) and the health insurance company.

[Slovenská verzia](README.md) | [Model e-mails for employers and employees](docs/vzorove-e-maily.md) | [Changes](CHANGELOG.md)

![The form on a phone: employer, bank account and insurer, signature](docs/img/formular-v-telefone.png)

*All pictures show an invented company and an invented employee.*

## What it does

- Personal questionnaire in Slovak, English, Ukrainian and Hungarian. It asks only what concerns the person: student, pensioner, foreigner, wage deductions, children.
- Checks the birth number, IBAN, dates and variable symbols. Suggests the SK ISCO-08 code for the job and the municipality code for the workplace.
- Finger signature on the screen, photos of attachments straight from the phone.
- The tax allowance and child bonus declaration on the official form VYH36v27 (start dates from 1 January 2027).
- The payroll department gets an e-mail with the data, PDFs, attachments and a list of what is missing.
- Registration sheet for the Social Insurance Agency (registračný list FO, XML) and batch 601 for the health insurer (XML and text). Payroll completes missing details on a page linked from the e-mail and uploads the files to the portals itself.
- Preliminary registration with the Social Insurance Agency by e-mail, if you switch it on. [Read when it is valid](#preliminary-registration-with-the-social-insurance-agency).
- Nothing is stored in the app, there is no database. Everything leaves by e-mail.

## Who it is for and not for

**For** a payroll office serving several companies, and for an employer who runs its own payroll. No programming is needed, but someone has to fill in the settings and be responsible for them.

**Not** a payroll program. It does not calculate pay, file reports, keep personnel files or prepare the employee's contract. It is not suitable for a company that does not want personal data sent by e-mail.

| `REZIM` | For | Employer |
|---|---|---|
| `kancelaria` | payroll office | The employee searches the state register of all Slovak companies. Your client list is never shown. |
| `zamestnavatel` | one employer | Fixed in the settings, the search is off. |

## Setup

You need a place to run it ([Vercel](https://vercel.com), or your own server with Docker or Node.js 20.6 or newer), a mailbox with SMTP or a [Resend](https://resend.com) account, and two secrets from a password generator: `APP_SECRET` (at least 32 random characters) and `SPRAVA_HESLO` (at least 12 characters).

**Vercel.** Use a button, keep the copy in your GitHub **private** and fill in the values.

Own mailbox (SMTP): [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FAntonMarci77%2FOpenNastup&project-name=nastup&repository-name=nastup&env=APP_SECRET,SPRAVA_HESLO,REZIM,FIRMA_NAZOV,FIRMA_ADRESA,FIRMA_ICO,FIRMA_KONTAKT,PRIJEMCOVIA,ODOSIELATEL,SMTP_SERVER,SMTP_PORT,SMTP_MENO,SMTP_HESLO&envDescription=Popis%20kazdej%20polozky%20je%20v%20README%2C%20cast%20Nastavenie&envLink=https%3A%2F%2Fgithub.com%2FAntonMarci77%2FOpenNastup%23nastavenie)

Resend: [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FAntonMarci77%2FOpenNastup&project-name=nastup&repository-name=nastup&env=APP_SECRET,SPRAVA_HESLO,REZIM,FIRMA_NAZOV,FIRMA_ADRESA,FIRMA_ICO,FIRMA_KONTAKT,PRIJEMCOVIA,ODOSIELATEL,RESEND_API_KEY&envDescription=Popis%20kazdej%20polozky%20je%20v%20README%2C%20cast%20Nastavenie&envLink=https%3A%2F%2Fgithub.com%2FAntonMarci77%2FOpenNastup%23nastavenie)

Then open `https://your-address/kontrola`, enter `SPRAVA_HESLO`, and the page shows what is missing and sends a test e-mail. The free Hobby plan is [for personal, non-commercial use only](https://vercel.com/docs/limits/fair-use-guidelines) and the [data processing addendum](https://vercel.com/legal/dpa) covers the Pro and Enterprise plans, so a business needs **Pro**.

**Docker** (a domain pointing to the server, ports 80 and 443 free; Caddy takes care of HTTPS):

    git clone https://github.com/AntonMarci77/OpenNastup.git
    cd OpenNastup
    cp .env.example .env
    # fill in .env (including DOMENA) and nastavenia.json (including ADRESA_APLIKACIE)
    docker compose up -d --build

**Node.js:** `npm ci --omit=dev`, create `.env` from `.env.example`, fill in `nastavenia.json`, then `npm start` (port 4173). On the internet run it only behind HTTPS and set `PROXY=ano`. To have a look first: `npm ci` and `npm run dev` start it with an invented company and write e-mails to the folder `out`.

## Settings

Each value can be an environment variable or an entry in `nastavenia.json`; the variable wins. Until everything required is set, the form **accepts and sends nothing**. There is no default address in the program.

| Setting | Required | Meaning |
|---|---|---|
| `REZIM` | yes | `kancelaria` or `zamestnavatel` |
| `FIRMA_NAZOV`, `FIRMA_ADRESA`, `FIRMA_ICO` | yes | your company name, address (`Kvetná 3, 831 02 Bratislava`), 8-digit company number |
| `FIRMA_KONTAKT` | yes | contact e-mail for employees |
| `PRIJEMCOVIA` | yes | payroll department e-mails, separated by commas |
| `ODOSIELATEL` | yes | sender address |
| `ADRESA_APLIKACIE` | outside Vercel | public address with `https://` |
| `FIRMA_SKRATKA`, `FIRMA_LOGO`, `FARBA`, `JAZYKY` | | short name, logo file in `public`, colour, languages |
| `SURNE`, `MZDY_TELEFON` | | copy for starts within three days, payroll phone |
| `SKUSKA_EMAILY` | | addresses allowed to use the trial at `/?skuska`; nothing goes to payroll or the authorities |
| `SP_PRIHLASENIE`, `KLIENTI_ICO` | | preliminary registration: `vypnute` (default, off), `rucne` (manual), `automaticky` (automatic) and the client company numbers it is allowed for |
| `KONATEL_ZMLUVY`, `SPLNOMOCNENIA` | | `ano` switches on director contracts and powers of attorney. They are templates, have them checked by a lawyer. The representative comes from `ZASTUPCA_MENO`, `ZASTUPCA_DIC`, `ZASTUPCA_REGISTER`, `ZASTUPCA_ID_FS`, `ZASTUPCA_ADRESA`, `ZASTUPCA_FUNKCIA`. For a company hiring its first employee the payroll office also gets the filled-in employer registration sheet and the e-services agreement of the Social Insurance Agency. Note that the power of attorney contains the personal data from `ZASTUPCA_RC`, `ZASTUPCA_OP` and `ZASTUPCA_ADRESA` and goes to anyone who says they are the director of a new company; leave them empty if you do not want that. |
| `HOSTING`, `GDPR_DOPLNOK` | | hosting name and an extra paragraph for the privacy information |
| `LIMIT_ZA_HODINU`, `ZDROJOVY_KOD` | | submissions per hour (30), link to your source code if you changed the program |

Secrets belong **only** in environment variables or `.env`: `APP_SECRET`, `SPRAVA_HESLO`, `RESEND_API_KEY` or `SMTP_SERVER`, `SMTP_PORT`, `SMTP_MENO`, `SMTP_HESLO`, and for powers of attorney `ZASTUPCA_RC`, `ZASTUPCA_OP`, `ZASTUPCA_PRIHLASENIE` (login to the agency's e-services) and `ZASTUPCA_PODPIS` (the representative's signature as a base64 PNG or JPG up to 45 kB; signed forms go only to the payroll office, never to the person filling in the form). Mail is never sent unencrypted.

The employer's variable symbols are deliberately not in the settings. The employer writes them in the [e-mail to the employee](docs/vzorove-e-maily.md).

## Preliminary registration with the Social Insurance Agency

It is **off** by default; form no. 45 then goes only to your payroll department, marked TEST. **The e-mail alone is not enough.** Under [section 186(1) of Act 461/2003](https://static.slov-lex.sk/static/SK/ZZ/2003/461/20270101.html#paragraf-186) a submission sent by e-mail has to be confirmed within three days of its delivery, otherwise it is disregarded. The confirmation is the registration sheet (registračný list FO) sent through the Agency's e-services. The registration rules are in [section 231](https://static.slov-lex.sk/static/SK/ZZ/2003/461/20270101.html#paragraf-231).

## Personal data

**You, the operator, are responsible for the personal data**, not the author, who has no access to your installation. Birth numbers, document numbers, bank accounts, data on children, wage deductions and disability, and photos of documents pass through the form.

- Your **mailbox provider** keeps the whole e-mails with attachments. You need a data processing agreement.
- **Resend** (USA), if used, [stores the content in the USA](https://resend.com/security/gdpr) whatever sending region you choose. Its [agreement](https://resend.com/legal/dpa) applies with its terms.
- **Vercel** (USA), if used, processes every submission. The functions run in Frankfurt, but the company [also processes data in the USA](https://vercel.com/legal/dpa).
- The **Statistical Office** register receives only the company name or number searched for.

To avoid transfers to the USA use your own server and a mailbox at a European provider. Before you start: agreements under Article 28 GDPR, records of processing (Article 30), consider an impact assessment (Article 35), check the privacy text in the last step of the form, decide who can open the mailbox and when e-mails are deleted, and use two-step sign-in everywhere.

The link in the payroll e-mail carries the employee's data in encrypted form. **Anyone who has the link can see the data.** It is valid until 30 days after the start date. If it leaks, change `APP_SECRET` and all old links stop working. The app writes no employee data to server logs, but the hosting usually records IP addresses and the company name searched for.

## Costs

The program is free. Checked on 26 December 2026, without VAT: Vercel Pro [20 to 25 USD a month](https://vercel.com/pricing) per user depending on the current offer; Resend [free up to 3,000 e-mails a month and 100 a day](https://resend.com/pricing), then from 20 USD a month (one submission is at least two e-mails, each recipient counts); your own mailbox or server by your provider's price list.

## Official forms

The tax allowance declaration is in `templates` as the unmodified file [published by the tax administration](https://www.financnasprava.sk/_img/pfsedit/Dokumenty_PFS/Zverejnovanie_dok/Vzory_tlaciv/Zavisla_cinnost_5ZD/2026/2026.12.21_vyhlas_nezdan_p1.pdf). Form no. 45, the employer registration sheet and the e-services agreement of the Social Insurance Agency are downloaded from its website during installation by `tools/stiahni.js`, which checks that they have not changed. If that fails, the app works without them; save [form no. 45](https://www.socpoist.sk/api/idsp/download/99fe9abc-10b9-4e34-b891-811871580893) as `templates/SP45.docx`, [the registration sheet](https://www.socpoist.sk/api/idsp/download/7724d541-99ba-4006-ac51-2e85a2076099) as `templates/RLZ.pdf` and [the agreement](https://www.socpoist.sk/api/idsp/download/b18e5c18-9d7d-435d-a87b-4b9ff1eb1173) as `templates/EZU.pdf` yourself.

## Check every year

This version contains the **2027 parameters**. Every year check: the subsistence minimum and minimum wage (`PARAMS` in `public/shared/rules.js`), the declaration form and its coordinates (`lib/pdf.js`), the RLZEC schema and the forms of the Social Insurance Agency, the batch 601 interface (F-512) and insurer codes, SK ISCO-08 and municipality codes, and the wording of the law and documents (`public/shared/docs.js`). New versions are not promised.

The occupation and municipality lists follow decrees 449/2020 and 597/2002, repealed from 1 January 2027 by [Act 344/2026](https://static.slov-lex.sk/static/SK/ZZ/2026/344/20270101.html). The valid lists are then published on the Statistical Office website, which was unavailable at release time, so we have not verified whether any codes changed.

## What was really tested

The whole form in Chrome at phone size in both modes including the payroll page; both XML files against the official schemas; sending over encrypted SMTP to a test server; Docker with HTTPS and Node.js. All with invented data.

**Not tested:** batch 601 has not been uploaded to any health insurer's portal. The Vercel buttons could not be tried before the project became public. The Ukrainian and Hungarian texts are **machine translations** not yet checked by a native speaker; the Slovak wording is binding.

## Disclaimer and licence

Provided **as is, without warranty or support**. It is not legal, tax or payroll advice. Whoever runs the app is responsible for the filings, the documents and data protection. Not affiliated with any Slovak authority or insurer.

[GNU AGPL 3.0 or later](LICENSE), author Anton Marci. If you change the program and offer it to others over a network, you must offer them your source code too. Parts by others: [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md). Bugs: [CONTRIBUTING.md](CONTRIBUTING.md). Security: [SECURITY.md](SECURITY.md).

By the same author: [OpenDenník](https://github.com/AntonMarci77/opendennik), free double-entry accounting for small Slovak companies.
