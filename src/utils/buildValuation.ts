/**
 * Build AI valuation suggestion from rates, history, and heuristics.
 */

import type { LedgerRecord, RecordValuation, ServiceRate, ValuationConfidence } from "../types";

export interface BuildValuationInput {
  title: string;
  description: string;
  providerId: string;
  category?: string;
  amount?: number;
  equivalentName: string;
  serviceRates?: ServiceRate[];
  approvedRecords?: LedgerRecord[];
  userStatedTotal?: number;
}

function matchServiceRate(
  title: string,
  description: string,
  providerId: string,
  rates: ServiceRate[]
): ServiceRate | null {
  const hay = `${title} ${description}`;
  const ownerRates = rates.filter((r) => r.ownerId === providerId);
  for (const rate of ownerRates) {
    if (hay.includes(rate.title) || rate.title.includes(title)) return rate;
    const keywords = rate.title.split(/[、，,\s]+/).filter((k) => k.length >= 2);
    if (keywords.some((k) => hay.includes(k))) return rate;
  }
  return null;
}

function matchHistory(
  title: string,
  description: string,
  records: LedgerRecord[]
): LedgerRecord | null {
  const hay = `${title} ${description}`;
  const barley = records.filter(
    (r) => r.recordType === "barley" && r.status === "approved" && !r.deletedAt
  );
  for (const r of barley) {
    if (hay.includes(r.title) || r.title.includes(title)) return r;
    if (/(纪要|会议)/.test(hay) && /(纪要|会议)/.test(r.title)) return r;
    if (/(饭|做饭)/.test(hay) && /(饭|做饭)/.test(r.title)) return r;
  }
  const avg =
    barley.length > 0
      ? barley.reduce((s, r) => s + (r.amount || 0), 0) / barley.length
      : null;
  if (avg !== null && barley.length >= 2) {
    return { ...barley[0], amount: Math.round(avg * 10) / 10 } as LedgerRecord;
  }
  return barley[0] ?? null;
}

function heuristicRange(title: string, description: string): {
  suggested: number;
  min: number;
  max: number;
} {
  const hay = `${title} ${description}`;
  if (/(会议纪要|论文|报告|作业|文件)/.test(hay)) {
    return { suggested: 4, min: 3, max: 6 };
  }
  if (/(做饭|晚饭|买菜|烹饪)/.test(hay)) {
    return { suggested: 2, min: 2, max: 4 };
  }
  if (/(打扫|收拾|家务|擦)/.test(hay)) {
    return { suggested: 3, min: 2, max: 5 };
  }
  if (/(道馆|学习陪伴|接机|陪伴)/.test(hay)) {
    return { suggested: 3, min: 2, max: 6 };
  }
  return { suggested: 3, min: 2, max: 4 };
}

function ownerName(ownerId: string): string {
  if (ownerId === "baoluo") return "宝萝";
  if (ownerId === "maguiren") return "马贵仁";
  return ownerId;
}

export function buildValuation(input: BuildValuationInput): RecordValuation {
  const rates = input.serviceRates ?? [];
  const approved = (input.approvedRecords ?? []).slice(0, 20);
  const reasons: string[] = [];
  const sources: string[] = [];
  let confidence: ValuationConfidence = "medium";
  let suggested: number;
  let min: number;
  let max: number;

  const rate = matchServiceRate(input.title, input.description, input.providerId, rates);
  const hist = matchHistory(input.title, input.description, approved);
  const heuristic = heuristicRange(input.title, input.description);

  if (rate) {
    suggested = rate.amount;
    min = Math.max(1, Math.floor(rate.amount * 0.75));
    max = Math.ceil(rate.amount * 1.35);
    reasons.push(`参考了${ownerName(rate.ownerId)}的个人报价「${rate.title}」`);
    sources.push(`参考${ownerName(rate.ownerId)}的个人报价`);
    confidence = "high";
  } else if (hist?.amount !== undefined) {
    suggested = hist.amount;
    min = Math.max(1, Math.floor(hist.amount * 0.8));
    max = Math.ceil(hist.amount * 1.25);
    reasons.push("参考了双方历史已认同的类似记录");
    sources.push("参考双方历史已认同记录");
    confidence = "high";
  } else {
    suggested = heuristic.suggested;
    min = heuristic.min;
    max = heuristic.max;
    reasons.push("参考账本内同类服务的常见数值");
    reasons.push("这类付出通常需要持续注意力和时间投入");
    sources.push("Mock：账本历史与常识估值");
    sources.push("AI 常识估值，未联网");
    confidence = "low";
  }

  if (input.amount !== undefined && input.amount > 0) {
    suggested = input.amount;
    min = Math.max(1, Math.floor(input.amount * 0.85));
    max = Math.ceil(input.amount * 1.15);
    reasons.unshift("已参考你填写的数量作为公平参考");
    sources.unshift("明确用户输入");
    confidence = "medium";
  }

  if (input.userStatedTotal !== undefined && input.userStatedTotal > 0) {
    reasons.push(
      `你提到的总额 ${input.userStatedTotal} 个${input.equivalentName}可作为双方讨论的参考`
    );
    sources.push("明确用户输入的总额意图");
  }

  const explanation =
    `可以先记 ${suggested} 个${input.equivalentName}，并把 ${min} 到 ${max} 个${input.equivalentName}作为可讨论的公平参考区间。最终仍需对方认同。`;

  return {
    suggestedAmount: suggested,
    minAmount: min,
    maxAmount: max,
    confidence,
    reasons,
    explanation,
    sources,
    generatedAt: new Date().toISOString(),
    externalReferences: [],
  };
}

export function attachValuationsToBarleyDrafts<
  T extends {
    recordType: string;
    title: string;
    description: string;
    providerId: string;
    category?: string;
    amount?: number;
    valuation?: RecordValuation;
  }
>(
  records: T[],
  opts: {
    equivalentName: string;
    serviceRates?: ServiceRate[];
    approvedRecords?: LedgerRecord[];
    userStatedTotal?: number;
  }
): T[] {
  return records.map((r) => {
    if (r.recordType !== "barley") return r;
    if (r.valuation) {
      return {
        ...r,
        amount: r.amount ?? r.valuation.suggestedAmount,
      };
    }
    const valuation = buildValuation({
      title: r.title,
      description: r.description,
      providerId: r.providerId,
      category: r.category,
      amount: r.amount,
      equivalentName: opts.equivalentName,
      serviceRates: opts.serviceRates,
      approvedRecords: opts.approvedRecords,
      userStatedTotal: opts.userStatedTotal,
    });
    return {
      ...r,
      amount: r.amount ?? valuation.suggestedAmount,
      valuation,
    };
  });
}

export function extractUserStatedBarleyTotal(
  text: string,
  equivalentName: string
): number | undefined {
  const re = new RegExp(
    `(?:想记|记)\\s*(\\d+(?:\\.\\d+)?)\\s*(?:个)?(?:${equivalentName}|森林币)`
  );
  const m = text.match(re);
  return m ? parseFloat(m[1]) : undefined;
}
