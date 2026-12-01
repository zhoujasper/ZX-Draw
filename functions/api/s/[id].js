// GET /api/s/:id  →  { name, doc }   Cached for a day: the page never changes, but it expires after a year.
import { json, KEEP } from '../_lib.js';

export async function onRequestGet({ params, env }) {
  const id = String(params.id || '');
  if (!/^[a-z0-9]{4,16}$/.test(id)) return json({ error: 'not_found' }, 404);
  // a link past its year is gone even if the daily clean-up has not run yet
  const row = await env.DB.prepare('SELECT name, doc FROM shares WHERE id = ? AND created >= ?').bind(id, Date.now() - KEEP).first();
  if (!row) return json({ error: 'not_found' }, 404);
  return json({ name: row.name, doc: JSON.parse(row.doc) }, 200, { 'cache-control': 'public, max-age=86400' });
}
