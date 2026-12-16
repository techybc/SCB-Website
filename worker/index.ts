// Cloudflare Worker for scblr.com.
// Serves the static site from dist/ and handles the two website forms:
//   POST /api/forms/trial    -> trial registration, emailed to TRIALS_TO with the photo attached
//   POST /api/forms/sponsor  -> sponsorship enquiry, emailed to SPONSOR_TO
// Email is sent through Resend (https://resend.com). Until RESEND_API_KEY is set, the API answers
// 503 and the website falls back to opening a pre-filled email in the visitor's own mail app.

interface Env {
  ASSETS: { fetch(req: Request): Promise<Response> };
  RESEND_API_KEY?: string;   // secret: wrangler secret / dashboard "Variables and Secrets"
  TURNSTILE_SECRET?: string; // secret, optional: turns on the Cloudflare Turnstile spam check
  MAIL_FROM: string;         // e.g. "SCB Website <website@scblr.com>" (domain verified in Resend)
  TRIALS_TO: string;
  SPONSOR_TO: string;
  MAIL_API_URL?: string;     // override for local testing only
}

type FormDef = {
  to: keyof Env;
  subject: string;
  nameField: string;
  replyField: string;
  required: string[];
  file?: { field: string; required: boolean };
  minorFields?: string[]; // required when "Date of birth" makes the applicant under 18
};

const FORMS: Record<string, FormDef> = {
  trial: {
    to: 'TRIALS_TO',
    subject: 'Trial registration',
    nameField: 'Full name',
    replyField: 'Email address',
    required: ['Full name', 'Date of birth', 'Preferred position', 'Current club or academy', 'Football experience', 'Contact number', 'Email address'],
    file: { field: 'Photo', required: true },
    minorFields: ['Parent or guardian name', 'Parent or guardian phone', 'Guardian consent'],
  },
  sponsor: {
    to: 'SPONSOR_TO',
    subject: 'Sponsorship enquiry',
    nameField: 'Company',
    replyField: 'Email',
    required: ['Name', 'Company', 'Email'],
  },
};

const MAX_PHOTO = 10 * 1024 * 1024; // 10 MB
const MAX_TEXT = 5000;               // per field
const IGNORE = new Set(['website', 'cf-turnstile-response']);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

function ageOn(dob: string, now = new Date()): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob);
  if (!m) return null;
  const [y, mo, d] = [+m[1], +m[2], +m[3]];
  let a = now.getUTCFullYear() - y;
  if (now.getUTCMonth() + 1 < mo || (now.getUTCMonth() + 1 === mo && now.getUTCDate() < d)) a--;
  return a;
}

function base64(buf: ArrayBuffer): string {
  const b = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}

async function turnstileOk(env: Env, token: string, ip: string | null): Promise<boolean> {
  const body = new FormData();
  body.append('secret', env.TURNSTILE_SECRET!);
  body.append('response', token);
  if (ip) body.append('remoteip', ip);
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
  const d = (await r.json()) as { success?: boolean };
  return !!d.success;
}

async function handleForm(kind: string, req: Request, env: Env): Promise<Response> {
  const def = FORMS[kind];
  if (!def) return json({ ok: false, error: 'Unknown form.' }, 404);

  // Same-site only
  const origin = req.headers.get('origin');
  if (origin && new URL(origin).host !== new URL(req.url).host) return json({ ok: false, error: 'Forbidden.' }, 403);

  if (!env.RESEND_API_KEY) return json({ ok: false, error: 'not-configured' }, 503);

  let fd: FormData;
  try { fd = await req.formData(); } catch { return json({ ok: false, error: 'Could not read the form.' }, 400); }

  // Honeypot: bots fill the hidden "website" field. Pretend it worked.
  if (String(fd.get('website') ?? '').trim()) return json({ ok: true });

  if (env.TURNSTILE_SECRET) {
    const token = String(fd.get('cf-turnstile-response') ?? '');
    if (!token || !(await turnstileOk(env, token, req.headers.get('cf-connecting-ip'))))
      return json({ ok: false, error: 'Please complete the spam check and try again.' }, 400);
  }

  // Collect text fields in the order they appear on the form
  const rows: [string, string][] = [];
  for (const [k, v] of fd) {
    if (IGNORE.has(k) || typeof v !== 'string') continue;
    const val = v === 'on' ? 'Yes' : v.trim().slice(0, MAX_TEXT); // ticked checkbox
    const prev = rows.find(r => r[0] === k);
    if (prev) prev[1] += ', ' + val; else rows.push([k, val]);
  }
  const get = (k: string) => rows.find(r => r[0] === k)?.[1] ?? '';

  const missing = def.required.filter(k => !get(k));
  const dob = get('Date of birth');
  if (dob) {
    const age = ageOn(dob);
    if (age === null || age < 5 || age > 80) return json({ ok: false, error: 'Please check the date of birth.' }, 400);
    if (age < 18 && def.minorFields) missing.push(...def.minorFields.filter(k => !get(k)));
  }
  if (missing.length) return json({ ok: false, error: `Please fill in: ${missing.join(', ')}.` }, 400);
  if (!isEmail(get(def.replyField))) return json({ ok: false, error: 'Please check the email address.' }, 400);

  const attachments: { filename: string; content: string }[] = [];
  if (def.file) {
    const f = fd.get(def.file.field);
    const ok = f && typeof f !== 'string' && f.size > 0;
    if (!ok && def.file.required) return json({ ok: false, error: 'Please add a recent playing photo.' }, 400);
    if (ok) {
      const file = f as File;
      if (!file.type.startsWith('image/')) return json({ ok: false, error: 'The photo must be an image file (JPG, PNG or similar).' }, 400);
      if (file.size > MAX_PHOTO) return json({ ok: false, error: 'The photo is too large. Please use one under 10 MB.' }, 400);
      const ext = (file.name.split('.').pop() || 'jpg').replace(/[^a-z0-9]/gi, '').slice(0, 5) || 'jpg';
      const who = get(def.nameField).replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').slice(0, 40) || 'applicant';
      attachments.push({ filename: `${who}-photo.${ext}`, content: base64(await file.arrayBuffer()) });
      const size = file.size < 1024 * 1024 ? `${Math.max(1, Math.round(file.size / 1024))} KB` : `${(file.size / 1024 / 1024).toFixed(1)} MB`;
      rows.push(['Photo', `Attached (${file.name}, ${size})`]);
    }
  }

  const subject = `${def.subject}: ${get(def.nameField)}`.slice(0, 200);
  const shown = rows.filter(([, v]) => v);
  const text = shown.map(([k, v]) => `${k}: ${v}`).join('\n') + '\n\nSent from the form on scblr.com. Reply to this email to answer the sender.';
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#3A0A1C">
<h2 style="margin:0 0 12px;color:#80173E">${esc(subject)}</h2>
<table cellpadding="8" style="border-collapse:collapse">${shown.map(([k, v]) =>
    `<tr><td style="border-bottom:1px solid #eee;font-weight:bold;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="border-bottom:1px solid #eee;white-space:pre-wrap">${esc(v)}</td></tr>`).join('')}</table>
<p style="color:#777;font-size:13px">Sent from the form on scblr.com. Reply to this email to answer the sender.</p></div>`;

  const r = await fetch(env.MAIL_API_URL || 'https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      from: env.MAIL_FROM,
      to: [env[def.to] as string],
      reply_to: get(def.replyField),
      subject, text, html,
      ...(attachments.length ? { attachments } : {}),
    }),
  });
  if (!r.ok) {
    console.error('Email send failed', r.status, await r.text().catch(() => ''));
    return json({ ok: false, error: 'send-failed' }, 502);
  }
  return json({ ok: true });
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    const m = /^\/api\/forms\/([a-z]+)\/?$/.exec(url.pathname);
    if (m) {
      if (req.method !== 'POST') return json({ ok: false, error: 'Method not allowed.' }, 405);
      try { return await handleForm(m[1], req, env); }
      catch (e) { console.error(e); return json({ ok: false, error: 'send-failed' }, 500); }
    }
    if (url.pathname.startsWith('/api/')) return json({ ok: false, error: 'Not found.' }, 404);
    return env.ASSETS.fetch(req);
  },
};
