import type { PagesFunction } from "@cloudflare/workers-types";
import { json, error } from "../../lib/cloud/responses";
import { requireUser } from "../../lib/cloud/auth";
import { loadLedgerPayload } from "../../lib/cloud/ledgerPayload";
import { getMemberIdForUser } from "../../lib/cloud/permissions";
import { newId } from "../../lib/cloud/id";
import type { CloudEnv } from "../../lib/cloud/types";

export const onRequestPost: PagesFunction<CloudEnv> = async ({ request, env }) => {
  if (!env.DB) return error("数据库未配置", 503);
  const user = await requireUser(env, request);
  if (user instanceof Response) return user;

  const body = (await request.json()) as { ledgerId: string; token: string; displayName?: string };
  if (!body.ledgerId || !body.token) return error("缺少邀请参数");

  const invite = await env.DB.prepare(
    `SELECT * FROM invite_tokens WHERE token = ? AND ledger_id = ?`
  )
    .bind(body.token, body.ledgerId)
    .first<{
      expires_at: string;
      revoked_at: string | null;
      max_uses: number;
      used_count: number;
    }>();

  if (!invite) return error("邀请无效", 404);
  if (invite.revoked_at) return error("邀请已撤销", 410);
  if (new Date(invite.expires_at) < new Date()) return error("邀请已过期", 410);
  if (invite.used_count >= invite.max_uses) return error("邀请已达使用上限", 410);

  const existing = await getMemberIdForUser(env, body.ledgerId, user.id);
  if (existing) {
    const payload = await loadLedgerPayload(env, body.ledgerId, existing);
    return json({ ledger: payload, alreadyMember: true });
  }

  const vacant = await env.DB.prepare(
    `SELECT id FROM ledger_members WHERE ledger_id = ? AND user_id IS NULL LIMIT 1`
  )
    .bind(body.ledgerId)
    .first<{ id: string }>();

  const now = new Date().toISOString();
  let memberId: string;

  if (vacant) {
    memberId = vacant.id;
    await env.DB.prepare(
      `UPDATE ledger_members SET user_id = ?, display_name = ?, avatar_url = ?, joined_at = ? WHERE id = ?`
    )
      .bind(user.id, body.displayName?.trim() || user.nickname, user.avatarUrl, now, memberId)
      .run();
  } else {
    memberId = newId("member");
    await env.DB.prepare(
      `INSERT INTO ledger_members (id, ledger_id, user_id, display_name, avatar_url, role, joined_at)
       VALUES (?, ?, ?, ?, ?, 'member', ?)`
    )
      .bind(memberId, body.ledgerId, user.id, body.displayName?.trim() || user.nickname, user.avatarUrl, now)
      .run();
  }

  await env.DB.prepare(`UPDATE invite_tokens SET used_count = used_count + 1 WHERE token = ?`)
    .bind(body.token)
    .run();

  const payload = await loadLedgerPayload(env, body.ledgerId, memberId);
  return json({ ledger: payload });
};
