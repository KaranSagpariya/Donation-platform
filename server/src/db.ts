import fs from "node:fs";
import path from "node:path";

import Database from "better-sqlite3";
import type { Database as BetterSqliteDatabase } from "better-sqlite3";

const DATA_DIR = path.resolve(process.cwd(), "data");
const DEFAULT_DB_FILE = path.join(DATA_DIR, "donations.db");

const MIGRATIONS_DIR = path.resolve(process.cwd(), "migrations");

export type Db = BetterSqliteDatabase;

interface Migration {
  version: number;
  file: string;
  fullPath: string;
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readMigrations(): Migration[] {
  if (!fs.existsSync(MIGRATIONS_DIR)) {
    return [];
  }

  return fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith(".sql"))
    .map((file) => {
      const prefix = file.split("_", 1)[0];
      const version = Number(prefix);
      if (!Number.isInteger(version)) {
        throw new Error(`Invalid migration filename: ${file}`);
      }

      return {
        version,
        file,
        fullPath: path.join(MIGRATIONS_DIR, file),
      } satisfies Migration;
    })
    .sort((a, b) => a.version - b.version);
}

function runMigrations(db: Db) {
  const migrations = readMigrations();
  if (migrations.length === 0) {
    return;
  }

  const pragmaResult = db.pragma("user_version", { simple: true }) as number;
  let currentVersion = Number(pragmaResult) || 0;

  for (const migration of migrations) {
    if (migration.version <= currentVersion) {
      continue;
    }

    const sql = fs.readFileSync(migration.fullPath, "utf8");
    db.exec(sql);
    currentVersion = migration.version;
    db.pragma(`user_version = ${currentVersion}`);
  }
}

export function initDb(): Db {
  ensureDataDir();

  const dbPath = process.env.SQLITE_DB_PATH
    ? path.resolve(process.cwd(), process.env.SQLITE_DB_PATH)
    : DEFAULT_DB_FILE;

  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  runMigrations(db);

  return db;
}

