/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useLedger } from "../context/LedgerContext";
import { LedgerRecord, RecordType } from "../types";
import { Check, Edit2, X, Eye, Heart, HelpCircle, ShieldAlert, Trash2, AlertTriangle } from "lucide-react";
import { EditRecordModal } from "./EditRecordModal";
import { ValuationBadgePanel } from "./EstimateValuationModal";

export const PendingTab: React.FC = () => {
  const { 
    records, 
    group, 
    currentUser, 
    opponentUser, 
    updateRecordStatus, 
    proposeRevision,
    approveRevision,
    rejectRevision,
    rejectRecordWithReason,
    resubmitRecord,
    approveDeleteRecord,
    rejectDeleteRecord,
    softDeleteRecord
  } = useLedger();

  const [editingRecord, setEditingRecord] = useState<LedgerRecord | null>(null);
  const [deletingRejectedRecord, setDeletingRejectedRecord] = useState<LedgerRecord | null>(null);
  const [successMsg, setSuccessMsg] = useState("");
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  if (!currentUser || !opponentUser) return null;

  // Group 1: 待我认同 (Fresh records proposed by opponent, without active revision/deleteRequest)
  const toApprove = records.filter(r => {
    if (r.deletedAt) return false;
    if (r.createdBy !== opponentUser.id) return false;
    if (r.revision?.status === "pending" || r.deleteRequest?.status === "pending") return false;
    return r.status === "pending" || r.status === "pending_seen";
  });

  // Group 2: 待我处理的修改提案 (Revisions proposed by opponent)
  const toReviewRevisions = records.filter(r => {
    if (r.deletedAt) return false;
    return r.revision?.status === "pending" && r.revision.proposedBy === opponentUser.id;
  });

  // Group 3: 待我处理的删除申请 (Deletions requested by opponent)
  const toReviewDeletions = records.filter(r => {
    if (r.deletedAt) return false;
    return r.deleteRequest?.status === "pending" && r.deleteRequest.requestedBy === opponentUser.id;
  });

  // Group 4: 对方已处理 / 我提交的退回记录 (Resolved records initiated by me, or specifically rejected ones)
  const processedByOpponent = records.filter(r => {
    if (r.deletedAt) return false;
    if (r.createdBy !== currentUser.id) return false;
    return r.status === "approved" || r.status === "seen" || r.status === "rejected";
  });

  const handleApprove = (r: LedgerRecord) => {
    if (r.recordType === "priceless") {
      updateRecordStatus(r.id, "seen");
    } else {
      updateRecordStatus(r.id, "approved");
    }
  };

  const handleSaveRevision = (fields: {
    title: string;
    description: string;
    amount?: number;
    category: string;
    receiverScope: "baoluo" | "maguiren" | "both";
  }) => {
    if (editingRecord) {
      if (editingRecord.status === "rejected") {
        resubmitRecord(editingRecord.id, fields);
      } else {
        proposeRevision(editingRecord.id, fields);
      }
    }
  };

  const getMemberName = (id: string) => {
    if (id === "both") return "双方 👥";
    return group.members.find((m) => m.id === id)?.name || id;
  };

  const formatDateTime = (isoString?: string) => {
    if (!isoString) return "";
    return new Date(isoString).toLocaleString("zh-CN", {
      month: "numeric",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    });
  };

  const getRecordTypeBadge = (type: RecordType) => {
    switch (type) {
      case "barley":
        return <span className="text-[10px] bg-[#006A64]/10 text-[#006A64] font-bold px-2 py-0.5 rounded border border-[#006A64]/15">🌾 {group.equivalentName}</span>;
      case "cny":
        return <span className="text-[10px] bg-[#1F8AC0]/10 text-[#1D74A1] font-bold px-2 py-0.5 rounded border border-[#1F8AC0]/15">¥ 人民币</span>;
      case "priceless":
        return <span className="text-[10px] bg-[#BA1A1A]/10 text-[#BA1A1A] font-bold px-2 py-0.5 rounded border border-[#BA1A1A]/15">💖 无价心意</span>;
    }
  };

  return (
    <div className="space-y-8 select-none animate-fadeIn text-left">
      {/* Title block */}
      <div className="space-y-1">
        <h2 className="font-serif text-[24px] font-bold text-[#231A0F]">待认同与反馈</h2>
        <p className="text-xs text-[#6E7978] leading-5">
          在情感天平上，认同与沟通是双向奔赴的基石。每一份付出、改动与退回，都在这里汇聚，为您守护最纯净的默契。
        </p>
      </div>

      {successMsg && (
        <div className="p-3 bg-green-50 text-green-800 border border-green-200 rounded-xl text-xs font-serif font-semibold animate-slideDown">
          {successMsg}
        </div>
      )}

      {/* 1. 待我认同 Section */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between border-b border-[#E7D2B0]/40 pb-2">
          <h3 className="font-serif text-base font-bold text-[#231A0F] flex items-center gap-2">
            <span>1. 待我认同</span>
            <span className="text-xs font-mono bg-[#006A64] text-white px-2 py-0.5 rounded-full font-bold">
              {toApprove.length}
            </span>
          </h3>
          <span className="text-[10px] text-gray-400">对方发起的全新付出账目</span>
        </div>

        {toApprove.length === 0 ? (
          <div className="p-5 text-center text-xs text-[#8B7E66] bg-gray-50/50 rounded-2xl border border-dashed border-gray-100 italic">
            暂时没有需要我认同的全新账目
          </div>
        ) : (
          <div className="space-y-4">
            {toApprove.map((r) => {
              const isPriceless = r.recordType === "priceless";
              return (
                <div key={r.id} className="bg-white border border-[#E7D2B0] rounded-2xl p-5 space-y-4 shadow-xs">
                  <div className="flex justify-between items-center bg-[#FFF9EF] p-2.5 rounded-xl border border-[#F1DFC4]/30 flex-wrap gap-2 text-xs">
                    <span className="font-bold text-[#231A0F]">
                      贡献者：{opponentUser.name}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {getRecordTypeBadge(r.recordType)}
                      <span className="text-[10px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-lg border border-amber-200">
                        {r.category}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <h4 className="font-serif text-md font-bold text-[#231A0F]">{r.title}</h4>
                    <div className="py-0.5">
                      {r.recordType === "barley" && (
                        <span className="text-lg font-serif font-black text-[#006A64] block">{r.amount} <span className="text-xs font-sans text-gray-500 font-normal">个{group.equivalentName}</span></span>
                      )}
                      {r.recordType === "cny" && (
                        <span className="text-lg font-mono font-bold text-[#1D74A1] block">¥ {r.amount?.toFixed(2)} <span className="text-xs font-sans text-gray-500 font-normal">CNY</span></span>
                      )}
                      {isPriceless && (
                        <span className="text-xs font-serif font-bold text-red-700 bg-red-50 px-2.5 py-1 rounded-full border border-red-100 inline-block mt-1">❤️ 温纯瞬间</span>
                      )}
                    </div>
                  </div>

                  {r.description && (
                    <div className="text-xs text-[#6E7978] leading-5 bg-[#FFF9EF]/80 p-3 rounded-xl border border-dashed border-[#E7D2B0]/40 font-serif">
                      “ {r.description} ”
                    </div>
                  )}

                  {r.recordType === "barley" && r.valuation && (
                    <ValuationBadgePanel valuation={r.valuation} equivalentName={group.equivalentName} />
                  )}

                  {/* Reject reason input widget if toggled */}
                  {rejectingId === r.id ? (
                    <div className="bg-red-50/50 p-3 rounded-xl border border-red-200/50 space-y-2.5 text-xs animate-slideDown">
                      <div className="font-bold text-[#BA1A1A]">填写退回原因：</div>
                      <textarea
                        rows={2}
                        required
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder="请输入退回拒绝的理由，如：金额不对、该劳动属于平摊..."
                        className="w-full bg-white border border-[#E7D2B0] rounded-xl p-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-red-600 resize-none font-serif"
                      />
                      <div className="flex justify-end space-x-2">
                        <button
                          type="button"
                          onClick={() => setRejectingId(null)}
                          className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-semibold transition-colors cursor-pointer"
                        >
                          取消
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (!rejectReason.trim()) return;
                            rejectRecordWithReason(r.id, rejectReason.trim());
                            setRejectingId(null);
                          }}
                          className="px-3 py-1.5 bg-[#BA1A1A] hover:bg-red-700 text-white rounded-lg font-bold transition-all cursor-pointer"
                        >
                          确认退回
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3.5">
                      {/* Accept */}
                      <button
                        onClick={() => handleApprove(r)}
                        className="py-2.5 bg-[#006A64] hover:bg-[#005550] text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition-colors cursor-pointer shadow-sm"
                      >
                        <Check className="w-4 h-4" />
                        <span>认同</span>
                      </button>

                      {/* Reject */}
                      <button
                        onClick={() => {
                          setRejectingId(r.id);
                          setRejectReason("");
                        }}
                        className="py-2.5 bg-red-55/70 hover:bg-red-50 text-[#BA1A1A] border border-red-200/40 rounded-xl text-xs font-semibold flex items-center justify-center space-x-1 transition-colors cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                        <span>退回拒绝</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. 待我处理的修改 Section */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between border-b border-[#E7D2B0]/40 pb-2">
          <h3 className="font-serif text-base font-bold text-[#231A0F] flex items-center gap-2">
            <span>2. 待我处理的修改</span>
            <span className="text-xs font-mono bg-amber-600 text-white px-2 py-0.5 rounded-full font-bold">
              {toReviewRevisions.length}
            </span>
          </h3>
          <span className="text-[10px] text-gray-400">对方发起的账目内容修改申请</span>
        </div>

        {toReviewRevisions.length === 0 ? (
          <div className="p-5 text-center text-xs text-[#8B7E66] bg-gray-50/50 rounded-2xl border border-dashed border-gray-100 italic">
            暂时没有需要我确认的改动申请
          </div>
        ) : (
          <div className="space-y-4">
            {toReviewRevisions.map((r) => (
              <div key={r.id} className="bg-white border border-[#E7D2B0] rounded-2xl p-5 space-y-4 shadow-xs">
                {/* Diff View Banner */}
                <div className="flex justify-between items-center text-xs text-amber-700 bg-amber-50 rounded-xl p-2 px-3 border border-amber-200/40 font-bold">
                  <span>⚠️ 对方申请修改账目内容</span>
                  <span>修改人：{opponentUser.name}</span>
                </div>

                {/* Grid comparing old and proposed versions */}
                {r.revision && (
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="bg-[#F9EDDA] p-3 rounded-xl border border-amber-200/30 space-y-1">
                      <span className="text-[10px] text-[#8B7E66] font-bold bg-white/60 px-1 py-0.5 rounded inline-block">原版本</span>
                      <div className="font-bold text-[#231A0F] mt-1">{r.title}</div>
                      <div className="text-[#6E7978] line-clamp-2 italic">“{r.description}”</div>
                      <div className="font-mono font-bold mt-1.5 text-gray-700">
                        {r.recordType === "barley" ? `${r.amount} 个` : `¥${r.amount?.toFixed(2)}`}
                      </div>
                      <div className="text-[10px] text-[#8B7E66] mt-1">分类：{r.category} | 受益：{getMemberName(r.receiverScope || r.receiverId)}</div>
                    </div>

                    <div className="bg-[#EAF3EA] p-3 rounded-xl border border-green-200/40 space-y-1">
                      <span className="text-[10px] text-green-700 font-bold bg-white/70 px-1 py-0.5 rounded inline-block">新提案</span>
                      <div className="font-bold text-[#0D590D] mt-1">{r.revision.title || r.title}</div>
                      <div className="text-green-800 line-clamp-2 italic">“{r.revision.description || r.description}”</div>
                      <div className="font-mono font-black mt-1.5 text-[#0D590D]">
                        {r.recordType === "barley" 
                          ? `${r.revision.amount !== undefined ? r.revision.amount : r.amount} 个` 
                          : `¥${(r.revision.amount !== undefined ? r.revision.amount : (r.amount || 0)).toFixed(2)}`}
                      </div>
                      <div className="text-[10px] text-green-700 mt-1">分类：{r.revision.category || r.category} | 受益：{getMemberName(r.revision.receiverScope || r.receiverScope || r.receiverId)}</div>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3 pb-1">
                  <button
                    onClick={() => approveRevision(r.id)}
                    className="py-2.5 bg-[#006A64] hover:bg-[#005550] text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center space-x-1"
                  >
                    <Check className="w-4 h-4" />
                    <span>同意修改</span>
                  </button>
                  <button
                    onClick={() => rejectRevision(r.id)}
                    className="py-2.5 bg-red-50 hover:bg-red-100 text-[#BA1A1A] border border-red-200/40 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center justify-center space-x-1"
                  >
                    <X className="w-4 h-4" />
                    <span>拒绝修改</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. 待我处理的删除申请 Section */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between border-b border-[#E7D2B0]/40 pb-2">
          <h3 className="font-serif text-base font-bold text-[#231A0F] flex items-center gap-2">
            <span>3. 待我处理的删除申请</span>
            <span className="text-xs font-mono bg-red-600 text-white px-2 py-0.5 rounded-full font-bold">
              {toReviewDeletions.length}
            </span>
          </h3>
          <span className="text-[10px] text-gray-400">对方发起的双边批准删除请求</span>
        </div>

        {toReviewDeletions.length === 0 ? (
          <div className="p-5 text-center text-xs text-[#8B7E66] bg-gray-50/50 rounded-2xl border border-dashed border-gray-100 italic">
            暂时没有收到需要我确认的删除申请
          </div>
        ) : (
          <div className="space-y-4">
            {toReviewDeletions.map((r) => (
              <div key={r.id} className="bg-white border border-red-200 rounded-2xl p-5 space-y-4 shadow-xs">
                {/* Deletion Warning Banner */}
                <div className="bg-red-50 border border-red-200/50 rounded-xl p-3 text-xs text-red-800 text-left space-y-1">
                  <div className="font-bold flex items-center gap-1">
                    <span>⚠️ 对方申请删除此项账目记录</span>
                  </div>
                  {r.deleteRequest?.reason && (
                    <div className="text-[11px] text-red-600 italic bg-white/70 p-2 rounded mt-2">
                      删除原因：“ {r.deleteRequest.reason} ”
                    </div>
                  )}
                </div>

                {/* Record Info Summary */}
                <div className="bg-gray-50 p-3 rounded-xl border border-gray-200/50 text-xs text-gray-600 font-serif space-y-1 text-left">
                  <div className="font-bold text-[#231A0F]">{r.title}</div>
                  <div className="font-mono text-[10px] text-gray-400">
                    数值：{r.recordType === "barley" ? `${r.amount} 个${group.equivalentName}🌾` : `¥${r.amount?.toFixed(2)} CNY`}
                  </div>
                  {r.description && <div className="text-[10px] leading-relaxed italic text-gray-400 mt-1">“ {r.description} ”</div>}
                </div>

                {/* Double Approve actions */}
                <div className="grid grid-cols-2 gap-3.5 pt-1">
                  <button
                    onClick={() => approveDeleteRecord(r.id)}
                    className="py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-1 cursor-pointer transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>同意对方删除</span>
                  </button>
                  <button
                    onClick={() => rejectDeleteRecord(r.id)}
                    className="py-2 bg-gray-150 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-semibold flex items-center justify-center space-x-1 cursor-pointer transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>拒绝对方删除</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. 对方已处理 / 我提交的退回记录 Section */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between border-b border-[#E7D2B0]/40 pb-2">
          <h3 className="font-serif text-base font-bold text-[#231A0F] flex items-center gap-2">
            <span>4. 对方已处理及追溯</span>
            <span className="text-xs font-mono bg-gray-500 text-white px-2 py-0.5 rounded-full font-bold font-sans">
              {processedByOpponent.length}
            </span>
          </h3>
          <span className="text-[10px] text-gray-400">显示我提交后，对方处理完毕的状态</span>
        </div>

        {processedByOpponent.length === 0 ? (
          <div className="p-5 text-center text-xs text-[#8B7E66] bg-gray-50/50 rounded-2xl border border-dashed border-gray-100 italic">
            暂时没有对方处理过的相关记录反馈
          </div>
        ) : (
          <div className="space-y-4">
            {processedByOpponent.map((r) => {
              const isApproved = r.status === "approved" || r.status === "seen";
              const isRejected = r.status === "rejected";

              return (
                <div 
                  key={r.id} 
                  className={`border rounded-2xl p-4.5 space-y-3 shadow-xs ${
                    isRejected 
                      ? "bg-red-50/70 border-red-300/40" 
                      : "bg-[#FFF9EF]/40 border-[#E7D2B0]/60"
                  }`}
                >
                  <div className="flex justify-between items-baseline text-xs flex-wrap gap-2">
                    <div>
                      <h4 className="font-serif font-bold text-[#231A0F]">{r.title}</h4>
                      <div className="text-[10px] text-gray-400 font-mono mt-0.5">
                        {r.recordType === "barley" && `${r.amount} 个${group.equivalentName}`}
                        {r.recordType === "cny" && `¥ ${r.amount?.toFixed(2)} 人民币`}
                        {r.recordType === "priceless" && "💖 无价瞬间"}
                        <span className="ml-2">({r.date})</span>
                      </div>
                    </div>

                    <div>
                      {r.status === "approved" && <span className="text-[10px] px-2 py-0.5 bg-green-100 text-green-800 font-bold rounded border border-green-200">对方已认同</span>}
                      {r.status === "seen" && <span className="text-[10px] px-2 py-0.5 bg-[#006A64]/10 text-[#006A64] font-bold rounded border border-[#006A64]/20">对方已看见</span>}
                      {r.status === "rejected" && <span className="text-[10px] px-2 py-0.5 bg-red-100 text-red-800 font-bold rounded border border-red-200">对方已拒绝</span>}
                    </div>
                  </div>

                  {/* Red alert box showing rejection details with reason */}
                  {isRejected && (
                    <div className="bg-white border border-red-200 p-3 rounded-xl space-y-2 text-[11px] text-gray-600">
                      <div className="flex justify-between font-mono text-[10px] text-gray-450 border-b border-dashed border-red-100 pb-1">
                        <span>拒绝人: <b className="text-red-700">{opponentUser.name}</b></span>
                        {r.rejectedAt && <span>拒时间: {formatDateTime(r.rejectedAt)}</span>}
                      </div>
                      
                      {r.rejectionReason && (
                        <div className="text-red-700 font-sans italic bg-red-50/50 p-2 rounded border border-red-100">
                          退回理由：“ {r.rejectionReason} ”
                        </div>
                      )}

                      {/* One click edit & resubmit wrapper / Direct delete */}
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
                          onClick={() => setEditingRecord(r)}
                          className="px-3.5 py-1.5 bg-[#006A64] hover:bg-[#005550] text-white text-[11px] font-bold rounded-xl transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          <span>修改并重新提交</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Decorative banner */}
      <div className="bg-[#FFF1E6]/50 border border-dotted border-[#E7D2B0] rounded-2xl p-5 text-center flex flex-col items-center space-y-3">
        <div className="w-10 h-10 rounded-full bg-[#FFF9EF] flex items-center justify-center text-[#8B7E66] border border-[#FFF1E6]">
          ⚖️
        </div>
        <p className="text-[11px] text-[#8B7E66] leading-5 italic px-2 font-serif">
          “ 情感的天平因为有来有往、相互看见、对等勾勒，才有了恒温。每一次的认同、每一段的妥帖微调，都是你们最闪亮的勋章。 ”
        </p>
      </div>

      {/* Edit Record Resubmit Modal */}
      <EditRecordModal
        isOpen={!!editingRecord}
        onClose={() => setEditingRecord(null)}
        record={editingRecord}
        onSave={handleSaveRevision}
      />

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
