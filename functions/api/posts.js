import { isAuthenticated, json, safeString } from '../_lib/auth.js';

const publicFields = `id, title, slug, category, excerpt, cover_image AS coverImage, status, published_at AS publishedAt, updated_at AS updatedAt`;
const adminFields = `${publicFields}, body`;

export async function onRequestGet({ request, env }) {
  if (!env.DB) return json({ error: 'Database is not configured.' }, 503);
  const url = new URL(request.url);
  const includeDrafts = url.searchParams.get('all') === '1';
  if (includeDrafts && !(await isAuthenticated(request, env))) return json({ error: 'Not signed in.' }, 401);
  const fields = includeDrafts ? adminFields : publicFields;
  const query = includeDrafts
    ? `SELECT ${fields} FROM posts ORDER BY updated_at DESC`
    : `SELECT ${fields} FROM posts WHERE status = 'published' ORDER BY published_at DESC`;
  const { results } = await env.DB.prepare(query).all();
  return json(results || []);
}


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
