/**
 * Server-side valuation builder (mirrors src/utils/buildValuation.ts)
 */

export interface ValuationShape {
  suggestedAmount: number;
  minAmount: number;
  maxAmount: number;
  confidence: "low" | "medium" | "high";
  reasons: string[];
  explanation: string;
  sources: string[];
  generatedAt: string;
  externalReferences?: { title: string; url?: string; note: string }[];
}

interface ServiceRateRow {
  ownerId: string;
  title: string;
  amount: number;
}

interface HistoryRow {
  title?: string;
  amount?: number;
  recordType?: string;
}

function matchRate(title: string, desc: string, providerId: string, rates: ServiceRateRow[]) {
  const hay = `${title} ${desc}`;
  for (const r of rates.filter((x) => x.ownerId === providerId)) {
    if (hay.includes(r.title)) return r;
  }
  return null;
}

function heuristic(title: string, desc: string) {
  const hay = `${title} ${desc}`;
  if (/(会议纪要|论文|报告)/.test(hay)) return { s: 4, min: 3, max: 6 };
  if (/(做饭|晚饭|买菜)/.test(hay)) return { s: 2, min: 2, max: 4 };
  if (/(打扫|收拾)/.test(hay)) return { s: 3, min: 2, max: 5 };
  if (/(道馆|学习陪伴|接机|陪伴)/.test(hay)) return { s: 3, min: 2, max: 6 };
  return { s: 3, min: 2, max: 4 };
}

export function buildValuation(input: {
  title: string;
  description: string;
  providerId: string;
  amount?: number;
  equivalentName: string;
  serviceRates?: ServiceRateRow[];
  approvedRecords?: HistoryRow[];
}): ValuationShape {
  const rate = matchRate(
    input.title,
    input.description,
    input.providerId,
    input.serviceRates ?? []
  );
  const h = heuristic(input.title, input.description);
  let suggested = rate?.amount ?? input.amount ?? h.s;
  let min = rate ? Math.max(1, Math.floor(rate.amount * 0.75)) : h.min;
  let max = rate ? Math.ceil(rate.amount * 1.35) : h.max;
  const sources: string[] = rate
    ? ["参考个人报价"]
    : ["Mock：账本历史与常识估值", "AI 常识估值，未联网"];
  const reasons = rate
    ? ["参考了个人服务报价"]
    : ["参考账本内同类服务的常见数值", "这类付出通常需要持续注意力和时间投入"];

  if (input.amount !== undefined && input.amount > 0) {
    suggested = input.amount;
    min = Math.max(1, Math.floor(input.amount * 0.85));
    max = Math.ceil(input.amount * 1.15);
    reasons.unshift("已参考填写数量");
    sources.unshift("明确用户输入");
  }

  return {
    suggestedAmount: suggested,
    minAmount: min,
    maxAmount: max,
    confidence: rate ? "high" : "medium",
    reasons,
    explanation: `可以先记 ${suggested} 个${input.equivalentName}，并把 ${min} 到 ${max} 个${input.equivalentName}作为可讨论的公平参考区间。`,
    sources,
    generatedAt: new Date().toISOString(),
    externalReferences: [],
  };
}
