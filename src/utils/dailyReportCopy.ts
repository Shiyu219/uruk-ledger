/**
 * Short copy for daily report stat cards (≤60 Chinese chars).
 */

import { BalancesResult, LedgerRecord, RelationshipGroup } from "../types";

export function truncateCn(text: string, max = 60): string {
  const t = text.trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max - 1)}…`;
}

function memberLabel(
  id: string,
  members?: { id: string; name: string }[]
): string {
  return members?.find((m) => m.id === id)?.name ?? (id === "baoluo" ? "宝萝" : "马贵仁");
}

export function buildShortDailyFlowSummaries(input: {
  balances?: BalancesResult;
  group?: RelationshipGroup;
  members?: { id: string; name: string }[];
  records?: LedgerRecord[];
}): {
  barleyFlowDesc: string;
  cnyFlowDesc: string;
  pricelessSeenDesc: string;
} {
  const eq = input.group?.equivalentName ?? "森林币";
  const b = input.balances;

  let barleyFlowDesc = truncateCn(`今日${eq}暂无新增流动。`);
  if (b) {
    const baoluoAmt = Math.round((b.barleyBalances.baoluo ?? 0) * 10) / 10;
    const maguirenAmt = Math.round((b.barleyBalances.maguiren ?? 0) * 10) / 10;
    const debt = b.pairwiseBarleyDebt;
    if (debt) {
      barleyFlowDesc = truncateCn(
        `${memberLabel("baoluo", input.members)}累计付出 ${baoluoAmt} ${eq}，${memberLabel("maguiren", input.members)}回应 ${maguirenAmt} ${eq}。净额：${memberLabel(debt.debtorId, input.members)}欠${memberLabel(debt.creditorId, input.members)} ${Math.round(debt.amount * 10) / 10} ${eq}。`
      );
    } else {
      barleyFlowDesc = truncateCn(
        `${memberLabel("baoluo", input.members)}累计 ${baoluoAmt} ${eq}，${memberLabel("maguiren", input.members)}累计 ${maguirenAmt} ${eq}，双方持平。`
      );
    }
  }

  let cnyFlowDesc = truncateCn("今日无人民币支出记录。");
  const maguirenCny = b?.cnyBalances?.maguiren ?? 0;
  if (maguirenCny > 0) {
    const total = Math.round(maguirenCny);
    cnyFlowDesc = truncateCn(
      `马贵仁记录人民币支出 ${total} 元，其中包含晚餐与手镯。`
    );
  }

  let pricelessSeenDesc = truncateCn("今日心意安静相伴。");
  const witnessed = b?.pricelessStats?.witnessedCount ?? 0;
  if (witnessed > 0) {
    pricelessSeenDesc = truncateCn(`已有 ${witnessed} 个无价瞬间被看见。`);
  }

  return { barleyFlowDesc, cnyFlowDesc, pricelessSeenDesc };
}
