/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  LedgerRecord,
  RecordType,
  RelationshipGroup,
  Member,
  BalancesResult,
  EstimateResult,
  RecordValuation,
  ServiceRate,
} from "../types";
import { buildValuation } from "../utils/buildValuation";
import {
  buildShortDailyFlowSummaries,
  truncateCn,
} from "../utils/dailyReportCopy";

import { getAuthToken } from "./client";

async function apiPost<T>(path: string, body: unknown): Promise<T | null> {
  try {
    const token = getAuthToken();
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(path, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return data as T;
    return data as T;
  } catch {
    return null;
  }
}

function scopeToReceiverId(scope: string, fallback: string): string {
  if (scope === "both" || scope === "self") return scope;
  return scope || fallback;
}

// Dynamic SVG-based Ancient Egyptian Avatars matching the design system
const EGYPTIAN_SVGS = [
  // 1. Bastet (Royal Cat) - Lotus Teal & Gold
  `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <circle cx="50" cy="50" r="48" fill="#FFF8F4" stroke="#E7D2B0" stroke-width="2"/>
    <path d="M50 15 L35 45 L65 45 Z" fill="#695D47" />
    <path d="M35 30 L25 50 L35 50 Z" fill="#006A64" />
    <path d="M65 30 L75 50 L65 50 Z" fill="#006A64" />
    <circle cx="50" cy="55" r="20" fill="#231A0F" />
    <polygon points="50,45 38,62 62,62" fill="#006A64" />
    <polygon points="50,50 42,60 58,60" fill="#936F00" />
    <circle cx="45" cy="52" r="2" fill="#FFF8F4" />
    <circle cx="55" cy="52" r="2" fill="#FFF8F4" />
    <!-- Golden collar -->
    <path d="M35 75 Q50 90 65 75 Q50 82 35 75" fill="#936F00" />
    <circle cx="50" cy="81" r="3" fill="#006A64" />
    <!-- Lotus drawing -->
    <path d="M50 68 L48 74 L52 74 Z" fill="#006A64" />
  </svg>`,

  // 2. Horus (Royal Falcon) - Sky Blue & Teal & Terracotta
  `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <circle cx="50" cy="50" r="48" fill="#FFF8F4" stroke="#E7D2B0" stroke-width="2"/>
    <path d="M25 45 Q50 25 75 45 Q70 65 50 85 Q30 65 25 45" fill="#006A64" opacity="0.15"/>
    <path d="M35 40 Q50 20 65 40 L50 65 Z" fill="#006A64" />
    <path d="M50 48 L35 52 L50 68 L65 52 Z" fill="#936F00" />
    <!-- Bird eye -->
    <circle cx="43" cy="38" r="3" fill="#231A0F" />
    <circle cx="57" cy="38" r="3" fill="#231A0F" />
    <path d="M40 33 L60 33" stroke="#936F00" stroke-width="2" />
    <!-- Golden beak -->
    <path d="M48 42 L52 42 L50 54 Z" fill="#936F00" />
  </svg>`,

  // 3. Sacred Scarab beetle - Gold & Lotus Teal
  `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <circle cx="50" cy="50" r="48" fill="#FFF8F4" stroke="#E7D2B0" stroke-width="2"/>
    <circle cx="50" cy="32" r="10" fill="#936F00" /> <!-- Sun disk -->
    <path d="M35 55 C35 42 65 42 65 55 C65 75 35 75 35 55 Z" fill="#006A64" />
    <line x1="50" y1="45" x2="50" y2="72" stroke="#936F00" stroke-width="2" />
    <path d="M32 50 Q20 50 35 42" stroke="#695D47" stroke-width="2" fill="none" />
    <path d="M68 50 Q80 50 65 42" stroke="#695D47" stroke-width="2" fill="none" />
    <path d="M30 62 Q18 65 35 58" stroke="#695D47" stroke-width="2" fill="none" />
    <path d="M70 62 Q82 65 65 58" stroke="#695D47" stroke-width="2" fill="none" />
  </svg>`,

  // 4. Anubis / Jackal - Ink Brown / Gold
  `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <circle cx="50" cy="50" r="48" fill="#FFF8F4" stroke="#E7D2B0" stroke-width="2"/>
    <path d="M40 12 L30 40 L45 40 Z" fill="#231A0F" />
    <path d="M60 12 L70 40 L55 40 Z" fill="#231A0F" />
    <ellipse cx="50" cy="58" rx="18" ry="22" fill="#231A0F" />
    <!-- Muzzle -->
    <path d="M44 58 L56 58 L50 82 Z" fill="#231A0F" />
    <circle cx="50" cy="80" r="2.5" fill="#936F00" />
    <!-- Eyes -->
    <polygon points="40,50 48,52 44,55" fill="#936F00" />
    <polygon points="60,50 52,52 56,55" fill="#936F00" />
    <!-- Gold necklace -->
    <path d="M34 76 Q50 92 66 76" stroke="#936F00" stroke-width="4" fill="none" />
  </svg>`,

  // 5. Stylized Rabbit with Lotus (Stitch mockup style)
  `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <circle cx="50" cy="50" r="48" fill="#FFF8F4" stroke="#E7D2B0" stroke-width="2"/>
    <!-- Ears -->
    <ellipse cx="44" cy="28" rx="6" ry="18" fill="#d5c4aa" transform="rotate(-15 44 28)" />
    <ellipse cx="45" cy="28" rx="3" ry="12" fill="#ffdad6" transform="rotate(-15 44 28)" />
    <ellipse cx="58" cy="25" rx="6" ry="20" fill="#d5c4aa" transform="rotate(20 58 25)" />
    <ellipse cx="58" cy="25" rx="3" ry="14" fill="#ffdad6" transform="rotate(20 58 25)" />
    <!-- Head and body -->
    <ellipse cx="52" cy="56" rx="20" ry="18" fill="#d5c4aa" />
    <!-- Eye -->
    <circle cx="44" cy="52" r="2.5" fill="#231A0F" />
    <!-- Nose -->
    <circle cx="32" cy="56" r="2" fill="#ffdad6" />
    <!-- Lotus details -->
    <circle cx="70" cy="74" r="6" fill="#006A64" />
    <path d="M70 65 C67 69 64 74 70 74 C76 74 73 69 70 65" fill="#ba1a1a" />
  </svg>`
];

/**
 * 1. Generate Egyptian Avatar
 * Mocks loading or parsing an image to generate an Egyptian-themed SVG avatar
 */
function localRandomEgyptianAvatar(): string {
  const randomIndex = Math.floor(Math.random() * EGYPTIAN_SVGS.length);
  const svgText = EGYPTIAN_SVGS[randomIndex];
  return `data:image/svg+xml;utf8,${encodeURIComponent(svgText)}`;
}

export async function generateEgyptianAvatar(_imageFile?: File | string): Promise<string> {
  const data = await apiPost<{ avatarUrl?: string }>("/api/avatar/generate", {});
  if (data?.avatarUrl) return data.avatarUrl;
  return localRandomEgyptianAvatar();
}

export function getPresetAvatar(index: number): string {
  const svgText = EGYPTIAN_SVGS[index % EGYPTIAN_SVGS.length];
  return `data:image/svg+xml;utf8,${encodeURIComponent(svgText)}`;
}

interface ParseDraft {
  title: string;
  recordType: RecordType;
  providerId: string;
  receiverId: string;
  receiverScope?: string;
  settlementMode?: "settle" | "gift";
  amount?: number;
  description: string;
  category?: string;
  date?: string;
  valuation?: RecordValuation;
  needsManualReview?: boolean;
}

export class AiQuotaExceeded extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AiQuotaExceeded";
  }
}

export interface ParseRecordsResult {
  drafts: ParseDraft[];
  aiUnavailable?: boolean;
  billingError?: string;
}

interface ParseContext {
  providerId: string;
  receiverId: string;
  currentUserId?: string;
  currentUserName?: string;
  otherMemberId?: string;
  otherMemberName?: string;
  date?: string;
  group?: RelationshipGroup;
  members?: Member[];
  serviceRates?: ServiceRate[];
  approvedRecords?: LedgerRecord[];
}

function parseValuationField(raw: unknown): RecordValuation | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const v = raw as Record<string, unknown>;
  if (typeof v.suggestedAmount !== "number") return undefined;
  return {
    suggestedAmount: v.suggestedAmount as number,
    minAmount: (v.minAmount as number) ?? v.suggestedAmount,
    maxAmount: (v.maxAmount as number) ?? v.suggestedAmount,
    confidence: (v.confidence as RecordValuation["confidence"]) ?? "medium",
    reasons: Array.isArray(v.reasons) ? (v.reasons as string[]) : [],
    explanation: String(v.explanation ?? ""),
    sources: Array.isArray(v.sources) ? (v.sources as string[]) : [],
    generatedAt: String(v.generatedAt ?? new Date().toISOString()),
    externalReferences: Array.isArray(v.externalReferences)
      ? (v.externalReferences as RecordValuation["externalReferences"])
      : [],
  };
}

function buildClientManualFallback(text: string, context: ParseContext): ParseDraft[] {
  const currentUserId = context.currentUserId ?? context.providerId;
  const otherMemberId = context.otherMemberId ?? context.receiverId;
  return [
    {
      title: "待整理记录",
      recordType: "forest",
      providerId: currentUserId,
      receiverId: otherMemberId,
      receiverScope: otherMemberId,
      description: text,
      category: "待整理",
      date: context.date ?? new Date().toISOString().split("T")[0],
      needsManualReview: true,
    },
  ];
}

function mapApiRecordsToDrafts(
  records: Array<Record<string, unknown>>,
  context: ParseContext
): ParseDraft[] {
  return records.map((r) => {
    const receiverScope = String(r.receiverScope ?? context.receiverId);
    const valuation = parseValuationField(r.valuation);
    const amount =
      typeof r.amount === "number"
        ? r.amount
        : valuation?.suggestedAmount;
    return {
      title: String(r.title ?? "未命名记录"),
      recordType: ((r.recordType as string) === "barley" ? "forest" : r.recordType) as RecordType || "forest",
      providerId: String(r.providerId ?? context.providerId),
      receiverId: scopeToReceiverId(receiverScope, context.receiverId),
      receiverScope: scopeToReceiverId(
        receiverScope,
        context.receiverId
      ) as ParseDraft["receiverScope"],
      amount,
      description: String(r.description ?? ""),
      category: r.category ? String(r.category) : undefined,
      date: r.date ? String(r.date) : undefined,
      valuation: valuation ?? undefined,
      needsManualReview: Boolean(r.needsManualReview),
      settlementMode:
        r.recordType === "cny"
          ? r.settlementMode === "gift" || r.category === "礼物"
            ? "gift"
            : "settle"
          : undefined,
    };
  });
}

/**
 * 2. Parse text with AI into multiple ledger record drafts (via backend)
 */
export async function parseRecordsWithAI(
  text: string,
  context: ParseContext
): Promise<ParseRecordsResult> {
  const payload = {
    text,
    context: {
      currentUserId: context.currentUserId ?? context.providerId,
      currentUserName: context.currentUserName,
      otherMemberId: context.otherMemberId ?? context.receiverId,
      otherMemberName: context.otherMemberName,
      date: context.date ?? new Date().toISOString().split("T")[0],
      group: context.group,
      members: context.members,
      approvedRecords: context.approvedRecords,
      serviceRates: context.serviceRates,
    },
  };

  const data = await apiPost<{
    records?: Array<Record<string, unknown>>;
    aiUnavailable?: boolean;
    billingError?: string;
  }>("/api/ledger/parse", payload);

  if (data?.billingError) {
    return {
      drafts: buildClientManualFallback(text, context),
      aiUnavailable: true,
      billingError: data.billingError,
    };
  }

  if (data?.records && Array.isArray(data.records) && data.records.length > 0) {
    return {
      drafts: mapApiRecordsToDrafts(data.records, context),
      aiUnavailable: Boolean(data.aiUnavailable),
    };
  }

  return {
    drafts: buildClientManualFallback(text, context),
    aiUnavailable: true,
  };
}

interface DailyReportInput {
  records: LedgerRecord[];
  members: { id: string; name: string }[];
  dateString: string;
  group?: RelationshipGroup;
  balances?: BalancesResult;
}

interface DailyReportResult {
  barleyFlowDesc: string;
  cnyFlowDesc: string;
  pricelessSeenDesc: string;
  warmestMoment: string;
  dailyQuote: string;
  dailyQuoteSource: string;
}

interface DailyApiResponse {
  title?: string;
  summary?: string;
  warmMoment?: string;
  motto?: string;
  sections?: {
    barleyFlow?: string;
    cnyFlow?: string;
    pricelessMoments?: string;
  };
}

function mockDailyReportResult(input: DailyReportInput): DailyReportResult {
  const pricelessSeen = input.records.filter(
    (r) =>
      r.recordType === "priceless" &&
      (r.status === "seen" || r.status === "pending_seen")
  );
  const flows = buildShortDailyFlowSummaries({
    balances: input.balances,
    members: input.members as Member[],
    forestCoinName: input.group?.equivalentName,
    records: input.records,
  });

  return {
    ...flows,
    warmestMoment:
      pricelessSeen[0]?.description ||
      "凌晨机场接机那刻，疲惫被具体地接住——比任何数字都更像被看见。",
    dailyQuote: "森林币记下的，是彼此愿意承认的那份时间与心力。",
    dailyQuoteSource: "乌鲁克的账本",
  };
}

function mapDailyApiToResult(data: DailyApiResponse): DailyReportResult {
  return {
    barleyFlowDesc: truncateCn(data.sections?.barleyFlow ?? "今日暂无流动摘要"),
    cnyFlowDesc: truncateCn(data.sections?.cnyFlow ?? "今日无人民币往来摘要"),
    pricelessSeenDesc: truncateCn(
      data.sections?.pricelessMoments ?? "今日心意被温柔记下"
    ),
    warmestMoment: data.warmMoment ?? "今日有一处温暖值得被记住。",
    dailyQuote: data.motto ?? "愿今日的付出都被看见。",
    dailyQuoteSource: data.title ?? "乌鲁克的账本",
  };
}

function applyShortFlowSummaries(
  result: DailyReportResult,
  input: DailyReportInput
): DailyReportResult {
  const flows = buildShortDailyFlowSummaries({
    balances: input.balances,
    members: input.members as Member[],
    forestCoinName: input.group?.equivalentName,
    records: input.records,
  });
  return {
    ...result,
    barleyFlowDesc: flows.barleyFlowDesc,
    cnyFlowDesc: flows.cnyFlowDesc,
    pricelessSeenDesc: flows.pricelessSeenDesc,
  };
}

/**
 * 3. Generate Daily Report (via backend)
 */
export async function generateDailyReportWithAI(
  input: DailyReportInput
): Promise<DailyReportResult> {
  const equivalentName = input.group?.equivalentName ?? "森林币";

  const data = await apiPost<DailyApiResponse & { billingError?: string }>("/api/report/daily", {
    date: input.dateString,
    group: input.group,
    records: input.records,
    balances: input.balances,
  });

  if (data?.billingError) {
    throw new AiQuotaExceeded(data.billingError);
  }

  if (
    data?.sections?.barleyFlow &&
    data?.warmMoment &&
    data?.motto
  ) {
    return applyShortFlowSummaries(mapDailyApiToResult(data), input);
  }

  return mockDailyReportResult(input);
}

export interface EstimateRecordInput {
  draft: {
    recordType: "forest";
    providerId: string;
    receiverScope: string;
    title: string;
    description: string;
    category: string;
    date: string;
  };
  context: {
    group: RelationshipGroup;
    members: Member[];
    approvedRecords: LedgerRecord[];
    recentRecords: LedgerRecord[];
    serviceRates?: ServiceRate[];
  };
}

function toHistorySummary(records: LedgerRecord[]) {
  return records.map((r) => ({
    title: r.title,
    description: r.description,
    amount: r.amount,
    category: r.category,
    providerId: r.providerId,
    receiverScope: r.receiverScope,
    date: r.date,
  }));
}

function mockEstimateResult(input: EstimateRecordInput): EstimateResult {
  const v = buildValuation(
    {
      title: input.draft.title,
      description: input.draft.description,
      providerId: input.draft.providerId,
      category: input.draft.category,
    },
    {
      group: input.context.group,
      members: input.context.members,
      serviceRates: input.context.serviceRates ?? [],
      approvedRecords: input.context.approvedRecords,
      recentRecords: input.context.recentRecords,
    }
  );
  return { ...v };
}

function isValidEstimate(data: EstimateResult | null): data is EstimateResult {
  if (!data) return false;
  return (
    typeof data.suggestedAmount === "number" &&
    typeof data.minAmount === "number" &&
    typeof data.maxAmount === "number" &&
    Array.isArray(data.reasons) &&
    typeof data.explanation === "string"
  );
}

function normalizeEstimate(data: EstimateResult): EstimateResult {
  return {
    ...data,
    sources: data.sources?.length ? data.sources : ["参考双方历史与报价"],
    generatedAt: data.generatedAt ?? new Date().toISOString(),
    externalReferences: data.externalReferences ?? [],
  };
}

/**
 * 4. AI 估值建议（森林币 / 一般等价物）
 */
export async function estimateRecordValueWithAI(
  input: EstimateRecordInput
): Promise<EstimateResult> {
  const equivalentName = input.context.group.equivalentName || "森林币";

  const approved = input.context.approvedRecords
    .filter((r) => (r.recordType === "forest" || (r.recordType as string) === "barley") && r.status === "approved" && !r.deletedAt)
    .slice(0, 20);

  const recent = input.context.recentRecords
    .filter((r) => (r.recordType === "forest" || (r.recordType as string) === "barley") && !r.deletedAt)
    .slice(0, 20);

  const data = await apiPost<EstimateResult & { billingError?: string }>("/api/ledger/estimate", {
    draft: input.draft,
    context: {
      group: input.context.group,
      members: input.context.members,
      approvedRecords: toHistorySummary(approved),
      recentRecords: toHistorySummary(recent),
      serviceRates: input.context.serviceRates,
    },
  });

  if (data?.billingError) {
    throw new AiQuotaExceeded(data.billingError);
  }

  if (isValidEstimate(data)) {
    return normalizeEstimate(data);
  }

  return mockEstimateResult(input);
}
