import fs from "fs";
import path from "path";
import Database from "better-sqlite3";
import { getEnv } from "../env.js";
import type { DatabaseAdapter, SqlValue } from "../lib/db/adapter.js";
import { registerSqliteGetter } from "../lib/db/adapter.js";
import { createD1Compat, type D1DatabaseCompat } from "./d1-compat.js";
import { runMigrations } from "./migrate.js";

let sqlite: Database.Database | null = null;
let adapter: DatabaseAdapter | null = null;
let d1Compat: D1DatabaseCompat | null = null;

function createAdapter(db: Database.Database): DatabaseAdapter {
  return {
    first<T>(sql: string, ...params: SqlValue[]) {
      const row = db.prepare(sql).get(...params) as T | undefined;
      return Promise.resolve(row ?? null);
    },
    all<T>(sql: string, ...params: SqlValue[]) {
      const rows = db.prepare(sql).all(...params) as T[];
      return Promise.resolve(rows);
    },
    run(sql: string, ...params: SqlValue[]) {
      db.prepare(sql).run(...params);
      return Promise.resolve();
    },
  };
}

export function initDatabase(): void {
  if (sqlite) return;
  const env = getEnv();
  const dir = path.dirname(env.DATABASE_PATH);
  fs.mkdirSync(dir, { recursive: true });
  fs.mkdirSync(env.UPLOAD_DIR, { recursive: true });
  fs.mkdirSync(env.BACKUP_DIR, { recursive: true });

  sqlite = new Database(env.DATABASE_PATH);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  runMigrations(sqlite);
  adapter = createAdapter(sqlite);
  d1Compat = createD1Compat(adapter);
  registerSqliteGetter(() => adapter!);
  console.log(`[db] SQLite ready at ${env.DATABASE_PATH}`);
}

export function getDatabase(): DatabaseAdapter {
  if (!adapter) initDatabase();
  return adapter!;
}

export function getD1Compat(): D1DatabaseCompat {
  if (!d1Compat) initDatabase();
  return d1Compat!;
}

export function getRawDb(): Database.Database {
  if (!sqlite) initDatabase();
  return sqlite!;
}
