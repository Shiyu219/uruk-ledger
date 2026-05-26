import type { CloudEnv } from "./types";
import { getDatabase } from "../db/adapter";
import { listPendingWechatDrafts } from "../db/repos/wechat";

export interface LedgerBookRow {
  id: string;
  owner_user_id: string;
  name: string;
  type: string;
  forest_coin_name: string;
  forest_coin_icon: string;
  cny_per_unit: number;
  is_sample: number;
  created_at: string;
  updated_at: string;
}

export interface MemberRow {
  id: string;
  ledger_id: string;
  user_id: string | null;
  display_name: string;
  avatar_url: string;
  role: string;
  joined_at: string;
}

export interface LedgerBookPayload {
  book: {
    id: string;
    name: string;
    type: "single" | "dual";
    forestCoinName: string;
    forestCoinIcon: string;
    cnyPerUnit: number;
    activeMemberId?: string;
    isSample?: boolean;
    createdAt: string;
    updatedAt: string;
  };
  members: {
    id: string;
    name: string;
    avatarUrl: string;
    egyptianAvatarUrl: string;
    joinedAt: string;
    userId?: string | null;
    role?: string;
  }[];
  records: Record<string, unknown>[];
  serviceRates: Record<string, unknown>[];
  dailyReports: Record<string, unknown>[];
  wechatDrafts: {
    id: string;
    sourceText: string;
    kind: string;
    items: Record<string, unknown>[];
    createdAt: string;
    msgId: string | null;
  }[];
}

export async function loadLedgerPayload(
  env: CloudEnv,
  ledgerId: string,
  activeMemberId?: string
): Promise<LedgerBookPayload | null> {
  const book = await env.DB.prepare(`SELECT * FROM ledgers WHERE id = ?`)
    .bind(ledgerId)
    .first<LedgerBookRow>();
  if (!book) return null;

  const members = await env.DB.prepare(`SELECT * FROM ledger_members WHERE ledger_id = ?`)
    .bind(ledgerId)
    .all<MemberRow>();

  const records = await env.DB.prepare(`SELECT payload_json FROM records WHERE ledger_id = ?`)
    .bind(ledgerId)
    .all<{ payload_json: string }>();

  const rates = await env.DB.prepare(`SELECT payload_json FROM service_rates WHERE ledger_id = ?`)
    .bind(ledgerId)
    .all<{ payload_json: string }>();

  const reports = await env.DB.prepare(`SELECT payload_json FROM daily_reports WHERE ledger_id = ?`)
    .bind(ledgerId)
    .all<{ payload_json: string }>();

  const db = getDatabase(env);
  const wxRows = await listPendingWechatDrafts(db, ledgerId);

  return {
    book: {
      id: book.id,
      name: book.name,
      type: book.type as "single" | "dual",
      forestCoinName: book.forest_coin_name,
      forestCoinIcon: book.forest_coin_icon,
      cnyPerUnit: book.cny_per_unit,
      activeMemberId,
      isSample: Boolean(book.is_sample),
      createdAt: book.created_at,
      updatedAt: book.updated_at,
    },
    members: (members.results ?? []).map((m) => ({
      id: m.id,
      name: m.display_name,
      avatarUrl: m.avatar_url,
      egyptianAvatarUrl: m.avatar_url,
      joinedAt: m.joined_at,
      userId: m.user_id,
      role: m.role,
    })),
    records: (records.results ?? []).map((r) => JSON.parse(r.payload_json)),
    serviceRates: (rates.results ?? []).map((r) => JSON.parse(r.payload_json)),
    dailyReports: (reports.results ?? []).map((r) => JSON.parse(r.payload_json)),
    wechatDrafts: wxRows.map((w) => ({
      id: w.id,
      sourceText: w.source_text,
      kind: w.kind,
      items: JSON.parse(w.items_json) as Record<string, unknown>[],
      createdAt: w.created_at,
      msgId: w.msg_id,
    })),
  };
}

export async function saveLedgerRecords(
  env: CloudEnv,
  ledgerId: string,
  records: Record<string, unknown>[]
): Promise<void> {
  await env.DB.prepare(`DELETE FROM records WHERE ledger_id = ?`).bind(ledgerId).run();
  const now = new Date().toISOString();
  for (const r of records) {
    const id = String(r.id);
    await env.DB.prepare(
      `INSERT INTO records (id, ledger_id, payload_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?)`
    )
      .bind(id, ledgerId, JSON.stringify(r), String(r.createdAt ?? now), String(r.updatedAt ?? now))
      .run();
  }
}

export async function touchLedger(env: CloudEnv, ledgerId: string): Promise<void> {
  await env.DB.prepare(`UPDATE ledgers SET updated_at = ? WHERE id = ?`)
    .bind(new Date().toISOString(), ledgerId)
    .run();
}
