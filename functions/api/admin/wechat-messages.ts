import type { PagesFunction } from "@cloudflare/workers-types";
import { json, error } from "../../lib/cloud/responses";
import { requireUser, isAdmin } from "../../lib/cloud/auth";
import type { CloudEnv } from "../../lib/cloud/types";

export const onRequestGet: PagesFunction<CloudEnv> = async ({ request, env }) => {
  if (!env.DB) return error("数据库未配置", 503);
  const user = await requireUser(env, request);
  if (user instanceof Response) return user;
  if (!isAdmin(env, user.id)) return error("需要管理员权限", 403);

  const rows = await env.DB.prepare(
    `SELECT w.id, w.msg_id, w.openid, w.user_id, w.ledger_id, w.content, w.status, w.created_at, w.processed_at, w.error,
            u.nickname as user_nickname
     FROM wechat_message_logs w
     LEFT JOIN users u ON u.id = w.user_id
     ORDER BY w.created_at DESC LIMIT 80`
  ).all();

  const bound = await env.DB.prepare(
    `SELECT COUNT(*) as c FROM users WHERE wechat_openid IS NOT NULL`
  ).first<{ c: number }>();

  return json({
    boundUsers: bound?.c ?? 0,
    messages: rows.results ?? [],
  });
};
