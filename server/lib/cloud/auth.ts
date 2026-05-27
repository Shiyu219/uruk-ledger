import type { CloudEnv } from "./types";
import { newId, newToken } from "./id";

export interface AuthUser {
  id: string;
  nickname: string;
  avatarUrl: string;
  role: string;
  disabledAt: string | null;
}

const SESSION_DAYS = 30;

export async function createSession(env: CloudEnv, userId: string): Promise<string> {
  const token = newToken();
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_DAYS * 86400000);
  await env.DB.prepare(
    `INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)`
  )
    .bind(token, userId, expires.toISOString(), now.toISOString())
    .run();
  return token;
}

export async function revokeSession(env: CloudEnv, token: string): Promise<void> {
  await env.DB.prepare(`DELETE FROM sessions WHERE token = ?`).bind(token).run();
}

export async function getUserByToken(env: CloudEnv, token: string | null): Promise<AuthUser | null> {
  if (!token) return null;
  const row = await env.DB.prepare(
    `SELECT u.id, u.nickname, u.avatar_url, u.role, u.disabled_at
     FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token = ? AND s.expires_at > ?`
  )
    .bind(token, new Date().toISOString())
    .first<{
      id: string;
      nickname: string;
      avatar_url: string;
      role: string;
      disabled_at: string | null;
    }>();
  if (!row || row.disabled_at) return null;
  return {
    id: row.id,
    nickname: row.nickname,
    avatarUrl: row.avatar_url,
    role: row.role,
    disabledAt: row.disabled_at,
  };
}

type HeaderBag =
  | Headers
  | ({
      get?(name: string): string | null;
      authorization?: string | string[];
      cookie?: string | string[];
    } & Record<string, string | string[] | undefined>);

type HeaderSource = { headers: HeaderBag };

function headerGet(h: HeaderBag, name: string): string | null {
  if (typeof h.get === "function") return h.get(name);
  const rec = h as Record<string, string | string[] | undefined>;
  const lower = name.toLowerCase();
  const v = rec[lower] ?? rec[name];
  if (Array.isArray(v)) return v[0] ?? null;
  return v ?? null;
}

export function bearerFromRequest(request: HeaderSource | Request): string | null {
  const auth = headerGet(request.headers, "authorization");
  if (auth?.startsWith("Bearer ")) return auth.slice(7).trim();
  const cookie = headerGet(request.headers, "cookie");
  if (!cookie) return null;
  const m = cookie.match(/(?:^|;\s*)uruk_session=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : null;
}

export async function requireUser(env: CloudEnv, request: Request): Promise<AuthUser | Response> {
  const user = await getUserByToken(env, bearerFromRequest(request));
  if (!user) return new Response(JSON.stringify({ error: "未登录" }), {
    status: 401,
    headers: { "Content-Type": "application/json" },
  });
  return user;
}

export function isAdmin(env: CloudEnv, userId: string): boolean {
  const ids = (env.ADMIN_USER_IDS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return ids.includes(userId);
}

export async function ensureUserEntitlements(env: CloudEnv, userId: string): Promise<void> {
  const exists = await env.DB.prepare(`SELECT user_id FROM user_entitlements WHERE user_id = ?`)
    .bind(userId)
    .first();
  if (exists) return;
  const month = new Date().toISOString().slice(0, 7);
  const quota = parseInt(env.FREE_AI_QUOTA_MONTHLY ?? "20", 10);
  const maxLedgers = parseInt(env.FREE_MAX_LEDGERS ?? "3", 10);
  await env.DB.prepare(
    `INSERT INTO user_entitlements (user_id, tier, ai_quota_remaining, ai_quota_month, max_ledgers, lifetime, updated_at)
     VALUES (?, 'free', ?, ?, ?, 0, ?)`
  )
    .bind(userId, quota, month, maxLedgers, new Date().toISOString())
    .run();
}

export async function findOrCreateDemoUser(
  env: CloudEnv,
  demoId: string,
  nickname: string,
  avatarUrl: string
): Promise<AuthUser> {
  const existing = await env.DB.prepare(`SELECT id, nickname, avatar_url, role, disabled_at FROM users WHERE id = ?`)
    .bind(demoId)
    .first<{ id: string; nickname: string; avatar_url: string; role: string; disabled_at: string | null }>();
  const now = new Date().toISOString();
  if (!existing) {
    await env.DB.prepare(
      `INSERT INTO users (id, nickname, avatar_url, role, created_at, updated_at) VALUES (?, ?, ?, 'user', ?, ?)`
    )
      .bind(demoId, nickname, avatarUrl, now, now)
      .run();
    await ensureUserEntitlements(env, demoId);
  }
  return {
    id: demoId,
    nickname: existing?.nickname ?? nickname,
    avatarUrl: existing?.avatar_url ?? avatarUrl,
    role: existing?.role ?? "user",
    disabledAt: existing?.disabled_at ?? null,
  };
}

export async function createUser(
  env: CloudEnv,
  nickname: string,
  avatarUrl = "/logo.png"
): Promise<AuthUser> {
  const id = newId("user");
  const now = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO users (id, nickname, avatar_url, role, created_at, updated_at) VALUES (?, ?, ?, 'user', ?, ?)`
  )
    .bind(id, nickname, avatarUrl, now, now)
    .run();
  await ensureUserEntitlements(env, id);
  return { id, nickname, avatarUrl, role: "user", disabledAt: null };
}
