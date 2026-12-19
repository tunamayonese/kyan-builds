import { isAuthenticated, json } from '../../_lib/auth.js';

export async function onRequestGet({ params, env }) {
  if (!env.DB) return json({ error: 'Database is not configured.' }, 503);
  const slug = String(params.slug || '').toLowerCase();
  const post = await env.DB.prepare(`SELECT id, title, slug, category, excerpt, cover_image AS coverImage, body, status, published_at AS publishedAt, updated_at AS updatedAt FROM posts WHERE slug = ? AND status = 'published'`).bind(slug).first();
  return post ? json(post) : json({ error: 'Entry not found.' }, 404);
}

export async function onRequestDelete({ request, params, env }) {
  if (!(await isAuthenticated(request, env))) return json({ error: 'Not signed in.' }, 401);
  if (!env.DB) return json({ error: 'Database is not configured.' }, 503);
  await env.DB.prepare('DELETE FROM posts WHERE id = ?').bind(String(params.slug || '')).run();
  return json({ ok: true });
}
