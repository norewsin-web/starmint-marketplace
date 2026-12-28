import { locales, translator } from '../public/i18n.js';
import { readFile, realpath } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function check(condition, status, message) {
  if (!condition) throw new HttpError(status, message);
}

export function setHeaders(res) {
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "img-src 'self' data:",
      "object-src 'none'",
      "base-uri 'none'",
      "frame-ancestors 'none'",
      "form-action 'self'",
    ].join('; '),
  );
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('Cache-Control', 'no-store');
}

export function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

export async function readBody(req) {
  check(/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] ?? ''), 415, 'format');
  const chunks = [];
  let length = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    length += chunk.length;
    check(length <= 32768, 413, 'tooLarge');
    chunks.push(chunk);
  }
  let body;
  try {
    body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new HttpError(400, 'invalid');
  }
  check(body && typeof body === 'object' && !Array.isArray(body), 400, 'invalid');
  return body;
}

const publicRoot = fileURLToPath(new URL('../public/', import.meta.url));
const types = new Map(
  Object.entries({
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.avif': 'image/avif',
    '.ico': 'image/x-icon',
    '.woff2': 'font/woff2',
  }),
);

// Share previews are read before browser JavaScript runs. Never echo request headers or arbitrary query text.
function landingHTML(data, query, origin) {
  const requested = new URLSearchParams(query).get('lang');
  const lang = Object.hasOwn(locales, requested) ? requested : 'en';
  const t = translator(lang);
  const meta = {
    lang,
    locale: { en: 'en_US', ja: 'ja_JP', ko: 'ko_KR', 'zh-CN': 'zh_CN' }[lang],
    title: 'StarMint · ' + t('siteTitle'),
    description: t('heroIntro'),
    image: origin + '/home-' + lang + '.jpg',
    url: origin + (lang === 'en' ? '/' : '/?lang=' + lang),
  };
  const html = data
    .toString()
    .replace(/\{\{(\w+)\}\}/g, (_, key) =>
      meta[key]
        .replaceAll('&', '&amp;')
        .replaceAll('"', '&quot;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;'),
    );
  return Buffer.from(html);
}

export async function serveFile(res, path, query, origin = '') {
  const missing = 'missing';
  const name = path === '/' ? 'index.html' : path.slice(1);
  const type = types.get(extname(name));
  check(type && name.split('/').every((part) => /^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$/.test(part)), 404, missing);
  try {
    const file = await realpath(resolve(publicRoot, name));
    check(file.startsWith(resolve(publicRoot) + sep), 404, missing);
    let data = await readFile(file);
    if (name === 'index.html') data = landingHTML(data, query, origin);
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': data.length, 'Cache-Control': 'no-cache' });
    res.end(data);
  } catch (error) {
    if (['ENOENT', 'ENOTDIR', 'EISDIR'].includes(error.code)) throw new HttpError(404, missing);
    throw error;
  }
}
