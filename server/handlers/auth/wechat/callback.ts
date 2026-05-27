import type { PagesFunction } from "@cloudflare/workers-types";
import { error } from "../../../lib/cloud/responses";
import {
  isWeChatOAuthConfigured,
  getOAuthProvider,
} from "../../../lib/oauth/wechat";
import { getDatabase } from "../../../lib/db/adapter";
import { upsertWeChatUser } from "../../../lib/db/repos/users";
import { createSession, ensureUserEntitlements } from "../../../lib/cloud/auth";
import type { CloudEnv } from "../../../lib/cloud/types";

/** GET /api/auth/wechat/callback — code 换 openid，建立 session，回前端 */
export const onRequestGet: PagesFunction<CloudEnv> = async ({ request, env }) => {
  if (!env.DB) return error("数据库未配置", 503);

  const base = (env.APP_PUBLIC_URL ?? "").replace(/\/$/, "") || new URL(request.url).origin;

  if (!isWeChatOAuthConfigured(env)) {
    return Response.redirect(`${base}/?auth_error=${encodeURIComponent("微信登录尚未配置")}`, 302);
  }

  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  if (!code) {
    return Response.redirect(`${base}/?auth_error=${encodeURIComponent("缺少授权 code")}`, 302);
  }

  try {
    const oauth = getOAuthProvider(env);
    const profile = await oauth.exchangeCode(code);
    const db = getDatabase(env);
    const row = await upsertWeChatUser(db, {
      openid: profile.openid,
      unionid: profile.unionid,
      nickname: profile.nickname,
      avatarUrl: profile.avatarUrl,
    });
    await ensureUserEntitlements(env, row.id);
    const token = await createSession(env, row.id);
    return Response.redirect(`${base}/?auth_token=${encodeURIComponent(token)}`, 302);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "微信登录失败";
    return Response.redirect(`${base}/?auth_error=${encodeURIComponent(msg)}`, 302);
  }
};
