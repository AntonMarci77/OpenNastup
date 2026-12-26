export const el = (t, a = {}, ...c) => { const e = document.createElement(t); for (const [k, v] of Object.entries(a)) if (v === false || v == null) continue; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'text') e.textContent = v; else if (k in e && !['list', 'form', 'type', 'role'].includes(k)) e[k] = v; else e.setAttribute(k, v === true ? '' : v); e.append(...c.flat(9).filter(x => x != null && x !== false)); return e; };
// Hlavička s logom alebo názvom firmy; stránka, ktorá ju má už v HTML, ostane, ako je. Odkaz na zdrojový kód vyžaduje § 13 licencie AGPL.
export function brandHead(B) {
  const a = document.querySelector('.brand'), h = B.head || {}; if (a && !a.childElementCount) a.append(...[h.logo && el('img', h.logo), h.bold && el('b', { text: h.bold }), h.text && el('span', { text: h.text })].filter(Boolean));
  if (B.source && !document.querySelector('.src')) document.querySelector('main').after(el('p', { className: 'src in' }, el('a', { href: B.source, target: '_blank', rel: 'noopener noreferrer', text: 'OpenNástup - zdrojový kód / source code (AGPL)' })));
}
