import type { DatabaseAdapter, SqlValue } from "../lib/db/adapter.js";

/** 兼容原 D1 `env.DB.prepare().bind().first/all/run` 调用 */
import type { D1LikeDatabase } from "../lib/cloud/types.js";

export type D1DatabaseCompat = D1LikeDatabase;

function stmt(adapter: DatabaseAdapter, sql: string, params: SqlValue[] = []) {
  return {
    first: <T>() => adapter.first<T>(sql, ...params),
    all: async <T>() => ({ results: await adapter.all<T>(sql, ...params) }),
    run: () => adapter.run(sql, ...params),
  };
}

export function createD1Compat(adapter: DatabaseAdapter): D1DatabaseCompat {
  return {
    prepare(sql: string) {
      const bound = (params: SqlValue[]) => ({
        bind: (...more: SqlValue[]) => bound([...params, ...more]),
        ...stmt(adapter, sql, params),
      });
      return {
        bind: (...params: SqlValue[]) => bound(params),
        ...stmt(adapter, sql),
      };
    },
  };
}
