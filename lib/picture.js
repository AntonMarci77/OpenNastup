// Obrázok podpisu z nastavenia servera (base64, aj s predponou data:image). Do prehliadača ani do repozitára nikdy nejde.
export function picture(s) {
  const t = String(s || '').trim().replace(/^data:image\/(png|jpeg);base64,/, '').replace(/\s/g, ''); if (!t || t.length > 60000 || !/^[A-Za-z0-9+/]+=*$/.test(t)) return null;
  const b = Buffer.from(t, 'base64'), png = b.length > 60 && b.readUInt32BE(0) === 0x89504e47, jpg = b.length > 60 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  return png || jpg ? { b, png } : null;
}
