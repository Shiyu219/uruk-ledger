import type { CloudEnv } from "../cloud/types";

export function getWeChatPayNotifyUrl(env: CloudEnv): string {
  const explicit = env.WECHAT_PAY_NOTIFY_URL?.trim();
  if (explicit) return explicit;
  const base = (env.APP_PUBLIC_URL ?? "").replace(/\/$/, "");
  if (!base) throw new Error("请配置 APP_PUBLIC_URL 或 WECHAT_PAY_NOTIFY_URL");
  return `${base}/api/billing/wechat/notify`;
}
