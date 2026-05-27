import type { CloudEnv } from "./types";

export async function userCanAccessLedger(
  env: CloudEnv,
  userId: string,
  ledgerId: string
): Promise<boolean> {
  const row = await env.DB.prepare(
    `SELECT 1 FROM ledger_members WHERE ledger_id = ? AND user_id = ? LIMIT 1`
  )
    .bind(ledgerId, userId)
    .first();
  return Boolean(row);
}

export async function getMemberIdForUser(
  env: CloudEnv,
  ledgerId: string,
  userId: string
): Promise<string | null> {
  const row = await env.DB.prepare(
    `SELECT id FROM ledger_members WHERE ledger_id = ? AND user_id = ?`
  )
    .bind(ledgerId, userId)
    .first<{ id: string }>();
  return row?.id ?? null;
}

export async function requireLedgerAccess(
  env: CloudEnv,
  userId: string,
  ledgerId: string
): Promise<boolean> {
  return userCanAccessLedger(env, userId, ledgerId);
}
