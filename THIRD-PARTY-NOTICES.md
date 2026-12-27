# Cudzie časti / Third-party notices

OpenNástup je pod licenciou AGPL-3.0-or-later. Nižšie sú časti, ktoré vytvoril niekto iný. / OpenNástup is licensed under AGPL-3.0-or-later. The parts below were made by others.

## V repozitári / Included in this repository

| Časť / Part | Pôvod / Source | Podmienky / Terms |
|---|---|---|
| `fonts/FiraSans-*.ttf`, `public/assets/fonts/fira-sans-*.woff2` | [Fira Sans](https://github.com/mozilla/Fira) | SIL Open Font License 1.1, `OFL-FiraSans.txt` pri písmach |
| `public/data/isco.json` | SK ISCO-08, Štatistický úrad SR, [vyhláška 449/2020 Z. z.](https://static.slov-lex.sk/static/SK/ZZ/2020/449/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), upravené na zoznam kódov a názvov |
| `public/data/obce.json` | kódy obcí, Štatistický úrad SR, [vyhláška 597/2002 Z. z.](https://static.slov-lex.sk/static/SK/ZZ/2002/597/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), upravené na zoznam kódov a názvov |
| `templates/VYH36v27.pdf` | vyhlásenie na uplatnenie nezdaniteľných častí a daňového bonusu, [Finančná správa SR](https://www.financnasprava.sk/_img/pfsedit/Dokumenty_PFS/Zverejnovanie_dok/Vzory_tlaciv/Zavisla_cinnost_5ZD/2026/2026.12.21_vyhlas_nezdan_p1.pdf) | úradné tlačivo, nezmenený súbor, licencia AGPL sa naň nevzťahuje / official form, unmodified, not covered by the AGPL |

## Služba, ktorú aplikácia volá / Service used by the app

Vyhľadanie firmy: [Register právnických osôb, podnikateľov a orgánov verejnej moci](https://api.statistics.sk/rpo/v1/search?identifier=00151742), Štatistický úrad SR, CC BY 4.0.

## Sťahuje sa pri inštalácii / Downloaded during installation

Tieto súbory patria svojim vydavateľom a v repozitári nie sú. Sťahuje ich `tools/stiahni.js`. / These files belong to their publishers and are not in this repository.

| Súbor / File | Vydavateľ / Publisher |
|---|---|
| `SP45.docx`, tlačivo číslo 45 | Sociálna poisťovňa |
| `RLZ.pdf`, registračný list zamestnávateľa, a `EZU.pdf`, dohoda o používaní elektronických služieb | Sociálna poisťovňa |
| `RLZEC-v2027.xsd` (len na testy) | Sociálna poisťovňa |
| `F-512.xsd`, dávka 601 (len na testy) | Úrad pre dohľad nad zdravotnou starostlivosťou |

Knižnice z npm / Libraries from npm:

| Knižnica / Library | Verzia / Version | Licencia / Licence |
|---|---|---|
| [@pdf-lib/fontkit](https://www.npmjs.com/package/@pdf-lib/fontkit) | 1.1.1 | MIT |
| [@pdf-lib/standard-fonts](https://www.npmjs.com/package/@pdf-lib/standard-fonts) | 1.0.0 | MIT |
| [@pdf-lib/upng](https://www.npmjs.com/package/@pdf-lib/upng) | 1.0.1 | MIT |
| [fflate](https://www.npmjs.com/package/fflate) | 0.8.4 | MIT |
| [nodemailer](https://www.npmjs.com/package/nodemailer) | 11.4.0 | MIT-0 |
| [pako](https://www.npmjs.com/package/pako) | 1.0.11 | (MIT AND Zlib) |
| [pdf-lib](https://www.npmjs.com/package/pdf-lib) | 1.17.1 | MIT |
| [tslib](https://www.npmjs.com/package/tslib) | 1.14.1 | 0BSD |

Projekt nie je spojený s uvedenými úradmi. / This project is not affiliated with any of these authorities.
