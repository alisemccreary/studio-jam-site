// Adds a Sunday Jam Session signup to Resend.
// Vercel settings needed: RESEND_API_KEY (Full access key). Optional: RESEND_SEGMENT_ID.
const API = 'https://api.resend.com';
const EMAIL_RE = /^[^\s@<>"',;:\\()[\]]+@[^\s@<>"',;:\\()[\]]+\.[^\s@<>"',;:\\()[\].]{2,}$/;

module.exports = async function handler(req, res) {
  const wantsJson = String(req.headers.accept || '').includes('application/json');
  function reply(status, code, text) {
    res.setHeader('Cache-Control', 'no-store');
    if (wantsJson) return res.status(status).json({ ok: status === 200, code });
    // Only seen when the visitor's browser has scripts turned off.
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.status(status).send('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>The Sunday Jam Session</title><link rel="stylesheet" href="/assets/style.css"><main style="padding:12vh 24px;max-width:640px;margin:auto"><h1>The Sunday Jam Session</h1><p>' + text + '</p><p><a href="/">Back to Studio Jam</a></p></main></html>');
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return reply(405, 'method', 'Please use the signup form.');
  }

  let body;
  try { body = req.body || {}; } catch (e) { return reply(400, 'invalid', 'That did not come through. Please try again.'); }
  if (typeof body !== 'object') return reply(400, 'invalid', 'That did not come through. Please try again.');

  // Hidden field: people never fill it in, bots do.
  if (body.website) return reply(200, 'ok', 'You&rsquo;re on the list!');

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (email.length > 254 || !EMAIL_RE.test(email)) return reply(400, 'invalid', 'That email doesn&rsquo;t look right. Please go back and check it.');

  const key = process.env.RESEND_API_KEY;
  // Defaults to the "General" segment, which is who the Sunday newsletter is sent to.
  const segment = process.env.RESEND_SEGMENT_ID || '934cec7a-8c7e-4c69-a29a-9066709070b8';
  const down = 'Signups aren&rsquo;t working right now. Email alise@studiojamcreatives.com and I&rsquo;ll add you myself.';
  if (!key) { console.error('subscribe: RESEND_API_KEY is not set'); return reply(503, 'unavailable', down); }

  const call = (path, payload, method = 'POST') => fetch(API + path, {
    method,
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', 'User-Agent': 'studio-jam-site/1.0' },
    body: payload ? JSON.stringify(payload) : undefined,
    signal: AbortSignal.timeout(8000)
  });

  try {
    const contact = { email, unsubscribed: false };
    if (segment) contact.segments = [{ id: segment }];
    const r = await call('/contacts', contact);
    if (!r.ok) {
      const err = await r.json().catch(() => ({}));
      const exists = r.status === 409 || /already exists/i.test(err.message || '');
      if (!exists) { console.error('subscribe: Resend said', r.status, err.name || ''); return reply(502, 'unavailable', down); }
      // Signing up again switches a past unsubscribe back on.
      const u = await call('/contacts/' + encodeURIComponent(email), { unsubscribed: false }, 'PATCH');
      if (!u.ok) { console.error('subscribe: contact update said', u.status); return reply(502, 'unavailable', down); }
      if (segment) {
        const s = await call('/contacts/' + encodeURIComponent(email) + '/segments/' + encodeURIComponent(segment));
        if (!s.ok && s.status !== 409) { console.error('subscribe: segment add said', s.status); return reply(502, 'unavailable', down); }
      }
    }
    return reply(200, 'ok', 'You&rsquo;re on the list!');
  } catch (e) {
    console.error('subscribe: could not reach Resend', e.name);
    return reply(502, 'unavailable', down);
  }
};
