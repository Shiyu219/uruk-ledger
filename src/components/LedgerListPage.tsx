/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from "react";
import { useApp } from "../context/AppContext";
import { calculateBalances, formatBalanceSummary } from "../utils/balances";
import { BrandLogo } from "./BrandLogo";
import { Plus, BookOpen, Users, User, Trash2, Download, ChevronRight, Pencil } from "lucide-react";
import { exportBookBackup, downloadJson } from "../storage/backup";
import { SAMPLE_BOOK_ID } from "../storage/sampleBook";

export const LedgerListPage: React.FC = () => {
  const { books, ledgerList, dataMode, openBook, setScreen, renameBook, deleteBook } = useApp();
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");

  const sorted = useMemo(() => {
    if (dataMode === "cloud" && ledgerList.length > 0) {
      return [...ledgerList].sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
    }
    return [...books].sort(
      (a, b) => new Date(b.book.updatedAt).getTime() - new Date(a.book.updatedAt).getTime()
    );
  }, [books, ledgerList, dataMode]);

  const handleDelete = async (bookId: string, name: string) => {
    const ok = window.confirm(
      `确定删除账本「${name}」？\n\n此操作不可恢复，建议先导出备份。`
    );
    if (!ok) return;
    const ok2 = window.confirm("请再次确认：删除后本地数据将无法找回。");
    if (ok2) await deleteBook(bookId);
  };

  const startRename = (bookId: string, current: string) => {
    setRenamingId(bookId);
    setRenameValue(current);
  };

  const commitRename = async () => {
    if (renamingId && renameValue.trim()) {
      await renameBook(renamingId, renameValue.trim());
    }
    setRenamingId(null);
  };

  return (
    <div className="h-full min-h-0 overflow-y-auto overscroll-y-contain bg-[#FFF8F4] px-5 py-8 select-none">
      <div className="max-w-md mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BrandLogo size="md" />
            <div>
              <h1 className="font-serif text-2xl font-black text-[#231A0F]">乌鲁克的账本</h1>
              <p className="text-xs text-[#8B7E66]">
                {dataMode === "cloud" ? "云端账本 · 微信 H5 就绪" : "本机演示 · IndexedDB"}
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setScreen("create")}
          className="w-full py-3.5 bg-[#006A64] hover:bg-[#005550] text-white rounded-2xl font-bold text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer"
        >
          <Plus className="w-5 h-5" />
          新建账本
        </button>

        <div className="space-y-3">
          <h2 className="text-xs font-bold text-[#8B7E66] uppercase tracking-wider">我的账本</h2>
          {sorted.length === 0 && (
            <p className="text-sm text-[#8B7E66] text-center py-8">暂无账本，点击上方创建</p>
          )}
          {sorted.map((item) => {
            const isCloudItem = dataMode === "cloud" && "balanceSummary" in item;
            const book = isCloudItem
              ? {
                  id: (item as { id: string }).id,
                  name: (item as { name: string }).name,
                  type: (item as { type: string }).type as "single" | "dual",
                  updatedAt: (item as { updatedAt: string }).updatedAt,
                  isSample: false,
                }
              : (item as { book: typeof item }).book ?? item;
            const members = isCloudItem ? [] : (item as { members: { name: string }[] }).members;
            const records = isCloudItem ? [] : (item as { records: unknown[] }).records;
            const balances =
              !isCloudItem && records.length
                ? calculateBalances(records as never[], members as never[])
                : null;
            const summary = isCloudItem
              ? (item as { balanceSummary: string }).balanceSummary
              : balances
                ? formatBalanceSummary(
                    balances,
                    members as never[],
                    book.forestCoinName ?? "森林币",
                    book.type
                  )
                : "";
            const memberNames = isCloudItem
              ? (item as { memberNames: string }).memberNames
              : members.map((m) => m.name).join(" · ");
            const typeLabel = book.type === "dual" ? "双人账本" : "单边账本";
            const TypeIcon = book.type === "dual" ? Users : User;
            const payload = isCloudItem ? null : (item as { book: unknown; members: unknown; records: unknown });

            return (
              <div
                key={book.id}
                className="bg-white border border-[#E7D2B0] rounded-2xl p-4 shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openBook(book.id)}
                    className="flex-1 text-left min-w-0 cursor-pointer"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <BookOpen className="w-4 h-4 text-[#006A64] shrink-0" />
                      {renamingId === book.id ? (
                        <input
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          onBlur={commitRename}
                          onKeyDown={(e) => e.key === "Enter" && commitRename()}
                          className="font-serif font-bold text-[#231A0F] text-base border-b border-[#006A64] bg-transparent flex-1"
                          autoFocus
                          onClick={(e) => e.stopPropagation()}
                        />
                      ) : (
                        <span className="font-serif font-bold text-[#231A0F] text-base truncate">
                          {book.name}
                          {book.isSample && (
                            <span className="ml-2 text-[10px] text-[#936F00] font-sans">示例</span>
                          )}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2 text-[10px] text-[#8B7E66]">
                      <span className="inline-flex items-center gap-1 bg-[#FFF9EF] px-2 py-0.5 rounded-full border border-[#E7D2B0]">
                        <TypeIcon className="w-3 h-3" />
                        {typeLabel}
                      </span>
                      <span>{memberNames}</span>
                    </div>
                    <p className="text-xs text-[#006A64] font-medium mt-2">{summary}</p>
                    <p className="text-[10px] text-[#8B7E66] mt-1">
                      更新于 {new Date(book.updatedAt).toLocaleString("zh-CN")}
                    </p>
                  </button>
                  <ChevronRight
                    className="w-5 h-5 text-[#E7D2B0] shrink-0 mt-1 cursor-pointer"
                    onClick={() => openBook(book.id)}
                  />
                </div>
                <div className="flex gap-2 border-t border-[#E7D2B0]/50 pt-2">
                  <button
                    type="button"
                    onClick={() => startRename(book.id, book.name)}
                    className="flex-1 py-1.5 text-[10px] font-bold text-[#8B7E66] flex items-center justify-center gap-1 border border-[#E7D2B0] rounded-lg hover:bg-[#FFF9EF] cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" /> 重命名
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (payload) {
                        downloadJson(`uruk-${book.name}.json`, exportBookBackup(payload as never));
                      }
                    }}
                    className="flex-1 py-1.5 text-[10px] font-bold text-[#006A64] flex items-center justify-center gap-1 border border-[#E7D2B0] rounded-lg hover:bg-[#e6f4f3]/40 cursor-pointer"
                  >
                    <Download className="w-3 h-3" /> 导出
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(book.id, book.name)}
                    className="py-1.5 px-3 text-[10px] font-bold text-[#BA1A1A] border border-[#E7D2B0] rounded-lg hover:bg-red-50 cursor-pointer"
                    title={book.id === SAMPLE_BOOK_ID ? "可删除示例账本，之后可在设置中恢复" : "删除账本"}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
