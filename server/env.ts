import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({ path: path.join(process.cwd(), ".env") });
dotenv.config({ path: path.join(__dirname, "../.env") });

export interface AppEnv {
  NODE_ENV: string;
  PORT: number;
  HOST: string;
  APP_PUBLIC_URL: string;
  DATABASE_PATH: string;
  UPLOAD_DIR: string;
  BACKUP_DIR: string;
  TOKEN_DANCE_API_KEY?: string;
  SESSION_SECRET?: string;
  ENCRYPTION_KEY?: string;
  ADMIN_USER_IDS?: string;
  FREE_MAX_LEDGERS?: string;
  FREE_AI_QUOTA_MONTHLY?: string;
  MONTHLY_MAX_LEDGERS?: string;
  MONTHLY_AI_QUOTA_MONTHLY?: string;
  WECHAT_APP_ID?: string;
  WECHAT_APP_SECRET?: string;
  WECHAT_TOKEN?: string;
  WECHAT_ENCODING_AES_KEY?: string;
  WECHAT_MESSAGE_MODE?: string;
  WECHAT_MCH_ID?: string;
  WECHAT_API_V3_KEY?: string;
  WECHAT_MERCHANT_SERIAL_NO?: string;
  WECHAT_PRIVATE_KEY?: string;
  WECHAT_PAY_NOTIFY_URL?: string;
}

let cached: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (cached) return cached;
  const base = process.env.DATA_DIR ?? "/var/lib/uruk-ledger";
  cached = {
    NODE_ENV: process.env.NODE_ENV ?? "development",
    PORT: parseInt(process.env.PORT ?? "3001", 10),
    HOST: process.env.HOST ?? "127.0.0.1",
    APP_PUBLIC_URL: (process.env.APP_PUBLIC_URL ?? "http://localhost:3001").replace(/\/$/, ""),
    DATABASE_PATH: process.env.DATABASE_PATH ?? path.join(base, "uruk-ledger.sqlite"),
    UPLOAD_DIR: process.env.UPLOAD_DIR ?? path.join(base, "uploads"),
    BACKUP_DIR: process.env.BACKUP_DIR ?? path.join(base, "backups"),
    TOKEN_DANCE_API_KEY: process.env.TOKEN_DANCE_API_KEY,
    SESSION_SECRET: process.env.SESSION_SECRET,
    ENCRYPTION_KEY: process.env.ENCRYPTION_KEY,
    ADMIN_USER_IDS: process.env.ADMIN_USER_IDS,
    FREE_MAX_LEDGERS: process.env.FREE_MAX_LEDGERS ?? "3",
    FREE_AI_QUOTA_MONTHLY: process.env.FREE_AI_QUOTA_MONTHLY ?? "20",
    MONTHLY_MAX_LEDGERS: process.env.MONTHLY_MAX_LEDGERS ?? "20",
    MONTHLY_AI_QUOTA_MONTHLY: process.env.MONTHLY_AI_QUOTA_MONTHLY ?? "500",
    WECHAT_APP_ID: process.env.WECHAT_APP_ID,
    WECHAT_APP_SECRET: process.env.WECHAT_APP_SECRET,
    WECHAT_TOKEN: process.env.WECHAT_TOKEN,
    WECHAT_ENCODING_AES_KEY: process.env.WECHAT_ENCODING_AES_KEY,
    WECHAT_MESSAGE_MODE: process.env.WECHAT_MESSAGE_MODE ?? "plain",
    WECHAT_MCH_ID: process.env.WECHAT_MCH_ID,
    WECHAT_API_V3_KEY: process.env.WECHAT_API_V3_KEY,
    WECHAT_MERCHANT_SERIAL_NO: process.env.WECHAT_MERCHANT_SERIAL_NO,
    WECHAT_PRIVATE_KEY: process.env.WECHAT_PRIVATE_KEY,
    WECHAT_PAY_NOTIFY_URL: process.env.WECHAT_PAY_NOTIFY_URL,
  };
  return cached;
}
