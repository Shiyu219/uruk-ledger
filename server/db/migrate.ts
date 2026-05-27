import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import type Database from "better-sqlite3";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function getMigrationsDir(): string {
  if (process.env.MIGRATIONS_DIR) return process.env.MIGRATIONS_DIR;
  const candidates = [
    path.join(__dirname, "migrations"),
    path.join(process.cwd(), "server/db/migrations"),
    path.join(process.cwd(), "dist-server/db/migrations"),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(dir)) return dir;
  }
  throw new Error(
    `找不到 SQL 迁移目录，请设置 MIGRATIONS_DIR。已尝试：${candidates.join(", ")}`
  );
}

export function runMigrations(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id TEXT PRIMARY KEY NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);

  const dir = getMigrationsDir();
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  for (const file of files) {
    const id = file.replace(/\.sql$/, "");
    const done = db.prepare(`SELECT 1 FROM schema_migrations WHERE id = ?`).get(id);
    if (done) continue;

    const sql = fs.readFileSync(path.join(dir, file), "utf8");
    db.exec(sql);
    db.prepare(`INSERT INTO schema_migrations (id, applied_at) VALUES (?, ?)`).run(
      id,
      new Date().toISOString()
    );
    console.log(`[db] applied migration ${file}`);
  }
}
