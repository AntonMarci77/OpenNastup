# Bezpečnosť / Security

**Slovensky.** Bezpečnostnú chybu, prosím, nepíšte do verejných hlásení. Na stránke projektu otvorte **Security - Report a vulnerability**, správu uvidí len správca projektu. Napíšte verziu, postup a čo sa dá chybou získať, len s vymyslenými údajmi. Lehotu na opravu nesľubujeme, na správu sa však pozrieme. Podporovaná je len posledná vydaná verzia.

**English.** Please do not put a security problem into public issues. On the project page open **Security - Report a vulnerability**; only the maintainer sees the message. Include the version, the steps and the impact, with invented data only. No repair deadline is promised, but every report is read. Only the latest release is supported.

## Ako je aplikácia navrhnutá / Design

- **Bez nastavenia je zavretá.** Kým chýba povinná položka, neprijme ani neodošle nič. Bez vlastného `APP_SECRET` sa na serveri nespustí. / Closed until configured.
- **Nič sa neukladá.** Žiadna databáza ani súbory, údaje sú v pamäti len počas spracovania. Do záznamov servera ide len druh chyby bez e-mailov a čísel. / No storage; logs contain no employee data.
- **Príjemcov určuje len nastavenie.** Odkazy v e-mailoch vedú na `ADRESA_APLIKACIE`, nie na adresu z požiadavky. / Recipients and links come only from the settings.
- **Prílohy** sa prijmú len ako PDF, JPG a PNG podľa začiatku súboru, spolu do 4,5 MB na požiadavku. Na vírusy sa nekontrolujú. / Attachments are filtered by type, not scanned for viruses.
- **Odkaz pre mzdárku** nesie údaje zašifrované AES-256-GCM za znakom `#`, takže sa nedostanú do záznamov servera. Kto má odkaz, údaje vidí. / Whoever has the link can see the data.

## Čo zostáva na prevádzkovateľovi / What remains with the operator

- Formulár je verejný a bez prihlásenia. Overuje úplnosť a tvar údajov, nie totožnosť. **Každé podanie berte ako údaje od neznámeho**, prílohy otvárajte s rovnakou opatrnosťou ako z cudzieho e-mailu. / The form is public. Treat every submission as coming from a stranger.
- Kópia dotazníka ide na adresu, ktorú vypĺňajúci zadal a nikto ju neoveril. Text s webovým odkazom aplikácia odmietne a na jednu adresu pošle najviac štyri podania za hodinu. / The copy goes to an unverified address; links in the text are refused.
- Limity (`LIMIT_ZA_HODINU`, počet požiadaviek z jednej adresy) sú v pamäti. Na Verceli platia pre každú spustenú inštanciu zvlášť, spoľahlivejší je tam **Firewall - Rate limiting**. Zahltením limitu sa dá formulár dočasne zablokovať. / Limits are per instance.
- Automatické predbežné prihlásenie zapnite v režime `kancelaria` len so zoznamom `KLIENTI_ICO`. / Use the client list with automatic registration.
