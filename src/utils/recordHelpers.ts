/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { LedgerBook, LedgerRecord, LedgerMember, RecordStatus } from "../types";

export function newId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function initialStatusForSubmit(
  book: LedgerBook,
  recordType: LedgerRecord["recordType"]
): RecordStatus {
  if (book.type === "single") return "approved";
  if (recordType === "priceless") return "pending_seen";
  return "pending";
}

export function memberName(members: LedgerMember[], id: string): string {
  if (id === "both") return "双方";
  if (id === "self") return "自己";
  return members.find((m) => m.id === id)?.name ?? id;
}

export function receiverNeedsAction(
  record: LedgerRecord,
  memberId: string,
  book: LedgerBook
): boolean {
  if (book.type === "single") return false;
  const scope = record.receiverScope;
  const targetsMe =
    scope === memberId || scope === "both" || record.createdBy !== memberId;
  if (!targetsMe) return false;
  if (record.recordType === "priceless") return record.status === "pending_seen";
  return record.status === "pending";
}

export function mapRecordTypeForApi(t: string): string {
  return t === "forest" ? "barley" : t;
}
