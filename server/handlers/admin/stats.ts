import type { PagesFunction } from "@cloudflare/workers-types";
import { json, error } from "../../lib/cloud/responses";
import { requireUser, isAdmin } from "../../lib/cloud/auth";
import type { CloudEnv } from "../../lib/cloud/types";

export const onRequestGet: PagesFunction<CloudEnv> = async ({ request, env }) => {
  if (!env.DB) return error("数据库未配置", 503);
  const user = await requireUser(env, request);
  if (user instanceof Response) return user;
  if (!isAdmin(env, user.id)) return error("需要管理员权限", 403);

  const users = await env.DB.prepare(`SELECT COUNT(*) as c FROM users`).first<{ c: number }>();
  const ledgers = await env.DB.prepare(`SELECT COUNT(*) as c FROM ledgers`).first<{ c: number }>();
  const aiCalls = await env.DB.prepare(`SELECT COUNT(*) as c FROM ai_usage_logs`).first<{ c: number }>();
  const codes = await env.DB.prepare(`SELECT COUNT(*) as c FROM redemption_codes`).first<{ c: number }>();

  const recentUsers = await env.DB.prepare(
    `SELECT id, nickname, role, disabled_at, created_at FROM users ORDER BY created_at DESC LIMIT 50`
  ).all();

  return json({
    stats: {
      users: users?.c ?? 0,
      ledgers: ledgers?.c ?? 0,
      aiCalls: aiCalls?.c ?? 0,
      redemptionCodes: codes?.c ?? 0,
    },
    users: recentUsers.results ?? [],
  });
};
