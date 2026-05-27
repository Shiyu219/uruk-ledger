import type { CloudEnv } from "../cloud/types";
import {
  decryptAes256Gcm,
  importMerchantPrivateKey,
  importPlatformPublicKey,
  normalizePem,
  randomNonceStr,
  rsaSha256Sign,
  rsaSha256Verify,
} from "./wechatCrypto";
import { getWeChatPayNotifyUrl } from "./wechatNotifyUrl";
import type { JsapiPayParams } from "./types";

const API_HOST = "https://api.mch.weixin.qq.com";

interface JsapiOrderResponse {
  prepay_id?: string;
}

interface CertificatesResponse {
  data?: Array<{
    serial_no: string;
    effective_time: string;
    expire_time: string;
    encrypt_certificate: {
      algorithm: string;
      nonce: string;
      associated_data: string;
      ciphertext: string;
    };
  }>;
}

const platformCertPemCache = new Map<string, { pem: string; expiresAt: number }>();

export function isWeChatPayFullyConfigured(env: CloudEnv): boolean {
  return Boolean(
    env.WECHAT_MCH_ID?.trim() &&
      env.WECHAT_API_V3_KEY?.trim() &&
      env.WECHAT_MERCHANT_SERIAL_NO?.trim() &&
      env.WECHAT_PRIVATE_KEY?.trim() &&
      env.WECHAT_APP_ID?.trim()
  );
}

async function buildAuthorization(
  env: CloudEnv,
  method: string,
  urlPath: string,
  body: string
): Promise<string> {
  const mchid = env.WECHAT_MCH_ID!.trim();
  const serial = env.WECHAT_MERCHANT_SERIAL_NO!.trim();
  const privateKey = await importMerchantPrivateKey(env.WECHAT_PRIVATE_KEY!);
  const nonce = randomNonceStr(32);
  const timestamp = String(Math.floor(Date.now() / 1000));
  const message = `${method}\n${urlPath}\n${timestamp}\n${nonce}\n${body}\n`;
  const signature = await rsaSha256Sign(privateKey, message);
  return (
    `WECHATPAY2-SHA256-RSA2048 mchid="${mchid}",nonce_str="${nonce}",` +
    `signature="${signature}",timestamp="${timestamp}",serial_no="${serial}"`
  );
}

export async function wechatV3Request<T>(
  env: CloudEnv,
  method: string,
  urlPath: string,
  body?: Record<string, unknown>
): Promise<T> {
  const bodyStr = body ? JSON.stringify(body) : "";
  const auth = await buildAuthorization(env, method, urlPath, bodyStr);
  const res = await fetch(`${API_HOST}${urlPath}`, {
    method,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: auth,
    },
    body: bodyStr || undefined,
  });

  const text = await res.text();
  let json: Record<string, unknown> = {};
  try {
    json = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    /* ignore */
  }

  if (!res.ok) {
    const msg =
      (json.message as string) ||
      (json.detail as string) ||
      `微信支付 API 错误 (${res.status})`;
    throw new Error(msg);
  }
  return json as T;
}

/** JSAPI 下单，返回 prepay_id */
export async function createJsapiTransaction(
  env: CloudEnv,
  input: {
    outTradeNo: string;
    description: string;
    amountCents: number;
    openid: string;
  }
): Promise<string> {
  const notifyUrl = getWeChatPayNotifyUrl(env);
  const body = {
    appid: env.WECHAT_APP_ID!.trim(),
    mchid: env.WECHAT_MCH_ID!.trim(),
    description: input.description.slice(0, 127),
    out_trade_no: input.outTradeNo,
    notify_url: notifyUrl,
    amount: { total: input.amountCents, currency: "CNY" },
    payer: { openid: input.openid },
  };

  const data = await wechatV3Request<JsapiOrderResponse>(
    env,
    "POST",
    "/v3/pay/transactions/jsapi",
    body
  );

  if (!data.prepay_id) throw new Error("微信下单未返回 prepay_id");
  return data.prepay_id;
}

/** 调起支付参数 paySign */
export async function buildJsapiPayParams(
  env: CloudEnv,
  prepayId: string
): Promise<JsapiPayParams> {
  const appId = env.WECHAT_APP_ID!.trim();
  const timeStamp = String(Math.floor(Date.now() / 1000));
  const nonceStr = randomNonceStr(32);
  const packageStr = `prepay_id=${prepayId}`;
  const message = `${appId}\n${timeStamp}\n${nonceStr}\n${packageStr}\n`;
  const privateKey = await importMerchantPrivateKey(env.WECHAT_PRIVATE_KEY!);
  const paySign = await rsaSha256Sign(privateKey, message);

  return {
    appId,
    timeStamp,
    nonceStr,
    package: packageStr,
    signType: "RSA",
    paySign,
  };
}

async function fetchPlatformCertificatePem(
  env: CloudEnv,
  serialNo: string
): Promise<string | null> {
  const cached = platformCertPemCache.get(serialNo);
  if (cached && cached.expiresAt > Date.now()) return cached.pem;

  const data = await wechatV3Request<CertificatesResponse>(env, "GET", "/v3/certificates");
  const apiKey = env.WECHAT_API_V3_KEY!.trim();

  for (const item of data.data ?? []) {
    if (item.serial_no !== serialNo) continue;
    const enc = item.encrypt_certificate;
    const pem = await decryptAes256Gcm(
      apiKey,
      enc.ciphertext,
      enc.nonce,
      enc.associated_data || "certificate"
    );
    const expireMs = new Date(item.expire_time).getTime();
    platformCertPemCache.set(serialNo, { pem, expiresAt: expireMs - 60000 });
    return pem;
  }
  return null;
}

/**
 * 校验微信支付回调签名（需拉取平台证书公钥，验签失败则返回 false，不假装成功）
 */
export async function verifyWeChatPayNotifySignature(
  env: CloudEnv,
  headers: Headers,
  body: string
): Promise<boolean> {
  const signatureHeader = headers.get("Wechatpay-Signature");
  const timestamp = headers.get("Wechatpay-Timestamp");
  const nonce = headers.get("Wechatpay-Nonce");
  const serial = headers.get("Wechatpay-Serial");

  if (!signatureHeader || !timestamp || !nonce || !serial) return false;

  const pem = await fetchPlatformCertificatePem(env, serial);
  if (!pem) return false;

  const publicKey = await importPlatformPublicKey(pem);
  const message = `${timestamp}\n${nonce}\n${body}\n`;

  const parts = signatureHeader.split(",");
  for (const part of parts) {
    const sig = part.replace(/^sha256-RSA2048\s+/i, "").trim();
    if (!sig) continue;
    const ok = await rsaSha256Verify(publicKey, message, sig);
    if (ok) return true;
  }
  return false;
}

export interface DecryptedNotifyResource {
  out_trade_no: string;
  transaction_id: string;
  trade_state: string;
  trade_state_desc?: string;
}

/** 解密回调 resource 字段 */
export async function decryptNotifyResource(
  env: CloudEnv,
  body: string
): Promise<DecryptedNotifyResource | null> {
  const json = JSON.parse(body) as {
    resource?: {
      ciphertext: string;
      nonce: string;
      associated_data?: string;
    };
  };
  const resource = json.resource;
  if (!resource?.ciphertext) return null;

  const plain = await decryptAes256Gcm(
    env.WECHAT_API_V3_KEY!.trim(),
    resource.ciphertext,
    resource.nonce,
    resource.associated_data ?? "transaction"
  );
  return JSON.parse(plain) as DecryptedNotifyResource;
}

/** 健康检查：商户私钥能否完成 RSA 签名 */
export async function testMerchantRsaSign(env: CloudEnv): Promise<{ ok: boolean; error?: string }> {
  try {
    if (!env.WECHAT_PRIVATE_KEY?.trim()) {
      return { ok: false, error: "未配置 WECHAT_PRIVATE_KEY" };
    }
    const key = await importMerchantPrivateKey(env.WECHAT_PRIVATE_KEY);
    await rsaSha256Sign(key, "uruk-health-check");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "签名失败" };
  }
}

export function getNotifyUrlForDisplay(env: CloudEnv): string | null {
  try {
    if (!isWeChatPayFullyConfigured(env) && !env.APP_PUBLIC_URL?.trim()) return null;
    if (env.WECHAT_PAY_NOTIFY_URL?.trim()) return env.WECHAT_PAY_NOTIFY_URL.trim();
    const base = env.APP_PUBLIC_URL?.trim();
    return base ? `${base.replace(/\/$/, "")}/api/billing/wechat/notify` : null;
  } catch {
    return null;
  }
}
