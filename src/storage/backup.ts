/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
  AppState,
  LocalBackupFile,
  SingleBookBackupFile,
  LedgerBookPayload,
} from "../types";
import { BACKUP_FORMAT_VERSION } from "../types";
import { normalizeAppState } from "./migrations";

const SENSITIVE_KEYS = ["TOKEN_DANCE", "API_KEY", "apiKey", "secret"];

function stripSensitive(obj: unknown): unknown {
  if (obj === null || typeof obj !== "object") return obj;
  if (Array.isArray(obj)) return obj.map(stripSensitive);
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    if (SENSITIVE_KEYS.some((s) => k.toUpperCase().includes(s))) continue;
    out[k] = stripSensitive(v);
  }
  return out;
}

export function exportFullBackup(app: AppState): LocalBackupFile {
  const clean = stripSensitive(app) as AppState;
  return {
    formatVersion: BACKUP_FORMAT_VERSION,
    exportedAt: new Date().toISOString(),
    app: normalizeAppState(clean),
  };
}

export function exportBookBackup(book: LedgerBookPayload): SingleBookBackupFile {
  const clean = stripSensitive(book) as LedgerBookPayload;
  return {
    formatVersion: BACKUP_FORMAT_VERSION,
    exportedAt: new Date().toISOString(),
    book: clean,
  };
}

export function downloadJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export type ImportResult =
  | { ok: true; mode: "full"; state: AppState }
  | { ok: true; mode: "book"; book: LedgerBookPayload; duplicate: boolean }
  | { ok: false; error: string };

function isObject(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === "object";
}

function validateBookPayload(b: unknown): b is LedgerBookPayload {
  if (!isObject(b)) return false;
  const book = b.book;
  const members = b.members;
  const records = b.records;
  if (!isObject(book) || typeof book.id !== "string" || typeof book.name !== "string") return false;
  if (!Array.isArray(members) || !Array.isArray(records)) return false;
  return true;
}

export function parseImportFile(text: string): ImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: "文件不是有效的 JSON" };
  }

  if (!isObject(parsed)) return { ok: false, error: "备份格式无效" };

  const version = parsed.formatVersion;
  if (typeof version !== "number" || version > BACKUP_FORMAT_VERSION) {
    return { ok: false, error: `不支持的备份版本：${String(version)}` };
  }

  if (isObject(parsed.app)) {
    const app = parsed.app as unknown as AppState;
    if (!Array.isArray(app.books)) {
      return { ok: false, error: "全量备份缺少 books 数组" };
    }
    for (const b of app.books) {
      if (!validateBookPayload(b)) {
        return { ok: false, error: "账本数据结构校验失败" };
      }
    }
    return { ok: true, mode: "full", state: normalizeAppState(app) };
  }

  if (validateBookPayload(parsed.book)) {
    return {
      ok: true,
      mode: "book",
      book: normalizeAppState({ schemaVersion: 1, settings: { aiStatus: "unconfigured" }, books: [parsed.book as LedgerBookPayload] }).books[0],
      duplicate: false,
    };
  }

  if (validateBookPayload(parsed)) {
    return {
      ok: true,
      mode: "book",
      book: normalizeAppState({ schemaVersion: 1, settings: { aiStatus: "unconfigured" }, books: [parsed as LedgerBookPayload] }).books[0],
      duplicate: false,
    };
  }

  return { ok: false, error: "无法识别的备份格式" };
}
