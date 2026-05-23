/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type RecordType = "barley" | "cny" | "priceless";

/** 人民币记录是否参与「谁欠谁」结算；gift 仅作往来明细 */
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

export interface ServiceRate {
  id: string;
  groupId: string;
  ownerId: string;
  title: string;
  category: string;
  unit: ServiceRateUnit;
  amount: number;
  description?: string;
  updatedAt: string;
  createdAt: string;
}

export interface ValuationExternalReference {
  title: string;
  url?: string;
  note: string;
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
  externalReferences?: ValuationExternalReference[];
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
  externalReferences?: ValuationExternalReference[];
}

export interface Member {
  id: string;
  name: string;
  avatarUrl: string;
  egyptianAvatarUrl: string;
  joinedAt: string;
}

export interface RelationshipGroup {
  id: string;
  name: string;
  equivalentName: string; // e.g. "森林币"
  equivalentIcon: string;
  cnyPerUnit: number;
  inviteCode: string;
  members: Member[];
  createdAt: string;
}

export interface LedgerRecord {
  id: string;
  groupId: string;
  recordType: RecordType;
  providerId: string;
  receiverId: string;
  receiverScope?: "baoluo" | "maguiren" | "both";
  date: string;
  title: string;
  description: string;
  amount?: number;
  category: string;
  status: RecordStatus;
  createdBy: string;
  approvedBy?: string;
  rejectedBy?: string;
  seenBy?: string;
  createdAt: string;
  approvedAt?: string;
  rejectedAt?: string;
  seenAt?: string;

  revision?: {
    proposedBy: string;
    proposedAt: string;
    title?: string;
    description?: string;
    amount?: number;
    category?: string;
    receiverScope?: "baoluo" | "maguiren" | "both";
    note?: string;
    status: "pending" | "approved" | "rejected";
    approvedBy?: string;
    approvedAt?: string;
    rejectedBy?: string;
    rejectedAt?: string;
  };

  deletedAt?: string;
  deletedBy?: string;
  deleteReason?: string;

  deleteRequest?: {
    requestedBy: string;
    requestedAt: string;
    reason?: string;
    status: "pending" | "approved" | "rejected";
    approvedBy?: string;
    approvedAt?: string;
    rejectedBy?: string;
    rejectedAt?: string;
  };

  rejectionReason?: string;

  /** AI 估值建议（提交时附带，供对方参考；不自动生效） */
  valuation?: RecordValuation;

  /** 人民币：settle=共同支出结算（默认）；gift=礼物类支出，仍计入人民币流动与结算 */
  settlementMode?: CnySettlementMode;
}

export interface PairwiseDebt {
  debtorId: string;   // Who owes
  creditorId: string;  // Who is owed
  amount: number;      // Amount of debt
}

export interface BalancesResult {
  // Total approved items recorded by each person
  barleyBalances: Record<string, number>; // memberId -> amount provider of
  cnyBalances: Record<string, number>;    // memberId -> amount provider of
  pairwiseBarleyDebt: PairwiseDebt | null; // net debt in Barley
  pairwiseCnyDebt: PairwiseDebt | null;    // net debt in CNY
  pricelessStats: {
    totalPricelessCount: number;
    witnessedCount: number; // status is 'seen' or 'pending_seen'
    latestPricelessRecord: LedgerRecord | null;
  };
  bothStats: {
    barleyCount: number;
    barleySum: number;
    cnyCount: number;
    cnySum: number;
  };
}
