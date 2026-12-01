import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const dataDirectory = process.env.VERCEL
  ? "/tmp"
  : path.join(process.cwd(), "data");
fs.mkdirSync(dataDirectory, { recursive: true });

const globalForDatabase = globalThis as typeof globalThis & {
  amigoOcultoDatabase?: Database.Database;
};

export const db =
  globalForDatabase.amigoOcultoDatabase ??
  new Database(path.join(dataDirectory, "amigo-oculto.sqlite"));

globalForDatabase.amigoOcultoDatabase = db;
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS accounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    invite_code TEXT NOT NULL UNIQUE,
    owner_id INTEGER NOT NULL REFERENCES accounts(id),
    gift_budget REAL,
    gift_options TEXT,
    drawn_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS participants (
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    PRIMARY KEY (event_id, account_id)
  );

  CREATE TABLE IF NOT EXISTS assignments (
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    giver_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    recipient_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    PRIMARY KEY (event_id, giver_id),
    UNIQUE (event_id, recipient_id),
    CHECK (giver_id != recipient_id)
  );
`);

const participantColumns = db
  .prepare("PRAGMA table_info(participants)")
  .all() as { name: string }[];
if (!participantColumns.some((column) => column.name === "viewed_at")) {
  db.exec("ALTER TABLE participants ADD COLUMN viewed_at TEXT");
}
if (!participantColumns.some((column) => column.name === "confirmed")) {
  db.exec("ALTER TABLE participants ADD COLUMN confirmed INTEGER NOT NULL DEFAULT 0");
}

const eventColumns = db
  .prepare("PRAGMA table_info(events)")
  .all() as { name: string }[];
if (!eventColumns.some((column) => column.name === "gift_budget")) {
  db.exec("ALTER TABLE events ADD COLUMN gift_budget REAL");
}
if (!eventColumns.some((column) => column.name === "gift_options")) {
  db.exec("ALTER TABLE events ADD COLUMN gift_options TEXT");
}
