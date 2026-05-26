/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserTier = "free" | "monthly" | "lifetime";

export interface UserAccount {
  id: string;
  nickname: string;
  avatarUrl: string;
  role: string;
}

export interface UserEntitlements {
  tier: UserTier;
  monthlyExpiresAt: string | null;
  aiQuotaRemaining: number;
  maxLedgers: number;
  lifetime: boolean;
  hasOwnApiKey: boolean;
  apiKeyHint: string | null;
}

export interface LedgerListItem {
  id: string;
  name: string;
  type: "single" | "dual";
  updatedAt: string;
  memberNames: string;
  balanceSummary: string;
}

export interface AuthSession {
  token: string;
  user: UserAccount;
  entitlements: UserEntitlements;
  wechatOAuthAvailable?: boolean;
  wechatPayConfigured?: boolean;
}

export type DataMode = "cloud" | "local";
