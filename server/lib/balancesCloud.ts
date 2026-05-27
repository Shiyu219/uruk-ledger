/** 服务端账本摘要（与前端 balances 逻辑对齐） */

export function calculateBalances(
  records: { recordType: string; status: string; deletedAt?: string; providerId: string; receiverScope: string; amount?: number }[],
  members: { id: string }[]
): {
  forestBalances: Record<string, number>;
  pairwiseForestDebt: { debtorId: string; creditorId: string; amount: number } | null;
} {
  const forestBalances: Record<string, number> = {};
  members.forEach((m) => (forestBalances[m.id] = 0));

  const approved = records.filter((r) => r.status === "approved" && !r.deletedAt);
  for (const r of approved) {
    const t = r.recordType === "barley" ? "forest" : r.recordType;
    if (t !== "forest") continue;
    forestBalances[r.providerId] = (forestBalances[r.providerId] ?? 0) + (r.amount || 0);
  }

  let pairwiseForestDebt = null;
  if (members.length >= 2) {
    const [m1, m2] = members;
    const m1To2 = approved
      .filter((r) => (r.recordType === "forest" || r.recordType === "barley") && r.providerId === m1.id)
      .reduce((s, r) => {
        const scope = r.receiverScope;
        if (scope === m2.id) return s + (r.amount || 0);
        if (scope === "both") return s + (r.amount || 0) / 2;
        return s;
      }, 0);
    const m2To1 = approved
      .filter((r) => (r.recordType === "forest" || r.recordType === "barley") && r.providerId === m2.id)
      .reduce((s, r) => {
        const scope = r.receiverScope;
        if (scope === m1.id) return s + (r.amount || 0);
        if (scope === "both") return s + (r.amount || 0) / 2;
        return s;
      }, 0);
    if (m1To2 > m2To1) {
      pairwiseForestDebt = { debtorId: m2.id, creditorId: m1.id, amount: m1To2 - m2To1 };
    } else if (m2To1 > m1To2) {
      pairwiseForestDebt = { debtorId: m1.id, creditorId: m2.id, amount: m2To1 - m1To2 };
    }
  }

  return { forestBalances, pairwiseForestDebt };
}

export function formatBalanceSummary(
  balances: ReturnType<typeof calculateBalances>,
  members: { id: string; name: string }[],
  forestCoinName: string,
  bookType: "single" | "dual"
): string {
  if (bookType === "single") {
    const self = members[0];
    const f = balances.forestBalances[self?.id ?? ""] ?? 0;
    return `${forestCoinName} ${f}`;
  }
  const debt = balances.pairwiseForestDebt;
  if (!debt) return "已结清";
  const debtor = members.find((m) => m.id === debt.debtorId)?.name ?? "?";
  const creditor = members.find((m) => m.id === debt.creditorId)?.name ?? "?";
  return `${debtor} 欠 ${creditor} ${debt.amount} ${forestCoinName}`;
}
