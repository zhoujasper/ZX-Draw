// ZX Draw on Cloudflare Workers: static files from dist/ (served without running this code), the share API
// under /api/* (handlers in functions/api, D1 bound as DB), and a daily clean-up of old shares.
import * as share from './functions/api/share.js';
import * as unlock from './functions/api/unlock.js';
import * as shared from './functions/api/s/[id].js';
import { json, DAY, KEEP } from './functions/api/_lib.js';

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url), m = request.method, ctx = { request, env, params: {} };
    if (pathname === '/api/share' && m === 'POST') return share.onRequestPost(ctx);
    if (pathname === '/api/unlock' && m === 'POST') return unlock.onRequestPost(ctx);
    const s = pathname.match(/^\/api\/s\/([^/]+)$/);
    if (s && m === 'GET') return shared.onRequestGet({ ...ctx, params: { id: s[1] } });
    if (pathname.startsWith('/api/')) return json({ error: 'not_found' }, 404);
    return env.ASSETS.fetch(request);
  },
  async scheduled(_event, env) {
    const now = Date.now();
    await env.DB.batch([
      env.DB.prepare('DELETE FROM shares WHERE created < ?').bind(now - KEEP),
      env.DB.prepare('DELETE FROM unlock_fails WHERE t < ?').bind(now - 2 * DAY),
    ]);
  },
};
