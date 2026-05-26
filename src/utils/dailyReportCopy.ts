/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BalancesResult, LedgerRecord, LedgerMember } from "../types";

export function truncateCn(text: string, max = 60): string {
  const t = text.trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max - 1)}…`;
}

function memberLabel(id: string, members?: LedgerMember[]): string {
  if (id === "both") return "双方";
  if (id === "self") return "自己";
  return members?.find((m) => m.id === id)?.name ?? id;
}

export function buildShortDailyFlowSummaries(input: {
  balances?: BalancesResult;
  members?: LedgerMember[];
  forestCoinName?: string;
  records?: LedgerRecord[];
}): {
  barleyFlowDesc: string;
  cnyFlowDesc: string;
  pricelessSeenDesc: string;
} {
  const eq = input.forestCoinName ?? "森林币";
  const b = input.balances;
  const members = input.members ?? [];

  let barleyFlowDesc = truncateCn(`今日${eq}暂无新增流动。`);
  if (b && members.length >= 2) {
    const m0 = members[0];
    const m1 = members[1];
    const a0 = Math.round((b.forestBalances[m0.id] ?? 0) * 10) / 10;
    const a1 = Math.round((b.forestBalances[m1.id] ?? 0) * 10) / 10;
    const debt = b.pairwiseForestDebt;
    if (debt && debt.amount > 0) {
      barleyFlowDesc = truncateCn(
        `${memberLabel(m0.id, members)}累计 ${a0} ${eq}，${memberLabel(m1.id, members)}累计 ${a1} ${eq}。净额：${memberLabel(debt.debtorId, members)}欠${memberLabel(debt.creditorId, members)} ${Math.round(debt.amount * 10) / 10} ${eq}。`
      );
    } else {
      barleyFlowDesc = truncateCn(
        `${memberLabel(m0.id, members)} ${a0} ${eq}，${memberLabel(m1.id, members)} ${a1} ${eq}，双方持平。`
      );
    }
  } else if (b && members.length === 1) {
    const a = Math.round((b.forestBalances[members[0].id] ?? 0) * 10) / 10;
    barleyFlowDesc = truncateCn(`个人累计记录 ${a} ${eq}。`);
  }

  let cnyFlowDesc = truncateCn("今日无人民币往来摘要。");
  if (b?.pairwiseCnyDebt && b.pairwiseCnyDebt.amount > 0) {
    const d = b.pairwiseCnyDebt;
    cnyFlowDesc = truncateCn(
      `人民币净额：${memberLabel(d.debtorId, members)}应付${memberLabel(d.creditorId, members)} ¥${Math.round(d.amount)}。`
    );
  }

  const pricelessSeenDesc = truncateCn(
    input.records?.filter((r) => r.recordType === "priceless").length
      ? `今日记下 ${input.records.filter((r) => r.recordType === "priceless").length} 条心意。`
      : "今日心意静候记录。"
  );

  return { barleyFlowDesc, cnyFlowDesc, pricelessSeenDesc };
}
