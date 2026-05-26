/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LedgerRecord, LedgerMember, BalancesResult, PairwiseDebt, normalizeRecordType } from "../types";

function isForestRecord(r: LedgerRecord): boolean {
  return normalizeRecordType(r.recordType as string) === "forest";
}

function cnyContributionForScope(amount: number, scope: string, targetMemberId: string): number {
  if (scope === targetMemberId || scope === "self") return amount;
  if (scope === "both") return amount / 2;
  return 0;
}

export function calculateBalances(records: LedgerRecord[], members: LedgerMember[]): BalancesResult {
  const forestBalances: Record<string, number> = {};
  const cnyBalances: Record<string, number> = {};

  members.forEach((m) => {
    forestBalances[m.id] = 0;
    cnyBalances[m.id] = 0;
  });

  const approvedRecords = records.filter((r) => r.status === "approved" && !r.deletedAt);

  let forestBothCount = 0;
  let forestBothSum = 0;
  let cnyBothCount = 0;
  let cnyBothSum = 0;

  approvedRecords.forEach((r) => {
    const providerId = r.providerId;
    const amount = r.amount || 0;
    const scope = r.receiverScope;

    if (scope === "both") {
      if (isForestRecord(r)) {
        forestBothCount++;
        forestBothSum += amount;
      } else if (r.recordType === "cny") {
        cnyBothCount++;
        cnyBothSum += amount;
      }
    }

    if (isForestRecord(r)) {
      forestBalances[providerId] = (forestBalances[providerId] ?? 0) + amount;
    } else if (r.recordType === "cny") {
      cnyBalances[providerId] = (cnyBalances[providerId] ?? 0) + amount;
    }
  });

  let pairwiseForestDebt: PairwiseDebt | null = null;
  let pairwiseCnyDebt: PairwiseDebt | null = null;

  if (members.length >= 2) {
    const m1 = members[0];
    const m2 = members[1];

    const m1ToM2Forest = approvedRecords
      .filter((r) => isForestRecord(r) && r.providerId === m1.id)
      .reduce((sum, r) => {
        const scope = r.receiverScope;
        if (scope === m2.id) return sum + (r.amount || 0);
        if (scope === "both") return sum + (r.amount || 0) / 2;
        return sum;
      }, 0);

    const m2ToM1Forest = approvedRecords
      .filter((r) => isForestRecord(r) && r.providerId === m2.id)
      .reduce((sum, r) => {
        const scope = r.receiverScope;
        if (scope === m1.id) return sum + (r.amount || 0);
        if (scope === "both") return sum + (r.amount || 0) / 2;
        return sum;
      }, 0);

    if (m1ToM2Forest > m2ToM1Forest) {
      pairwiseForestDebt = { debtorId: m2.id, creditorId: m1.id, amount: m1ToM2Forest - m2ToM1Forest };
    } else if (m2ToM1Forest > m1ToM2Forest) {
      pairwiseForestDebt = { debtorId: m1.id, creditorId: m2.id, amount: m2ToM1Forest - m1ToM2Forest };
    }

    const m1ToM2Cny = approvedRecords
      .filter((r) => r.recordType === "cny" && r.providerId === m1.id)
      .reduce((sum, r) => sum + cnyContributionForScope(r.amount || 0, r.receiverScope, m2.id), 0);

    const m2ToM1Cny = approvedRecords
      .filter((r) => r.recordType === "cny" && r.providerId === m2.id)
      .reduce((sum, r) => sum + cnyContributionForScope(r.amount || 0, r.receiverScope, m1.id), 0);

    if (m1ToM2Cny > m2ToM1Cny) {
      pairwiseCnyDebt = { debtorId: m2.id, creditorId: m1.id, amount: m1ToM2Cny - m2ToM1Cny };
    } else if (m2ToM1Cny > m1ToM2Cny) {
      pairwiseCnyDebt = { debtorId: m1.id, creditorId: m2.id, amount: m2ToM1Cny - m1ToM2Cny };
    }
  }

  const pricelessRecords = records.filter((r) => r.recordType === "priceless" && !r.deletedAt);
  const witnessedCount = pricelessRecords.filter(
    (r) => r.status === "seen" || r.status === "pending_seen"
  ).length;
  const sortedPriceless = [...pricelessRecords].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return {
    forestBalances,
    cnyBalances,
    pairwiseForestDebt,
    pairwiseCnyDebt,
    pricelessStats: {
      totalPricelessCount: pricelessRecords.length,
      witnessedCount,
      latestPricelessRecord: sortedPriceless[0] || null,
    },
    bothStats: {
      forestCount: forestBothCount,
      forestSum: forestBothSum,
      cnyCount: cnyBothCount,
      cnySum: cnyBothSum,
    },
    barleyBalances: forestBalances,
    pairwiseBarleyDebt: pairwiseForestDebt,
  };
}

export function formatBalanceSummary(
  balances: BalancesResult,
  members: LedgerMember[],
  forestCoinName: string,
  bookType: "single" | "dual"
): string {
  if (bookType === "single") {
    const self = members[0];
    const f = balances.forestBalances[self?.id ?? ""] ?? 0;
    const c = balances.cnyBalances[self?.id ?? ""] ?? 0;
    return `${forestCoinName} ${f} · ¥${c}`;
  }
  const debt = balances.pairwiseForestDebt;
  if (!debt) return "已结清";
  const debtor = members.find((m) => m.id === debt.debtorId)?.name ?? "?";
  const creditor = members.find((m) => m.id === debt.creditorId)?.name ?? "?";
  return `${debtor} 欠 ${creditor} ${debt.amount} ${forestCoinName}`;
}
