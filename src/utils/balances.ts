/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LedgerRecord, Member, BalancesResult, PairwiseDebt } from "../types";

function cnyContributionForScope(
  amount: number,
  scope: "baoluo" | "maguiren" | "both",
  targetMemberId: string
): number {
  if (scope === targetMemberId) return amount;
  if (scope === "both") return amount / 2;
  return 0;
}

export function calculateBalances(
  records: LedgerRecord[],
  members: Member[]
): BalancesResult {
  const barleyBalances: Record<string, number> = {};
  const cnyBalances: Record<string, number> = {};

  members.forEach((m) => {
    barleyBalances[m.id] = 0;
    cnyBalances[m.id] = 0;
  });

  const approvedRecords = records.filter((r) => r.status === "approved" && !r.deletedAt);

  let barleyBothCount = 0;
  let barleyBothSum = 0;
  let cnyBothCount = 0;
  let cnyBothSum = 0;

  approvedRecords.forEach((r) => {
    const providerId = r.providerId;
    const amount = r.amount || 0;
    const scope = r.receiverScope || (r.receiverId as "baoluo" | "maguiren" | "both");

    if (scope === "both") {
      if (r.recordType === "barley") {
        barleyBothCount++;
        barleyBothSum += amount;
      } else if (r.recordType === "cny") {
        cnyBothCount++;
        cnyBothSum += amount;
      }
    }

    if (r.recordType === "barley") {
      if (barleyBalances[providerId] !== undefined) {
        barleyBalances[providerId] += amount;
      } else {
        barleyBalances[providerId] = amount;
      }
    } else if (r.recordType === "cny") {
      if (cnyBalances[providerId] !== undefined) {
        cnyBalances[providerId] += amount;
      } else {
        cnyBalances[providerId] = amount;
      }
    }
  });

  let pairwiseBarleyDebt: PairwiseDebt | null = null;
  let pairwiseCnyDebt: PairwiseDebt | null = null;

  if (members.length >= 2) {
    const m1 = members[0];
    const m2 = members[1];

    const m1ToM2Barley = approvedRecords
      .filter((r) => r.recordType === "barley" && r.providerId === m1.id)
      .reduce((sum, r) => {
        const scope = r.receiverScope || (r.receiverId as "baoluo" | "maguiren" | "both");
        if (scope === m2.id) {
          return sum + (r.amount || 0);
        } else if (scope === "both") {
          return sum + (r.amount || 0) / 2;
        }
        return sum;
      }, 0);

    const m2ToM1Barley = approvedRecords
      .filter((r) => r.recordType === "barley" && r.providerId === m2.id)
      .reduce((sum, r) => {
        const scope = r.receiverScope || (r.receiverId as "baoluo" | "maguiren" | "both");
        if (scope === m1.id) {
          return sum + (r.amount || 0);
        } else if (scope === "both") {
          return sum + (r.amount || 0) / 2;
        }
        return sum;
      }, 0);

    if (m1ToM2Barley > m2ToM1Barley) {
      pairwiseBarleyDebt = {
        debtorId: m2.id,
        creditorId: m1.id,
        amount: m1ToM2Barley - m2ToM1Barley,
      };
    } else if (m2ToM1Barley > m1ToM2Barley) {
      pairwiseBarleyDebt = {
        debtorId: m1.id,
        creditorId: m2.id,
        amount: m2ToM1Barley - m1ToM2Barley,
      };
    }

    const m1ToM2Cny = approvedRecords
      .filter((r) => r.recordType === "cny" && r.providerId === m1.id)
      .reduce((sum, r) => {
        const scope = r.receiverScope || (r.receiverId as "baoluo" | "maguiren" | "both");
        return sum + cnyContributionForScope(r.amount || 0, scope, m2.id);
      }, 0);

    const m2ToM1Cny = approvedRecords
      .filter((r) => r.recordType === "cny" && r.providerId === m2.id)
      .reduce((sum, r) => {
        const scope = r.receiverScope || (r.receiverId as "baoluo" | "maguiren" | "both");
        return sum + cnyContributionForScope(r.amount || 0, scope, m1.id);
      }, 0);

    if (m1ToM2Cny > m2ToM1Cny) {
      pairwiseCnyDebt = {
        debtorId: m2.id,
        creditorId: m1.id,
        amount: m1ToM2Cny - m2ToM1Cny,
      };
    } else if (m2ToM1Cny > m1ToM2Cny) {
      pairwiseCnyDebt = {
        debtorId: m1.id,
        creditorId: m2.id,
        amount: m2ToM1Cny - m1ToM2Cny,
      };
    }
  }

  const pricelessRecords = records.filter((r) => r.recordType === "priceless" && !r.deletedAt);
  const totalPricelessCount = pricelessRecords.length;
  const witnessedCount = pricelessRecords.filter(
    (r) => r.status === "seen" || r.status === "pending_seen"
  ).length;

  const sortedPriceless = [...pricelessRecords].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const latestPricelessRecord = sortedPriceless[0] || null;

  return {
    barleyBalances,
    cnyBalances,
    pairwiseBarleyDebt,
    pairwiseCnyDebt,
    pricelessStats: {
      totalPricelessCount,
      witnessedCount,
      latestPricelessRecord,
    },
    bothStats: {
      barleyCount: barleyBothCount,
      barleySum: barleyBothSum,
      cnyCount: cnyBothCount,
      cnySum: cnyBothSum,
    },
  };
}
