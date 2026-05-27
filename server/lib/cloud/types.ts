/** @see server/db/d1-compat.ts */
type D1Prepared = {
  bind(...params: (string | number | null)[]): {
    first<T>(): Promise<T | null>;
    all<T>(): Promise<{ results: T[] }>;
    run(): Promise<void>;
  };
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<void>;
};

export interface D1LikeDatabase {
  prepare(sql: string): D1Prepared;
}

export interface CloudEnv {
  DB: D1LikeDatabase;
  TOKEN_DANCE_API_KEY?: string;
  SESSION_SECRET?: string;
  ENCRYPTION_KEY?: string;
  ADMIN_USER_IDS?: string;
  APP_PUBLIC_URL?: string;
  FREE_MAX_LEDGERS?: string;
  FREE_AI_QUOTA_MONTHLY?: string;
  MONTHLY_MAX_LEDGERS?: string;
  MONTHLY_AI_QUOTA_MONTHLY?: string;
  WECHAT_APP_ID?: string;
  WECHAT_APP_SECRET?: string;
  WECHAT_TOKEN?: string;
  WECHAT_ENCODING_AES_KEY?: string;
  WECHAT_MCH_ID?: string;
  WECHAT_API_V3_KEY?: string;
  WECHAT_MERCHANT_SERIAL_NO?: string;
  WECHAT_PRIVATE_KEY?: string;
  WECHAT_PAY_NOTIFY_URL?: string;
  WECHAT_MESSAGE_MODE?: string;
}
