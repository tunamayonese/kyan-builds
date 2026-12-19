import { createSession, json, sessionCookie } from '../_lib/auth.js';

export async function onRequestPost({ request, env }) {
  if (!env.ADMIN_PASSWORD || !env.SESSION_SECRET) return json({ error: 'Admin is not configured. Add ADMIN_PASSWORD and SESSION_SECRET in Cloudflare.' }, 503);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'Invalid request.' }, 400); }
  const supplied = typeof body.password === 'string' ? body.password : '';
  const expected = env.ADMIN_PASSWORD;
  let mismatch = supplied.length ^ expected.length;
  const max = Math.max(supplied.length, expected.length);
  for (let i = 0; i < max; i++) mismatch |= (supplied.charCodeAt(i) || 0) ^ (expected.charCodeAt(i) || 0);
  if (mismatch !== 0) return json({ error: 'That password is not correct.' }, 401);
  const token = await createSession(env.SESSION_SECRET);
  return json({ ok: true }, 200, { 'Set-Cookie': sessionCookie(token) });
}
