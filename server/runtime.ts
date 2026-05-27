import type { CloudEnv } from "./lib/cloud/types.js";
import { getEnv, type AppEnv } from "./env.js";
import { getD1Compat } from "./db/index.js";

/** 将 AppEnv + SQLite 包装为原 Cloudflare Pages 使用的 CloudEnv */
export function wrapEnv(): CloudEnv {
  const app = getEnv();
  return {
    ...app,
    DB: getD1Compat(),
    FREE_MAX_LEDGERS: app.FREE_MAX_LEDGERS,
    FREE_AI_QUOTA_MONTHLY: app.FREE_AI_QUOTA_MONTHLY,
    MONTHLY_MAX_LEDGERS: app.MONTHLY_MAX_LEDGERS,
    MONTHLY_AI_QUOTA_MONTHLY: app.MONTHLY_AI_QUOTA_MONTHLY,
  } as CloudEnv;
}

export type { AppEnv };
