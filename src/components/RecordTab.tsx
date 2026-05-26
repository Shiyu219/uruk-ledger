/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useLedger } from "../context/AppContext";
import { parseRecordsWithAI, estimateRecordValueWithAI, AiQuotaExceeded } from "../api/ai";
import { LedgerRecord, RecordType, RecordValuation, EstimateResult } from "../types";
import { Sparkles, Trash2, Edit2, Check, RefreshCw, Send, HelpCircle, Coins, Heart, Calendar, PlusCircle, AlertTriangle, Clock, Scale, MessageCircle } from "lucide-react";
import type { WechatDraft } from "../types";
import { EditRecordModal } from "./EditRecordModal";
import { EstimateValuationModal, ValuationDetailCard } from "./EstimateValuationModal";

export const RecordTab: React.FC = () => {
  const {
    currentUser,
    opponentUser,
    addMultipleRecords,
    records,
    group,
    members,
    serviceRates,
    resubmitRecord,
    softDeleteRecord,
    isSingleLedger,
    isDualLedger,
    setAiStatus,
    setUpgradeMessage,
    wechatDrafts,
    dismissWechatDraft,
    consumeWechatDraft,
    dataMode,
  } = useLedger();

  const [resubmittingRecord, setResubmittingRecord] = useState<LedgerRecord | null>(null);
  const [deletingRejectedRecord, setDeletingRejectedRecord] = useState<LedgerRecord | null>(null);
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<"all" | RecordType>("all");
  const [inputText, setInputText] = useState("");
  const [isParsing, setIsParsing] = useState(false);
  const [drafts, setDrafts] = useState<any[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState("");

  // Temp inline edit state
  const [editTitle, setEditTitle] = useState("");
  const [editAmount, setEditAmount] = useState<number | undefined>(undefined);
  const [editDesc, setEditDesc] = useState("");
  const [editType, setEditType] = useState<RecordType>("forest");
  const [editProvider, setEditProvider] = useState("");
  const [editReceiverScope, setEditReceiverScope] = useState<string>("self");

  // Manual entry forms state
  const [manualType, setManualType] = useState<RecordType>("forest");
  const [mProvider, setMProvider] = useState(currentUser?.id ?? "");
  const [mReceiverScope, setMReceiverScope] = useState<string>(
    isSingleLedger ? "self" : opponentUser?.id ?? "both"
  );
  const [mDate, setMDate] = useState(new Date().toISOString().split("T")[0]);

  // Specific form states
  const [forestTitle, setForestTitle] = useState("");
  const [forestAmount, setForestAmount] = useState<number>(3);
  const [forestDesc, setForestDesc] = useState("");
  const [forestCategory, setForestCategory] = useState("生活协助");

  const [cnyTitle, setCnyTitle] = useState("");
  const [cnyAmount, setCnyAmount] = useState<string>("");
  const [cnyDesc, setCnyDesc] = useState("");
  const [cnyCategory, setCnyCategory] = useState("日用支出");

  const [pricelessTitle, setPricelessTitle] = useState("");
  const [pricelessDesc, setPricelessDesc] = useState("");
  const [pricelessTag, setPricelessTag] = useState("心动");

  const [estimateModalOpen, setEstimateModalOpen] = useState(false);
  const [estimateLoading, setEstimateLoading] = useState(false);
  const [estimateResult, setEstimateResult] = useState<EstimateResult | null>(null);
  const [pendingValuation, setPendingValuation] = useState<RecordValuation | null>(null);

  // Default placeholder to inspire users
  const defaultPlaceholder = `比如：我今天帮他把论文又修了一版，想记 6 个${group.equivalentName}；马贵仁今天付了晚餐 128 元，还送给宝萝一只 1000 元的手镯。`;

  // When provider changes, receiver toggles automatically to maintain pair consistency
  const handleProviderChange = (id: string) => {
    if (!currentUser) return;
    setMProvider(id);
    if (isSingleLedger) {
      setMReceiverScope("self");
      return;
    }
    if (opponentUser) {
      setMReceiverScope(id === currentUser.id ? opponentUser.id : currentUser.id);
    }
  };

  const getMemberName = (id: string) => {
    if (id === "both") return "双方";
    if (id === "self") return "自己";
    return members.find((m) => m.id === id)?.name ?? id;
  };

  const handleAISplit = async () => {
    if (!currentUser) return;
    const freeText = inputText.trim();
    if (!freeText) {
      setSuccessMsg("请先写下一点内容，再让 AI 帮你拆分。");
      return;
    }
    setIsParsing(true);
    setSuccessMsg("");
    try {
      const approvedRecords = records.filter(
        (r) => r.status === "approved" && !r.deletedAt
      );
      const other = opponentUser ?? currentUser;
      const { drafts: parsedDrafts, aiUnavailable, billingError } = await parseRecordsWithAI(freeText, {
        providerId: currentUser.id,
        receiverId: isSingleLedger ? "self" : other.id,
        currentUserId: currentUser.id,
        currentUserName: currentUser.name,
        otherMemberId: other.id,
        otherMemberName: other.name,
        date: new Date().toISOString().split("T")[0],
        group,
        members: group.members,
        serviceRates,
        approvedRecords,
      });

      const batchId = Date.now();
      const withTempIds = parsedDrafts.map((d, index) => ({
        ...d,
        tempId: "draft-ai-" + index + "-" + batchId,
        receiverScope: d.receiverScope ?? d.receiverId ?? (isSingleLedger ? "self" : other.id),
        date: d.date ?? new Date().toISOString().split("T")[0],
      }));

      setDrafts((prev) => {
        const manual = prev.filter((d) => !String(d.tempId).startsWith("draft-ai-"));
        return [...manual, ...withTempIds];
      });
      if (billingError) {
        setUpgradeMessage(billingError);
        void setAiStatus("failed");
        setSuccessMsg("本月 AI 额度已用完，已保留原文供手动整理。");
      } else if (aiUnavailable) {
        void setAiStatus("failed");
        setSuccessMsg("AI 暂时不可用，已保留原文，请手动整理。");
      } else {
        void setAiStatus("enabled");
        setSuccessMsg(
          `✨ AI 成功识别并拆分出 ${parsedDrafts.length} 条记录，已加入下方待提交草稿。`
        );
        setInputText("");
      }
    } catch (e) {
      if (e instanceof AiQuotaExceeded) {
        setUpgradeMessage(e.message);
        setSuccessMsg("⚠️ " + e.message);
      } else {
        console.error(e);
        setSuccessMsg("⚠️ 解析失败，请重试或直接手动填写。");
      }
    } finally {
      setIsParsing(false);
    }
  };

  const buildForestHistoryContext = () => {
    const approvedRecords = records.filter(
      (r) => r.recordType === "forest" && r.status === "approved" && !r.deletedAt
    );
    const recentRecords = records
      .filter((r) => r.recordType === "forest" && !r.deletedAt)
      .slice(0, 20);
    return { approvedRecords, recentRecords };
  };

  const runEstimate = async () => {
    if (!currentUser) return;
    const title = forestTitle.trim();
    if (!title) {
      setSuccessMsg("⚠️ 请先填写项目名称，再进行 AI 估值。");
      return;
    }

    setEstimateModalOpen(true);
    setEstimateLoading(true);
    setEstimateResult(null);

    try {
      const result = await estimateRecordValueWithAI({
        draft: {
          recordType: "forest",
          providerId: mProvider,
          receiverScope: mReceiverScope,
          title,
          description: forestDesc.trim() || `${getMemberName(mProvider)}完成了相关劳动`,
          category: forestCategory,
          date: mDate,
        },
        context: {
          group,
          members: group.members,
          serviceRates,
          ...buildForestHistoryContext(),
        },
      });
      setEstimateResult(result);
    } catch (e) {
      if (e instanceof AiQuotaExceeded) {
        setUpgradeMessage(e.message);
        setSuccessMsg("⚠️ " + e.message);
      } else {
        console.error(e);
      }
      setEstimateResult(null);
      setEstimateModalOpen(false);
    } finally {
      setEstimateLoading(false);
    }
  };

  const handleAdoptEstimate = () => {
    if (!estimateResult) return;
    setForestAmount(Math.max(1, Math.round(estimateResult.suggestedAmount)));
    setPendingValuation({
      suggestedAmount: estimateResult.suggestedAmount,
      minAmount: estimateResult.minAmount,
      maxAmount: estimateResult.maxAmount,
      confidence: estimateResult.confidence,
      reasons: estimateResult.reasons,
      explanation: estimateResult.explanation,
      sources: estimateResult.sources ?? [],
      generatedAt: estimateResult.generatedAt ?? new Date().toISOString(),
      externalReferences: estimateResult.externalReferences ?? [],
    });
    setEstimateModalOpen(false);
    setSuccessMsg(`✨ 已填入建议 ${estimateResult.suggestedAmount} 个${group.equivalentName}，可继续调整后添加到草稿。`);
  };

  const handleAddManualDraft = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    let newDraft: any = {
      tempId: "draft-manual-" + Date.now(),
      recordType: manualType,
      providerId: mProvider,
      receiverScope: mReceiverScope,
      date: mDate || new Date().toISOString().split("T")[0],
    };

    if (manualType === "forest") {
      const title = forestTitle.trim() || "劳作付出";
      newDraft.title = title;
      newDraft.amount = Number(forestAmount) || 1;
      newDraft.description = forestDesc.trim() || `${getMemberName(mProvider)}完成了劳作`;
      newDraft.category = forestCategory;
      if (pendingValuation) {
        newDraft.valuation = pendingValuation;
      }
      
      // Reset Barley
      setForestTitle("");
      setForestDesc("");
      setPendingValuation(null);
    } else if (manualType === "cny") {
      const title = cnyTitle.trim() || "日常共同支出";
      newDraft.title = title;
      newDraft.amount = Number(cnyAmount) || 0;
      newDraft.description = cnyDesc.trim() || `${getMemberName(mProvider)}支付了共同款项`;
      newDraft.category = cnyCategory;
      newDraft.settlementMode = cnyCategory === "礼物" ? "gift" : "settle";
      
      // Reset CNY
      setCnyTitle("");
      setCnyAmount("");
      setCnyDesc("");
    } else {
      const title = pricelessTitle.trim() || "温暖瞬间";
      newDraft.title = title;
      newDraft.description = pricelessDesc.trim() || "细节让人温暖的瞬间";
      newDraft.category = pricelessTag; // tag acts as category
      
      // Reset Priceless
      setPricelessTitle("");
      setPricelessDesc("");
    }

    setDrafts((prev) => [...prev, newDraft]);
    setSuccessMsg("✨ 已成功手动添加一笔记录到下方草稿区。");
    // Clear message helper
    setTimeout(() => {
      setSuccessMsg((current) => current.startsWith("✨ 已成功手动添加") ? "" : current);
    }, 4000);
  };

  const handleDeleteDraft = (tempId: string) => {
    setDrafts(drafts.filter((d) => d.tempId !== tempId));
  };

  const startEditDraft = (draft: any) => {
    setEditingId(draft.tempId);
    setEditTitle(draft.title);
    setEditAmount(draft.amount);
    setEditDesc(draft.description);
    setEditType(draft.recordType);
    setEditProvider(draft.providerId);
    setEditReceiverScope(draft.receiverScope || (draft.receiverId as any) || "both");
  };

  const saveEditDraft = (tempId: string) => {
    setDrafts(
      drafts.map((d) => {
        if (d.tempId !== tempId) return d;
        return {
          ...d,
          title: editTitle,
          recordType: editType,
          amount: editType === "priceless" ? undefined : editAmount,
          description: editDesc,
          providerId: editProvider,
          receiverScope: editReceiverScope,
          receiverId: editReceiverScope === "both" ? "both" : editReceiverScope
        };
      })
    );
    setEditingId(null);
  };

  const handleQuickPreset = (presetText: string) => {
    setInputText(presetText);
  };

  const handleSubmitAll = () => {
    if (drafts.length === 0 || !currentUser) return;

    const recordsToSubmit = drafts.map((d) => {
      const actualScope =
        d.receiverScope || (d.receiverId as string) || (isSingleLedger ? "self" : "both");

      return {
        recordType: d.recordType as RecordType,
        providerId: d.providerId,
        receiverScope: actualScope,
        date: d.date || new Date().toISOString().split("T")[0],
        title: d.title,
        description: d.description,
        amount: d.amount,
        category: d.category || (d.recordType === "forest" ? "生活协助" : d.recordType === "cny" ? "人民币支出" : "无价心意"),
        createdBy: currentUser.id,
        ...(d.valuation ? { valuation: d.valuation } : {}),
        ...(d.recordType === "cny"
          ? {
              settlementMode:
                d.settlementMode || (d.category === "礼物" ? "gift" : "settle"),
            }
          : {}),
      };
    });

    addMultipleRecords(recordsToSubmit);
    setSuccessMsg(
      isDualLedger
        ? `🎉 已提交 ${drafts.length} 条记录，等待对方在「待认同」中确认。`
        : `🎉 已保存 ${drafts.length} 条记录。`
    );
    setDrafts([]);
    setInputText("");
  };

  if (!currentUser || !group) return null;

  const getRecordTypeBadge = (type: RecordType) => {
    switch (type) {
      case "forest":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#006A64]/10 text-[#006A64] text-xs font-bold rounded-full border border-[#006A64]/10">
            <Coins className="w-3.5 h-3.5" />
            {group.equivalentName}
          </span>
        );
      case "cny":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#1F8AC0]/10 text-[#1D74A1] text-xs font-bold rounded-full border border-[#1F8AC0]/10">
            ¥ 人民币
          </span>
        );
      case "priceless":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#BA1A1A]/10 text-[#BA1A1A] text-xs font-bold rounded-full border border-[#BA1A1A]/10">
            <Heart className="w-3.5 h-3.5" />
            无价心意
          </span>
        );
    }
  };

  const importWechatDraft = (wx: WechatDraft) => {
    const batchId = Date.now();
    const mapped = (wx.items as Record<string, unknown>[]).map((item, index) => ({
      ...item,
      tempId: `wechat-import-${wx.id}-${index}-${batchId}`,
      recordType: (item.recordType as RecordType) ?? "forest",
      providerId: String(item.providerId ?? currentUser?.id ?? ""),
      receiverScope: item.receiverScope ?? item.receiverId ?? "self",
      title: String(item.title ?? "待整理"),
      description: String(item.description ?? wx.sourceText),
      date: String(item.date ?? new Date().toISOString().split("T")[0]),
    }));
    setDrafts((prev) => [...mapped, ...prev]);
    if (dataMode === "cloud") void consumeWechatDraft(wx.id);
    setSuccessMsg(`已从微信聊天导入 ${mapped.length} 条到待提交草稿`);
  };

  // Filter drafts according to the category selector
  const filteredDrafts = drafts.filter((d) => {
    if (activeCategoryFilter === "all") return true;
    return d.recordType === activeCategoryFilter;
  });

  return (
    <div className="space-y-6 select-none animate-fadeIn">
      {wechatDrafts.length > 0 && (
        <div className="bg-[#e6f4f3]/40 border border-[#006A64]/25 rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-[#006A64]" />
            <h3 className="font-serif text-sm font-bold text-[#006A64]">来自微信聊天的记录</h3>
          </div>
          <p className="text-[10px] text-[#6E7978]">
            服务号里发送的文字会出现在这里。导入后可编辑、删除，再提交；双人账本仍需对方认同。
          </p>
          {wechatDrafts.map((wx) => (
            <div key={wx.id} className="bg-white border border-[#E7D2B0] rounded-xl p-3 space-y-2">
              <p className="text-[10px] text-[#8B7E66]">{new Date(wx.createdAt).toLocaleString()}</p>
              <p className="text-xs text-[#231A0F] leading-relaxed">「{wx.sourceText}」</p>
              <p className="text-[10px] text-[#006A64]">
                {wx.kind === "raw_text"
                  ? "待整理原文"
                  : `AI 已拆分 ${wx.items.length} 条草稿`}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => importWechatDraft(wx)}
                  className="flex-1 py-2 bg-[#006A64] text-white text-[10px] font-bold rounded-lg cursor-pointer"
                >
                  加入待提交
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (dataMode === "cloud") void dismissWechatDraft(wx.id);
                  }}
                  className="px-3 py-2 border border-[#E7D2B0] text-[10px] rounded-lg cursor-pointer"
                >
                  忽略
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 1. Top Category Filter (stretching across the page view) */}
      <div className="flex bg-[#F1DFC4]/40 p-1.5 rounded-xl border border-[#E7D2B0]">
        {[
          { key: "all", label: "全部" },
          { key: "forest", label: group.equivalentName },
          { key: "cny", label: "人民币" },
          { key: "priceless", label: "心意" }
        ].map((item) => (
          <button
            key={item.key}
            onClick={() => setActiveCategoryFilter(item.key as any)}
            className={`flex-1 text-center py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              activeCategoryFilter === item.key
                ? "bg-[#006A64] text-white shadow-sm font-bold"
                : "text-[#6E7978] hover:text-[#231A0F]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* 2. Upper Part: Free Input Area */}
      <div className="bg-white rounded-2xl border border-[#E7D2B0] p-5 space-y-4 shadow-sm text-left relative">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[#006A64]">✨</span>
            <h3 className="font-serif text-[17px] font-bold text-[#231A0F]">随手写下今天发生的事</h3>
          </div>
          <p className="text-[11px] text-[#8B7E66]">可以一次写很多件事，AI 会帮你拆分成记录。</p>
        </div>

        <div className="bg-[#FFF9EF]/45 p-3 rounded-xl border border-[#E7D2B0]/40 shadow-inner">
          <textarea
            rows={4}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={defaultPlaceholder}
            className="w-full text-sm leading-relaxed text-[#231A0F] border-none bg-transparent placeholder-gray-400 focus:outline-none resize-none font-sans"
          />
        </div>

        {/* Quick Suggest presets */}
        <div className="flex flex-wrap gap-2 pt-1">
          <span className="text-[10px] text-[#8B7E66] font-semibold flex items-center pr-1 uppercase tracking-wider">
            快捷示例：
          </span>
          <button
            onClick={() => handleQuickPreset(`今天帮他把书稿和预审单整理了一遍，想记 4 个${group.equivalentName}；他还留了一段关于练习平衡感的写作建议，我想记 0.5 个${group.equivalentName}。`)}
            className="text-[10px] px-2.5 py-1 bg-[#F1DFC4]/30 hover:bg-[#F1DFC4]/50 border border-[#E7D2B0]/80 text-[#231A0F] rounded-lg cursor-pointer transition-colors font-medium"
          >
            📝 书稿与写作建议
          </button>
          <button
            onClick={() => handleQuickPreset(`凌晨他去机场接我，我想记 3 个${group.equivalentName}；今天论文终于定稿发邮件了，想记 10 个${group.equivalentName}。`)}
            className="text-[10px] px-2.5 py-1 bg-[#F1DFC4]/30 hover:bg-[#F1DFC4]/50 border border-[#E7D2B0]/80 text-[#231A0F] rounded-lg cursor-pointer transition-colors font-medium"
          >
            🌲 接机与定稿
          </button>
          <button
            onClick={() =>
              handleQuickPreset(
                "马贵仁今天付了晚餐 128 元，还送给宝萝一只 1000 元的手镯。"
              )
            }
            className="text-[10px] px-2.5 py-1 bg-[#F1DFC4]/30 hover:bg-[#F1DFC4]/50 border border-[#E7D2B0]/80 text-[#231A0F] rounded-lg cursor-pointer transition-colors font-medium"
          >
            💴 晚餐与礼物
          </button>
        </div>

        <div className="flex justify-end pt-1">
          <button
            onClick={handleAISplit}
            disabled={isParsing || !inputText.trim()}
            className="px-6 py-2.5 bg-[#006A64] hover:bg-[#005550] disabled:opacity-60 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            {isParsing ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                正在拆解记录...
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5 text-[#ffdf9b]" />
                AI 拆分成记录
              </>
            )}
          </button>
        </div>
      </div>

      {/* Success/Status Notification */}
      {successMsg && (
        <div className="p-4 bg-[#e6f4f3] border border-[#006A64]/20 rounded-xl text-xs text-[#006A64] font-medium leading-5 animate-slideUp">
          {successMsg}
        </div>
      )}

      {/* 3. Middle Part: Manual Form Area */}
      <div className="bg-[#FFF9EF] rounded-2xl border border-[#E7D2B0] p-5 space-y-4 shadow-sm text-left">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[#8B7E66]">✍️</span>
            <h3 className="font-serif text-[17px] font-bold text-[#231A0F]">手动添加一条记录</h3>
          </div>
          <p className="text-[11px] text-[#8B7E66]">不想让 AI 拆分时，也可以直接填写。</p>
        </div>

        {/* Form segmented controller */}
        <div className="flex bg-[#F1DFC4]/30 p-1 rounded-xl border border-[#E7D2B0]/80">
          {[
            { key: "forest", label: `🌾 ${group.equivalentName}` },
            { key: "cny", label: "¥ 人民币" },
            { key: "priceless", label: "❤️ 心意" }
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setManualType(item.key as any)}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                manualType === item.key
                  ? "bg-[#8B7E66] text-white shadow-xs font-bold"
                  : "text-[#6E7978] hover:text-[#231A0F]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleAddManualDraft} className="space-y-4">
          <div className="bg-white/80 border border-[#E7D2B0]/40 p-4 rounded-xl space-y-4 shadow-inner">
            {/* Common Who and Date Field Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] text-[#8B7E66] font-bold mb-1 uppercase tracking-wider">
                  {manualType === "forest" ? "付出者" : manualType === "cny" ? "付款人" : "记录人"}
                </label>
                <select
                  value={mProvider}
                  onChange={(e) => handleProviderChange(e.target.value)}
                  className="w-full bg-white border border-[#E7D2B0] rounded-xl px-2.5 py-1.5 text-xs text-[#231A0F] font-serif focus:outline-none focus:ring-1 focus:ring-[#006A64]"
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-[#8B7E66] font-bold mb-1 uppercase tracking-wider">
                  {manualType === "forest" ? "受益者" : manualType === "cny" ? "相关人" : "相关人"}
                </label>
                <select
                  value={mReceiverScope}
                  onChange={(e) => setMReceiverScope(e.target.value)}
                  className="w-full bg-white border border-[#E7D2B0] rounded-xl px-2.5 py-1.5 text-xs text-[#231A0F] font-serif focus:outline-none focus:ring-1 focus:ring-[#006A64]"
                >
                  {isSingleLedger ? (
                    <option value="self">自己</option>
                  ) : (
                    <>
                      {members.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                      <option value="both">双方 👥</option>
                    </>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-[#8B7E66] font-bold mb-1 uppercase tracking-wider text-left">
                  发生日期
                </label>
                <input
                  type="date"
                  required
                  value={mDate}
                  onChange={(e) => setMDate(e.target.value)}
                  className="w-full bg-white border border-[#E7D2B0] rounded-xl px-2.5 py-1.5 text-xs text-[#231A0F] focus:outline-none focus:ring-1 focus:ring-[#006A64] font-mono"
                />
              </div>
            </div>

            {/* A. Barley Form Fields */}
            {manualType === "forest" && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] text-[#8B7E66] font-bold mb-1 uppercase tracking-wider text-left">
                      项目 (付出劳动的简短名称)
                    </label>
                    <input
                      type="text"
                      required
                      value={forestTitle}
                      onChange={(e) => setForestTitle(e.target.value)}
                      placeholder="如：论文修改、借展清单、发票整理"
                      className="w-full bg-white border border-[#E7D2B0] rounded-xl px-2.5 py-1.5 text-xs text-[#231A0F] focus:outline-none focus:ring-1 focus:ring-[#006A64]"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] text-[#8B7E66] font-bold mb-1 uppercase tracking-wider text-left">
                      数量 ({group.equivalentName})
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        required
                        min={1}
                        max={100}
                        value={forestAmount}
                        onChange={(e) => {
                          setForestAmount(parseInt(e.target.value) || 1);
                          setPendingValuation(null);
                        }}
                        className="flex-1 min-w-0 bg-white border border-[#E7D2B0] rounded-xl px-2.5 py-1.5 text-xs text-[#231A0F] focus:outline-none focus:ring-1 focus:ring-[#006A64]"
                      />
                      <button
                        type="button"
                        onClick={runEstimate}
                        className="shrink-0 px-2.5 py-1.5 bg-[#e6f4f3] hover:bg-[#d4eeec] border border-[#006A64]/25 text-[#006A64] text-[10px] font-bold rounded-xl flex items-center gap-1 cursor-pointer transition-colors"
                        title="根据历史记录与描述生成可参考的数量建议"
                      >
                        <Scale className="w-3.5 h-3.5" />
                        AI 估值
                      </button>
                    </div>
                    {pendingValuation && (
                      <p className="text-[10px] text-[#006A64] mt-1.5 leading-4">
                        已采用 AI 建议（{pendingValuation.minAmount}–{pendingValuation.maxAmount}），添加草稿时会附带说明供对方参考。
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] text-[#8B7E66] font-bold mb-1.5 uppercase tracking-wider text-left">
                      标签速选
                    </label>
                    <div className="flex flex-wrap gap-1">
                      {["学习支持", "生活协助", "共同支出", "其他"].map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setForestCategory(cat)}
                          className={`px-2 py-1 text-[10px] rounded-lg border transition-all cursor-pointer ${
                            forestCategory === cat
                              ? "bg-[#006A64]/10 text-[#006A64] border-[#006A64] font-bold"
                              : "bg-transparent text-gray-400 border-gray-200 hover:text-gray-600"
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#8B7E66] font-bold mb-1 uppercase tracking-wider text-left">
                      分类（可选）
                    </label>
                    <input
                      type="text"
                      value={forestCategory}
                      onChange={(e) => setForestCategory(e.target.value)}
                      placeholder="例如：学习支持、生活协助、共同支出"
                      className="w-full bg-white border border-[#E7D2B0] rounded-xl px-2.5 py-1.5 text-xs text-[#231A0F] focus:outline-none focus:ring-1 focus:ring-[#006A64]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] text-[#8B7E66] font-bold mb-1 uppercase tracking-wider text-left">
                    描述 (写下详细细节)
                  </label>
                  <textarea
                    rows={2}
                    value={forestDesc}
                    onChange={(e) => setForestDesc(e.target.value)}
                    placeholder="选填，可以让对方感到更有温度的信息..."
                    className="w-full bg-white border border-[#E7D2B0] rounded-xl p-2.5 text-xs text-[#231A0F] focus:outline-none focus:ring-1 focus:ring-[#006A64] resize-none"
                  />
                </div>
              </div>
            )}

            {/* B. CNY Form Fields */}
            {manualType === "cny" && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] text-[#8B7E66] font-bold mb-1 uppercase tracking-wider text-left">
                      项目 (付款项目名称)
                    </label>
                    <input
                      type="text"
                      required
                      value={cnyTitle}
                      onChange={(e) => setCnyTitle(e.target.value)}
                      placeholder="如：晚上买外卖、买日用品、充水电费"
                      className="w-full bg-white border border-[#E7D2B0] rounded-xl px-2.5 py-1.5 text-xs text-[#231A0F] focus:outline-none focus:ring-1 focus:ring-[#006A64]"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] text-[#8B7E66] font-bold mb-1 uppercase tracking-wider text-left">
                      金额 (元)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      min={0.01}
                      value={cnyAmount}
                      onChange={(e) => setCnyAmount(e.target.value)}
                      placeholder="0.00"
                      className="w-full bg-white border border-[#E7D2B0] rounded-xl px-2.5 py-1.5 text-xs text-[#231A0F] focus:outline-none focus:ring-1 focus:ring-[#006A64] font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] text-[#8B7E66] font-bold mb-1.5 uppercase tracking-wider text-left">
                      分类选标签
                    </label>
                    <div className="flex flex-wrap gap-1">
                      {["共同支出", "礼物", "日用支出", "餐饮伙食", "买菜购物", "房租水电"].map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setCnyCategory(cat)}
                          className={`px-2 py-1 text-[10px] rounded-lg border transition-all cursor-pointer ${
                            cnyCategory === cat
                              ? "bg-[#1D74A1]/10 text-[#1D74A1] border-[#1D74A1] font-bold"
                              : "bg-transparent text-gray-400 border-gray-200 hover:text-gray-600"
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#8B7E66] font-bold mb-1 uppercase tracking-wider text-left">
                      分类输入 (可自己定义)
                    </label>
                    <input
                      type="text"
                      value={cnyCategory}
                      onChange={(e) => setCnyCategory(e.target.value)}
                      className="w-full bg-white border border-[#E7D2B0] rounded-xl px-2.5 py-1.5 text-xs text-[#231A0F] focus:outline-none focus:ring-1 focus:ring-[#006A64]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] text-[#8B7E66] font-bold mb-1 uppercase tracking-wider text-left">
                    描述 (选填，备注信息)
                  </label>
                  <textarea
                    rows={2}
                    value={cnyDesc}
                    onChange={(e) => setCnyDesc(e.target.value)}
                    placeholder="选填，补充说明付款的店家、礼物或共同支出情况..."
                    className="w-full bg-white border border-[#E7D2B0] rounded-xl p-2.5 text-xs text-[#231A0F] focus:outline-none focus:ring-1 focus:ring-[#006A64] resize-none"
                  />
                </div>
              </div>
            )}

            {/* C. Priceless Form Fields */}
            {manualType === "priceless" && (
              <div className="space-y-3">
                <div>
                  <label className="block text-[10px] text-[#8B7E66] font-bold mb-1 uppercase tracking-wider text-left">
                    标题 (写下心意瞬间名)
                  </label>
                  <input
                    type="text"
                    required
                    value={pricelessTitle}
                    onChange={(e) => setPricelessTitle(e.target.value)}
                    placeholder="如：睡前的额头晚安吻、绕路买来的热栗子"
                    className="w-full bg-white border border-[#E7D2B0] rounded-xl px-2.5 py-1.5 text-xs text-[#231A0F] focus:outline-none focus:ring-1 focus:ring-[#006A64]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] text-[#8B7E66] font-bold mb-1.5 uppercase tracking-wider text-left">
                    感受标签 (选一个触动内心深处的词语)
                  </label>
                  <div className="flex flex-wrap gap-1.5 text-left">
                    {["心动", "温暖", "被治愈", "开心", "默契", "惊艳", "有力量", "幸福"].map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setPricelessTag(tag)}
                        className={`px-3 py-1 rounded-full text-xs transition-all border cursor-pointer ${
                          pricelessTag === tag
                            ? "bg-[#BA1A1A]/10 text-[#BA1A1A] border-[#BA1A1A] font-bold scale-[1.02]"
                            : "bg-transparent text-gray-400 border-gray-200 hover:text-gray-600"
                        }`}
                      >
                        ❤️ {tag}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] text-[#8B7E66] font-bold mb-1 uppercase tracking-wider text-left">
                    描述 (记录动人细节，不限长短)
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={pricelessDesc}
                    onChange={(e) => setPricelessDesc(e.target.value)}
                    placeholder="如：打雷的时候，Ta突然紧紧抓住了我的手挡在我前面。那一瞬间，我觉得哪怕天塌下来我也安全..."
                    className="w-full bg-white border border-[#E7D2B0] rounded-xl p-2.5 text-xs text-[#231A0F] focus:outline-none focus:ring-1 focus:ring-[#006A64] resize-none leading-relaxed"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              className="px-6 py-2.5 bg-[#8B7E66] hover:bg-[#776B55] text-white text-xs font-bold rounded-xl transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              添加到草稿
            </button>
          </div>
        </form>
      </div>

      {/* 4. Unified Drafts Area ("草稿区") */}
      <div className="space-y-4 pt-4 border-t border-[#E7D2B0]/40">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-[16px] font-bold text-[#231A0F] flex items-center gap-1.5">
            <span>待提交记录</span>
            <span className="text-[11px] font-mono bg-[#FFF9EF] border border-[#E7D2B0] px-2 py-0.5 rounded text-[#936F00] font-bold">
              共 {drafts.length} 条记录
            </span>
          </h3>
          {activeCategoryFilter !== "all" && drafts.length > 0 && (
            <span className="text-[10px] text-[#8B7E66] italic">
              （已按 {activeCategoryFilter === "forest" ? group.equivalentName : activeCategoryFilter === "cny" ? "人民币" : "心意"} 筛选，显示 {filteredDrafts.length} 条）
            </span>
          )}
        </div>

        {drafts.length === 0 ? (
          <div className="bg-[#FFF9EF]/45 border border-dashed border-[#E7D2B0] rounded-2xl py-12 px-5 text-center text-xs text-[#8B7E66] space-y-2">
            <div className="text-3xl text-gray-300">📋</div>
            <div className="font-semibold text-[#8B7E66]/90 mt-2">还没有记录草稿</div>
            <p className="text-[11px] text-[#8B7E66]/70 leading-relaxed max-w-sm mx-auto">
              还没有记录草稿，可以用 AI 拆分，也可以手动添加。提交前可在下方自由修改或删除喔。
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredDrafts.map((draft) => {
              const isEditing = editingId === draft.tempId;

              return (
                <div
                  key={draft.tempId}
                  className="bg-[#FFF9EF] border border-[#E7D2B0] rounded-2xl p-4 space-y-3 transition-colors relative text-left shadow-2xs"
                >
                  {/* Draft Header status badge */}
                  <div className="flex justify-between items-start">
                    {getRecordTypeBadge(draft.recordType)}
                    <div className="flex items-center gap-1.5 text-[10px] text-gray-400 font-mono">
                      <Calendar className="w-3 h-3 text-gray-400" />
                      {draft.date}
                    </div>
                  </div>

                  {isEditing ? (
                    /* Inline editing editor */
                    <div className="bg-white rounded-xl p-3 border border-[#E7D2B0] space-y-3 text-xs">
                      <div>
                        <label className="block text-[10px] text-[#8B7E66] font-bold mb-1 uppercase tracking-wider">
                          事项标题
                        </label>
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="w-full bg-transparent border-b border-[#E7D2B0] text-sm text-[#231A0F] pb-1 focus:outline-none"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] text-[#8B7E66] font-bold mb-1 uppercase tracking-wider">
                            记录系统
                          </label>
                          <select
                            value={editType}
                            onChange={(e) => setEditType(e.target.value as RecordType)}
                            className="w-full bg-white border border-[#E7D2B0] rounded p-1 text-xs"
                          >
                            <option value="forest">{group.equivalentName}</option>
                            <option value="cny">人民币</option>
                            <option value="priceless">心意 (无价)</option>
                          </select>
                        </div>

                        {editType !== "priceless" && (
                          <div>
                            <label className="block text-[10px] text-[#8B7E66] font-bold mb-1 uppercase tracking-wider">
                              数量 / 金额
                            </label>
                            <input
                              type="number"
                              step="0.01"
                              value={editAmount || ""}
                              onChange={(e) => setEditAmount(parseFloat(e.target.value) || 0)}
                              className="w-full bg-white border border-[#E7D2B0] rounded p-1 text-xs"
                              placeholder="0"
                            />
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] text-[#8B7E66] font-bold mb-1 uppercase tracking-wider">
                            付出方 / 记录人
                          </label>
                          <select
                            value={editProvider}
                            onChange={(e) => setEditProvider(e.target.value)}
                            className="w-full bg-white border border-[#E7D2B0] rounded p-1 text-xs font-serif focus:outline-none"
                          >
                            {members.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[10px] text-[#8B7E66] font-bold mb-1 uppercase tracking-wider">
                            {editType === "forest" ? "受益者" : "相关人"}
                          </label>
                          <select
                            value={editReceiverScope}
                            onChange={(e) => setEditReceiverScope(e.target.value)}
                            className="w-full bg-white border border-[#E7D2B0] rounded p-1 text-xs font-serif focus:outline-none"
                          >
                            {isSingleLedger ? (
                              <option value="self">自己</option>
                            ) : (
                              <>
                                {members.map((m) => (
                                  <option key={m.id} value={m.id}>
                                    {m.name}
                                  </option>
                                ))}
                                <option value="both">双方 👥</option>
                              </>
                            )}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] text-[#8B7E66] font-bold mb-1 uppercase tracking-wider">
                          具体细节
                        </label>
                        <textarea
                          rows={2}
                          value={editDesc}
                          onChange={(e) => setEditDesc(e.target.value)}
                          className="w-full bg-white border border-[#E7D2B0] rounded p-1 text-xs resize-none"
                          placeholder="说点感受或明细..."
                        />
                      </div>

                      <div className="flex justify-end space-x-2 pt-1">
                        <button
                          onClick={() => setEditingId(null)}
                          className="px-3 py-1 bg-gray-100 text-gray-600 rounded-lg text-xs cursor-pointer"
                        >
                          取消
                        </button>
                        <button
                          onClick={() => saveEditDraft(draft.tempId)}
                          className="px-3 py-1 bg-[#006A64] text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3 h-3" /> 保存
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* General Render format */
                    <div className="space-y-2">
                      <div className="flex justify-between items-baseline">
                        <h4 className="font-serif text-[15px] font-bold text-[#231A0F]">
                          {draft.title}
                        </h4>
                        <div className="text-right">
                          {draft.recordType === "forest" && (
                            <span className="text-sm font-serif font-bold text-[#006A64]">
                              {draft.amount} <span className="text-[10px] font-sans text-gray-400 font-normal">个{group.equivalentName}🌾</span>
                            </span>
                          )}
                          {draft.recordType === "cny" && (
                            <span className="text-sm font-mono font-bold text-[#1D74A1]">
                              ¥ {Number(draft.amount || 0).toFixed(2)}
                            </span>
                          )}
                          {draft.recordType === "priceless" && (
                            <span className="text-[10px] font-serif text-[#BA1A1A] font-bold bg-[#BA1A1A]/5 px-2 py-0.5 rounded-full border border-[#BA1A1A]/10">
                              无价 moment
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Provider to Recipient Info Display */}
                      <p className="text-[11px] text-[#8B7E66] font-sans">
                        付出方：<b className="text-[#231A0F] font-bold">{getMemberName(draft.providerId)}</b> ➔ {draft.recordType === "forest" ? "受益者" : "相关人"}：<b className="text-[#231A0F] font-bold">{getMemberName(draft.receiverScope || draft.receiverId)}</b>
                        {draft.category && (
                          <span className="ml-2.5 px-2 py-0.5 bg-[#F1DFC4]/30 text-[#8B7E66] rounded text-[9px] font-bold">
                            {draft.category}
                          </span>
                        )}
                      </p>

                      <p className="text-xs text-[#6E7978] leading-5 bg-white/75 p-2.5 rounded-xl border border-dashed border-[#E7D2B0]/40 font-serif">
                        “ {draft.description} ”
                      </p>

                      {draft.valuation && draft.recordType === "forest" && (
                        <ValuationDetailCard
                          valuation={draft.valuation}
                          equivalentName={group.equivalentName}
                          compact
                        />
                      )}

                      {/* Action edit and remove controls */}
                      <div className="flex justify-end space-x-3 pt-1 text-xs">
                        <button
                          onClick={() => startEditDraft(draft)}
                          className="text-[#8B7E66] hover:text-[#006A64] flex items-center gap-1 cursor-pointer font-bold text-[11px]"
                        >
                          <Edit2 className="w-3 h-3" />
                          编辑
                        </button>
                        <button
                          onClick={() => handleDeleteDraft(draft.tempId)}
                          className="text-gray-400 hover:text-red-600 flex items-center gap-1 cursor-pointer font-bold text-[11px]"
                        >
                          <Trash2 className="w-3 h-3" />
                          删除
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* 5. Bottom aggregate submission panel */}
        {drafts.length > 0 && (
          <div className="pt-4 space-y-3 bg-[#FFF9EF] p-4 rounded-2xl border border-[#E7D2B0] text-center shadow-xs">
            <div className="flex justify-between items-center px-1">
              <span className="text-xs text-[#8B7E66] font-bold">
                待提交：<span className="text-sm font-serif text-[#006A64] font-black">{drafts.length} </span>条记录
              </span>
              <span className="text-[10px] text-gray-400">
                一键保存入库并通知对方 ✨
              </span>
            </div>
            
            <button
              onClick={handleSubmitAll}
              className="w-full py-3.5 bg-[#006A64] hover:bg-[#005550] text-white text-sm font-bold rounded-full flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs active:scale-[0.99]"
            >
              <Send className="w-4 h-4 text-[#ffdf9b]" />
              提交全部
            </button>
            <p className="text-[10px] text-gray-400 leading-normal">
              * {group.equivalentName}和人民币记录会发送给对方待认同 (待确认)；❤️ 心意会直接进入对方的“看见时间轴”（待看见状态）。
            </p>
          </div>
        )}

        {/* 我的提交反馈 section */}
        {currentUser && (
          <div className="space-y-4 pt-6 border-t border-[#E7D2B0]/40 text-left">
            <div>
              <h3 className="font-serif text-[16px] font-bold text-[#231A0F] flex items-center gap-1.5">
                <span>我的提交反馈</span>
                <span className="text-[10px] bg-[#936F00]/10 text-[#936F00] px-2 py-0.5 rounded font-bold">
                  待确认/退回记录 ({
                    records.filter(r => !r.deletedAt && r.createdBy === currentUser.id && (r.status === "pending" || r.status === "pending_seen" || r.status === "rejected")).length
                  })
                </span>
              </h3>
              <p className="text-[11px] text-[#8B7E66] mt-0.5">
                这里显示你创建并发起，但对方尚未处理或退回拒绝的记录。
              </p>
            </div>

            <div className="space-y-3">
              {records.filter(r => !r.deletedAt && r.createdBy === currentUser.id && (r.status === "pending" || r.status === "pending_seen" || r.status === "rejected")).length === 0 ? (
                <div className="text-center py-6 bg-gray-50/50 rounded-2xl border border-dashed border-gray-200 text-[11px] text-[#8B7E66]">
                  ⏳ 暂无挂起中或被退回的申请
                </div>
              ) : (
                records
                  .filter(r => !r.deletedAt && r.createdBy === currentUser.id && (r.status === "pending" || r.status === "pending_seen" || r.status === "rejected"))
                  .map(r => {
                    const isRejected = r.status === "rejected";
                    return (
                      <div
                        key={r.id}
                        className={`p-4 rounded-2xl border transition-all ${
                          isRejected
                            ? "bg-red-50/80 border-red-200/60 shadow-xs"
                            : "bg-amber-50/40 border-amber-100"
                        }`}
                      >
                        <div className="flex justify-between items-start flex-wrap gap-2 text-xs">
                          <div className="space-y-1">
                            <span className={`inline-block text-[9px] font-bold px-1.5 py-0.5 rounded ${
                              r.recordType === "forest"
                                ? "bg-[#006A64]/10 text-[#006A64]"
                                : r.recordType === "cny"
                                  ? "bg-[#1F8AC0]/10 text-[#1D74A1]"
                                  : "bg-[#BA1A1A]/10 text-[#BA1A1A]"
                            }`}>
                              {r.recordType === "forest" ? `🌾 ${group.equivalentName}` : r.recordType === "cny" ? "¥ 人民币" : "💖 无价心意"}
                            </span>
                            <span className="ml-2 text-gray-400 font-mono text-[10px]">{r.date}</span>
                            <h4 className="font-serif text-sm font-bold text-[#231A0F] mt-1">
                              {r.title}
                            </h4>
                          </div>

                          <div className="text-right font-semibold">
                            {r.recordType === "forest" && (
                              <span className="text-sm font-serif text-[#006A64]">{r.amount} 个</span>
                            )}
                            {r.recordType === "cny" && (
                              <span className="text-sm font-mono text-[#1D74A1]">¥{r.amount?.toFixed(2)}</span>
                            )}
                            {r.recordType === "priceless" && (
                              <span className="text-[10px] text-[#BA1A1A]">Priceless</span>
                            )}
                          </div>
                        </div>

                        {r.description && (
                          <p className="text-xs text-[#6E7978] leading-normal bg-white/70 p-2 rounded-xl border border-dashed border-[#E7D2B0]/40 mt-2 italic">
                            “ {r.description} ”
                          </p>
                        )}

                        {/* Status feedback & actions */}
                        <div className="mt-3 pt-2.5 border-t border-[#F1DFC4]/45 flex items-center justify-between flex-wrap gap-2 text-xs">
                          {isRejected ? (
                            <div className="w-full space-y-2">
                              {/* Rejection header */}
                              <div className="flex items-center gap-1.5 font-bold text-[#BA1A1A] text-[11px]">
                                <AlertTriangle className="w-3.5 h-3.5" />
                                <span>❌ 对方退回拒绝</span>
                              </div>
                              {/* Auditing details */}
                              <div className="bg-white/80 border border-red-200/40 rounded-xl p-2.5 text-[10px] text-gray-500 font-mono space-y-0.5">
                                <div>拒绝人: <span className="font-bold text-[#231A0F]">{getMemberName(r.rejectedBy || "")}</span></div>
                                {r.rejectedAt && <div>时间: <span className="text-[#231A0F]">{new Date(r.rejectedAt).toLocaleString("zh-CN", { hour12: false })}</span></div>}
                                {r.rejectionReason && (
                                  <div className="text-red-700 font-sans italic mt-1 bg-red-50/50 p-1.5 rounded border border-red-100">
                                    退回理由: “ {r.rejectionReason} ”
                                  </div>
                                )}
                              </div>
                              {/* Trigger Modal to Resubmit / Direct Delete */}
                              <div className="flex justify-end items-center gap-2 pt-1 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() => setDeletingRejectedRecord(r)}
                                  className="px-3 py-1.5 border border-red-200 hover:bg-red-50 text-red-600 text-[11px] font-semibold rounded-xl transition-all flex items-center gap-1 cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" />
                                  <span>删除这条记录</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setResubmittingRecord(r)}
                                  className="px-3.5 py-1.5 bg-[#006A64] hover:bg-[#005550] text-white text-[11px] font-bold rounded-xl transition-all shadow-xs flex items-center gap-1 cursor-pointer"
                                >
                                  <Edit2 className="w-3 h-3" />
                                  <span>修改并重新提交</span>
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5 text-amber-700 font-bold font-serif text-[11px]">
                              <Clock className="w-3.5 h-3.5" />
                              <span>⏳ 正在等待对方认同</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
              )}
            </div>
          </div>
        )}
      </div>

      <EstimateValuationModal
        open={estimateModalOpen}
        loading={estimateLoading}
        equivalentName={group.equivalentName}
        result={estimateResult}
        onClose={() => setEstimateModalOpen(false)}
        onAdopt={handleAdoptEstimate}
        onManualAdjust={() => setEstimateModalOpen(false)}
        onReEstimate={runEstimate}
      />

      {/* Resubmit helper Dialog */}
      {resubmittingRecord && (
        <EditRecordModal
          isOpen={!!resubmittingRecord}
          onClose={() => setResubmittingRecord(null)}
          record={resubmittingRecord}
          onSave={(fields) => {
            resubmitRecord(resubmittingRecord.id, fields);
            setResubmittingRecord(null);
            setSuccessMsg("✨ 修改成功！已重新提交申请等待对方认同。");
            setTimeout(() => setSuccessMsg(""), 4000);
          }}
        />
      )}

      {/* Direct Delete Confirmation Dialog */}
      {deletingRejectedRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs animate-fadeIn select-none">
          <div className="w-full max-w-sm bg-white border border-[#E7D2B0] rounded-2xl shadow-xl overflow-hidden p-5 space-y-4 text-left">
            <div className="flex items-center space-x-3 text-red-600">
              <div className="p-2 bg-red-50 rounded-full">
                <Trash2 className="w-5 h-5 text-red-600" />
              </div>
              <h3 className="font-serif text-base font-bold text-[#231A0F]">
                确认删除此记录
              </h3>
            </div>
            <div className="text-xs text-[#6E7978] leading-5 space-y-3">
              <p>
                确定删除这条被拒绝的记录吗？删除后不会进入总账余额，但会保留在全部明细中。
              </p>
              <div className="p-2.5 bg-[#FFF9EF] border border-[#E7D2B0]/40 rounded-xl font-serif italic text-gray-600">
                “ {deletingRejectedRecord.title} ”
              </div>
            </div>
            <div className="flex space-x-2 pt-1">
              <button
                type="button"
                onClick={() => setDeletingRejectedRecord(null)}
                className="flex-1 py-2 bg-gray-50 border border-gray-200 text-gray-700 rounded-xl text-xs font-semibold cursor-pointer hover:bg-gray-100 transition-all"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  softDeleteRecord(deletingRejectedRecord.id, "创建者放弃被拒绝记录");
                  setDeletingRejectedRecord(null);
                  setSuccessMsg("✨ 已成功放弃并删除该记录！");
                  setTimeout(() => setSuccessMsg(""), 4000);
                }}
                className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

