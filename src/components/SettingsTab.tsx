/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useLedger } from "../context/LedgerContext";
import { User, Coins, Link, RefreshCw, Check, BookOpen, Crown, ChevronRight } from "lucide-react";

export const SettingsTab: React.FC = () => {
  const { group, currentUser, updateGroupConfig, resetDemoData, navigate, setTab } = useLedger();

  const [ledgerName, setLedgerName] = useState(group.name);
  const [cnyValue, setCnyValue] = useState(group.cnyPerUnit);
  const [isSaved, setIsSaved] = useState(false);
  const [hasReset, setHasReset] = useState(false);
  const [copied, setCopied] = useState(false);

  // Invitation link simulation
  const mockSharedLink = `${window.location.origin}/maguiren?invite=${group.inviteCode}`;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateGroupConfig(ledgerName, cnyValue);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(mockSharedLink);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleReset = () => {
    const confirmReset = window.confirm(
      "确定要重置当前的所有记账与关系数据，恢复成宝萝与马贵仁的故事 demo（11 条森林币 + 2 条人民币已认同记录）吗？"
    );
    if (confirmReset) {
      resetDemoData();
      setHasReset(true);
      setTimeout(() => setHasReset(false), 1500);
    }
  };

  if (!currentUser) return null;

  return (
    <div className="space-y-6 select-none animate-fadeIn">
      {/* Title block */}
      <div className="space-y-1">
        <h2 className="font-serif text-[24px] font-bold text-[#231A0F]">设置与管理</h2>
        <p className="text-xs text-[#6E7978]">配置关系契约的汇率比例、共享链条，或重塑调试数据环境。</p>
      </div>

      {/* 1. Member display details */}
      <div className="bg-[#FFF9EF] border border-[#E7D2B0] rounded-2xl p-4 flex items-center space-x-4">
        <div className="w-14 h-14 rounded-full border-2 border-[#006A64] p-1 bg-white overflow-hidden flex-shrink-0">
          <img src={currentUser.avatarUrl} alt={currentUser.name} className="w-full h-full object-cover rounded-full" />
        </div>
        <div className="space-y-1 flex-grow">
          <div className="flex items-center space-x-1.5">
            <span className="font-serif text-base font-bold text-[#231A0F]">{currentUser.name}</span>
            <Crown className="w-3.5 h-3.5 text-[#936F00]" />
          </div>
          <p className="text-xs text-[#8B7E66]">
            当前账本登录身份 · {currentUser.id === "baoluo" ? "宝萝" : "马贵仁"}
          </p>
        </div>
        <button
          onClick={() => navigate("demo")}
          className="px-3 py-1.5 bg-white hover:bg-gray-50 text-[10px] text-[#006A64] font-bold border border-[#E7D2B0] rounded-lg transition-colors cursor-pointer"
        >
          切到对面身分
        </button>
      </div>

      {/* 2. Configuration parameter editing */}
      <form onSubmit={handleSave} className="bg-white border border-[#E7D2B0] rounded-2xl p-5 space-y-4 shadow-sm">
        <h3 className="font-serif text-sm font-bold text-[#231A0F] border-b border-gray-100 pb-2 flex items-center gap-2">
          <span>🌾 关系价值设置</span>
        </h3>

        <div className="space-y-1.5">
          <label className="block text-[10px] font-bold text-[#8B7E66] uppercase tracking-wider">
            主账本名称
          </label>
          <input
            type="text"
            value={ledgerName}
            onChange={(e) => setLedgerName(e.target.value)}
            className="w-full bg-[#FFF9EF] border border-[#E7D2B0] rounded-xl px-3 py-2 text-xs font-serif font-bold text-[#201a14] focus:outline-none focus:border-[#006A64]"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-[10px] font-bold text-[#8B7E66] uppercase tracking-wider">
            1 {group.equivalentName}等于多少人民币(兑换比例)
          </label>
          <div className="flex items-center bg-[#FFF9EF] border border-[#E7D2B0] rounded-xl px-3 py-2">
            <Coins className="w-4 h-4 text-[#936F00] mr-2" />
            <input
              type="number"
              value={cnyValue}
              onChange={(e) => setCnyValue(parseFloat(e.target.value) || 0)}
              className="flex-grow bg-transparent text-xs text-[#201a14] focus:outline-none"
            />
            <span className="text-[10px] font-bold text-[#8B7E66] select-none ml-2">元 人民币 (CNY)</span>
          </div>
          <p className="text-[10px] text-[#8B7E66] leading-4 mt-2">
            森林币是双方约定用来记录劳动、照顾和支持的刻度。
          </p>
        </div>

        <button
          type="submit"
          className="w-full py-2.5 bg-[#006A64] hover:bg-[#005550] text-xs font-bold text-white rounded-xl transition-colors shadow-sm cursor-pointer"
        >
          {isSaved ? "✓ 已成功保存最新关系设置" : "保存主要关系设定"}
        </button>
      </form>

      {/* AI 估值说明 */}
      <div className="bg-[#e6f4f3]/40 border border-[#006A64]/15 rounded-2xl p-4 space-y-2">
        <h3 className="font-serif text-sm font-bold text-[#006A64]">✨ AI 估值</h3>
        <p className="text-[11px] text-[#6E7978] leading-5">
          在记账页手动添加{group.equivalentName}记录时，可使用「AI 估值」获取可参考的数量建议。AI
          会参考历史已认同记录、个人服务报价与劳动描述给出公平参考区间，不会自动生效，最终仍须对方认同。
        </p>
        <p className="text-[10px] text-[#8B7E66] italic">
          当前估值参考账本历史与双方报价；未来可接入公开价格参考。
        </p>
        <button
          type="button"
          onClick={() => setTab("报价")}
          className="text-[11px] font-bold text-[#006A64] underline cursor-pointer"
        >
          前往「报价」管理我的服务报价 →
        </button>
      </div>

      {/* 3. Invite URL container block */}
      <div className="bg-white border border-[#E7D2B0] rounded-2xl p-5 space-y-3 shadow-sm">
        <h3 className="font-serif text-sm font-bold text-[#231A0F] border-b border-gray-100 pb-2 flex items-center gap-2">
          <span>☽ 专属加入通道</span>
        </h3>
        <p className="text-[10px] text-[#6E7978] leading-4">
          复制下方的加入通道链接，对方用浏览器打开后即可登入同一份云上账簿（本地）。
        </p>

        <div className="flex items-center space-x-2 bg-[#FFF9EF] px-3 py-2.5 rounded-xl border border-[#E7D2B0] mt-1">
          <input
            type="text"
            readOnly
            value={mockSharedLink}
            className="flex-grow bg-transparent text-[11px] font-mono select-all text-gray-500 focus:outline-none truncate"
          />
          <button
            type="button"
            onClick={handleCopyLink}
            className={`p-1.5 rounded text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${copied ? "bg-[#e6f4f3] text-[#006A64]" : "bg-white text-[#8B7E66] border border-[#E7D2B0] hover:bg-gray-50"}`}
          >
            {copied ? (
              <>
                <Check className="w-3 h-3" />
                已复制
              </>
            ) : (
              "复制"
            )}
          </button>
        </div>
      </div>

      {/* 4. Reset Demo button utility */}
      <div className="bg-[#FFF1E6]/40 p-5 rounded-2xl border border-[#E7D2B0] space-y-3 text-center">
        <h3 className="text-xs font-bold text-[#BA1A1A]">⚠️ 数据实验清理中心</h3>
        <p className="text-[10px] text-[#6E7978] leading-4">
          在双轴身份反复录入之后，如果觉得账目冗余繁复，可以点击下方按钮一键重置。将恢复宝萝与马贵仁的故事 demo（森林币与人民币往来）。
        </p>

        <button
          onClick={handleReset}
          className="px-5 py-2.5 bg-[#BA1A1A] hover:bg-[#A31616] text-white text-xs font-bold rounded-xl transition-all inline-flex items-center gap-1.5 cursor-pointer active:scale-98 shadow-sm"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${hasReset ? "animate-spin" : ""}`} />
          {hasReset ? "正在清除重构默认中..." : "一键重置 Demo 初始数据"}
        </button>
      </div>
    </div>
  );
};
