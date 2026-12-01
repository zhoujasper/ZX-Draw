// Shared helpers for the share API (Cloudflare Pages Functions, D1 bound as env.DB).
export const MAX_BYTES = 200 * 1024;          // one shared page
export const DAY = 24 * 60 * 60 * 1000;
export const KEEP = 365 * DAY;               // shares older than this are deleted

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...headers } });

const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
export const sha256 = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));

async function hmac(key, msg) {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, enc.encode(msg)));
}
// equal-time string compare (both sides hashed first, so the length does not leak either)
export async function same(a, b) {
  const [x, y] = await Promise.all([sha256(String(a)), sha256(String(b))]);
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return d === 0;
}

// The owner token is derived from OWNER_KEY, so changing the key logs every old token out.
export const ownerToken = (env) => hmac(env.OWNER_KEY, 'zx-draw-owner-v1');
export async function isOwner(request, env) {
  const t = request.headers.get('x-owner-token');
  return !!(t && env.OWNER_KEY && (await same(t, await ownerToken(env))));
}

// Only a salted hash of the address is stored.
export const ipHash = (request, env) =>
  sha256((env.IP_SALT || 'zx-draw') + '|' + (request.headers.get('cf-connecting-ip') || 'unknown'));

const ABC = '23456789abcdefghjkmnpqrstuvwxyz';   // no 0/o, 1/l/i
export function newId(n = 8) {
  const r = crypto.getRandomValues(new Uint8Array(n));
  return [...r].map((x) => ABC[x % ABC.length]).join('');
}

export const limitOf = (env) => Math.max(1, parseInt(env.SHARE_LIMIT, 10) || 20);
