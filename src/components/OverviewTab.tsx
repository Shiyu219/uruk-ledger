/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useLedger } from "../context/AppContext";
import { LedgerRecord } from "../types";
import { 
  Coins, 
  Wallet, 
  Flame, 
  ArrowRightLeft, 
  Quote, 
  Heart, 
  Clock, 
  CheckCircle, 
  XCircle, 
  Eye, 
  AlertCircle,
  Edit2,
  Trash2,
  Check,
  X
} from "lucide-react";
import { EditRecordModal } from "./EditRecordModal";
import { DeleteConfirmationModal } from "./DeleteConfirmationModal";
import { ValuationBadgePanel } from "./EstimateValuationModal";

export const OverviewTab: React.FC = () => {
  const { 
    balances, 
    group, 
    currentUser, 
    records, 
    proposeRevision, 
    approveRevision, 
    rejectRevision, 
    softDeleteRecord,
    proposeDeleteRecord,
    approveDeleteRecord,
    rejectDeleteRecord
  } = useLedger();

  const [activeFilter, setActiveFilter] = useState<
    "all" | "forest" | "cny" | "priceless" | "pending" | "approved" | "rejected" | "seen" | "deleted" | "delete_requested"
  >("all");

  const [editingRecord, setEditingRecord] = useState<LedgerRecord | null>(null);
  const [deletingRecord, setDeletingRecord] = useState<LedgerRecord | null>(null);

  const handleSaveRevision = (fields: {
    title: string;
    description: string;
    amount?: number;
    category: string;
    receiverScope: string;
  }) => {
    if (!editingRecord) return;
    proposeRevision(editingRecord.id, fields);
    setEditingRecord(null);
  };

  const handleConfirmDelete = (reason: string) => {
    if (!deletingRecord) return;
    proposeDeleteRecord(deletingRecord.id, reason);
    setDeletingRecord(null);
  };

  const memberA = group.members[0];
  const memberB = group.members[1];

  const getMemberName = (id: string) => {
    if (id === "both") return "双方";
    if (id === "self") return memberA?.name ?? "自己";
    return group.members.find((m) => m.id === id)?.name ?? id;
  };

  const getRoleLabel = (type: string) => {
    if (type === "cny") return "付款人";
    if (type === "forest") return "付出者";
    return "记录人";
  };

  const getRecipientLabel = (type: string) => {
    if (type === "cny") return "相关人";
    if (type === "forest") return "受益者";
    return "相关人";
  };

  // Format date helper for the quote card
  const formatTimeAgo = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      const isToday = new Date().toDateString() === d.toDateString();
      if (isToday) return "今天记下";
      return "前不久";
    } catch (e) {
      return "此前";
    }
  };

  const formatDateTime = (isoStr: string) => {
    try {
      if (!isoStr) return "";
      const d = new Date(isoStr);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const h = String(d.getHours()).padStart(2, '0');
      const min = String(d.getMinutes()).padStart(2, '0');
      return `${y}-${m}-${day} ${h}:${min}`;
    } catch (e) {
      return isoStr;
    }
  };

  const getRecordTypeBadge = (type: string) => {
    switch (type) {
      case "forest":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-[#FFF1E6] text-[#936F00] font-sans font-bold text-[10px] rounded-full border border-[#FFF1E6]/80 shadow-2xs">
            <Coins className="w-3 h-3 text-[#936F00]" />
            {group.equivalentName}
          </span>
        );
      case "cny":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-[#1F8AC0]/10 text-[#1D74A1] font-sans font-bold text-[10px] rounded-full border border-[#1F8AC0]/20">
            ¥ 人民币
          </span>
        );
      case "priceless":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-[#BA1A1A]/10 text-[#BA1A1A] font-sans font-bold text-[10px] rounded-full border border-[#BA1A1A]/20">
            <Heart className="w-3 h-3 text-[#BA1A1A]" />
            无价心意
          </span>
        );
      default:
        return null;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-yellow-100/80 text-yellow-800 text-[9px] font-bold rounded">
            待认同
          </span>
        );
      case "approved":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-green-100 text-green-800 text-[9px] font-bold rounded">
            已认同
          </span>
        );
      case "rejected":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-red-100 text-red-800 text-[9px] font-bold rounded">
            已拒绝
          </span>
        );
      case "revision_requested":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-purple-100 text-purple-800 text-[9px] font-bold rounded">
            请求修改
          </span>
        );
      case "pending_seen":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-sky-100 text-sky-800 text-[9px] font-bold rounded">
            待看见
          </span>
        );
      case "seen":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[9px] font-bold rounded">
            已看见
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-gray-100 text-gray-800 text-[9px] font-bold rounded">
            {status}
          </span>
        );
    }
  };

  const getAmountText = (r: LedgerRecord) => {
    if (r.recordType === "forest") {
      return (
        <span className="text-[#936F00] text-sm">
          {r.amount} <span className="text-[10px] font-sans font-normal text-gray-400">个{group.equivalentName}</span>
        </span>
      );
    }
    if (r.recordType === "cny") {
      return (
        <span className="text-[#1D74A1] text-sm">
          {Number(r.amount || 0).toFixed(2)} <span className="text-[10px] font-sans font-normal text-gray-400">元</span>
        </span>
      );
    }
    return <span className="text-[#BA1A1A] text-xs">无价</span>;
  };

  // 1. Sort records by createdAt desc
  const sortedRecords = [...records].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  // 2. Filter records according to active chip
  const filteredRecords = sortedRecords.filter((r) => {
    if (activeFilter === "deleted") {
      return !!r.deletedAt;
    }
    if (activeFilter === "delete_requested") {
      return r.deletion?.status === "pending" && !r.deletedAt;
    }
    // For all other filters, hide deleted records
    if (r.deletedAt) return false;

    if (activeFilter === "all") return true;
    if (activeFilter === "forest") return r.recordType === "forest";
    if (activeFilter === "cny") return r.recordType === "cny";
    if (activeFilter === "priceless") return r.recordType === "priceless";
    if (activeFilter === "pending") return r.status === "pending" || r.status === "pending_seen";
    if (activeFilter === "approved") return r.status === "approved";
    if (activeFilter === "rejected") return r.status === "rejected";
    if (activeFilter === "seen") return r.status === "seen";
    return true;
  });

  // 3. Group records by Date: "今天", "昨天", "更早"
  const getGroupLabel = (dateStr: string, createdAtStr: string) => {
    try {
      const today = new Date();
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);

      const d = new Date(dateStr || createdAtStr);
      
      const todayStr = today.toDateString();
      const yesterdayStr = yesterday.toDateString();
      const dStr = d.toDateString();

      if (dStr === todayStr) return "今天";
      if (dStr === yesterdayStr) return "昨天";
      return "更早";
    } catch (e) {
      return "更早";
    }
  };

  const groups: { [key: string]: LedgerRecord[] } = {
    "今天": [],
    "昨天": [],
    "更早": []
  };

  filteredRecords.forEach((r) => {
    const groupKey = getGroupLabel(r.date, r.createdAt);
    groups[groupKey].push(r);
  });

  const filterOptions = [
    { id: "all", label: "全部" },
    { id: "forest", label: group.equivalentName },
    { id: "cny", label: "人民币" },
    { id: "priceless", label: "心意" },
    { id: "pending", label: "待认同" },
    { id: "approved", label: "已认同" },
    { id: "rejected", label: "已拒绝" },
    { id: "seen", label: "已看见" },
    { id: "delete_requested", label: "删除申请" },
    { id: "deleted", label: "已删除" }
  ];

  return (
    <div className="space-y-6 select-none animate-fadeIn">
      {/* Title block */}
      <div className="flex justify-between items-center">
        <h2 className="font-serif text-[24px] font-bold text-[#231A0F]">关系总账</h2>
        <div className="w-8 h-8 rounded-full bg-[#e6f4f3] flex items-center justify-center text-[#006A64]">
          ⚖️
        </div>
      </div>

      {/* --- SECTION A: Barley coin ledger diagram --- */}
      <div className="space-y-2">
        <div className="flex items-center space-x-2 text-xs font-bold text-[#8B7E66] uppercase tracking-wider">
          <span>❖</span>
          <span>账目</span>
        </div>

        <div className="bg-white border border-[#E7D2B0] rounded-2xl p-5 space-y-6 text-center shadow-sm">
          {group.members.length >= 2 && memberA && memberB ? (
          <div className="flex items-center justify-center space-x-6 py-2">
            <div className="flex flex-col items-center space-y-1">
              <div className="w-16 h-16 rounded-full border-2 border-[#006A64] p-0.5 overflow-hidden bg-[#FFF9EF]">
                <img
                  src={memberA?.avatarUrl}
                  alt={memberA?.name}
                  className="w-full h-full object-cover rounded-full"
                />
              </div>
              <span className="text-xs font-bold text-[#231A0F] font-serif">{memberA?.name}</span>
            </div>

            {/* Nile flow arrow */}
            <div className="flex-grow flex flex-col items-center justify-center min-w-[50px]">
              <div className="flex space-x-1 mb-1">
                <span className="w-1.5 h-1.5 bg-[#936F00] opacity-40 rounded-full animate-pulse"></span>
                <span className="w-1.5 h-1.5 bg-[#936F00] opacity-70 rounded-full animate-pulse"></span>
                <span className="w-1.5 h-1.5 bg-[#936F00] rounded-full animate-pulse"></span>
              </div>
              <div className="w-full border-b border-dashed border-[#E7D2B0] relative">
                <span className="absolute -top-1.5 right-0 text-[#936F00]">›</span>
              </div>
            </div>

            <div className="flex flex-col items-center space-y-1">
              <div className="w-16 h-16 rounded-full border-2 border-[#936F00] p-0.5 overflow-hidden bg-[#FFF9EF]">
                <img
                  src={memberB?.avatarUrl}
                  alt={memberB?.name}
                  className="w-full h-full object-cover rounded-full"
                />
              </div>
              <span className="text-xs font-bold text-[#231A0F] font-serif">{memberB?.name}</span>
            </div>
          </div>
          ) : (
            <div className="py-4">
              <p className="text-sm text-[#8B7E66]">个人累计 {group.equivalentName}</p>
              <p className="text-2xl font-serif font-bold text-[#006A64]">
                {balances.forestBalances[memberA?.id ?? ""] ?? 0} {group.equivalentName}
              </p>
            </div>
          )}

          {/* Dynamic computed text block */}
          <div className="pt-2 border-t border-[#F1DFC4]/30 space-y-1">
            {group.members.length >= 2 && balances.pairwiseForestDebt ? (
              <>
                <p className="text-sm text-[#8B7E66]">
                  {getMemberName(balances.pairwiseForestDebt.debtorId)} 欠{" "}
                  {getMemberName(balances.pairwiseForestDebt.creditorId)}
                </p>
                <div className="text-3xl font-serif font-extrabold text-[#006A64] py-1">
                  {balances.pairwiseForestDebt.amount}{" "}
                  <span className="text-sm font-sans font-normal text-gray-500">个{group.equivalentName}</span>
                </div>
              </>
            ) : (
              <div className="py-4 space-y-1">
                <p className="text-sm text-[#006A64] font-bold">{group.equivalentName}相互勾平</p>
                <p className="text-xs text-[#8B7E66]">彼此付出同等温柔，互不相欠 🌱</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* --- SECTION B: CNY Money calculations --- */}
      <div className="space-y-2">
        <div className="flex items-center space-x-2 text-xs font-bold text-[#8B7E66] uppercase tracking-wider">
          <span>✉</span>
          <span>人民币往来</span>
        </div>

        {(() => {
          const topCnyMember = group.members.reduce(
            (best, m) => {
              const v = balances.cnyBalances[m.id] ?? 0;
              return v > (balances.cnyBalances[best.id] ?? 0) ? m : best;
            },
            group.members[0]
          );
          const topCnyTotal = balances.cnyBalances[topCnyMember?.id ?? ""] ?? 0;
          const approvedCny = records.filter(
            (r) =>
              r.recordType === "cny" &&
              r.status === "approved" &&
              !r.deletedAt &&
              r.providerId === topCnyMember?.id
          );
          if (topCnyTotal <= 0) {
            return (
              <div className="bg-[#FFF9EF] border border-dashed border-[#E7D2B0] rounded-2xl p-6 text-center text-xs text-[#8B7E66]">
                <div>暂无人民币支出记录。</div>
                <p className="text-[11px] text-[#8B7E66]/80 text-center italic mt-2.5">
                  “仅统计已认同的人民币记录”
                </p>
              </div>
            );
          }
          return (
            <div className="bg-[#FFF9EF] border border-[#E7D2B0] rounded-2xl p-5 flex flex-col shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-[#8B7E66]">{topCnyMember?.name} 已记录人民币支出</h4>
                  <p className="text-[15px] text-[#231A0F] font-serif">
                    <b className="text-lg font-mono font-bold text-[#1D74A1]">
                      {topCnyTotal.toLocaleString("zh-CN")}
                    </b>
                    <span className="text-sm ml-1">元</span>
                  </p>
                </div>
                <div className="w-12 h-12 rounded-full bg-[#1F8AC0]/15 flex items-center justify-center text-[#1F8AC0] flex-shrink-0">
                  <Wallet className="w-5 h-5" />
                </div>
              </div>
              <ul className="text-[11px] text-[#6E7978] space-y-1.5 border-t border-[#F1DFC4]/30 pt-2.5">
                {approvedCny.map((r) => (
                  <li key={r.id} className="flex justify-between gap-2">
                    <span>
                      {r.title}
                      {r.settlementMode === "gift" || r.category === "礼物" ? "（礼物）" : ""}
                      {r.receiverScope === "both" ? " · 双方受益" : " · 宝萝受益"}
                    </span>
                    <span className="font-mono shrink-0">¥{Number(r.amount || 0).toFixed(0)}</span>
                  </li>
                ))}
              </ul>
              
            </div>
          );
        })()}
      </div>

      {/* --- SECTION B2: Jointly Beneficiary stats ("共同受益记录") --- */}
      <div className="space-y-2 animate-fadeIn">
        <div className="flex items-center space-x-2 text-xs font-bold text-[#8B7E66] uppercase tracking-wider">
          <span>👥</span>
          <span>共同受益记录</span>
        </div>

        <div className="bg-white border border-[#E7D2B0] rounded-2xl p-5 space-y-4 shadow-sm text-left">
          <p className="text-[11px] text-[#8B7E66] leading-relaxed">
            双方共同受益的付出记录。已认同的共同受益{group.equivalentName}与人民币支出会按现有规则计入上方余额（共同支出按 50% 分摊）。
          </p>
          <div className="grid grid-cols-2 gap-4">
            {/* Barley Joint Stats */}
            <div className="bg-[#006A64]/5 border border-[#006A64]/10 rounded-xl p-3.5 space-y-1">
              <div className="text-[10px] text-[#006A64] font-bold flex items-center gap-1 font-serif">
                <Coins className="w-3.5 h-3.5 text-[#006A64]" /> {group.equivalentName}共同受益
              </div>
              <div className="text-xl font-serif font-black text-[#006A64]">
                {balances.bothStats?.forestSum || 0} <span className="text-[10px] font-sans font-normal text-gray-500">{group.equivalentName}</span>
              </div>
              <div className="text-[10px] text-[#8B7E66] font-medium">
                共 {balances.bothStats?.forestCount || 0} 条已认同
              </div>
            </div>

            {/* CNY Joint Stats */}
            <div className="bg-[#1F8AC0]/5 border border-[#1F8AC0]/10 rounded-xl p-3.5 space-y-1 font-sans">
              <div className="text-[10px] text-[#1D74A1] font-bold flex items-center gap-1 font-serif">
                ¥ 人民币共同支出
              </div>
              <div className="text-xl font-mono font-bold text-[#1D74A1]">
                {Number(balances.bothStats?.cnySum || 0).toFixed(2)} <span className="text-[10px] font-sans font-normal text-gray-500">元</span>
              </div>
              <div className="text-[10px] text-[#8B7E66] font-medium">
                共 {balances.bothStats?.cnyCount || 0} 条已认同
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* --- SECTION C: priceless momont list --- */}
      <div className="space-y-2">
        <div className="flex items-center space-x-2 text-xs font-bold text-[#8B7E66] uppercase tracking-wider">
          <span>♡</span>
          <span>无价时刻</span>
        </div>

        <div className="bg-[#FFF9EF] border border-[#E7D2B0] rounded-2xl p-5 space-y-4 shadow-sm text-left">
          {/* Header counts block */}
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 pb-1">
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 bg-[#936F00] text-white text-[11px] font-bold rounded-full font-serif w-fit">
              <Flame className="w-3.5 h-3.5 fill-[#ffdf9b] text-[#ffdf9b]" />
              <span>本周被看见的心意：{balances.pricelessStats.witnessedCount} 条</span>
            </div>
            <span className="text-[10px] text-[#BA1A1A]/85 italic bg-[#BA1A1A]/5 px-2.5 py-1 rounded-full border border-[#BA1A1A]/10 w-fit">
              “不计入余额，只记录被看见的瞬间”
            </span>
          </div>

          {/* Golden quote card matching roasted chestnuts spec */}
          <div className="relative bg-white border border-[#E7D2B0]/60 p-4 rounded-xl space-y-3 shadow-inner">
            <Quote className="absolute right-3 top-3 w-8 h-8 text-[#936F00]/10 fill-[#936F00]/5 rotate-180" />

            {balances.pricelessStats.latestPricelessRecord ? (
              <>
                <p className="text-xs text-[#231A0F] font-serif leading-6 italic pr-4">
                  “ {balances.pricelessStats.latestPricelessRecord.description} ”
                </p>
                <div className="text-right text-[10px] text-[#8B7E66] pt-1">
                  — {formatTimeAgo(balances.pricelessStats.latestPricelessRecord.createdAt)} ·{" "}
                  {getMemberName(balances.pricelessStats.latestPricelessRecord.providerId)}记录
                </div>
              </>
            ) : (
              // Hardcoded beautiful golden chestnut default card if database is empty
              <>
                <p className="text-xs text-[#231A0F] font-serif leading-6 italic pr-4">
                  “ 马贵仁在下雨天特意绕路买来了宝萝最喜欢的烤栗子，虽然衣服湿了一半，但栗子拿出来还是热乎乎的。 ”
                </p>
                <div className="text-right text-[10px] text-[#8B7E66] pt-1">
                  — 昨天 19:42 · 宝萝记录
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* --- SECTION D: Detail auditing lists --- */}
      <div className="space-y-4 pt-5 border-t border-[#E7D2B0]/60">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-[18px] font-bold text-[#231A0F] flex items-center gap-2">
            <span>📝 全部明细</span>
            <span className="text-xs bg-[#F1DFC4]/85 text-[#231A0F] px-2.5 py-0.5 rounded-full font-sans font-bold">
              {filteredRecords.length}
            </span>
          </h3>
          <span className="text-[10px] text-[#8B7E66] font-medium font-serif">
            实时汇总
          </span>
        </div>

        {/* Filter chips container */}
        <div className="flex flex-wrap gap-1.5 pb-2">
          {filterOptions.map((opt) => {
            const isSelected = activeFilter === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => setActiveFilter(opt.id as any)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-full border transition-all cursor-pointer ${
                  isSelected
                    ? "bg-[#006A64] text-white border-[#006A64] scale-[1.02] shadow-sm font-bold"
                    : "bg-white text-[#6E7978] hover:text-[#231A0F] border-[#E7D2B0]/90"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Date Grouping Cards View */}
        {filteredRecords.length === 0 ? (
          <div className="bg-[#FFF9EF]/80 border border-dashed border-[#E7D2B0] rounded-2xl py-12 px-4 text-center text-xs text-[#8B7E66] space-y-2">
            <div>🔎 暂无符合该筛选条件的明细记录</div>
            <p className="text-[10px] text-gray-400">可以尝试切换其他分类或状态筛选标签</p>
          </div>
        ) : (
          <div className="space-y-6">
            {["今天", "昨天", "更早"].map((groupName) => {
              const groupRecs = groups[groupName] || [];
              if (groupRecs.length === 0) return null;

              return (
                <div key={groupName} className="space-y-3">
                  {/* Group Date Header */}
                  <div className="flex items-center space-x-2">
                    <div className="w-1.5 h-1.5 bg-[#006A64] rounded-full"></div>
                    <span className="text-xs font-bold text-[#8B7E66] tracking-wider uppercase font-serif">
                      {groupName} · {groupRecs.length} 条记录
                    </span>
                    <div className="flex-grow border-b border-[#E7D2B0]/30 border-dashed"></div>
                  </div>

                  {/* Group Cards Container */}
                  <div className="space-y-3">
                    {groupRecs.map((r) => {
                      return (
                        <div
                          key={r.id}
                          className={`bg-[#FFF9EF] hover:bg-[#FFF3E6] border ${
                            r.deletedAt ? "border-red-200 opacity-80" : "border-[#E7D2B0]"
                          } rounded-2xl p-4 space-y-3 transition-colors shadow-xs`}
                        >
                          {/* Top row: Badge type & Status */}
                          <div className="flex justify-between items-center">
                            <div className="flex items-center space-x-2">
                              {getRecordTypeBadge(r.recordType)}
                            </div>
                            <div className="flex items-center gap-1.5">
                              {r.deletedAt ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-red-100 text-red-800 text-[9px] font-bold rounded">
                                  已被删除
                                </span>
                              ) : (
                                <>
                                  {r.revision?.status === "pending" && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-100 text-amber-800 text-[9px] font-bold rounded">
                                      待认同修改申请
                                    </span>
                                  )}
                                  {getStatusBadge(r.status)}
                                </>
                              )}
                            </div>
                          </div>

                          {/* Title and Value display value */}
                          <div className="flex justify-between items-baseline pt-1">
                            <h4 className="font-serif text-[15px] font-bold text-[#231A0F] leading-tight flex-grow pr-3">
                              {r.title}
                            </h4>
                            <div className="font-serif font-black text-right min-w-[102px]">
                              {getAmountText(r)}
                            </div>
                          </div>

                          {/* Description box */}
                          <p className="text-xs text-[#6E7978] bg-white/75 p-2.5 rounded-xl border border-dashed border-[#E7D2B0]/45 leading-5 font-sans">
                            {r.description}
                          </p>

                          {r.recordType === "forest" && r.valuation && (
                            <ValuationBadgePanel
                              valuation={r.valuation}
                              equivalentName={group.equivalentName}
                            />
                          )}

                          {/* Key providers & beneficiaries info */}
                          <div className="grid grid-cols-2 gap-2 text-[11px] text-[#8B7E66] border-t border-[#F1DFC4]/30 pt-2.5">
                            <div className="flex items-center space-x-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-orange-400"></span>
                              <span>
                                {getRoleLabel(r.recordType)}: <b>{getMemberName(r.providerId)}</b>
                              </span>
                            </div>
                            <div className="flex items-center space-x-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-teal-400"></span>
                              <span>
                                {getRecipientLabel(r.recordType)}: <b>{getMemberName(r.receiverScope)}</b>
                              </span>
                            </div>
                          </div>

                          {/* Both stats explanation banner */}
                          {r.receiverScope === "both" && r.recordType !== "priceless" && (
                            <div className="text-[11px] text-[#006A64] bg-[#006A64]/5 border border-[#006A64]/10 rounded-xl p-2.5 mt-2 space-y-1 font-sans">
                              <div className="flex items-center justify-between font-bold">
                                <span>👥 双方受益，按一半计入结算</span>
                                <span className="text-xs bg-[#006A64]/10 px-1.5 py-0.5 rounded text-[10px]">平摊 50%</span>
                              </div>
                              <p className="text-[10px] text-[#8B7E66]">
                                {getMemberName(
                                  group.members.find((m) => m.id !== r.providerId)?.id ?? ""
                                )}承担一半：
                                <span className="font-bold text-[#006A64] ml-1">
                                  {r.recordType === "forest" 
                                    ? `${((r.amount || 0) / 2).toFixed(1)} 个${group.equivalentName}`
                                    : `¥${((r.amount || 0) / 2).toFixed(2)}`}
                                </span>
                              </p>
                            </div>
                          )}

                          {/* Detailed Timestamp Tracking audit blocks */}
                          <div className="text-[10px] space-y-1 bg-white/30 rounded-lg p-2 text-gray-400 font-mono">
                            <div className="flex items-center justify-between">
                              <span>📅 发生日期:</span>
                              <span className="text-[#231A0F]">{r.date}</span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span>⏱ 创建时间:</span>
                              <span className="text-[#231A0F]">{formatDateTime(r.createdAt)}</span>
                            </div>

                            {/* Approval Stamp Trace info */}
                            {r.status === "approved" && r.approval?.approvedAt && (
                              <div className="flex items-center justify-between text-green-700 bg-green-50/70 py-0.5 px-2 rounded mt-1.5 font-sans animate-fadeIn">
                                <span>✦ 确认追溯:</span>
                                <span className="text-[9px] font-bold">
                                  由 【{getMemberName(r.approval?.approvedBy || "")}】 认同 · {formatDateTime(r.approval?.approvedAt)}
                                </span>
                              </div>
                            )}

                            {/* Seen Stamp Trace info */}
                            {r.status === "seen" && r.approval?.seenAt && (
                              <div className="flex items-center justify-between text-[#006A64] bg-[#e6f4f3]/70 py-0.5 px-2 rounded mt-1.5 font-sans animate-fadeIn">
                                <span>✦ 望见追溯:</span>
                                <span className="text-[9px] font-bold">
                                  由 【{getMemberName(r.approval?.seenBy || "")}】 望见 · {formatDateTime(r.approval?.seenAt)}
                                </span>
                              </div>
                            )}

                            {/* Rejected Stamp Trace info & Rejection reason */}
                            {r.status === "rejected" && r.approval?.rejectedAt && (
                              <div className="flex flex-col text-red-700 bg-red-50/70 py-1 px-2 rounded mt-1.5 font-sans animate-fadeIn space-y-1">
                                <div className="flex items-center justify-between">
                                  <span>✦ 退回追溯:</span>
                                  <span className="text-[9px] font-bold">
                                    由 【{getMemberName(r.approval?.rejectedBy || "")}】 退回 · {formatDateTime(r.approval?.rejectedAt)}
                                  </span>
                                </div>
                                  {r.approval?.rejectionReason && (
                                  <div className="text-[9px] text-red-600 italic font-serif text-left border-t border-red-200/40 pt-1 mt-0.5">
                                    退回原因：“ {r.approval?.rejectionReason} ”
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                          {/* Revision History Trace visual block */}
                          {r.revision && (
                            <div className="pt-2 text-[10px] text-gray-500 space-y-1 block max-w-full text-left">
                              <div className="flex items-center justify-between font-bold text-[#8B7E66] uppercase text-[9px] tracking-wider mb-1">
                                <span>⚙️ 账目变更记录 (Revision History)</span>
                              </div>
                              
                              <div className="grid grid-cols-2 gap-2 font-mono text-gray-400 bg-black/[0.02] p-2 rounded-lg border border-[#E7D2B0]/20">
                                <div>申请人: <span className="text-[#231A0F]">{getMemberName(r.revision.proposedBy)}</span></div>
                                <div>变更时间: <span className="text-[#231A0F]">{formatDateTime(r.revision.proposedAt)}</span></div>
                                <div>
                                  变更状态:{" "}
                                  <span className={`font-bold px-1.5 py-0.5 rounded text-[9px] ${
                                    r.revision.status === "pending" 
                                      ? "bg-amber-100 text-amber-800" 
                                      : r.revision.status === "approved" 
                                        ? "bg-green-100 text-green-800"
                                        : "bg-red-100 text-red-800"
                                  }`}>
                                    {r.revision.status === "pending" ? "待确认" : r.revision.status === "approved" ? "已同意" : "已拒绝"}
                                  </span>
                                </div>
                                {r.revision.status === "approved" && r.revision.approvedAt && (
                                  <div className="col-span-2 text-green-700">同意人: <span className="font-bold">{getMemberName(r.revision.approvedBy || "")}</span> ({formatDateTime(r.revision.approvedAt)})</div>
                                )}
                                {r.revision.status === "rejected" && r.revision.rejectedAt && (
                                  <div className="col-span-2 text-red-700">拒绝人: <span className="font-bold">{getMemberName(r.revision.rejectedBy || "")}</span> ({formatDateTime(r.revision.rejectedAt)})</div>
                                )}
                              </div>

                              {/* Diff Comparison inside All Details */}
                              {r.revision.status === "pending" && (
                                <div className="mt-1.5 bg-[#FFF1E6]/80 p-2 rounded-lg border border-[#E7D2B0] text-[10px]">
                                  <div className="font-bold text-[#A75D00] mb-1">建议修改项:</div>
                                  <div className="space-y-0.5">
                                    {r.revision.title && r.revision.title !== r.title && (
                                      <div>标题: {r.title} ➔ <span className="font-bold text-green-700">{r.revision.title}</span></div>
                                    )}
                                    {r.revision.amount !== undefined && r.revision.amount !== r.amount && (
                                      <div>数量: {r.recordType === "forest" ? `${r.amount}${group.equivalentName}` : `¥${r.amount}`} ➔ <span className="font-bold text-green-700">{r.recordType === "forest" ? `${r.revision.amount}${group.equivalentName}` : `¥${r.revision.amount}`}</span></div>
                                    )}
                                    {r.revision.description && r.revision.description !== r.description && (
                                      <div>说明: “{r.description}” ➔ <span className="font-bold text-green-700">“{r.revision.description}”</span></div>
                                    )}
                                    {r.revision.category && r.revision.category !== r.category && (
                                      <div>分类: {r.category} ➔ <span className="font-bold text-green-700">{r.revision.category}</span></div>
                                    )}
                                    {r.revision.receiverScope && r.revision.receiverScope !== r.receiverScope && (
                                      <div>受益人: {getMemberName(r.receiverScope)} ➔ <span className="font-bold text-green-700">{getMemberName(r.revision.receiverScope)}</span></div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Delete Request History Trace visual block */}
                          {r.deletion && (
                            <div className="pt-2 text-[10px] text-gray-500 space-y-1 block max-w-full text-left">
                              <div className="flex items-center justify-between font-bold text-red-600 uppercase text-[9px] tracking-wider mb-1">
                                <span>🗑️ 账目删除申请记录 (Delete Request)</span>
                              </div>
                              
                              <div className="grid grid-cols-2 gap-2 font-mono text-gray-400 bg-black/[0.02] p-2 rounded-lg border border-red-200/20">
                                <div>申请人: <span className="text-[#231A0F]">{getMemberName(r.deletion.requestedBy)}</span></div>
                                <div>申请时间: <span className="text-[#231A0F]">{formatDateTime(r.deletion.requestedAt)}</span></div>
                                <div>
                                  申请状态:{" "}
                                  <span className={`font-bold px-1.5 py-0.5 rounded text-[9px] ${
                                    r.deletion.status === "pending" 
                                      ? "bg-amber-100 text-amber-800" 
                                      : r.deletion.status === "approved" 
                                        ? "bg-red-100 text-red-800"
                                        : "bg-gray-100 text-gray-800"
                                  }`}>
                                    {r.deletion.status === "pending" ? "待确认" : r.deletion.status === "approved" ? "已同意删除" : "已拒绝删除"}
                                  </span>
                                </div>
                                {r.deletion.reason && (
                                  <div className="col-span-2 text-gray-600 italic">
                                    原因: “ {r.deletion.reason} ”
                                  </div>
                                )}
                                {r.deletion.status === "approved" && r.deletion.approvedBy && (
                                  <div className="col-span-2 text-red-700">同意删除人: <span className="font-bold">{getMemberName(r.deletion.approvedBy || "")}</span> ({formatDateTime(r.deletion.approvedAt)})</div>
                                )}
                                {r.deletion.status === "rejected" && r.deletion.rejectedBy && (
                                  <div className="col-span-2 text-gray-500">拒绝删除人: <span className="font-bold">{getMemberName(r.deletion.rejectedBy || "")}</span> ({formatDateTime(r.deletion.rejectedAt)})</div>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Action Section inside "全部明细" */}
                          <div className="flex items-center justify-between border-t border-[#F1DFC4]/30 pt-3 mt-1.5 flex-wrap gap-2 text-xs">
                            {r.deletedAt ? (
                              <div className="w-full bg-red-50 text-red-800 border border-red-200/50 rounded-xl p-3 space-y-1 text-left">
                                <div className="font-bold text-[11px] flex items-center gap-1 text-red-700">
                                  <span>🚫 该记录已被软删除</span>
                                </div>
                                <div className="grid grid-cols-2 gap-2 text-[10px] text-gray-500 font-mono">
                                  <div>删除时间: {formatDateTime(r.deletedAt)}</div>
                                  <div>删除人: {getMemberName(r.deletedBy || "")}</div>
                                </div>
                                {r.deleteReason && (
                                  <div className="text-[10px] text-gray-500 mt-1 bg-white/70 p-1.5 rounded border border-red-100 italic">
                                    删除原因: “ {r.deleteReason} ”
                                  </div>
                                )}
                              </div>
                            ) : (
                              <>
                                {/* Bilateral deletion check */}
                                {r.deletion?.status === "pending" ? (
                                  r.deletion.requestedBy !== currentUser?.id ? (
                                    <div className="w-full flex items-center justify-between bg-red-50/80 border border-red-200 rounded-xl p-2.5">
                                      <div className="text-left">
                                        <span className="text-[11px] text-red-700 font-bold block">⚠️ 对方申请删除此账目 </span>
                                        {r.deletion.reason && (
                                          <span className="text-[10px] text-red-600 font-serif block mt-0.5">
                                            原因：“{r.deletion.reason}”
                                          </span>
                                        )}
                                      </div>
                                      <div className="flex space-x-2 shrink-0">
                                        <button
                                          onClick={() => approveDeleteRecord(r.id)}
                                          className="px-2.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-[10px] font-bold cursor-pointer transition-colors"
                                        >
                                          同意删除
                                        </button>
                                        <button
                                          onClick={() => rejectDeleteRecord(r.id)}
                                          className="px-2.5 py-1.5 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg text-[10px] font-semibold cursor-pointer transition-colors"
                                        >
                                          拒绝删除
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    <span className="text-[10px] text-[#A75D00] bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-full font-bold">
                                      ⏳ 已提交删除申请，等待对方确认
                                    </span>
                                  )
                                ) : r.revision?.status === "pending" && r.revision.proposedBy !== currentUser?.id ? (
                                  <div className="w-full flex items-center justify-between bg-[#FFF1E6] border border-[#E7D2B0]/80 rounded-xl p-2.5">
                                    <span className="text-[11px] text-[#A75D00] font-bold">⚠️ 对方已修改，待你确认 </span>
                                    <div className="flex space-x-2">
                                      <button
                                        onClick={() => approveRevision(r.id)}
                                        className="px-2 py-1 bg-[#006A64] text-white rounded text-[10px] font-bold cursor-pointer hover:bg-[#005550]"
                                      >
                                        同意修改
                                      </button>
                                      <button
                                        onClick={() => rejectRevision(r.id)}
                                        className="px-2 py-1 bg-[#BA1A1A]/10 text-[#BA1A1A] rounded text-[10px] font-semibold cursor-pointer hover:bg-red-100"
                                      >
                                        拒绝修改
                                      </button>
                                    </div>
                                  </div>
                                ) : r.revision?.status === "pending" && r.revision.proposedBy === currentUser?.id ? (
                                  <span className="text-[10px] text-[#8B7E66] bg-gray-100 px-2.5 py-1 rounded-full font-bold">
                                    ⏳ 已提交修改，等待对方确认
                                  </span>
                                ) : (
                                  <div className="flex space-x-2 ml-auto w-full justify-end">
                                    <button
                                      onClick={() => setEditingRecord(r)}
                                      className="flex items-center space-x-1 px-3 py-1.5 bg-[#F1DFC4]/40 hover:bg-[#F1DFC4]/75 text-[#231A0F] rounded-xl text-[11px] font-semibold transition-colors cursor-pointer"
                                    >
                                      <Edit2 className="w-3 h-3" />
                                      <span>修改</span>
                                    </button>
                                    <button
                                      onClick={() => setDeletingRecord(r)}
                                      className="flex items-center space-x-1 px-3 py-1.5 bg-red-50 hover:bg-red-100 text-[#BA1A1A] rounded-xl text-[11px] font-bold transition-colors cursor-pointer"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                      <span>删除</span>
                                    </button>
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Edit Record revision Proposal Modal */}
      <EditRecordModal
        isOpen={!!editingRecord}
        onClose={() => setEditingRecord(null)}
        record={editingRecord}
        onSave={handleSaveRevision}
      />

      {/* Delete soft confirmation Modal */}
      <DeleteConfirmationModal
        isOpen={!!deletingRecord}
        onClose={() => setDeletingRecord(null)}
        record={deletingRecord}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};
