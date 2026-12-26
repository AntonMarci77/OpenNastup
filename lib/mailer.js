// Odoslanie pošty: Resend (https://resend.com) alebo vlastná schránka cez SMTP. MAIL_OUT = nič sa neodošle, e-maily sa zapíšu do priečinka (len na vývoj).
let smtp, smtpKey;
export async function deliver(m, { resend, smtp: s }) {
  if (process.env.MAIL_OUT) {
    const { writeFileSync, mkdirSync } = await import('node:fs'); mkdirSync(process.env.MAIL_OUT, { recursive: true });
    const n = `${process.env.MAIL_OUT}/${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    writeFileSync(n + '.html', m.html); writeFileSync(n + '.json', JSON.stringify({ to: m.to, cc: m.cc, subject: m.subject, att: (m.attachments || []).map(a => [a.filename, a.content.length]) }, null, 1));
    for (const a of m.attachments || []) writeFileSync(`${n}__${a.filename}`, a.content); return;
  }
  if (s?.host) {
    const { default: nodemailer } = await import('nodemailer'), k = JSON.stringify(s);
    if (smtpKey !== k) { smtp = nodemailer.createTransport({ host: s.host, port: s.port, secure: s.port === 465, requireTLS: s.port !== 465, auth: { user: s.user, pass: s.pass }, connectionTimeout: 15000, greetingTimeout: 15000, socketTimeout: 40000, disableFileAccess: true, disableUrlAccess: true }); smtpKey = k; }
    await smtp.sendMail({ from: m.from, to: m.to, cc: m.cc, replyTo: m.reply_to, subject: m.subject, html: m.html, attachments: (m.attachments || []).map(a => ({ filename: a.filename, content: a.content })) }); return;
  }
  const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + resend, 'Content-Type': 'application/json' }, body: JSON.stringify({ ...m, attachments: m.attachments?.map(a => ({ filename: a.filename, content: Buffer.from(a.content).toString('base64') })) }) });
  if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error('Resend: ' + (e.message || e.name || r.status)); }
}
