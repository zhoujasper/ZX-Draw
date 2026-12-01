// POST /api/share  { name, doc }  →  { id, left }   (429 { error: 'limit' } once the address used its shares for the day)
import { json, sha256, ipHash, isOwner, newId, limitOf, MAX_BYTES, DAY, KEEP } from './_lib.js';

export async function onRequestPost({ request, env }) {
  const raw = await request.text();
  if (raw.length > MAX_BYTES) return json({ error: 'too_big' }, 413);
  let body;
  try { body = JSON.parse(raw); } catch (_) { return json({ error: 'bad_json' }, 400); }
  const doc = body && body.doc;
  if (!doc || !Array.isArray(doc.diagrams)) return json({ error: 'bad_doc' }, 400);
  const name = String(body.name || 'Shared').slice(0, 80);
  const data = JSON.stringify(doc);

  // the same page shared again gets its old link and costs nothing
  const hash = await sha256(name + '\n' + data);
  const old = await env.DB.prepare('SELECT id, created FROM shares WHERE hash = ?').bind(hash).first();
  if (old && old.created >= Date.now() - KEEP) return json({ id: old.id, again: true });
  if (old) await env.DB.prepare('DELETE FROM shares WHERE id = ?').bind(old.id).run();   // expired: give it a fresh link

  const owner = await isOwner(request, env);
  const ip = await ipHash(request, env), now = Date.now(), limit = limitOf(env);
  let used = 0;
  if (!owner) {
    const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM shares WHERE ip = ? AND created > ?').bind(ip, now - DAY).first();
    used = r ? r.n : 0;
    if (used >= limit) return json({ error: 'limit', limit }, 429);
  }
  for (let tries = 0; tries < 4; tries++) {
    const id = newId();
    try {
      await env.DB.prepare('INSERT INTO shares (id, hash, name, doc, ip, created) VALUES (?, ?, ?, ?, ?, ?)')
        .bind(id, hash, name, data, owner ? 'owner' : ip, now).run();
      return json({ id, left: owner ? null : limit - used - 1 });
    } catch (e) {
      if (!/UNIQUE/i.test(String(e && e.message))) throw e;
      const dup = await env.DB.prepare('SELECT id FROM shares WHERE hash = ?').bind(hash).first();   // shared at the same moment
      if (dup) return json({ id: dup.id, again: true });
    }
  }
  return json({ error: 'busy' }, 503);
}
