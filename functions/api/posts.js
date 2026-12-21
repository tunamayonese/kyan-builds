import { isAuthenticated, json, safeString } from '../_lib/auth.js';

const publicFields = `id, title, slug, category, excerpt, cover_image AS coverImage, status, published_at AS publishedAt, updated_at AS updatedAt`;
const adminFields = `${publicFields}, body`;


export async function onRequestGet({ request, env, params }) {
  if (!env.DB) {
    return json({ error: 'Database is not configured.' }, 503);
  }

  const url = new URL(request.url);
  const includeDrafts = url.searchParams.get('all') === '1';

  // Drafts are only accessible to authenticated admins.
  if (includeDrafts && !(await isAuthenticated(request, env))) {
    return json({ error: 'Not signed in.' }, 401);
  }

  const slug = params?.path;

  // CASE 1: An individual journal entry was requested.
  if (slug) {
    const fields = includeDrafts
      ? adminFields
      : `${publicFields}, body`;

    const query = includeDrafts
      ? `SELECT ${fields} FROM posts WHERE slug = ? LIMIT 1`
      : `SELECT ${fields} FROM posts
         WHERE slug = ? AND status = 'published'
         LIMIT 1`;

    const post = await env.DB
      .prepare(query)
      .bind(decodeURIComponent(slug))
      .first();

    if (!post) {
      return json({ error: 'Journal entry not found.' }, 404);
    }

    return json(post);
  }

  // CASE 2: The journal listing was requested.
  const fields = includeDrafts ? adminFields : publicFields;

  const query = includeDrafts
    ? `SELECT ${fields} FROM posts ORDER BY updated_at DESC`
    : `SELECT ${fields} FROM posts
       WHERE status = 'published'
       ORDER BY published_at DESC`;

  const { results } = await env.DB.prepare(query).all();

  return json(results || []);
}


export async function onRequestPost({ request, env }) {
  if (!(await isAuthenticated(request, env))) return json({ error: 'Not signed in.' }, 401);
  if (!env.DB) return json({ error: 'Database is not configured.' }, 503);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'Invalid request.' }, 400); }
  const title = safeString(body.title, 120);
  const slug = safeString(body.slug, 90).toLowerCase().replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '');
  const category = safeString(body.category, 40) || 'NOTES';
  const excerpt = safeString(body.excerpt, 240);
  const coverImage = safeString(body.coverImage, 1000);
  const content = typeof body.body === 'string' ? body.body.slice(0, 100000) : '';
  const status = body.status === 'published' ? 'published' : 'draft';
  if (!title || !slug || !content.trim()) return json({ error: 'Title, slug, and body are required.' }, 400);
  if (coverImage && !/^https:\/\//i.test(coverImage)) return json({ error: 'Cover image must use an https URL.' }, 400);
  const id = safeString(body.id, 80) || crypto.randomUUID();
  const now = new Date().toISOString();
  try {
    await env.DB.prepare(`INSERT INTO posts (id, title, slug, category, excerpt, cover_image, body, status, published_at, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, CASE WHEN ? = 'published' THEN ? ELSE NULL END, ?, ?)
      ON CONFLICT(id) DO UPDATE SET title=excluded.title, slug=excluded.slug, category=excluded.category, excerpt=excluded.excerpt, cover_image=excluded.cover_image, body=excluded.body, status=excluded.status, published_at=CASE WHEN excluded.status='published' THEN COALESCE(posts.published_at, excluded.updated_at) ELSE posts.published_at END, updated_at=excluded.updated_at`)
      .bind(id, title, slug, category, excerpt, coverImage, content, status, status, now, now, now).run();
    const saved = await env.DB.prepare(`SELECT ${adminFields} FROM posts WHERE id = ?`).bind(id).first();
    return json(saved, 200);
  } catch (error) {
    if (String(error.message).includes('UNIQUE')) return json({ error: 'That URL slug is already in use. Choose another one.' }, 409);
    return json({ error: 'Could not save this entry.' }, 500);
  }
}
