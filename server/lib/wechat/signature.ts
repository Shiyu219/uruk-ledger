import type { CloudEnv } from "../cloud/types";

/** 公众号服务器配置 URL 校验：sha1(sort(token,timestamp,nonce)) */
export async function verifyWeChatServerSignature(
  env: CloudEnv,
  signature: string | null,
  timestamp: string | null,
  nonce: string | null
): Promise<boolean> {
  const token = env.WECHAT_TOKEN?.trim();
  if (!token || !signature || !timestamp || !nonce) return false;
  const arr = [token, timestamp, nonce].sort();
  const str = arr.join("");
  const data = new TextEncoder().encode(str);
  const hash = await crypto.subtle.digest("SHA-1", data);
  const hex = Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return hex === signature;
}
