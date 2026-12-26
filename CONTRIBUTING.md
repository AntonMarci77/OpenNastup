# Hlásenie chýb a nápady / Reporting bugs and ideas

**Slovensky.** Najviac pomôže presné hlásenie chyby: čo ste robili, čo aplikácia ukázala a čo malo vyjsť. Pri mzdách a poisťovniach pripojte odkaz na predpis (slov-lex.sk, socpoist.sk, financnasprava.sk). Použite **Issues** a len vymyslené údaje: žiadne skutočné rodné čísla, mená, účty, IČO ani odkazy z e-mailov.

Zmeny kódu (pull requesty) projekt zatiaľ neprijíma. Program sa vyvíja na jednom mieste a sem sa vydávajú hotové verzie, takže by sa cudzia zmena pri ďalšom vydaní stratila. Licencia vám dovoľuje urobiť si vlastnú verziu.

**English.** A precise bug report helps most: what you did, what the app showed and what the result should be. Add a link to the regulation where it matters. Use **Issues** and only invented data, never real birth numbers, names, accounts, company numbers or links from the e-mails.

Pull requests are not accepted for now. Development happens in one place and finished versions are released here, so an outside change would be lost with the next release. The licence lets you make your own version.

## Testy / Tests

    npm ci
    node tools/stiahni.js --schemy   # tlačivá a schémy z úradných stránok, treba pdftotext (poppler-utils)
    npm test                         # na kontrolu XML treba xmllint (libxml2-utils)

Testy, ktorým chýba tlačivo, schéma alebo program, sa preskočia. / Tests are skipped when a form, a schema or a tool is missing.
