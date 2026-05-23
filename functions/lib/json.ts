/**
 * Safe JSON extraction from LLM text responses
 */

export function stripMarkdownJsonFence(text: string): string {
  let cleaned = text.trim();
  cleaned = cleaned.replace(/^```json\s*/i, "").replace(/^```\s*/i, "");
  cleaned = cleaned.replace(/\s*```\s*$/i, "");
  return cleaned.trim();
}

export function extractAndParseJson<T>(text: string): T | null {
  const cleaned = stripMarkdownJsonFence(text);

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // continue
  }

  const objectMatch = cleaned.match(/\{[\s\S]*\}/);
  if (objectMatch) {
    try {
      return JSON.parse(objectMatch[0]) as T;
    } catch {
      // continue
    }
  }

  const arrayMatch = cleaned.match(/\[[\s\S]*\]/);
  if (arrayMatch) {
    try {
      return JSON.parse(arrayMatch[0]) as T;
    } catch {
      // continue
    }
  }

  return null;
}

export function validateLedgerParsePayload(
  data: unknown
): data is { records: Record<string, unknown>[] } {
  if (!data || typeof data !== "object") return false;
  const records = (data as { records?: unknown }).records;
  return Array.isArray(records);
}

export interface DailyReportPayload {
  title: string;
  summary: string;
  warmMoment: string;
  motto: string;
  sections: {
    barleyFlow: string;
    cnyFlow: string;
    pricelessMoments: string;
  };
}

export interface EstimatePayload {
  suggestedAmount: number;
  minAmount: number;
  maxAmount: number;
  confidence: "low" | "medium" | "high";
  reasons: string[];
  explanation: string;
  sources?: string[];
}

export function validateEstimatePayload(data: unknown): data is EstimatePayload {
  if (!data || typeof data !== "object") return false;
  const d = data as Record<string, unknown>;
  if (typeof d.suggestedAmount !== "number" || !Number.isFinite(d.suggestedAmount)) return false;
  if (typeof d.minAmount !== "number" || !Number.isFinite(d.minAmount)) return false;
  if (typeof d.maxAmount !== "number" || !Number.isFinite(d.maxAmount)) return false;
  if (d.confidence !== "low" && d.confidence !== "medium" && d.confidence !== "high") return false;
  if (!Array.isArray(d.reasons) || !d.reasons.every((r) => typeof r === "string")) return false;
  if (typeof d.explanation !== "string") return false;
  return true;
}

export function truncateCn(text: string, max = 60): string {
  const t = text.trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max - 1)}…`;
}

export function truncateDailyReportSections(
  payload: DailyReportPayload
): DailyReportPayload {
  return {
    ...payload,
    sections: {
      barleyFlow: truncateCn(payload.sections.barleyFlow),
      cnyFlow: truncateCn(payload.sections.cnyFlow),
      pricelessMoments: truncateCn(payload.sections.pricelessMoments),
    },
  };
}

export function validateDailyReportPayload(data: unknown): data is DailyReportPayload {
  if (!data || typeof data !== "object") return false;
  const d = data as Record<string, unknown>;
  if (typeof d.title !== "string") return false;
  if (typeof d.summary !== "string") return false;
  if (typeof d.warmMoment !== "string") return false;
  if (typeof d.motto !== "string") return false;
  if (!d.sections || typeof d.sections !== "object") return false;
  const s = d.sections as Record<string, unknown>;
  if (typeof s.barleyFlow !== "string") return false;
  if (typeof s.cnyFlow !== "string") return false;
  if (typeof s.pricelessMoments !== "string") return false;
  return true;
}
