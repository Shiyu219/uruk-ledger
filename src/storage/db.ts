/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { openDB, type IDBPDatabase } from "idb";
import type { AppState } from "../types";

const DB_NAME = "uruk-ledger";
const DB_VERSION = 1;
const STORE = "app";

export type UrukDb = IDBPDatabase<{ app: { key: string; value: AppState } }>;

let dbPromise: Promise<UrukDb> | null = null;

export function getDb(): Promise<UrukDb> {
  if (!dbPromise) {
    dbPromise = openDB<{ app: { key: string; value: AppState } }>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE);
        }
      },
    });
  }
  return dbPromise;
}

export async function readAppState(): Promise<AppState | null> {
  const db = await getDb();
  return (await db.get(STORE, "state")) ?? null;
}

export async function writeAppState(state: AppState): Promise<void> {
  const db = await getDb();
  await db.put(STORE, state, "state");
}
