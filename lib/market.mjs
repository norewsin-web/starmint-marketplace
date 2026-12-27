import { all, currencies, get, run, write } from './database.mjs';
import { check } from './http.mjs';
import { bool, deadline, integer, line, link, tags, text, today } from './validate.mjs';

const profileQuery = `SELECT u.id, u.name, identity, skills, directions, languages,
    bio, portfolio, available, published
  FROM profiles JOIN users u ON profiles.userId = u.id`;

function profileData(row) {
  if (!row) return null;
  return {
    ...row,
    skills: JSON.parse(row.skills),
    directions: JSON.parse(row.directions),
    languages: JSON.parse(row.languages),
    available: !!row.available,
    published: !!row.published,
  };
}

export function profile(user) {
  return { profile: profileData(get(profileQuery + ' WHERE userId = ?', user.id)) };
}

export function talents() {
  const rows = all(profileQuery + ' WHERE published = 1 ORDER BY available DESC, userId DESC LIMIT 500');
  return { talents: rows.map(profileData) };
}

export function saveProfile(user, body) {
  const identity = line(body.identity, 1, 24);
  const skills = tags(body.skills);
  const directions = tags(body.directions);
  const languages = tags(body.languages === undefined ? [] : body.languages, 0, 12, 'languages');
  const bio = text(body.bio, 10, 1500, 'bio');
  const portfolio = body.portfolio === '' || body.portfolio === undefined ? '' : link(body.portfolio);
  const available = Number(bool(body.available));
  const published = Number(bool(body.published));
  run(
    `INSERT INTO profiles(userId, identity, skills, directions, languages, bio, portfolio, available, published)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(userId) DO UPDATE SET identity=excluded.identity, skills=excluded.skills,
      directions=excluded.directions, languages=excluded.languages,
      bio=excluded.bio, portfolio=excluded.portfolio,
      available=excluded.available, published=excluded.published`,
    user.id,
    identity,
    JSON.stringify(skills),
    JSON.stringify(directions),
    JSON.stringify(languages),
    bio,
    portfolio,
    available,
    published,
  );
  return profile(user);
}

const projectQuery = `SELECT p.id, p.title, p.category, p.description, p.acceptance,
    p.clientType, p.company, p.budget, p.currency, p.deadline, p.status, p.selectedBidId, p.createdAt,
    u.id AS ownerId, u.name AS ownerName,
    (SELECT count(*) FROM bids WHERE projectId = p.id) AS bidCount
  FROM projects p JOIN users u ON p.ownerId = u.id`;

function publicProject({ ownerId, ownerName, ...project }) {
  return { ...project, owner: { id: ownerId, name: ownerName } };
}

function projectById(id) {
  const row = get(projectQuery + ' WHERE p.id = ?', id);
  check(row, 404, 'project');
  return publicProject(row);
}

export function projects() {
  return { projects: all(projectQuery + ' ORDER BY p.id DESC LIMIT 500').map(publicProject) };
}

export function workspace(user) {
  const list = (condition) =>
    all(projectQuery + ' WHERE ' + condition + ' ORDER BY p.id DESC', user.id).map(publicProject);
  return {
    owned: list('p.ownerId = ?'),
    applied: list('p.id IN (SELECT projectId FROM bids WHERE bidderId = ?)'),
    invited: list('p.id IN (SELECT projectId FROM invitations WHERE talentId = ?)'),
  };
}

export function detail(id, user) {
  const project = projectById(id);
  if (!user) return { project, bids: [], deliveries: [] };
  const owner = user.id === project.owner.id;
  const rows = all(
    `SELECT b.id, amount, days, message, createdAt, bidderId, u.name AS bidderName,
    EXISTS(SELECT 1 FROM profiles WHERE userId = b.bidderId AND published = 1) AS listed
    FROM bids b JOIN users u ON b.bidderId = u.id
    WHERE projectId = ? AND (? = 1 OR bidderId = ?) ORDER BY b.id`,
    id,
    Number(owner),
    user.id,
  );
  const bids = rows.map(({ bidderId, bidderName, listed, ...bid }) => ({
    ...bid,
    bidder: { id: bidderId, name: bidderName, listed: !!listed },
  }));
  const selected = bids.some((bid) => bid.id === project.selectedBidId);
  const deliveries =
    owner || selected
      ? all(
          `SELECT id, url, message, feedback, createdAt
    FROM deliveries WHERE projectId = ? ORDER BY id`,
          id,
        )
      : [];
  return { project, bids, deliveries };
}

export function publish(user, body) {
  const currency = body.currency === undefined ? 'CNY' : body.currency;
  check(currencies.includes(currency), 400, 'currency');
  const result = run(
    `INSERT INTO projects(ownerId, title, category, description, acceptance,
      clientType, company, budget, currency, deadline) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    user.id,
    line(body.title, 4, 80, 'title'),
    line(body.category, 1, 24),
    text(body.description, 10, 4000, 'description'),
    text(body.acceptance, 2, 1500, 'acceptance'),
    line(body.clientType, 1, 24),
    line(body.company === undefined ? '' : body.company, 0, 60),
    integer(body.budget, 10000000, 'price'),
    currency,
    deadline(body.deadline),
  );
  return { project: projectById(result.lastInsertRowid) };
}

function requireOpen(project) {
  check(project.status === 'open' && project.deadline >= today(), 409, 'closed');
}

function bid(project, user, body) {
  check(project.owner.id !== user.id, 403, 'own');
  requireOpen(project);
  check(body.currency === undefined || body.currency === project.currency, 400, 'bidCurrency');
  const result = run(
    `INSERT INTO bids(projectId, bidderId, amount, days, message)
    VALUES (?, ?, ?, ?, ?) ON CONFLICT(projectId, bidderId) DO NOTHING`,
    project.id,
    user.id,
    integer(body.amount, 10000000, 'price'),
    integer(body.days, 365, 'days'),
    text(body.message, 5, 1500, 'bidMessage'),
  );
  check(result.changes, 409, 'duplicate');
}

function invite(project, user, body) {
  check(project.owner.id === user.id, 403, 'forbidden');
  requireOpen(project);
  const talentId = integer(body.talentId);
  check(talentId !== user.id, 403, 'forbidden');
  const target = get('SELECT available FROM profiles WHERE userId = ? AND published = 1', talentId);
  check(target, 404, 'talent');
  check(target.available, 409, 'unavailable');
  const result = run(
    `INSERT INTO invitations(projectId, talentId) VALUES (?, ?)
    ON CONFLICT(projectId, talentId) DO NOTHING`,
    project.id,
    talentId,
  );
  check(result.changes, 409, 'invited');
}

function select(project, user, body) {
  check(project.owner.id === user.id, 403, 'forbidden');
  requireOpen(project);
  const id = integer(body.bidId);
  check(get('SELECT id FROM bids WHERE id = ? AND projectId = ?', id, project.id), 404, 'bid');
  run("UPDATE projects SET status = 'active', selectedBidId = ? WHERE id = ?", id, project.id);
}

function deliver(project, user, body) {
  const selected = get(
    'SELECT bidderId FROM bids WHERE id = ? AND projectId = ?',
    project.selectedBidId,
    project.id,
  );
  check(selected?.bidderId === user.id, 403, 'forbidden');
  check(['active', 'revision'].includes(project.status), 409, 'state');
  run(
    'INSERT INTO deliveries(projectId, url, message) VALUES (?, ?, ?)',
    project.id,
    link(body.url),
    text(body.message, 2, 1500, 'notes'),
  );
  run("UPDATE projects SET status = 'review' WHERE id = ?", project.id);
}

function review(project, user, body) {
  check(project.owner.id === user.id, 403, 'forbidden');
  check(project.status === 'review', 409, 'state');
  const accepted = bool(body.accept);
  if (!accepted) {
    run(
      `UPDATE deliveries SET feedback = ?
      WHERE id = (SELECT max(id) FROM deliveries WHERE projectId = ?)`,
      text(body.feedback, 2, 1500, 'notes'),
      project.id,
    );
  }
  run('UPDATE projects SET status = ? WHERE id = ?', accepted ? 'completed' : 'revision', project.id);
}

// Roles guide the interface only. Rights follow project ownership and the selected bid.
const actions = { bids: bid, invite, select, deliver, review };

export function act(id, action, user, body) {
  return write(() => {
    actions[action](projectById(id), user, body);
    return { ok: true };
  });
}
