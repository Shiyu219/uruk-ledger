import type { PagesFunction } from "@cloudflare/workers-types";
import { json, error } from "../lib/cloud/responses";
import { requireUser } from "../lib/cloud/auth";
import { newId } from "../lib/cloud/id";
import { countUserLedgers, getEntitlements } from "../lib/cloud/entitlements";
import { loadLedgerPayload } from "../lib/cloud/ledgerPayload";
import { calculateBalances, formatBalanceSummary } from "../lib/balancesCloud";
import type { CloudEnv } from "../lib/cloud/types";

export const onRequestGet: PagesFunction<CloudEnv> = async ({ request, env }) => {
  if (!env.DB) return error("数据库未配置", 503);
  const user = await requireUser(env, request);
  if (user instanceof Response) return user;

  const rows = await env.DB.prepare(
    `SELECT l.* FROM ledgers l
     JOIN ledger_members m ON m.ledger_id = l.id
     WHERE m.user_id = ?
     ORDER BY l.updated_at DESC`
  )
    .bind(user.id)
    .all<{
      id: string;
      name: string;
      type: string;
      forest_coin_name: string;
      updated_at: string;
    }>();

  const list = [];
  for (const l of rows.results ?? []) {
    const payload = await loadLedgerPayload(env, l.id);
    const summary = payload
      ? formatBalanceSummary(
          calculateBalances(payload.records as never[], payload.members as never[]),
          payload.members as never[],
          l.forest_coin_name,
          l.type as "single" | "dual"
        )
      : "";
    const memberNames = (payload?.members ?? []).map((m) => m.name).join(" · ");
    list.push({
      id: l.id,
      name: l.name,
      type: l.type,
      updatedAt: l.updated_at,
      memberNames,
      balanceSummary: summary,
    });
  }

  return json({ ledgers: list });
};

export const onRequestPost: PagesFunction<CloudEnv> = async ({ request, env }) => {
  if (!env.DB) return error("数据库未配置", 503);
  const user = await requireUser(env, request);
  if (user instanceof Response) return user;

  const ent = await getEntitlements(env, user.id);
  const count = await countUserLedgers(env, user.id);
  if (count >= ent.maxLedgers) {
    return error(`已达账本上限（${ent.maxLedgers}），请升级会员`, 403, "LEDGER_LIMIT");
  }

  const body = (await request.json()) as {
    name: string;
    type: "single" | "dual";
    forestCoinName?: string;
    cnyPerUnit?: number;
    selfName?: string;
    otherName?: string;
  };

  if (!body.name?.trim() || !body.type) return error("缺少账本名称或类型");

  const ledgerId = newId("ledger");
  const now = new Date().toISOString();
  const forestName = body.forestCoinName?.trim() || "森林币";

  await env.DB.prepare(
    `INSERT INTO ledgers (id, owner_user_id, name, type, forest_coin_name, forest_coin_icon, cny_per_unit, is_sample, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, '🌾', ?, 0, ?, ?)`
  )
    .bind(ledgerId, user.id, body.name.trim(), body.type, forestName, body.cnyPerUnit ?? 500, now, now)
    .run();

  const selfMemberId = newId("member");
  await env.DB.prepare(
    `INSERT INTO ledger_members (id, ledger_id, user_id, display_name, avatar_url, role, joined_at)
     VALUES (?, ?, ?, ?, '/logo.png', 'owner', ?)`
  )
    .bind(selfMemberId, ledgerId, user.id, body.selfName?.trim() || user.nickname, now)
    .run();

  if (body.type === "dual") {
    const otherId = newId("member");
    await env.DB.prepare(
      `INSERT INTO ledger_members (id, ledger_id, user_id, display_name, avatar_url, role, joined_at)
       VALUES (?, ?, NULL, ?, '/logo.png', 'member', ?)`
    )
      .bind(otherId, ledgerId, body.otherName?.trim() || "对方", now)
      .run();
  }

  const payload = await loadLedgerPayload(env, ledgerId, selfMemberId);
  return json({ ledger: payload }, 201);
};
