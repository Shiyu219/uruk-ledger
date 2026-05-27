import type { PagesFunction } from "@cloudflare/workers-types";
import { verifyWeChatServerSignature } from "../../lib/wechat/signature";
import { parseWeChatMessageBody } from "../../lib/wechat/messageDecrypt";
import { processWeChatTextMessage } from "../../lib/wechat/processMessage";
import { buildTextReply, xmlResponse } from "../../lib/wechat/xml";
import type { CloudEnv } from "../../lib/cloud/types";

/** GET — 微信公众号服务器配置验证 */
export const onRequestGet: PagesFunction<CloudEnv> = async ({ request, env }) => {
  const url = new URL(request.url);
  const signature = url.searchParams.get("signature");
  const timestamp = url.searchParams.get("timestamp");
  const nonce = url.searchParams.get("nonce");
  const echostr = url.searchParams.get("echostr");

  const ok = await verifyWeChatServerSignature(env, signature, timestamp, nonce);
  if (!ok || !echostr) {
    return new Response("forbidden", { status: 403 });
  }
  return new Response(echostr, { status: 200 });
};

/** POST — 接收用户消息（明文模式优先） */
export const onRequestPost: PagesFunction<CloudEnv> = async ({ request, env }) => {
  if (!env.DB) {
    return new Response("success", { status: 200 });
  }

  const url = new URL(request.url);
  const signature = url.searchParams.get("signature");
  const timestamp = url.searchParams.get("timestamp");
  const nonce = url.searchParams.get("nonce");

  const ok = await verifyWeChatServerSignature(env, signature, timestamp, nonce);
  if (!ok) {
    return new Response("forbidden", { status: 403 });
  }

  const rawBody = await request.text().catch(() => "");

  try {
    const msg = await parseWeChatMessageBody(env, rawBody);
    if (!msg) {
      return new Response("success", { status: 200 });
    }

    if (msg.msgType !== "text") {
      const reply = buildTextReply(
        msg.fromUserName,
        msg.toUserName,
        "现在先支持文字记账，你可以直接告诉我今天发生了什么。"
      );
      return xmlResponse(reply);
    }

    const replyXml = await processWeChatTextMessage(env, msg);
    return xmlResponse(replyXml);
  } catch (e) {
    console.warn("wechat message error", e instanceof Error ? e.message : "unknown");
    return new Response("success", { status: 200 });
  }
};
