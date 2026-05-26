/**
 * Database adapter — D1 today, portable to MySQL/Postgres on Tencent Cloud.
 */

export type SqlValue = string | number | null;

export interface DatabaseAdapter {
  first<T = Record<string, unknown>>(sql: string, ...params: SqlValue[]): Promise<T | null>;
  all<T = Record<string, unknown>>(sql: string, ...params: SqlValue[]): Promise<T[]>;
  run(sql: string, ...params: SqlValue[]): Promise<void>;
}

export function createD1Adapter(d1: D1Database): DatabaseAdapter {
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

export function getDatabase(env: { DB?: D1Database }): DatabaseAdapter {
  if (!env.DB) throw new Error("数据库未配置");
  return createD1Adapter(env.DB);
}
