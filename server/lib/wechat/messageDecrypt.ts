import type { CloudEnv } from "../cloud/types";
import { decryptAes256Gcm } from "../payment/wechatCrypto";
import { parseIncomingXml, type IncomingWeChatMessage } from "./xml";

/**
 * 安全模式 AES 解密（WECHAT_MESSAGE_MODE=aes）。
 * 明文模式直接解析 XML。
 */
export async function parseWeChatMessageBody(
  env: CloudEnv,
  rawBody: string
): Promise<IncomingWeChatMessage | null> {
  const mode = (env.WECHAT_MESSAGE_MODE ?? "plain").toLowerCase();

  if (mode === "aes" || mode === "safe") {
    const aesKey = env.WECHAT_ENCODING_AES_KEY?.trim();
    if (!aesKey) throw new Error("WECHAT_ENCODING_AES_KEY 未配置");
    const outer = parseIncomingXml(rawBody);
    if (!outer) return null;
    const encrypt = extractEncrypt(rawBody);
    if (!encrypt) return null;
    const plainXml = await decryptAes256Gcm(aesKey, encrypt, "extract_nonce_placeholder", "");
    // 微信安全模式需用 EncodingAESKey 派生 key + msg_signature 校验，此处预留
    void outer;
    throw new Error("安全模式解密尚未完整实现，请先在公众号后台使用明文模式");
  }

  return parseIncomingXml(rawBody);
}

function extractEncrypt(xml: string): string {
  const m = /<Encrypt><!\[CDATA\[([\s\S]*?)\]\]><\/Encrypt>/i.exec(xml);
  return m ? m[1] : "";
}
