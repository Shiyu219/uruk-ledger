/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  LedgerRecord,
  RecordValuation,
  ServiceRate,
  RelationshipGroup,
  LedgerMember,
  normalizeRecordType,
} from "../types";

function isForest(r: LedgerRecord): boolean {
  return normalizeRecordType(r.recordType as string) === "forest";
}

function memberName(members: LedgerMember[], id: string): string {
  return members.find((m) => m.id === id)?.name ?? id;
}

function findSimilarForestRecord(
  records: LedgerRecord[],
  title: string,
  category: string
): LedgerRecord | null {
  const forest = records.filter(
    (r) => isForest(r) && r.status === "approved" && !r.deletedAt
  );
  const byCategory = forest.filter((r) => r.category === category);
  const pool = byCategory.length ? byCategory : forest;
  const titleLower = title.toLowerCase();
  const match = pool.find(
    (r) =>
      r.title.toLowerCase().includes(titleLower.slice(0, 4)) ||
      titleLower.includes(r.title.toLowerCase().slice(0, 4))
  );
  if (match) return match;
  const avg =
    forest.length > 0
      ? forest.reduce((s, r) => s + (r.amount || 0), 0) / forest.length
      : null;
  if (avg !== null && forest.length >= 2) {
    return { ...forest[0], amount: Math.round(avg * 10) / 10 };
  }
  return forest[0] ?? null;
}

export function buildValuation(
  draft: {
    title: string;
    description: string;
    category: string;
    providerId: string;
  },
  context: {
    group: RelationshipGroup;
    members: LedgerMember[];
    serviceRates: ServiceRate[];
    approvedRecords: LedgerRecord[];
    recentRecords: LedgerRecord[];
  }
): RecordValuation {
  const { group, members, serviceRates, approvedRecords } = context;
  const ownerRates = serviceRates.filter((sr) => sr.ownerId === draft.providerId);
  const rateMatch = ownerRates.find(
    (sr) =>
      sr.title.includes(draft.title.slice(0, 2)) ||
      draft.title.includes(sr.title.slice(0, 2)) ||
      sr.category === draft.category
  );

  const similar = findSimilarForestRecord(approvedRecords, draft.title, draft.category);
  const base = rateMatch?.amount ?? similar?.amount ?? 3;
  const min = Math.max(1, Math.floor(base * 0.6));
  const max = Math.ceil(base * 1.4);

  const reasons: string[] = [];
  if (rateMatch) reasons.push(`参考报价「${rateMatch.title}」(${rateMatch.amount})`);
  if (similar) reasons.push(`参考历史「${similar.title}」(${similar.amount})`);
  if (!reasons.length) reasons.push("基于默认劳动刻度估算");

  return {
    suggestedAmount: base,
    minAmount: min,
    maxAmount: max,
    confidence: rateMatch && similar ? "high" : rateMatch || similar ? "medium" : "low",
    reasons,
    explanation: `${memberName(members, draft.providerId)}的「${draft.title}」可参考 ${min}–${max} ${group.equivalentName}。`,
    sources: ["本地报价表", "账本历史"],
    generatedAt: new Date().toISOString(),
  };
}

export function attachValuationToRecords(
  records: LedgerRecord[],
  valuation: RecordValuation | undefined
): LedgerRecord[] {
  if (!valuation) return records;
  return records.map((r) => (isForest(r) ? { ...r, valuation } : r));
}
