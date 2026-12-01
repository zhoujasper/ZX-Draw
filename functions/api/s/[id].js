// GET /api/s/:id  →  { name, doc }   A shared page never changes, so it can be cached for good.
import { json } from '../_lib.js';

export async function onRequestGet({ params, env }) {
  const id = String(params.id || '');
  if (!/^[a-z0-9]{4,16}$/.test(id)) return json({ error: 'not_found' }, 404);
  const row = await env.DB.prepare('SELECT name, doc FROM shares WHERE id = ?').bind(id).first();
  if (!row) return json({ error: 'not_found' }, 404);
  return json({ name: row.name, doc: JSON.parse(row.doc) }, 200, { 'cache-control': 'public, max-age=31536000, immutable' });
}
