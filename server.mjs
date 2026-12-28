import { createServer } from 'node:http';
import { isIP } from 'node:net';
import { get } from './lib/database.mjs';
import { HttpError, check, json, readBody, serveFile, setHeaders } from './lib/http.mjs';
import { translate } from './lib/messages.mjs';
import { authenticate, currentUser, logout, requireUser, setRole } from './lib/auth.mjs';
import { act, detail, profile, projects, publish, saveProfile, talents, workspace } from './lib/market.mjs';

const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT ?? 3000);
const proxy = process.env.TRUST_PROXY === '1';
const origin = process.env.APP_ORIGIN?.replace(/\/$/, '');
if (origin && (!/^https?:\/\//.test(origin) || URL.parse(origin)?.origin !== origin)) {
  throw new Error('APP_ORIGIN must be a canonical HTTP(S) origin with no path');
}

const counters = new Map();
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of counters) if (entry.until <= now) counters.delete(key);
}, 60_000).unref();

function limit(key, maximum, minutes = 1) {
  const now = Date.now();
  let entry = counters.get(key);
  if (!entry || entry.until <= now) {
    check(entry || counters.size < 20000, 429, 'limited');
    entry = { used: 0, until: now + minutes * 60_000 };
    counters.set(key, entry);
  }
  check(++entry.used <= maximum, 429, 'limited');
}

function read(req, path) {
  switch (path) {
    case '/api/health':
      return { ok: get("SELECT 1 AS ready FROM sqlite_schema WHERE name = 'projects'")?.ready === 1 };
    case '/api/me':
      return { user: currentUser(req) };
    case '/api/projects':
      return projects();
    case '/api/talents':
      return talents();
    case '/api/workspace':
      return workspace(requireUser(req));
    case '/api/profile':
      return profile(requireUser(req));
  }
  const match = path.match(/^\/api\/projects\/([1-9]\d{0,15})$/);
  if (match) return detail(Number(match[1]), currentUser(req));
  throw new HttpError(404, 'missing');
}

async function post(req, res, path, ip) {
  const localPort = req.socket.localPort;
  const allowed = origin ? [origin] : [`http://127.0.0.1:${localPort}`, `http://localhost:${localPort}`];
  check(allowed.includes(req.headers.origin), 403, 'origin');
  if (path === '/api/register') limit('register:' + ip, 10, 15);
  if (path === '/api/login') limit('login:' + ip, 30, 15);
  const body = await readBody(req);
  // Cookies can change in another tab. Reject a stale form before any mutation.
  const expected = req.headers['x-account-id'];
  if (expected) check(String(requireUser(req).id) === expected, 401, 'login');
  switch (path) {
    case '/api/register':
      return authenticate(req, res, body, true);
    case '/api/login':
      return authenticate(req, res, body, false);
    case '/api/logout':
      return logout(req, res);
    case '/api/role':
      return setRole(requireUser(req), body);
    case '/api/profile':
      return saveProfile(requireUser(req), body);
    case '/api/projects':
      return publish(requireUser(req), body);
  }
  const match = path.match(/^\/api\/projects\/([1-9]\d{0,15})\/(bids|invite|select|deliver|review)$/);
  if (match) return act(Number(match[1]), match[2], requireUser(req), body);
  throw new HttpError(404, 'missing');
}

const server = createServer({ requestTimeout: 30_000, headersTimeout: 15_000 }, async (req, res) => {
  setHeaders(res);
  try {
    const [path, query] = req.url.split('?', 2);
    const reading = req.method === 'GET' || req.method === 'HEAD';
    if (!path.startsWith('/api/')) {
      check(reading, 405, 'method');
      return await serveFile(res, path, query, origin);
    }
    // Only enable behind a trusted proxy that overwrites X-Real-IP.
    const forwarded = req.headers['x-real-ip'];
    const ip = proxy && isIP(forwarded) ? forwarded : req.socket.remoteAddress;
    check(reading || req.method === 'POST', 405, 'method');
    if (path !== '/api/health') limit((reading ? 'read:' : 'post:') + ip, reading ? 600 : 120);
    const result = reading ? read(req, path) : await post(req, res, path, ip);
    json(res, 200, result);
  } catch (error) {
    if (!req.readableEnded) req.resume();
    const known = error instanceof HttpError;
    // Do not log request bodies, secrets, URLs or SQL values.
    if (!known) console.error('Request failed', error.code || error.name);
    const key = known ? error.message : 'internal';
    json(res, known ? error.status : 500, { error: translate(key, req.headers['accept-language']) });
  }
});

server.listen(port, host, () => console.log(`StarMint listening on http://${host}:${server.address().port}`));
for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => server.close());
