import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const path = process.env.DB_PATH || './data/starmint.sqlite';
if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
const db = new DatabaseSync(path);
export const currencies = ['USD', 'CNY', 'EUR', 'GBP', 'JPY', 'KRW'];
const currencyColumn = `currency TEXT NOT NULL DEFAULT 'CNY' CHECK(currency IN ('${currencies.join("','")}'))`;
db.exec(`
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 5000;
  PRAGMA journal_mode = WAL;
  PRAGMA synchronous = FULL;

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    salt TEXT NOT NULL,
    passwordHash BLOB NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('client', 'talent'))
  ) STRICT;

  CREATE TABLE IF NOT EXISTS sessions (
    digest TEXT PRIMARY KEY,
    userId INTEGER NOT NULL REFERENCES users,
    expires INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires);

  CREATE TABLE IF NOT EXISTS profiles (
    userId INTEGER PRIMARY KEY REFERENCES users,
    identity TEXT NOT NULL,
    skills TEXT NOT NULL,
    directions TEXT NOT NULL,
    languages TEXT NOT NULL DEFAULT '[]',
    bio TEXT NOT NULL,
    portfolio TEXT NOT NULL,
    available INTEGER NOT NULL CHECK(available IN (0, 1)),
    published INTEGER NOT NULL CHECK(published IN (0, 1))
  ) STRICT;

  CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY,
    ownerId INTEGER NOT NULL REFERENCES users,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    acceptance TEXT NOT NULL,
    clientType TEXT NOT NULL,
    company TEXT NOT NULL,
    budget INTEGER NOT NULL CHECK(budget BETWEEN 1 AND 10000000),
    ${currencyColumn},
    deadline TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','active','review','revision','completed')),
    selectedBidId INTEGER,
    createdAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    CHECK ((status = 'open') = (selectedBidId IS NULL)),
    FOREIGN KEY (id, selectedBidId) REFERENCES bids(projectId, id)
  ) STRICT;
  CREATE INDEX IF NOT EXISTS projects_owner ON projects(ownerId);

  CREATE TABLE IF NOT EXISTS bids (
    id INTEGER PRIMARY KEY,
    projectId INTEGER NOT NULL REFERENCES projects,
    bidderId INTEGER NOT NULL REFERENCES users,
    amount INTEGER NOT NULL CHECK(amount BETWEEN 1 AND 10000000),
    days INTEGER NOT NULL CHECK(days BETWEEN 1 AND 365),
    message TEXT NOT NULL,
    createdAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    UNIQUE(projectId, bidderId),
    UNIQUE(projectId, id)
  ) STRICT;
  CREATE INDEX IF NOT EXISTS bids_bidder ON bids(bidderId);

  CREATE TABLE IF NOT EXISTS invitations (
    projectId INTEGER NOT NULL REFERENCES projects,
    talentId INTEGER NOT NULL REFERENCES users,
    PRIMARY KEY(projectId, talentId)
  ) STRICT;
  CREATE INDEX IF NOT EXISTS invitations_talent ON invitations(talentId);

  CREATE TABLE IF NOT EXISTS deliveries (
    id INTEGER PRIMARY KEY,
    projectId INTEGER NOT NULL REFERENCES projects,
    url TEXT NOT NULL,
    message TEXT NOT NULL,
    feedback TEXT,
    createdAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  ) STRICT;
  CREATE INDEX IF NOT EXISTS deliveries_project ON deliveries(projectId);
`);

if (
  !db
    .prepare("PRAGMA table_info('profiles')")
    .all()
    .some((column) => column.name === 'languages')
) {
  db.exec("ALTER TABLE profiles ADD COLUMN languages TEXT NOT NULL DEFAULT '[]'");
}

// Projects created before currency support used whole yuan.
if (
  !db
    .prepare("PRAGMA table_info('projects')")
    .all()
    .some((column) => column.name === 'currency')
) {
  db.exec(`ALTER TABLE projects ADD COLUMN ${currencyColumn}`);
}

export const get = (sql, ...args) => db.prepare(sql).get(...args);
export const all = (sql, ...args) => db.prepare(sql).all(...args);
export const run = (sql, ...args) => db.prepare(sql).run(...args);

// Check authorization, inspect current state and update it under the same write lock.
// The callback must be synchronous: no I/O or password hashing in a transaction.
export function write(fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
