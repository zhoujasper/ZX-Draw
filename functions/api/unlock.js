// POST /api/unlock  { key }  →  { token }   Owner key (secret OWNER_KEY) → token for unlimited sharing.
// Wrong keys are counted per address: 8 a day, then 429.
import { json, same, ownerToken, ipHash, DAY } from './_lib.js';

const TRIES = 8;

export async function onRequestPost({ request, env }) {
  if (!env.OWNER_KEY) return json({ error: 'off' }, 404);
  const ip = await ipHash(request, env), now = Date.now();
  const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM unlock_fails WHERE ip = ? AND t > ?').bind(ip, now - DAY).first();
  if (r && r.n >= TRIES) return json({ error: 'tries' }, 429);
  let key = '';
  try { key = String((await request.json()).key || ''); } catch (_) {}
  if (key && (await same(key, env.OWNER_KEY))) return json({ token: await ownerToken(env) });
  await env.DB.prepare('INSERT INTO unlock_fails (ip, t) VALUES (?, ?)').bind(ip, now).run();
  return json({ error: 'wrong', left: TRIES - (r ? r.n : 0) - 1 }, 403);
}
