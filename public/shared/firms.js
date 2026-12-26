// Firmy, za ktoré formulár beží. Verejné údaje (názov, adresa, kontakt, jazyky, zapnuté časti) prídu do prehliadača zo súboru firm.js,
// na server z config/firms.js. Kód sa nikdy nepýta na názov firmy, len na jej nastavenie.
export const BRANDS = {};
export const setFirms = o => Object.assign(BRANDS, o);
export const has = (b, k) => !!BRANDS[b]?.[k];
// {firma} v texte = skratka firmy, ktorá formulár prevádzkuje
export const fill = (s, b) => String(s ?? '').replace(/\{firma\}/g, () => BRANDS[b]?.short || '');
