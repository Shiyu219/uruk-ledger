import type { DatabaseAdapter } from "../adapter";
import { newId } from "../../cloud/id";

export interface WechatMessageLogRow {
  id: string;
  msg_id: string;
  openid: string;
  user_id: string | null;
  ledger_id: string | null;
  content: string;
  status: string;
  created_at: string;
  processed_at: string | null;
  error: string | null;
}

export interface WechatDraftRow {
  id: string;
  ledger_id: string;
  user_id: string;
  msg_id: string | null;
  source_text: string;
  kind: string;
  items_json: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export async function findMessageByMsgId(
  db: DatabaseAdapter,
  msgId: string
): Promise<WechatMessageLogRow | null> {
  return db.first<WechatMessageLogRow>(
    `SELECT * FROM wechat_message_logs WHERE msg_id = ?`,
    msgId
  );
}

export async function insertMessageLog(
  db: DatabaseAdapter,
  input: {
    msgId: string;
    openid: string;
    content: string;
    userId?: string | null;
    ledgerId?: string | null;
    status?: string;
  }
): Promise<string> {
  const id = newId("wxmsg");
  const now = new Date().toISOString();
  await db.run(
    `INSERT INTO wechat_message_logs (id, msg_id, openid, user_id, ledger_id, content, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    input.msgId,
    input.openid,
    input.userId ?? null,
    input.ledgerId ?? null,
    input.content,
    input.status ?? "processing",
    now
  );
  return id;
}

export async function updateMessageLog(
  db: DatabaseAdapter,
  msgId: string,
  patch: { status: string; error?: string | null; userId?: string; ledgerId?: string }
): Promise<void> {
  const now = new Date().toISOString();
  await db.run(
    `UPDATE wechat_message_logs SET status = ?, processed_at = ?, error = ?,
     user_id = COALESCE(?, user_id), ledger_id = COALESCE(?, ledger_id)
     WHERE msg_id = ?`,
    patch.status,
    now,
    patch.error ?? null,
    patch.userId ?? null,
    patch.ledgerId ?? null,
    msgId
  );
}

export async function insertWechatDraft(
  db: DatabaseAdapter,
  input: {
    ledgerId: string;
    userId: string;
    msgId: string | null;
    sourceText: string;
    kind: "ai_parsed" | "raw_text";
    items: unknown[];
  }
): Promise<string> {
  const id = newId("wxdraft");
  const now = new Date().toISOString();
  await db.run(
    `INSERT INTO wechat_drafts (id, ledger_id, user_id, msg_id, source_text, kind, items_json, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
    id,
    input.ledgerId,
    input.userId,
    input.msgId,
    input.sourceText,
    input.kind,
    JSON.stringify(input.items),
    now,
    now
  );
  return id;
}

export async function listPendingWechatDrafts(
  db: DatabaseAdapter,
  ledgerId: string
): Promise<WechatDraftRow[]> {
  return db.all<WechatDraftRow>(
    `SELECT * FROM wechat_drafts WHERE ledger_id = ? AND status = 'pending' ORDER BY created_at DESC`,
    ledgerId
  );
}

export async function markWechatDraftConsumed(db: DatabaseAdapter, draftId: string): Promise<void> {
  await db.run(
    `UPDATE wechat_drafts SET status = 'consumed', updated_at = ? WHERE id = ?`,
    new Date().toISOString(),
    draftId
  );
}

export async function deleteWechatDraft(db: DatabaseAdapter, draftId: string): Promise<void> {
  await db.run(`DELETE FROM wechat_drafts WHERE id = ? AND status = 'pending'`, draftId);
}

export async function getUserDefaultLedgerId(
  db: DatabaseAdapter,
  userId: string
): Promise<string | null> {
  const row = await db.first<{ default_ledger_id: string | null }>(
    `SELECT default_ledger_id FROM users WHERE id = ?`,
    userId
  );
  return row?.default_ledger_id ?? null;
}

export async function setUserDefaultLedgerId(
  db: DatabaseAdapter,
  userId: string,
  ledgerId: string | null
): Promise<void> {
  await db.run(
    `UPDATE users SET default_ledger_id = ?, updated_at = ? WHERE id = ?`,
    ledgerId,
    new Date().toISOString(),
    userId
  );
}

export async function countUserLedgers(db: DatabaseAdapter, userId: string): Promise<number> {
  const row = await db.first<{ c: number }>(
    `SELECT COUNT(DISTINCT l.id) as c FROM ledgers l
     JOIN ledger_members m ON m.ledger_id = l.id WHERE m.user_id = ?`,
    userId
  );
  return row?.c ?? 0;
}

export async function listUserLedgerIds(db: DatabaseAdapter, userId: string): Promise<string[]> {
  const rows = await db.all<{ ledger_id: string }>(
    `SELECT DISTINCT ledger_id FROM ledger_members WHERE user_id = ?`,
    userId
  );
  return rows.map((r) => r.ledger_id);
}
