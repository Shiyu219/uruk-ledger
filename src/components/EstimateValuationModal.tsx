/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { EstimateResult, ValuationConfidence } from "../types";
import { Sparkles, RefreshCw, X } from "lucide-react";

const confidenceLabel: Record<ValuationConfidence, string> = {
  low: "参考度较低",
  medium: "参考度中等",
  high: "参考度较高",
};

interface EstimateValuationModalProps {
  open: boolean;
  loading: boolean;
  equivalentName: string;
  result: EstimateResult | null;
  onClose: () => void;
  onAdopt: () => void;
  onManualAdjust: () => void;
  onReEstimate: () => void;
}

export const EstimateValuationModal: React.FC<EstimateValuationModalProps> = ({
  open,
  loading,
  equivalentName,
  result,
  onClose,
  onAdopt,
  onManualAdjust,
  onReEstimate,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-4 z-50 animate-fadeIn">
      <div
        className="bg-[#FFF9EF] border border-[#E7D2B0] rounded-2xl w-full max-w-md shadow-xl max-h-[85vh] overflow-y-auto"
        role="dialog"
        aria-labelledby="estimate-modal-title"
      >
        <div className="flex items-center justify-between p-4 border-b border-[#E7D2B0]/60">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#006A64]" />
            <h3 id="estimate-modal-title" className="font-serif text-base font-bold text-[#231A0F]">
              AI 估值建议
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#8B7E66] hover:text-[#231A0F] rounded-lg cursor-pointer"
            aria-label="关闭"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <p className="text-[11px] text-[#6E7978] leading-5 bg-white/60 border border-dashed border-[#E7D2B0]/50 rounded-xl p-3">
            这是一个可讨论的建议，不会自动生效。最终仍需要对方认同。
          </p>

          {loading ? (
            <div className="py-10 flex flex-col items-center gap-3 text-[#8B7E66]">
              <RefreshCw className="w-6 h-6 text-[#006A64] animate-spin" />
              <span className="text-xs font-serif">正在参考历史记录，生成温和建议…</span>
            </div>
          ) : result ? (
            <>
              <div className="bg-white border border-[#E7D2B0]/70 rounded-xl p-4 space-y-2 shadow-inner">
                <span className="text-[10px] font-bold text-[#8B7E66] uppercase tracking-wider">
                  建议数量
                </span>
                <p className="text-2xl font-serif font-black text-[#006A64]">
                  {result.suggestedAmount}{" "}
                  <span className="text-sm font-sans font-normal text-gray-500">
                    个{equivalentName}
                  </span>
                </p>
                <p className="text-xs text-[#6E7978]">
                  估值区间：{result.minAmount} – {result.maxAmount} 个{equivalentName}
                  <span className="ml-2 text-[10px] px-2 py-0.5 rounded-full bg-[#e6f4f3] text-[#006A64] border border-[#006A64]/10">
                    {confidenceLabel[result.confidence]}
                  </span>
                </p>
              </div>

              {result.reasons.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[10px] font-bold text-[#8B7E66] uppercase tracking-wider block">
                    参考依据
                  </span>
                  <ul className="text-xs text-[#6E7978] space-y-1.5 list-disc list-inside font-serif leading-5">
                    {result.reasons.map((reason, i) => (
                      <li key={i}>{reason}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.sources && result.sources.length > 0 && (
                <div className="text-[10px] text-[#8B7E66] space-y-1">
                  <span className="font-bold uppercase tracking-wider">参考来源</span>
                  <ul className="list-disc list-inside">
                    {result.sources.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="text-xs text-[#231A0F] leading-6 font-serif italic bg-[#FFF1E6]/50 border border-[#E7D2B0]/40 rounded-xl p-3">
                {result.explanation}
              </p>
            </>
          ) : (
            <p className="text-xs text-[#BA1A1A] py-4 text-center">暂时无法生成建议，请稍后重试。</p>
          )}
        </div>

        {!loading && result && (
          <div className="p-4 pt-0 grid grid-cols-1 gap-2 border-t border-[#E7D2B0]/40">
            <button
              type="button"
              onClick={onAdopt}
              className="w-full py-2.5 bg-[#006A64] hover:bg-[#005550] text-white text-xs font-bold rounded-xl cursor-pointer"
            >
              采用这个数值
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onManualAdjust}
                className="py-2.5 bg-white border border-[#E7D2B0] text-[#231A0F] text-xs font-semibold rounded-xl hover:bg-[#FFF3E6] cursor-pointer"
              >
                手动调整
              </button>
              <button
                type="button"
                onClick={onReEstimate}
                className="py-2.5 bg-[#F1DFC4]/40 border border-[#E7D2B0] text-[#006A64] text-xs font-semibold rounded-xl hover:bg-[#F1DFC4]/70 flex items-center justify-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                重新估值
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const confidenceLabelMap: Record<ValuationConfidence, string> = {
  low: "参考度较低",
  medium: "参考度中等",
  high: "参考度较高",
};

/** Inline valuation summary for drafts / lists */
export const ValuationDetailCard: React.FC<{
  valuation: import("../types").RecordValuation;
  equivalentName: string;
  compact?: boolean;
}> = ({ valuation, equivalentName, compact }) => (
  <div
    className={`border border-[#006A64]/20 rounded-xl bg-[#e6f4f3]/25 ${
      compact ? "p-2.5 space-y-1.5" : "p-3 space-y-2"
    }`}
  >
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-[10px] font-bold text-[#006A64]">AI 估值建议</span>
      <span className="text-[10px] text-[#6E7978]">
        公平参考 · {confidenceLabelMap[valuation.confidence]}
      </span>
    </div>
    <p className="text-xs text-[#231A0F]">
      建议 <span className="font-bold text-[#006A64]">{valuation.suggestedAmount}</span> 个
      {equivalentName}，区间 {valuation.minAmount}–{valuation.maxAmount}
    </p>
    {!compact && valuation.sources.length > 0 && (
      <p className="text-[10px] text-[#8B7E66]">
        依据：{valuation.sources.slice(0, 2).join("；")}
      </p>
    )}
    {!compact && (
      <p className="text-[10px] text-[#6E7978] italic leading-4">{valuation.explanation}</p>
    )}
    <p className="text-[9px] text-gray-400">可讨论区间，最终仍需对方认同。</p>
  </div>
);

export const ValuationBadgePanel: React.FC<{
  valuation: import("../types").RecordValuation;
  equivalentName: string;
}> = ({ valuation, equivalentName }) => {
  const [expanded, setExpanded] = React.useState(false);

  return (
    <div className="border border-[#006A64]/20 rounded-xl overflow-hidden bg-[#e6f4f3]/30">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-3 py-2 text-left cursor-pointer"
      >
        <span className="text-[10px] font-bold text-[#006A64] bg-white/80 px-2 py-0.5 rounded-full border border-[#006A64]/15">
          AI 估值
        </span>
        <span className="text-[10px] text-[#6E7978]">
          {expanded ? "收起" : "查看建议区间与理由"}
        </span>
      </button>
      {expanded && (
        <div className="px-3 pb-3 space-y-2 text-xs text-[#6E7978] border-t border-[#006A64]/10 pt-2">
          <p>
            <span className="font-semibold text-[#006A64]">建议区间：</span>
            {valuation.minAmount} – {valuation.maxAmount} 个{equivalentName}
            （参考值 {valuation.suggestedAmount}）
          </p>
          <ul className="list-disc list-inside space-y-1 font-serif leading-5">
            {valuation.reasons.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
          {valuation.sources.length > 0 && (
            <p className="text-[10px] text-[#8B7E66]">
              参考来源：{valuation.sources.join("；")}
            </p>
          )}
          <p className="italic text-[#231A0F]/80">“ {valuation.explanation} ”</p>
        </div>
      )}
    </div>
  );
};
