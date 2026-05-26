/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/** 森林币 / 人民币 / 心意 */
export type RecordType = "forest" | "cny" | "priceless";

/** @deprecated 迁移别名 */
export type LegacyRecordType = "barley";

export type LedgerBookType = "single" | "dual";

export type CnySettlementMode = "settle" | "gift";

export type RecordStatus =
  | "draft"
  | "pending"
  | "approved"
  | "rejected"
  | "revision_requested"
  | "pending_seen"
  | "seen";

export type ValuationConfidence = "low" | "medium" | "high";

export type ServiceRateUnit = "per_time" | "per_hour" | "per_item" | "per_session";

export type ReceiverScope = string; // memberId | "both" | "self"

export type AiFeatureStatus = "enabled" | "unconfigured" | "failed";

export interface LedgerApproval {
  approvedBy?: string;
  approvedAt?: string;
  rejectedBy?: string;
  rejectedAt?: string;
  rejectionReason?: string;
  seenBy?: string;
  seenAt?: string;
}

export interface LedgerRevisionRequest {
  proposedBy: string;
  proposedAt: string;
  title?: string;
  description?: string;
  amount?: number;
  category?: string;
  receiverScope?: ReceiverScope;
  note?: string;
  status: "pending" | "approved" | "rejected";
  approvedBy?: string;
  approvedAt?: string;
  rejectedBy?: string;
  rejectedAt?: string;
}

export interface LedgerDeleteRequest {
  requestedBy: string;
  requestedAt: string;
  reason?: string;
  status: "pending" | "approved" | "rejected";
  approvedBy?: string;
  approvedAt?: string;
  rejectedBy?: string;
  rejectedAt?: string;
}

export interface RecordValuation {
  suggestedAmount: number;
  minAmount: number;
  maxAmount: number;
  confidence: ValuationConfidence;
  reasons: string[];
  explanation: string;
  sources: string[];
  generatedAt: string;
  externalReferences?: { title: string; url?: string; note: string }[];
}

export interface EstimateResult {
  suggestedAmount: number;
  minAmount: number;
  maxAmount: number;
  confidence: ValuationConfidence;
  reasons: string[];
  explanation: string;
  sources: string[];
  generatedAt?: string;
  externalReferences?: { title: string; url?: string; note: string }[];
}

export interface LedgerMember {
  id: string;
  name: string;
  avatarUrl: string;
  egyptianAvatarUrl: string;
  joinedAt: string;
  /** 云端：绑定的用户 ID */
  userId?: string | null;
  role?: string;
}

export interface LedgerBook {
  id: string;
  name: string;
  type: LedgerBookType;
  forestCoinName: string;
  forestCoinIcon: string;
  cnyPerUnit: number;
  /** 双人账本：当前设备扮演的成员 */
  activeMemberId?: string;
  /** 预留云同步令牌 */
  syncShareId?: string;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LedgerRecord {
  id: string;
  ledgerId: string;
  recordType: RecordType;
  providerId: string;
  receiverScope: ReceiverScope;
  title: string;
  description: string;
  amount?: number;
  category: string;
  date: string;
  status: RecordStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  approval?: LedgerApproval;
  revision?: LedgerRevisionRequest;
  deletion?: LedgerDeleteRequest;
  deletedAt?: string;
  deletedBy?: string;
  deleteReason?: string;
  valuation?: RecordValuation;
  settlementMode?: CnySettlementMode;
}

export interface LedgerDraft {
  title: string;
  recordType: RecordType;
  providerId: string;
  receiverScope: ReceiverScope;
  amount?: number;
  description: string;
  category?: string;
  date?: string;
  valuation?: RecordValuation;
  needsManualReview?: boolean;
  settlementMode?: CnySettlementMode;
}

export interface ServiceRate {
  id: string;
  ledgerId: string;
  ownerId: string;
  title: string;
  category: string;
  unit: ServiceRateUnit;
  amount: number;
  description?: string;
  updatedAt: string;
  createdAt: string;
}

export interface DailyReport {
  id: string;
  ledgerId: string;
  date: string;
  barleyFlowDesc: string;
  cnyFlowDesc: string;
  pricelessSeenDesc: string;
  warmestMoment: string;
  dailyQuote: string;
  dailyQuoteSource: string;
  createdAt: string;
}

export interface WechatDraft {
  id: string;
  sourceText: string;
  kind: "ai_parsed" | "raw_text" | string;
  items: Record<string, unknown>[];
  createdAt: string;
  msgId: string | null;
}

export interface LedgerBookPayload {
  book: LedgerBook;
  members: LedgerMember[];
  records: LedgerRecord[];
  serviceRates: ServiceRate[];
  dailyReports: DailyReport[];
  wechatDrafts?: WechatDraft[];
}

export interface AppSettings {
  aiStatus: AiFeatureStatus;
  lastAiProbeAt?: string;
}

export interface AppState {
  schemaVersion: number;
  settings: AppSettings;
  books: LedgerBookPayload[];
}

export const BACKUP_FORMAT_VERSION = 1;

export interface LocalBackupFile {
  formatVersion: number;
  exportedAt: string;
  app: AppState;
}

export interface SingleBookBackupFile {
  formatVersion: number;
  exportedAt: string;
  book: LedgerBookPayload;
}

/** 云同步预留（未实现） */
export interface SyncProvider {
  readonly name: string;
  readonly isAvailable: boolean;
  createSharedLedger(bookId: string): Promise<{ shareId: string; inviteUrl: string }>;
  joinSharedLedger(shareId: string): Promise<LedgerBookPayload>;
  pushChanges(bookId: string): Promise<void>;
  pullChanges(bookId: string): Promise<LedgerBookPayload | null>;
  resolveConflicts(
    local: LedgerBookPayload,
    remote: LedgerBookPayload
  ): Promise<LedgerBookPayload>;
}

export interface PairwiseDebt {
  debtorId: string;
  creditorId: string;
  amount: number;
}

export interface BalancesResult {
  forestBalances: Record<string, number>;
  cnyBalances: Record<string, number>;
  pairwiseForestDebt: PairwiseDebt | null;
  pairwiseCnyDebt: PairwiseDebt | null;
  pricelessStats: {
    totalPricelessCount: number;
    witnessedCount: number;
    latestPricelessRecord: LedgerRecord | null;
  };
  bothStats: {
    forestCount: number;
    forestSum: number;
    cnyCount: number;
    cnySum: number;
  };
  /** @deprecated 兼容旧组件 */
  barleyBalances: Record<string, number>;
  pairwiseBarleyDebt: PairwiseDebt | null;
}

/** UI 兼容：旧 RelationshipGroup 形状 */
export interface RelationshipGroup {
  id: string;
  name: string;
  equivalentName: string;
  equivalentIcon: string;
  cnyPerUnit: number;
  inviteCode: string;
  members: LedgerMember[];
  createdAt: string;
}

export type Member = LedgerMember;

export function bookToGroupView(book: LedgerBook, members: LedgerMember[]): RelationshipGroup {
  return {
    id: book.id,
    name: book.name,
    equivalentName: book.forestCoinName,
    equivalentIcon: book.forestCoinIcon,
    cnyPerUnit: book.cnyPerUnit,
    inviteCode: book.syncShareId ?? book.id,
    members,
    createdAt: book.createdAt,
  };
}

export function normalizeRecordType(t: string): RecordType {
  if (t === "barley" || t === "forest") return "forest";
  if (t === "cny") return "cny";
  return "priceless";
}
