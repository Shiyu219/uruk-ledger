/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { AppState, LedgerBookPayload, AppSettings } from "../types";
import { readAppState, writeAppState } from "./db";
import { createInitialAppState, normalizeAppState } from "./migrations";
import { createSampleBookPayload, SAMPLE_BOOK_ID } from "./sampleBook";

let cache: AppState | null = null;

export async function loadAppState(): Promise<AppState> {
  if (cache) return cache;
  const stored = await readAppState();
  if (stored) {
    cache = normalizeAppState(stored);
    return cache;
  }
  const initial = createInitialAppState();
  await writeAppState(initial);
  cache = initial;
  return initial;
}

export async function persistAppState(state: AppState): Promise<void> {
  cache = normalizeAppState(state);
  await writeAppState(cache);
}

export function getCachedAppState(): AppState | null {
  return cache;
}

export function touchBook(payload: LedgerBookPayload): LedgerBookPayload {
  return {
    ...payload,
    book: { ...payload.book, updatedAt: new Date().toISOString() },
  };
}

export async function resetSampleBook(state: AppState): Promise<AppState> {
  const sample = createSampleBookPayload();
  const others = state.books.filter((b) => b.book.id !== SAMPLE_BOOK_ID);
  return { ...state, books: [sample, ...others] };
}

export async function updateSettings(
  state: AppState,
  settings: Partial<AppSettings>
): Promise<AppState> {
  return { ...state, settings: { ...state.settings, ...settings } };
}

export function findBook(state: AppState, bookId: string): LedgerBookPayload | undefined {
  return state.books.find((b) => b.book.id === bookId);
}

export function upsertBook(state: AppState, payload: LedgerBookPayload): AppState {
  const idx = state.books.findIndex((b) => b.book.id === payload.book.id);
  const next = touchBook(payload);
  if (idx >= 0) {
    const books = [...state.books];
    books[idx] = next;
    return { ...state, books };
  }
  return { ...state, books: [...state.books, next] };
}

export function removeBook(state: AppState, bookId: string): AppState {
  return { ...state, books: state.books.filter((b) => b.book.id !== bookId) };
}
