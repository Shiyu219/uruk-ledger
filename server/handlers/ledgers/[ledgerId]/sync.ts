import type { PagesFunction } from "@cloudflare/workers-types";
import { json, error } from "../../../lib/cloud/responses";
import { requireUser } from "../../../lib/cloud/auth";
import { userCanAccessLedger, getMemberIdForUser } from "../../../lib/cloud/permissions";
import { loadLedgerPayload, saveLedgerRecords, touchLedger } from "../../../lib/cloud/ledgerPayload";
import type { CloudEnv } from "../../../lib/cloud/types";

export const onRequestPut: PagesFunction<CloudEnv> = async ({ request, env, params }) => {
  if (!env.DB) return error("数据库未配置", 503);
  const user = await requireUser(env, request);
  if (user instanceof Response) return user;
  const ledgerId = params.ledgerId as string;
  if (!(await userCanAccessLedger(env, user.id, ledgerId))) return error("无权访问", 403);

  const body = (await request.json()) as {
    records?: Record<string, unknown>[];
    serviceRates?: Record<string, unknown>[];
    members?: { id: string; name?: string; avatarUrl?: string }[];
  };

  if (body.records) {
    await saveLedgerRecords(env, ledgerId, body.records);
  }

  if (body.serviceRates) {
    await env.DB.prepare(`DELETE FROM service_rates WHERE ledger_id = ?`).bind(ledgerId).run();
    const now = new Date().toISOString();
    for (const sr of body.serviceRates) {
      await env.DB.prepare(
        `INSERT INTO service_rates (id, ledger_id, payload_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?)`
      )
        .bind(String(sr.id), ledgerId, JSON.stringify(sr), String(sr.createdAt ?? now), String(sr.updatedAt ?? now))
        .run();
    }
  }

  if (body.members) {
    for (const m of body.members) {
      if (m.name || m.avatarUrl) {
        await env.DB.prepare(
          `UPDATE ledger_members SET display_name = COALESCE(?, display_name), avatar_url = COALESCE(?, avatar_url) WHERE id = ? AND ledger_id = ?`
        )
          .bind(m.name ?? null, m.avatarUrl ?? null, m.id, ledgerId)
          .run();
      }
    }
  }

  await touchLedger(env, ledgerId);
  const memberId = await getMemberIdForUser(env, ledgerId, user.id);
  const payload = await loadLedgerPayload(env, ledgerId, memberId ?? undefined);
  return json({ ledger: payload });
};
