import { check } from './http.mjs';

export function text(value, min, max, error = 'invalid') {
  check(typeof value === 'string', 400, error);
  value = value.trim().normalize('NFC');
  const count = Array.from(value).length;
  check(count >= min && count <= max, 400, error);
  check(
    !/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069\ud800-\udfff]/u.test(value),
    400,
    error,
  );
  if (min) check(/[^\s\p{Cf}]/u.test(value), 400, error);
  return value;
}

export function line(value, min, max, error) {
  const result = text(value, min, max, error);
  check(!/[\n\r\t\u2028\u2029]/.test(result), 400, error);
  return result;
}

export function integer(value, max = Number.MAX_SAFE_INTEGER, error = 'invalid') {
  check(Number.isSafeInteger(value) && value >= 1 && value <= max, 400, error);
  return value;
}

export function bool(value) {
  check(typeof value === 'boolean', 400, 'invalid');
  return value;
}

export function tags(values, min = 1, max = 15, error = 'tags') {
  check(Array.isArray(values) && values.length >= min && values.length <= max, 400, error);
  return [...new Set(values.map((value) => line(value, 1, 24, error)))];
}

export function link(value) {
  const raw = line(value, 1, 2048, 'link');
  const url = URL.parse(raw);
  check(
    /^https:\/\/[^/]/i.test(raw) &&
      !/[\s\\]/u.test(raw) &&
      url?.protocol === 'https:' &&
      !url.username &&
      !url.password,
    400,
    'link',
  );
  return raw;
}

export function today() {
  return new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
}

export function deadline(value) {
  check(typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value), 400, 'deadline');
  const date = Date.parse(value);
  check(
    Number.isFinite(date) && new Date(date).toISOString().slice(0, 10) === value && value > today(),
    400,
    'deadline',
  );
  return value;
}
