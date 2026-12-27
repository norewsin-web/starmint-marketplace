import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { get, run, write } from './database.mjs';
import { check } from './http.mjs';
import { line } from './validate.mjs';

const derive = promisify(scrypt);
const duration = 14 * 24 * 3600;
const secure = process.env.APP_ORIGIN?.startsWith('https://');
const cookieName = secure ? '__Host-starmint-market' : 'starmint-market';
const digest = (token) => createHash('sha256').update(token).digest('hex');
const random = () => randomBytes(32).toString('base64url');

function sessionKey(req) {
  const token = req.headers.cookie
    ?.split(';')
    .map((s) => s.trim())
    .find((s) => s.startsWith(cookieName + '='))
    ?.slice(cookieName.length + 1);
  return token ? digest(token) : '';
}

function cookie(res, token, seconds) {
  const flags = 'Path=/; HttpOnly; SameSite=Lax' + (secure ? '; Secure' : '');
  res.setHeader('Set-Cookie', `${cookieName}=${token}; ${flags}; Max-Age=${seconds}`);
}

export function currentUser(req) {
  const key = sessionKey(req);
  if (!key) return null;
  return (
    get(
      `SELECT id, name, email, role FROM users JOIN sessions ON users.id = sessions.userId
    WHERE digest = ? AND expires > unixepoch()`,
      key,
    ) ?? null
  );
}

export function requireUser(req) {
  const user = currentUser(req);
  check(user, 401, 'login');
  return user;
}

export function logout(req, res) {
  run('DELETE FROM sessions WHERE digest = ?', sessionKey(req));
  cookie(res, '', 0);
  return { ok: true };
}

function role(value) {
  check(value === 'client' || value === 'talent', 400, 'invalid');
  return value;
}

export function setRole(user, body) {
  run('UPDATE users SET role = ? WHERE id = ?', role(body.role), user.id);
  return { user: { ...user, role: body.role } };
}

// Each derivation uses ~64 MiB. Bound parallel work even across many addresses.
let running = 0;
async function hashPassword(password, salt) {
  check(running < 3, 429, 'limited');
  running++;
  try {
    return await derive(password, salt, 32, { N: 65536, r: 8, p: 2, maxmem: 96 * 1024 * 1024 });
  } finally {
    running--;
  }
}

export async function authenticate(req, res, body, register) {
  const email = line(body.email, 3, 254, 'email').toLowerCase();
  check(/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email), 400, 'email');
  const password = body.password;
  check(
    typeof password === 'string' &&
      Array.from(password).length <= 128 &&
      Array.from(password).length >= 8 &&
      password.trim().length > 0 &&
      password.isWellFormed(),
    400,
    'password',
  );
  const name = register && line(body.name, 2, 24, 'name');
  const preference = register && role(body.role);
  const account = !register && get('SELECT id, salt, passwordHash FROM users WHERE email = ?', email);
  const salt = account?.salt ?? random();
  // Unknown emails also incur a full derivation.
  const hash = await hashPassword(password, salt);
  check(register || (account && timingSafeEqual(hash, account.passwordHash)), 401, 'credentials');

  const token = random();
  const user = write(() => {
    let id = account?.id;
    if (register) {
      const created = run(
        `INSERT INTO users(name, email, salt, passwordHash, role)
        VALUES (?, ?, ?, ?, ?) ON CONFLICT(email) DO NOTHING`,
        name,
        email,
        salt,
        hash,
        preference,
      );
      check(created.changes, 409, 'taken');
      id = created.lastInsertRowid;
    }
    run('DELETE FROM sessions WHERE expires <= unixepoch() OR digest = ?', sessionKey(req));
    run(
      'INSERT INTO sessions(digest, userId, expires) VALUES (?, ?, unixepoch() + ?)',
      digest(token),
      id,
      duration,
    );
    return get('SELECT id, name, email, role FROM users WHERE id = ?', id);
  });
  cookie(res, token, duration);
  return { user };
}
