/**
 * Database adapter — D1 today, portable to MySQL/Postgres on Tencent Cloud.
 */

export type SqlValue = string | number | null;

export interface DatabaseAdapter {
  first<T = Record<string, unknown>>(sql: string, ...params: SqlValue[]): Promise<T | null>;
  all<T = Record<string, unknown>>(sql: string, ...params: SqlValue[]): Promise<T[]>;
  run(sql: string, ...params: SqlValue[]): Promise<void>;
}

export function createD1Adapter(d1: {
  prepare(sql: string): {
    bind(...params: SqlValue[]): {
      first<T>(): Promise<T | null>;
      all<T>(): Promise<{ results: T[] }>;
      run(): Promise<void>;
    };
  };
}): DatabaseAdapter {
  return {
    async first<T>(sql: string, ...params: SqlValue[]) {
      return d1.prepare(sql).bind(...params).first<T>();
    },
    async all<T>(sql: string, ...params: SqlValue[]) {
      const r = await d1.prepare(sql).bind(...params).all<T>();
      return r.results ?? [];
    },
    async run(sql: string, ...params: SqlValue[]) {
      await d1.prepare(sql).bind(...params).run();
    },
  };
}

let sqliteGetter: (() => DatabaseAdapter) | null = null;

export function registerSqliteGetter(fn: () => DatabaseAdapter): void {
  sqliteGetter = fn;
}

/** 业务层统一入口（腾讯云 SQLite） */
export function getDatabase(_env?: unknown): DatabaseAdapter {
  if (sqliteGetter) return sqliteGetter();
  throw new Error("数据库未初始化，请先调用 initDatabase()");
}
