/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState } from "react";
import { useApp } from "../context/AppContext";
import { Coins, RefreshCw, Check, Upload, Download, Database, CloudOff, Sparkles } from "lucide-react";
import { SAMPLE_BOOK_ID } from "../storage/sampleBook";
import { getInviteShareText } from "../utils/wechat";

export const SettingsTab: React.FC = () => {
  const {
    book,
    group,
    currentUser,
    members,
    isDualLedger,
    dataMode,
    session,
    entitlements,
    updateBookConfig,
    resetSampleData,
    setActiveMember,
    exportCurrentBook,
    exportAllData,
    importFromFile,
    aiStatus,
    opponentUser,
    logout,
    createInviteLink,
    redeemCode,
    setUserApiKey,
    removeUserApiKey,
    refreshEntitlements,
    defaultLedgerId,
    setDefaultLedger,
    book: activeBook,
    ledgerList,
  } = useApp();

  const [redeemInput, setRedeemInput] = useState("");
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [inviteUrl, setInviteUrl] = useState("");
  const [actionMsg, setActionMsg] = useState("");

  const [ledgerName, setLedgerName] = useState(book?.name ?? "");
  const [cnyValue, setCnyValue] = useState(book?.cnyPerUnit ?? 500);
  const [forestName, setForestName] = useState(book?.forestCoinName ?? "森林币");
  const [isSaved, setIsSaved] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [importMsg, setImportMsg] = useState("");

  if (!book || !group || !currentUser) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateBookConfig(ledgerName, cnyValue, forestName);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  const handleImport = async (file: File, mode: "merge" | "replace") => {
    const msg = await importFromFile(file, mode);
    setImportMsg(msg);
    setTimeout(() => setImportMsg(""), 4000);
  };

  const aiStatusLabel = entitlements
    ? entitlements.hasOwnApiKey
      ? `已配置自有 Key (${entitlements.apiKeyHint})`
      : `平台 AI · 剩余 ${entitlements.aiQuotaRemaining} 次`
    : aiStatus === "enabled"
      ? "已启用"
      : "未配置";

  return (
    <div className="space-y-6 select-none animate-fadeIn">
      <div className="space-y-1">
        <h2 className="font-serif text-[24px] font-bold text-[#231A0F]">设置</h2>
        <p className="text-xs text-[#6E7978]">账本配置、本地备份与 AI 状态。数据仅保存在本设备。</p>
      </div>

      {dataMode === "cloud" && session && (
        <div className="bg-white border border-[#E7D2B0] rounded-2xl p-4 space-y-3">
          <h3 className="font-serif text-sm font-bold">账号</h3>
          <p className="text-sm">{session.nickname}</p>
          <p className="text-[10px] text-[#8B7E66]">ID: {session.id}</p>
          {entitlements && (
            <p className="text-xs text-[#006A64]">
              会员：{entitlements.tier} · AI 剩余 {entitlements.aiQuotaRemaining} 次
              {entitlements.hasOwnApiKey ? ` · Key ${entitlements.apiKeyHint}` : ""}
            </p>
          )}
          <button
            type="button"
            onClick={() => {
              window.location.href = "/membership";
            }}
            className="w-full py-2.5 bg-[#006A64]/10 text-[#006A64] rounded-xl text-xs font-bold cursor-pointer"
          >
            会员与 AI 额度
          </button>
          <button type="button" onClick={() => logout()} className="text-xs text-[#BA1A1A] cursor-pointer">
            退出登录
          </button>
        </div>
      )}

      {dataMode === "cloud" && (
        <div className="bg-white border border-[#E7D2B0] rounded-2xl p-4 space-y-3">
          <h3 className="font-serif text-sm font-bold flex items-center gap-2 text-[#006A64]">
            微信聊天记账
          </h3>
          <p className="text-[11px] text-[#6E7978] leading-5">
            在微信服务号对话框输入「今天做了什么」，系统会 AI 拆分并写入默认账本的草稿（不会直接生效）。
          </p>
          <p className="text-[10px] text-[#8B7E66]">
            当前默认账本：
            {defaultLedgerId
              ? ledgerList.find((l) => l.id === defaultLedgerId)?.name ?? defaultLedgerId
              : "未设置（仅有一个账本时会自动使用）"}
          </p>
          {activeBook && (
            <button
              type="button"
              onClick={async () => {
                await setDefaultLedger(activeBook.id);
                setActionMsg("已设为微信聊天默认账本");
              }}
              className="w-full py-2.5 bg-[#006A64] text-white rounded-xl text-xs font-bold cursor-pointer"
            >
              将「{activeBook.name}」设为微信默认账本
            </button>
          )}
        </div>
      )}

      {dataMode === "cloud" && entitlements && (
        <>
          <div className="bg-[#e6f4f3]/30 border border-[#006A64]/20 rounded-2xl p-4 space-y-2">
            <h3 className="font-serif text-sm font-bold text-[#006A64]">兑换码</h3>
            <input
              value={redeemInput}
              onChange={(e) => setRedeemInput(e.target.value)}
              placeholder="输入兑换码"
              className="w-full border rounded-lg px-3 py-2 text-xs"
            />
            <button
              type="button"
              onClick={async () => {
                try {
                  const msg = await redeemCode(redeemInput);
                  setActionMsg(msg);
                } catch (e) {
                  setActionMsg(e instanceof Error ? e.message : "失败");
                }
              }}
              className="w-full py-2 bg-[#006A64] text-white rounded-lg text-xs font-bold cursor-pointer"
            >
              兑换
            </button>
          </div>
          <div className="bg-white border border-[#E7D2B0] rounded-2xl p-4 space-y-2">
            <h3 className="font-serif text-sm font-bold">自带 API Key</h3>
            <p className="text-[10px] text-[#8B7E66]">加密保存在服务端，前端不回显完整 Key</p>
            <input
              type="password"
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              placeholder="TokenDance / OpenAI 兼容 Key"
              className="w-full border rounded-lg px-3 py-2 text-xs"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={async () => {
                  await setUserApiKey(apiKeyInput);
                  setApiKeyInput("");
                  setActionMsg("已保存 API Key");
                }}
                className="flex-1 py-2 border border-[#006A64] text-[#006A64] rounded-lg text-xs font-bold cursor-pointer"
              >
                保存
              </button>
              <button
                type="button"
                onClick={async () => {
                  await removeUserApiKey();
                  setActionMsg("已移除");
                }}
                className="flex-1 py-2 text-xs text-[#8B7E66] cursor-pointer"
              >
                移除
              </button>
            </div>
          </div>
        </>
      )}

      {isDualLedger && dataMode === "cloud" && (
        <div className="bg-white border border-[#E7D2B0] rounded-2xl p-4 space-y-2">
          <h3 className="font-serif text-sm font-bold">邀请对方加入</h3>
          <p className="text-[10px] text-[#8B7E66]">生成云端邀请链接，对方登录后自动加入本账本</p>
          <button
            type="button"
            onClick={async () => {
              try {
                const url = await createInviteLink();
                setInviteUrl(url);
                const share = getInviteShareText(book.name, url);
                await navigator.clipboard.writeText(share);
                setActionMsg("邀请文案已复制，可直接发给对方");
              } catch (e) {
                setActionMsg(e instanceof Error ? e.message : "失败");
              }
            }}
            className="w-full py-2 bg-[#006A64] text-white rounded-lg text-xs font-bold cursor-pointer"
          >
            生成邀请链接
          </button>
          {inviteUrl && (
            <p className="text-[9px] font-mono break-all text-[#8B7E66]">{inviteUrl}</p>
          )}
        </div>
      )}

      {actionMsg && <p className="text-xs text-[#006A64]">{actionMsg}</p>}

      <div className="bg-[#FFF9EF] border border-[#E7D2B0] rounded-2xl p-4 flex items-center gap-4">
        <img
          src={currentUser.avatarUrl}
          alt=""
          className="w-14 h-14 rounded-full border-2 border-[#006A64] object-cover"
        />
        <div className="flex-1">
          <div className="font-serif font-bold">{currentUser.name}</div>
          <p className="text-xs text-[#8B7E66]">
            {isDualLedger ? "双人账本 · 本机身份" : "单边账本"}
          </p>
        </div>
        {isDualLedger && opponentUser && (
          <button
            type="button"
            onClick={() => setActiveMember(opponentUser.id)}
            className="text-[10px] font-bold text-[#006A64] border border-[#E7D2B0] px-3 py-1.5 rounded-lg cursor-pointer"
          >
            切换为 {opponentUser.name}
          </button>
        )}
      </div>

      <form onSubmit={handleSave} className="bg-white border border-[#E7D2B0] rounded-2xl p-5 space-y-4 shadow-sm">
        <h3 className="font-serif text-sm font-bold text-[#231A0F]">账本参数</h3>
        <input
          type="text"
          value={ledgerName}
          onChange={(e) => setLedgerName(e.target.value)}
          className="w-full bg-[#FFF9EF] border border-[#E7D2B0] rounded-xl px-3 py-2 text-xs font-bold"
          placeholder="账本名称"
        />
        <input
          type="text"
          value={forestName}
          onChange={(e) => setForestName(e.target.value)}
          className="w-full bg-[#FFF9EF] border border-[#E7D2B0] rounded-xl px-3 py-2 text-xs"
          placeholder="森林币名称"
        />
        <div className="flex items-center bg-[#FFF9EF] border border-[#E7D2B0] rounded-xl px-3 py-2">
          <Coins className="w-4 h-4 text-[#936F00] mr-2" />
          <input
            type="number"
            value={cnyValue}
            onChange={(e) => setCnyValue(parseFloat(e.target.value) || 0)}
            className="flex-1 bg-transparent text-xs"
          />
          <span className="text-[10px] font-bold text-[#8B7E66]">元 / 单位</span>
        </div>
        <button type="submit" className="w-full py-2.5 bg-[#006A64] text-white text-xs font-bold rounded-xl cursor-pointer">
          {isSaved ? "已保存" : "保存"}
        </button>
      </form>

      <div className="bg-white border border-[#E7D2B0] rounded-2xl p-5 space-y-3">
        <h3 className="font-serif text-sm font-bold flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#006A64]" /> AI 功能状态
        </h3>
        <p className="text-sm font-bold text-[#231A0F]">{aiStatusLabel}</p>
        <p className="text-[11px] text-[#6E7978] leading-5">
          AI 仅在您点击「AI 拆分」「AI 估值」「生成日报」时，将必要文本发送至服务端处理；结果保存在本地。未配置 API 时可手动记账，不影响使用。
        </p>
        <button
          type="button"
          onClick={() => refreshEntitlements()}
          className="text-[10px] text-[#8B7E66] underline cursor-pointer"
        >
          刷新权益状态
        </button>
      </div>

      <div className="bg-white border border-[#E7D2B0] rounded-2xl p-5 space-y-3">
        <h3 className="font-serif text-sm font-bold flex items-center gap-2">
          <Database className="w-4 h-4" /> {dataMode === "cloud" ? "备份与迁移" : "本地数据"}
        </h3>
        <p className="text-[11px] text-[#6E7978]">
          {dataMode === "cloud"
            ? "账本主数据保存在云端。可导出 JSON 作备份或换机迁移；导入会合并或覆盖本地/当前设备缓存。备份不含 API Key。"
            : "所有账本保存在本机 IndexedDB。请定期导出 JSON 备份，换机时导入恢复。备份不含 API Key。"}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={exportCurrentBook}
            className="py-2 text-[10px] font-bold border border-[#E7D2B0] rounded-xl flex items-center justify-center gap-1 cursor-pointer"
          >
            <Download className="w-3 h-3" /> 导出当前账本
          </button>
          <button
            type="button"
            onClick={exportAllData}
            className="py-2 text-[10px] font-bold border border-[#E7D2B0] rounded-xl flex items-center justify-center gap-1 cursor-pointer"
          >
            <Download className="w-3 h-3" /> 导出全部
          </button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleImport(f, "merge");
            e.target.value = "";
          }}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="w-full py-2 text-[10px] font-bold text-[#006A64] border border-[#006A64]/30 rounded-xl flex items-center justify-center gap-1 cursor-pointer"
        >
          <Upload className="w-3 h-3" /> 导入 JSON（合并）
        </button>
        <button
          type="button"
          onClick={() => {
            const input = document.createElement("input");
            input.type = "file";
            input.accept = ".json";
            input.onchange = () => {
              const f = input.files?.[0];
              if (f && window.confirm("将用备份替换全部本地账本，是否继续？")) {
                void handleImport(f, "replace");
              }
            };
            input.click();
          }}
          className="w-full py-2 text-[10px] font-bold text-[#BA1A1A] border border-[#BA1A1A]/20 rounded-xl cursor-pointer"
        >
          导入并替换全部数据
        </button>
        {importMsg && <p className="text-xs text-[#006A64]">{importMsg}</p>}
      </div>

      {dataMode === "local" && (
        <div className="bg-[#f5f5f5] border border-[#E7D2B0] rounded-2xl p-5 space-y-3 opacity-90">
          <h3 className="font-serif text-sm font-bold flex items-center gap-2 text-[#8B7E66]">
            <CloudOff className="w-4 h-4" /> 本机演示模式
          </h3>
          <p className="text-[11px] text-[#6E7978]">数据保存在本机 IndexedDB，未连接云端。</p>
        </div>
      )}

      {dataMode === "cloud" && (
        <div className="bg-[#e6f4f3]/20 border border-[#006A64]/15 rounded-2xl p-4 text-[11px] text-[#6E7978]">
          数据已保存在云端。微信支付、微信登录接口已预留，接入域名与公众号后即可启用。
        </div>
      )}

      {book.id === SAMPLE_BOOK_ID || book.isSample ? (
        <div className="bg-[#FFF1E6]/40 p-5 rounded-2xl border border-[#E7D2B0] text-center space-y-3">
          <p className="text-[10px] text-[#6E7978]">恢复「乌鲁克示例账本」演示数据（宝萝与马贵仁故事线）。</p>
          <button
            type="button"
            onClick={() => {
              if (window.confirm("确定重置示例账本数据？")) void resetSampleData();
            }}
            className="px-5 py-2.5 bg-[#BA1A1A] text-white text-xs font-bold rounded-xl cursor-pointer inline-flex items-center gap-1"
          >
            <RefreshCw className="w-3.5 h-3.5" /> 重置示例数据
          </button>
        </div>
      ) : null}
    </div>
  );
};
