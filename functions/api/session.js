import { isAuthenticated, json } from '../_lib/auth.js';
export async function onRequestGet({ request, env }) {
  return isAuthenticated(request, env) ? json({ authenticated: true }) : json({ error: 'Not signed in.' }, 401);
}
