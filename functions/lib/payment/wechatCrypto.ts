/**
 * 微信支付 V3 密码学：RSA-SHA256 签名/验签、AEAD_AES_256_GCM 解密
 */

export function normalizePem(pem: string): string {
  return pem.replace(/\\n/g, "\n").trim();
}

function pemToDer(pem: string, label: "PRIVATE KEY" | "PUBLIC KEY"): ArrayBuffer {
  const normalized = normalizePem(pem);
  const re = new RegExp(
    `-----BEGIN ${label}-----([\\s\\S]*?)-----END ${label}-----`
  );
  const m = normalized.match(re);
  if (!m) throw new Error(`无效的 PEM（需要 ${label}）`);
  const b64 = m[1].replace(/\s/g, "");
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

export async function importMerchantPrivateKey(pem: string): Promise<CryptoKey> {
  const der = pemToDer(normalizePem(pem), "PRIVATE KEY");
  return crypto.subtle.importKey(
    "pkcs8",
    der,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );
}

export async function importPlatformPublicKey(pem: string): Promise<CryptoKey> {
  const der = pemToDer(normalizePem(pem), "PUBLIC KEY");
  return crypto.subtle.importKey(
    "spki",
    der,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"]
  );
}

export async function rsaSha256Sign(privateKey: CryptoKey, message: string): Promise<string> {
  const data = new TextEncoder().encode(message);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", privateKey, data);
  return btoa(String.fromCharCode(...new Uint8Array(sig)));
}

export async function rsaSha256Verify(
  publicKey: CryptoKey,
  message: string,
  signatureBase64: string
): Promise<boolean> {
  try {
    const sigBin = atob(signatureBase64.replace(/ /g, "+"));
    const sig = new Uint8Array(sigBin.length);
    for (let i = 0; i < sigBin.length; i++) sig[i] = sigBin.charCodeAt(i);
    const data = new TextEncoder().encode(message);
    return crypto.subtle.verify("RSASSA-PKCS1-v1_5", publicKey, sig, data);
  } catch {
    return false;
  }
}

/** APIv3 密钥（32 字节字符串） */
export function apiV3KeyBytes(apiV3Key: string): Uint8Array {
  const key = apiV3Key.trim();
  if (key.length !== 32) {
    throw new Error("WECHAT_API_V3_KEY 必须为 32 位字符");
  }
  return new TextEncoder().encode(key);
}

/**
 * 微信支付 AEAD_AES_256_GCM 解密（回调 resource / 平台证书）
 */
export async function decryptAes256Gcm(
  apiV3Key: string,
  ciphertextB64: string,
  nonce: string,
  associatedData: string
): Promise<string> {
  const keyBytes = apiV3KeyBytes(apiV3Key);
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "AES-GCM" }, false, [
    "decrypt",
  ]);

  const ct = Uint8Array.from(atob(ciphertextB64), (c) => c.charCodeAt(0));
  const iv = new TextEncoder().encode(nonce);
  const aad = new TextEncoder().encode(associatedData);
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv, additionalData: aad, tagLength: 128 },
    key,
    ct
  );
  return new TextDecoder().decode(plain);
}

export function randomNonceStr(length = 32): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const arr = new Uint8Array(length);
  crypto.getRandomValues(arr);
  let s = "";
  for (let i = 0; i < length; i++) s += chars[arr[i] % chars.length];
  return s;
}
