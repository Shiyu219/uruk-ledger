import type { PagesFunction } from "@cloudflare/workers-types";
import { json, error } from "../../lib/cloud/responses";
import { bearerFromRequest, getUserByToken } from "../../lib/cloud/auth";
import { getEntitlements } from "../../lib/cloud/entitlements";
import { isWeChatOAuthConfigured } from "../../lib/oauth/wechat";
import { isWeChatPayConfigured } from "../../lib/payment/wechat";
import type { CloudEnv } from "../../lib/cloud/types";

export const onRequestGet: PagesFunction<CloudEnv> = async ({ request, env }) => {
  if (!env.DB) return error("数据库未配置", 503);
  const user = await getUserByToken(env, bearerFromRequest(request));
  if (!user) return error("未登录", 401);
  const entitlements = await getEntitlements(env, user.id);
  return json({
    user: { id: user.id, nickname: user.nickname, avatarUrl: user.avatarUrl, role: user.role },
    entitlements,
    wechatOAuthAvailable: isWeChatOAuthConfigured(env),
    wechatPayConfigured: isWeChatPayConfigured(env),
  });
};
