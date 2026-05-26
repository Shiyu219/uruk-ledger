import type { PagesFunction } from "@cloudflare/workers-types";
import { json, error } from "../../lib/cloud/responses";
import { requireUser, isAdmin } from "../../lib/cloud/auth";
import { newId } from "../../lib/cloud/id";
import type { CloudEnv } from "../../lib/cloud/types";

export const onRequestGet: PagesFunction<CloudEnv> = async ({ request, env }) => {
  if (!env.DB) return error("数据库未配置", 503);
  const user = await requireUser(env, request);
  if (user instanceof Response) return user;
  if (!isAdmin(env, user.id)) return error("需要管理员权限", 403);

  const rows = await env.DB.prepare(
    `SELECT code, type, value_json, max_uses, used_count, expires_at, created_at FROM redemption_codes ORDER BY created_at DESC LIMIT 100`
  ).all();
  return json({ codes: rows.results ?? [] });
};

export const onRequestPost: PagesFunction<CloudEnv> = async ({ request, env }) => {
  if (!env.DB) return error("数据库未配置", 503);
  const user = await requireUser(env, request);
  if (user instanceof Response) return user;
  if (!isAdmin(env, user.id)) return error("需要管理员权限", 403);

  const body = (await request.json()) as {
    type: string;
    value: Record<string, unknown>;
    maxUses?: number;
    expiresAt?: string;
    code?: string;
  };

  const code = (body.code ?? `URUK-${newId("code").slice(-8).toUpperCase()}`).toUpperCase();
  const now = new Date().toISOString();

  await env.DB.prepare(
    `INSERT INTO redemption_codes (code, type, value_json, max_uses, used_count, expires_at, created_by, created_at)
     VALUES (?, ?, ?, ?, 0, ?, ?, ?)`
  )
    .bind(
      code,
      body.type,
      JSON.stringify(body.value ?? {}),
      body.maxUses ?? 1,
      body.expiresAt ?? null,
      user.id,
      now
    )
    .run();

  return json({ code, type: body.type }, 201);
};
