import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { setTimeout as delay } from 'node:timers/promises';

const root = new URL('../', import.meta.url);

// Each test starts a real server on a free loopback port with a private SQLite file.
async function fixture(t, appOrigin = '') {
  const dir = await mkdtemp(join(tmpdir(), 'starmint-test-'));
  const dbPath = join(dir, 'test.sqlite');
  let child, origin;

  async function stop() {
    if (!child || child.exitCode !== null || child.signalCode !== null) return;
    await new Promise((resolve) => {
      const force = setTimeout(() => child.kill('SIGKILL'), 3000);
      child.once('exit', () => {
        clearTimeout(force);
        resolve();
      });
      child.kill();
    });
  }

  t.after(async () => {
    await stop();
    await rm(dir, { recursive: true, force: true });
  });

  async function start() {
    child = spawn(process.execPath, ['server.mjs'], {
      cwd: root,
      env: { HOST: '127.0.0.1', PORT: '0', DB_PATH: dbPath, APP_ORIGIN: appOrigin },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    child.stdout.on('data', (data) => {
      output += data;
    });
    child.stderr.on('data', (data) => {
      output += data;
    });
    for (let i = 0; i < 250 && child.exitCode === null; i++) {
      const address = output.match(/http:\/\/127\.0\.0\.1:\d+/);
      if (address) {
        origin = address[0];
        return;
      }
      await delay(20);
    }
    assert.fail('Server startup failed\n' + output);
  }

  await start();

  function browser() {
    let cookie = '';
    async function request(path, data, expected = 200, headers = {}) {
      const method = data === undefined ? 'GET' : 'POST';
      const response = await fetch(origin + '/api/' + path, {
        method,
        headers: {
          ...(cookie && { cookie }),
          ...(data !== undefined && { origin: appOrigin || origin, 'content-type': 'application/json' }),
          ...headers,
        },
        body: JSON.stringify(data),
        redirect: 'error',
        signal: AbortSignal.timeout(10000),
      });
      const next = response.headers.get('set-cookie');
      if (next) cookie = next.split(';')[0];
      const body = await response.json();
      const status = response.status;
      assert.ok(
        [expected].flat().includes(status),
        `${method} /api/${path}: expected ${expected}, got ${status} (${body.error ?? 'success'})`,
      );
      if (!response.ok) assert.ok(typeof body.error === 'string' && body.error.length > 0);
      return { status, body, headers: response.headers };
    }
    return {
      request,
      get: async (path, expected) => (await request(path, undefined, expected)).body,
      post: async (path, data, expected) => (await request(path, data, expected)).body,
    };
  }

  async function account(label, role = 'talent') {
    const client = browser();
    const credentials = { name: label, role, email: randomUUID() + '@example.org', password: randomUUID() };
    const { user } = await client.post('register', credentials);
    return { ...client, user, credentials };
  }

  return {
    account,
    browser,
    get origin() {
      return origin;
    },
    async restart({ expire, legacyCurrency } = {}) {
      await stop();
      if (expire || legacyCurrency) {
        // Simulate a missed deadline or the pre-currency schema in this test's private database.
        const db = new DatabaseSync(dbPath);
        try {
          if (expire) db.prepare("UPDATE projects SET deadline='2000-01-01' WHERE id=?").run(expire);
          if (legacyCurrency) db.exec('ALTER TABLE projects DROP COLUMN currency');
        } finally {
          db.close();
        }
      }
      await start();
    },
  };
}

test('home metadata and share art follow the chosen language without using request text', async (t) => {
  const publicHost = 'https://example.org';
  const app = await fixture(t, publicHost);
  for (const [code, term] of [
    ['en', 'Hire AI talent'],
    ['zh-CN', '找 AI 人才'],
    ['ja', 'AI 人材'],
    ['ko', 'AI 인재'],
  ]) {
    const response = await fetch(app.origin + '/?lang=' + code + '&utm_source=example');
    const html = await response.text();
    assert.equal(response.status, 200);
    assert.equal(Number(response.headers.get('content-length')), Buffer.byteLength(html));
    assert.ok(html.includes('<html lang="' + code + '">'));
    assert.ok(html.includes('<title>StarMint · ' + term));
    assert.ok(html.includes('content="' + publicHost + (code === 'en' ? '/' : '/?lang=' + code) + '"'));
    assert.equal(html.split(publicHost + '/home-' + code + '.jpg').length, 3);
    assert.ok(!html.includes('{{'));
    assert.equal(
      (await fetch(app.origin + '/home-' + code + '.jpg')).headers.get('content-type'),
      'image/jpeg',
    );
  }
  const standard = await (await fetch(app.origin + '/')).text();
  for (const query of ['?lang=__proto__', '?lang=bogus', '?lang=%22hello%3C', 'index.html']) {
    assert.equal(await (await fetch(app.origin + '/' + query)).text(), standard);
  }
});

const brief = {
  title: '开发云端工具的中文引导页',
  category: '界面与智能体设计',
  clientType: '独立软件工作室',
  company: '示例工作室',
  budget: 12500,
  deadline: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
  description: '根据已有原型实现响应式页面，适配手机与桌面。',
  acceptance: '交付源文件并通过两个尺寸的可用性测试。',
};
const bid = { amount: 11600, days: 7, message: '先确认交互原型，再逐屏开发。' };
const result = { url: 'https://example.org/private/design-v1', message: '第一版成果，请确认。' };
const profile = {
  identity: '独立 AI 产品设计师',
  skills: ['工具编排', '视觉设计'],
  directions: ['知识库助手', '交互开发'],
  languages: ['普通话', '日本語', 'English'],
  bio: '专注企业知识管理与智能交互设计，支持中文需求。',
  portfolio: 'https://example.org/showcase',
  available: true,
  published: false,
};

function excludes(object, ...privateValues) {
  for (const text of privateValues) {
    assert.equal(JSON.stringify(object).includes(text), false, 'private field was exposed');
  }
}

test('注册、双身份切换、登出与会话撤销', async (t) => {
  const { browser } = await fixture(t, 'https://market.example');
  const guest = browser();
  assert.equal((await guest.get('health')).ok, true);
  assert.equal((await guest.get('me')).user, null);
  for (const [locale, expected] of [
    ['en-US', /sign in/i],
    ['ja-JP', /ログイン/],
    ['ko-KR', /로그인/],
    ['zh-CN', /登录/],
  ]) {
    const { body } = await guest.request('workspace', undefined, 401, { 'accept-language': locale });
    assert.match(body.error, expected);
  }
  await guest.get('profile', 401);
  await guest.post('projects', brief, 401);
  const credentials = { email: 'tester@example.org', name: '测试者', password: randomUUID(), role: 'client' };
  await guest.post('register', { ...credentials, password: 'x'.repeat(7) }, 400);
  await guest.post('register', { ...credentials, email: 'invalid' }, 400);
  await guest.post('register', { ...credentials, role: 'admin' }, 400);
  const {
    headers,
    body: { user },
  } = await guest.request('register', credentials);
  assert.equal(headers.get('cache-control'), 'no-store');
  const cookie = headers.get('set-cookie');
  assert.match(cookie, /HttpOnly/i);
  assert.match(cookie, /Secure/i);
  assert.match(cookie, /SameSite=(Strict|Lax)/i);
  assert.equal(user.role, 'client');
  excludes(user, credentials.password, 'hash');
  assert.deepEqual((await guest.get('me')).user, user);
  await guest.post('role', { role: 'admin' }, 400);
  assert.equal((await guest.post('role', { role: 'talent' })).user.role, 'talent');
  assert.equal((await guest.get('me')).user.role, 'talent');
  await guest.post('logout', {});
  const replay = await guest.request('me', undefined, 200, { cookie: cookie.split(';')[0] });
  assert.equal(replay.body.user, null);
  await guest.post('register', { ...credentials, email: 'TESTER@example.org' }, 409);
  await guest.post('login', { email: credentials.email, password: randomUUID() }, 401);
  const { user: loggedIn } = await guest.post('login', {
    email: credentials.email,
    password: credentials.password,
  });
  assert.equal(loggedIn.id, user.id);
  assert.equal(loggedIn.role, 'talent');
});

test('同源和 JSON 校验、发布字段与人才资料输入边界', async (t) => {
  const { account } = await fixture(t);
  const client = await account('测试发布者', 'client');
  await client.request('projects', brief, 403, { origin: 'https://other.example' });
  await client.request('projects', brief, 401, { 'x-account-id': '999999' });
  assert.equal((await client.get('workspace')).owned.length, 0);
  await client.request('projects', brief, 403, { origin: '' });
  await client.request('projects', brief, 415, { 'content-type': 'text/plain' });
  await client.post('projects', [], 400);
  await client.post('projects', { description: 'x'.repeat(32768) }, 413);
  for (const change of [
    { budget: 0 },
    { budget: 3.7 },
    { budget: '2000' },
    { budget: 10000001 },
    { title: '     ' },
    { acceptance: '无' },
    { deadline: '2000-01-01' },
    { deadline: '2099-02-29' },
    { description: '长'.repeat(4001) },
    { company: '长'.repeat(61) },
    { category: '' },
  ]) {
    await client.post('projects', { ...brief, ...change }, 400);
  }
  for (const change of [
    { skills: [] },
    { directions: [''] },
    { bio: '太短了' },
    { portfolio: 'javascript:alert(1)' },
    { published: 'false' },
    { available: 1 },
    { languages: [''] },
    { languages: ['长'.repeat(25)] },
    { languages: Array.from({ length: 13 }, (_, i) => '语言' + i) },
  ]) {
    await client.post('profile', { ...profile, ...change }, 400);
  }
  assert.deepEqual((await client.get('projects')).projects, []);
  assert.equal((await client.get('profile')).profile, null);
});

test('项目币种、旧版人民币数据迁移与报价币种一致性', async (t) => {
  const { account, restart } = await fixture(t);
  const owner = await account('发单人', 'client');
  const bidder = await account('协作者');
  const { project: legacy } = await owner.post('projects', brief);
  assert.equal(legacy.currency, 'CNY');
  await restart({ legacyCurrency: true });
  const migrated = (await owner.get('projects/' + legacy.id)).project;
  assert.equal(migrated.currency, 'CNY');
  assert.equal(migrated.budget, brief.budget);

  for (const currency of ['usd', 'AUD', '', null, ['USD'], 42]) {
    await owner.post('projects', { ...brief, currency }, 400);
  }
  const supported = ['USD', 'CNY', 'EUR', 'GBP', 'JPY', 'KRW'];
  for (const currency of supported) {
    const { project } = await owner.post('projects', { ...brief, currency });
    assert.equal(project.currency, currency);
    const path = 'projects/' + project.id;
    await bidder.post(path + '/bids', { ...bid, currency: currency === 'USD' ? 'CNY' : 'USD' }, 400);
    await bidder.post(path + '/bids', bid);
    const detail = await owner.get(path);
    assert.equal(detail.project.currency, currency);
    assert.equal(detail.bids[0].amount, bid.amount);
  }
  await restart();
  const expected = [...supported].reverse();
  assert.deepEqual(
    (await owner.get('projects')).projects.map((p) => p.currency),
    [...expected, 'CNY'],
  );
  assert.deepEqual(
    (await bidder.get('workspace')).applied.map((p) => p.currency),
    expected,
  );
});

test('自定义企业需求、人才公开与隐藏、定向邀请和工作台隔离', async (t) => {
  const { account, browser } = await fixture(t);
  const owner = await account('发单企业', 'client');
  const talent = await account('自由设计师');
  const stranger = await account('另一位设计师');
  const guest = browser();
  const { project } = await owner.post('projects', brief);
  for (const [field, value] of Object.entries(brief)) assert.equal(project[field], value);
  const invite = `projects/${project.id}/invite`;
  const target = { talentId: talent.user.id };
  const minimal = await talent.post('profile', { ...profile, languages: undefined });
  assert.deepEqual(minimal.profile.languages, []);
  await talent.post('profile', profile);
  assert.deepEqual((await talent.get('profile')).profile, {
    ...profile,
    id: talent.user.id,
    name: talent.user.name,
  });
  assert.equal((await stranger.get('profile')).profile, null);
  assert.deepEqual((await guest.get('talents')).talents, []);
  await owner.post(invite, target, 404);
  await talent.post('profile', { ...profile, published: true, available: false });
  await owner.post(invite, target, 409);
  await talent.post('profile', { ...profile, published: true });
  const { talents } = await guest.get('talents');
  assert.equal(talents.length, 1);
  assert.equal(talents[0].id, talent.user.id);
  assert.deepEqual(talents[0].directions, profile.directions);
  assert.deepEqual(talents[0].languages, profile.languages);
  excludes(talents, talent.user.email, 'password');
  await stranger.post(invite, target, 403);
  await owner.post(invite, { talentId: owner.user.id }, 403);
  await owner.post(invite, target);
  await owner.post(invite, target, 409);
  assert.deepEqual(
    (await talent.get('workspace')).invited.map((p) => p.id),
    [project.id],
  );
  assert.deepEqual((await stranger.get('workspace')).invited, []);
  await talent.post('profile', profile);
  assert.deepEqual((await guest.get('talents')).talents, []);
  await talent.post('role', { role: 'client' });
  await talent.post(`projects/${project.id}/bids`, bid);
  assert.equal((await talent.get('workspace')).applied[0].id, project.id);
  assert.equal((await talent.get('workspace')).owned.length, 0);
});

test('两人报价、比选、退回重交、验收、重启持久化与隐私', async (t) => {
  const { account, browser, restart } = await fixture(t);
  const owner = await account('需求方', 'client');
  const winner = await account('中选者');
  const other = await account('另一位报价者');
  const guest = browser();
  const { project } = await owner.post('projects', brief);
  const path = `projects/${project.id}`;
  const state = async () => (await owner.get(path)).project.status;
  assert.equal(await state(), 'open');
  assert.deepEqual(
    (await owner.get('workspace')).owned.map((p) => p.id),
    [project.id],
  );
  await guest.post(path + '/bids', bid, 401);
  await owner.post(path + '/bids', bid, 403);
  for (const change of [{ days: 0 }, { days: 366 }, { amount: -1 }, { amount: 2.5 }, { message: '短' }]) {
    await winner.post(path + '/bids', { ...bid, ...change }, 400);
  }
  await winner.post(path + '/bids', bid);
  await winner.post(path + '/bids', bid, 409);
  const alternative = { amount: 11200, days: 9, message: '可附赠配色指南，调整两次。' };
  await other.post(path + '/bids', alternative);
  const offers = await owner.get(path);
  excludes(offers, winner.user.email, other.user.email);
  assert.equal(offers.bids.length, 2);
  assert.equal(offers.project.bidCount, 2);
  const chosen = offers.bids.find((b) => b.bidder.id === winner.user.id);
  assert.equal(chosen.amount, bid.amount);
  assert.equal(chosen.days, bid.days);
  assert.equal((await winner.get(path)).bids.length, 1);
  excludes(await winner.get(path), alternative.message, other.user.email);
  excludes(await other.get(path), bid.message, winner.user.email);
  assert.deepEqual((await guest.get(path)).bids, []);
  excludes(
    await guest.get('projects'),
    owner.user.email,
    winner.user.email,
    bid.message,
    alternative.message,
  );
  const selection = { bidId: chosen.id };
  await winner.post(path + '/select', selection, 403);
  await owner.post(path + '/select', selection);
  assert.equal(await state(), 'active');
  await owner.post(path + '/select', selection, 409);
  await owner.post(path + '/review', { accept: true }, 409);
  await other.post(path + '/deliver', result, 403);
  await owner.post(path + '/deliver', result, 403);
  for (const url of ['http://example.org/file', 'javascript:alert(1)', 'data:text/html,hello']) {
    await winner.post(path + '/deliver', { ...result, url }, 400);
  }
  await winner.post(path + '/deliver', result);
  assert.equal(await state(), 'review');
  await winner.post(path + '/deliver', result, 409);
  await winner.post(path + '/review', { accept: true }, 403);
  await other.post(path + '/review', { accept: true }, 403);
  await owner.post(path + '/review', { accept: false }, 400);
  await owner.post(path + '/review', { accept: 'false' }, 400);
  const feedback = '请补充移动端边界示例。';
  await owner.post(path + '/review', { accept: false, feedback });
  assert.equal(await state(), 'revision');
  assert.equal((await winner.get(path)).deliveries[0].feedback, feedback);
  for (const viewer of [guest, other]) {
    const detail = await viewer.get(path);
    assert.deepEqual(detail.deliveries, []);
    excludes(detail, result.url, result.message, feedback, owner.user.email, winner.user.email);
  }
  await winner.post(path + '/deliver', { url: 'https://example.org/private/design-v2', message: '已补齐。' });
  assert.equal(await state(), 'review');
  await owner.post(path + '/review', { accept: true });
  assert.equal(await state(), 'completed');
  assert.equal((await winner.get('workspace')).applied[0].status, 'completed');
  excludes(await other.get('workspace'), result.url, feedback, winner.user.email);
  await owner.post(path + '/review', { accept: false, feedback }, 409);
  await winner.post(path + '/deliver', result, 409);
  await restart();
  const { email, password } = owner.credentials;
  const session = browser();
  await session.post('login', { email, password });
  const restored = await session.get(path);
  assert.equal(restored.project.status, 'completed');
  assert.equal(restored.project.selectedBidId, selection.bidId);
  assert.equal(restored.deliveries.length, 2);
  assert.equal(restored.deliveries.find((d) => d.url === result.url).feedback, feedback);
  assert.equal((await session.get('workspace')).owned[0].status, 'completed');
});

test('跨项目选人被拒绝，并发选人仅一次成功，过期后无法报价和选人', async (t) => {
  const { account, restart } = await fixture(t);
  const owner = await account('项目甲方', 'client');
  const a = await account('设计师甲');
  const b = await account('设计师乙');
  const c = await account('设计师丙');
  const { project: first } = await owner.post('projects', brief);
  const { project: second } = await owner.post('projects', { ...brief, title: '二期迭代开发' });
  const path = 'projects/' + first.id;
  const next = 'projects/' + second.id;
  await a.post(path + '/bids', bid);
  await b.post(path + '/bids', bid);
  await b.post(next + '/bids', bid);
  const foreign = (await owner.get(next)).bids[0];
  await owner.post(path + '/select', { bidId: foreign.id }, 404);
  const { bids } = await owner.get(path);
  const selections = await Promise.all(
    bids.map(({ id }) => owner.request(path + '/select', { bidId: id }, [200, 409])),
  );
  assert.deepEqual(selections.map((r) => r.status).sort(), [200, 409]);
  const { project } = await owner.get(path);
  assert.equal(project.selectedBidId, bids[selections.findIndex((r) => r.status === 200)].id);
  await c.post(path + '/bids', bid, 409);
  await restart({ expire: second.id });
  await c.post(next + '/bids', bid, 409);
  await owner.post(next + '/select', { bidId: foreign.id }, 409);
});

test('注册限速不能被客户端自填代理头绕过', async (t) => {
  const { browser } = await fixture(t);
  const guest = browser();
  for (let i = 1; i <= 11; i++) {
    const body = {
      name: '测试用户' + i,
      email: `limit${i}@example.org`,
      password: randomUUID(),
      role: 'client',
    };
    const ip = '192.0.2.' + i;
    await guest.request('register', body, i === 11 ? 429 : 200, {
      'x-forwarded-for': ip,
      'x-real-ip': ip,
    });
  }
});
