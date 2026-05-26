import type { PagesFunction } from "@cloudflare/workers-types";
import { json, error } from "../../lib/cloud/responses";
import { createSession, findOrCreateDemoUser } from "../../lib/cloud/auth";
import { getEntitlements } from "../../lib/cloud/entitlements";
import { isWeChatOAuthConfigured } from "../../lib/oauth/wechat";
import { isWeChatPayConfigured } from "../../lib/payment/wechat";
import type { CloudEnv } from "../../lib/cloud/types";

export const onRequestPost: PagesFunction<CloudEnv> = async ({ request, env }) => {
  if (!env.DB) return error("数据库未配置", 503);
  const body = (await request.json().catch(() => ({}))) as {
    profile?: "baoluo" | "maguiren" | "guest";
    nickname?: string;
  };
  const profile = body.profile ?? "guest";
  const demoId =
    profile === "baoluo" ? "demo_baoluo" : profile === "maguiren" ? "demo_maguiren" : "demo_guest";
  const nickname =
    body.nickname ??
    (profile === "baoluo" ? "宝萝" : profile === "maguiren" ? "马贵仁" : "访客");
  const avatar =
    profile === "baoluo" ? "/baoluo.png" : profile === "maguiren" ? "/maguiren.png" : "/logo.png";

  const user = await findOrCreateDemoUser(env, demoId, nickname, avatar);
  const token = await createSession(env, user.id);
  const entitlements = await getEntitlements(env, user.id);

  return json({
    token,
    user: { id: user.id, nickname: user.nickname, avatarUrl: user.avatarUrl, role: user.role },
    entitlements,
    wechatOAuthAvailable: isWeChatOAuthConfigured(env),
    wechatPayConfigured: isWeChatPayConfigured(env),
  });
};
