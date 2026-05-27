import type { PagesFunction } from "@cloudflare/workers-types";
import { error } from "../../../lib/cloud/responses";
import { isWeChatOAuthConfigured, getOAuthProvider } from "../../../lib/oauth/wechat";
import type { CloudEnv } from "../../../lib/cloud/types";

/** GET /api/auth/wechat/start — 跳转微信网页授权 */
export const onRequestGet: PagesFunction<CloudEnv> = async ({ env }) => {
  if (!env.DB) return error("数据库未配置", 503);

  if (!isWeChatOAuthConfigured(env)) {
    return error("微信登录尚未配置，请使用演示登录或联系管理员", 503, "WECHAT_NOT_CONFIGURED");
  }

  const oauth = getOAuthProvider(env);
  const state = `uruk_${Date.now()}`;
  const url = oauth.buildAuthorizeUrl(state);
  return Response.redirect(url, 302);
};
