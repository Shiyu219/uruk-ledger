function keyBytes(envKey: string | undefined): Uint8Array | null {
  if (!envKey || envKey.length < 32) return null;
  const hex = envKey.replace(/^0x/, "");
  if (/^[0-9a-fA-F]{64}$/.test(hex)) {
    const out = new Uint8Array(32);
    for (let i = 0; i < 32; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    return out;
  }
  const enc = new TextEncoder().encode(envKey.padEnd(32, "0").slice(0, 32));
  return enc;
}

export async function encryptSecret(plain: string, envKey: string | undefined): Promise<string | null> {
  const kb = keyBytes(envKey);
  if (!kb) return null;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await crypto.subtle.importKey("raw", kb, "AES-GCM", false, ["encrypt"]);
  const ct = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(plain)
  );
  const buf = new Uint8Array(iv.length + new Uint8Array(ct).length);
  buf.set(iv, 0);
  buf.set(new Uint8Array(ct), iv.length);
  return btoa(String.fromCharCode(...buf));
}

export async function decryptSecret(blob: string, envKey: string | undefined): Promise<string | null> {
  const kb = keyBytes(envKey);
  if (!kb) return null;
  try {
    const raw = Uint8Array.from(atob(blob), (c) => c.charCodeAt(0));
    const iv = raw.slice(0, 12);
    const data = raw.slice(12);
    const key = await crypto.subtle.importKey("raw", kb, "AES-GCM", false, ["decrypt"]);
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, data);
    return new TextDecoder().decode(pt);
  } catch {
    return null;
  }
}

export function keyHint(key: string): string {
  if (key.length <= 8) return "****";
  return `…${key.slice(-4)}`;
}
