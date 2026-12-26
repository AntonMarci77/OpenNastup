// Verejné nastavenie pre prehliadač: /firm.js (údaje firmy) a /firm.css (farby). Presmerovanie je vo vercel.json.
import { browser, css } from '../config/firms.js';
export default function handler(req, res) {
  const style = req.query?.f === 'css';
  res.setHeader('Content-Type', style ? 'text/css; charset=utf-8' : 'text/javascript; charset=utf-8'); res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300');
  res.end(style ? css() : `export const FIRMS = { firma: ${JSON.stringify(browser()).replace(/</g, '\\u003c')} };\n`);
}
