import type { PagesFunction } from "@cloudflare/workers-types";
import { json, error } from "../../lib/cloud/responses";
import { requireUser } from "../../lib/cloud/auth";
import { userCanAccessLedger } from "../../lib/cloud/permissions";
import { loadLedgerPayload, touchLedger } from "../../lib/cloud/ledgerPayload";
import { getMemberIdForUser } from "../../lib/cloud/permissions";
import type { CloudEnv } from "../../lib/cloud/types";

export const onRequestGet: PagesFunction<CloudEnv> = async ({ request, env, params }) => {
  if (!env.DB) return error("数据库未配置", 503);
  const user = await requireUser(env, request);
  if (user instanceof Response) return user;
  const ledgerId = params.ledgerId as string;
  if (!(await userCanAccessLedger(env, user.id, ledgerId))) return error("无权访问", 403);

  const memberId = await getMemberIdForUser(env, ledgerId, user.id);
  const payload = await loadLedgerPayload(env, ledgerId, memberId ?? undefined);
  if (!payload) return error("账本不存在", 404);
  return json({ ledger: payload });
};

export const onRequestPatch: PagesFunction<CloudEnv> = async ({ request, env, params }) => {
  if (!env.DB) return error("数据库未配置", 503);
  const user = await requireUser(env, request);
  if (user instanceof Response) return user;
  const ledgerId = params.ledgerId as string;
  if (!(await userCanAccessLedger(env, user.id, ledgerId))) return error("无权访问", 403);

  const body = (await request.json()) as {
    name?: string;
    forestCoinName?: string;
    cnyPerUnit?: number;
    activeMemberId?: string;
  };

  if (body.name) {
    await env.DB.prepare(`UPDATE ledgers SET name = ?, updated_at = ? WHERE id = ?`)
      .bind(body.name, new Date().toISOString(), ledgerId)
      .run();
  }
  if (body.forestCoinName || body.cnyPerUnit != null) {
    await env.DB.prepare(
      `UPDATE ledgers SET forest_coin_name = COALESCE(?, forest_coin_name), cny_per_unit = COALESCE(?, cny_per_unit), updated_at = ? WHERE id = ?`
    )
      .bind(body.forestCoinName ?? null, body.cnyPerUnit ?? null, new Date().toISOString(), ledgerId)
      .run();
  }

  await touchLedger(env, ledgerId);
  const memberId = body.activeMemberId ?? (await getMemberIdForUser(env, ledgerId, user.id));
  const payload = await loadLedgerPayload(env, ledgerId, memberId ?? undefined);
  return json({ ledger: payload });
};

export const onRequestDelete: PagesFunction<CloudEnv> = async ({ request, env, params }) => {
  if (!env.DB) return error("数据库未配置", 503);
  const user = await requireUser(env, request);
  if (user instanceof Response) return user;
  const ledgerId = params.ledgerId as string;

  const owner = await env.DB.prepare(`SELECT owner_user_id FROM ledgers WHERE id = ?`)
    .bind(ledgerId)
    .first<{ owner_user_id: string }>();
  if (!owner || owner.owner_user_id !== user.id) return error("仅创建者可删除账本", 403);

  await env.DB.prepare(`DELETE FROM records WHERE ledger_id = ?`).bind(ledgerId).run();
  await env.DB.prepare(`DELETE FROM service_rates WHERE ledger_id = ?`).bind(ledgerId).run();
  await env.DB.prepare(`DELETE FROM ledger_members WHERE ledger_id = ?`).bind(ledgerId).run();
  await env.DB.prepare(`DELETE FROM invite_tokens WHERE ledger_id = ?`).bind(ledgerId).run();
  await env.DB.prepare(`DELETE FROM ledgers WHERE id = ?`).bind(ledgerId).run();
  return json({ ok: true });
};
