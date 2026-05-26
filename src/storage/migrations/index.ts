/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { AppState, LedgerRecord, LedgerBookPayload } from "../../types";
import { normalizeRecordType } from "../../types";
import { createSampleBookPayload, SAMPLE_BOOK_ID } from "../sampleBook";
import { LEGACY_LOCAL_STORAGE_KEY } from "./legacyLocalStorage";

const CURRENT_SCHEMA = 1;

interface LegacyMember {
  id: string;
  name: string;
  avatarUrl: string;
  egyptianAvatarUrl: string;
  joinedAt: string;
}

interface LegacyRecord {
  id: string;
  groupId: string;
  recordType: string;
  providerId: string;
  receiverId?: string;
  receiverScope?: string;
  date: string;
  title: string;
  description: string;
  amount?: number;
  category: string;
  status: string;
  createdBy: string;
  createdAt: string;
  approvedBy?: string;
  approvedAt?: string;
  rejectedBy?: string;
  rejectedAt?: string;
  seenBy?: string;
  seenAt?: string;
  revision?: LedgerRecord["revision"];
  deleteRequest?: LedgerRecord["deletion"];
  deletedAt?: string;
  deletedBy?: string;
  deleteReason?: string;
  rejectionReason?: string;
  valuation?: LedgerRecord["valuation"];
  settlementMode?: LedgerRecord["settlementMode"];
}

function migrateLegacyRecord(r: LegacyRecord, ledgerId: string): LedgerRecord {
  const scope = r.receiverScope ?? r.receiverId ?? "both";
  const approval: LedgerRecord["approval"] = {};
  if (r.approvedBy) approval.approvedBy = r.approvedBy;
  if (r.approvedAt) approval.approvedAt = r.approvedAt;
  if (r.rejectedBy) approval.rejectedBy = r.rejectedBy;
  if (r.rejectedAt) approval.rejectedAt = r.rejectedAt;
  if (r.rejectionReason) approval.rejectionReason = r.rejectionReason;
  if (r.seenBy) approval.seenBy = r.seenBy;
  if (r.seenAt) approval.seenAt = r.seenAt;

  return {
    id: r.id,
    ledgerId,
    recordType: normalizeRecordType(r.recordType),
    providerId: r.providerId,
    receiverScope: scope,
    title: r.title,
    description: r.description,
    amount: r.amount,
    category: r.category,
    date: r.date,
    status: r.status as LedgerRecord["status"],
    createdBy: r.createdBy,
    createdAt: r.createdAt,
    updatedAt: r.approvedAt ?? r.createdAt,
    approval: Object.keys(approval).length ? approval : undefined,
    revision: r.revision,
    deletion: r.deleteRequest,
    deletedAt: r.deletedAt,
    deletedBy: r.deletedBy,
    deleteReason: r.deleteReason,
    valuation: r.valuation,
    settlementMode: r.settlementMode,
  };
}

function migrateLegacyLocalStorage(): LedgerBookPayload | null {
  try {
    const raw = localStorage.getItem(LEGACY_LOCAL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      group: {
        id: string;
        name: string;
        equivalentName: string;
        equivalentIcon: string;
        cnyPerUnit: number;
        inviteCode?: string;
        members: LegacyMember[];
        createdAt: string;
      };
      records: LegacyRecord[];
      serviceRates?: { id: string; groupId: string; ownerId: string; title: string; category: string; unit: string; amount: number; description?: string; createdAt: string; updatedAt: string }[];
    };
    if (!parsed.group) return null;

    const ledgerId = SAMPLE_BOOK_ID;
    const members = parsed.group.members.map((m) => ({
      ...m,
      id: m.id === "baoluo" ? "member-baoluo" : m.id === "maguiren" ? "member-maguiren" : m.id,
    }));

    const idMap: Record<string, string> = { baoluo: "member-baoluo", maguiren: "member-maguiren" };

    const records = parsed.records.map((r) => {
      const migrated = migrateLegacyRecord(
        {
          ...r,
          providerId: idMap[r.providerId] ?? r.providerId,
          receiverScope: idMap[r.receiverScope ?? ""] ?? r.receiverScope ?? r.receiverId,
        },
        ledgerId
      );
      return migrated;
    });

    const sample = createSampleBookPayload();
    return {
      book: {
        ...sample.book,
        name: "乌鲁克示例账本",
        updatedAt: new Date().toISOString(),
      },
      members,
      records,
      serviceRates: (parsed.serviceRates ?? sample.serviceRates).map((sr) => ({
        ...sr,
        ledgerId,
        ownerId: idMap[sr.ownerId] ?? sr.ownerId,
        unit: sr.unit as LedgerBookPayload["serviceRates"][number]["unit"],
      })),
      dailyReports: [],
    };
  } catch {
    return null;
  }
}

type ServiceRate = LedgerBookPayload["serviceRates"][number];

export function createInitialAppState(): AppState {
  const legacy = migrateLegacyLocalStorage();
  if (legacy) {
    try {
      localStorage.removeItem(LEGACY_LOCAL_STORAGE_KEY);
    } catch {
      /* ignore */
    }
    return {
      schemaVersion: CURRENT_SCHEMA,
      settings: { aiStatus: "unconfigured" },
      books: [legacy],
    };
  }

  return {
    schemaVersion: CURRENT_SCHEMA,
    settings: { aiStatus: "unconfigured" },
    books: [createSampleBookPayload()],
  };
}

export function normalizeAppState(state: AppState): AppState {
  return {
    ...state,
    schemaVersion: CURRENT_SCHEMA,
    settings: state.settings ?? { aiStatus: "unconfigured" },
    books: state.books.map((b) => ({
      ...b,
      records: b.records.map((r) => ({
        ...r,
        recordType: normalizeRecordType(r.recordType as string),
        ledgerId: b.book.id,
      })),
      serviceRates: b.serviceRates.map((sr) => ({ ...sr, ledgerId: b.book.id })),
      dailyReports: b.dailyReports ?? [],
    })),
  };
}
