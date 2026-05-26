/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { SyncProvider, LedgerBookPayload } from "../types";

/** 未接入云同步时的占位实现 */
export const noopSyncProvider: SyncProvider = {
  name: "cloud",
  isAvailable: false,
  async createSharedLedger() {
    throw new Error("云同步尚未开启");
  },
  async joinSharedLedger() {
    throw new Error("云同步尚未开启");
  },
  async pushChanges() {
    throw new Error("云同步尚未开启");
  },
  async pullChanges() {
    return null;
  },
  async resolveConflicts(local: LedgerBookPayload) {
    return local;
  },
};

export function getSyncProvider(): SyncProvider {
  return noopSyncProvider;
}
