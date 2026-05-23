/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { LedgerRecord } from "../types";
import { X, Check } from "lucide-react";
import { useLedger } from "../context/LedgerContext";

interface EditRecordModalProps {
  isOpen: boolean;
  onClose: () => void;
  record: LedgerRecord | null;
  onSave: (fields: {
    title: string;
    description: string;
    amount?: number;
    category: string;
    receiverScope: "baoluo" | "maguiren" | "both";
  }) => void;
}

export const EditRecordModal: React.FC<EditRecordModalProps> = ({
  isOpen,
  onClose,
  record,
  onSave
}) => {
  const { group } = useLedger();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState<number | undefined>(undefined);
  const [category, setCategory] = useState("");
  const [receiverScope, setReceiverScope] = useState<"baoluo" | "maguiren" | "both">("both");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (record) {
      setTitle(record.title);
      setDescription(record.description);
      setAmount(record.amount);
      setCategory(record.category);
      setReceiverScope(record.receiverScope || (record.receiverId as any) || "both");
      setNote("");
    }
  }, [record]);

  if (!isOpen || !record) return null;

  const isPriceless = record.recordType === "priceless";

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      title: title.trim(),
      description: description.trim(),
      amount: isPriceless ? undefined : Number(amount) || 0,
      category: category.trim(),
      receiverScope
    });
    onClose();
  };

  const getCommonCategories = () => {
    if (record.recordType === "barley") {
      return ["学习支持", "生活协助", "共同支出", "其他"];
    } else if (record.recordType === "cny") {
      return ["日用支出", "餐饮外卖", "房租水电", "买菜做饭", "娱乐出行"];
    } else {
      return ["温暖瞬间", "浪漫惊喜", "感动行为", "默契时刻"];
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-fadeIn select-none">
      <div 
        className="w-full max-w-md bg-[#FFF9EF] border border-[#E7D2B0] rounded-2xl shadow-xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E7D2B0]/40 bg-white/40">
          <div className="space-y-0.5">
            <h3 className="font-serif text-[17px] font-bold text-[#231A0F]">
              提案修改账目记录
            </h3>
            <p className="text-[10px] text-[#8B7E66]">
              修改内容将以【修改提案】形式发出，等待对方确认同意后生效
            </p>
          </div>
          <button 
            type="button"
            onClick={onClose}
            className="p-1 px-2 rounded-lg bg-gray-100/50 hover:bg-gray-100 text-[#8B7E66] transition-all cursor-pointer text-xs"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSave} className="p-5 space-y-4 flex-1 overflow-y-auto max-h-[75vh]">
          {/* Title */}
          <div className="space-y-1">
            <label className="block text-[10px] font-bold text-[#8B7E66] uppercase tracking-wider">
              账目名称 / 主题
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="例如：晚餐食材、改期末论文"
              className="w-full bg-white border border-[#E7D2B0] rounded-xl px-3 py-2 text-xs text-[#231A0F] font-serif focus:outline-none focus:ring-1 focus:ring-[#006A64]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Amount (CNY / Barley) */}
            {!isPriceless && (
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-[#8B7E66] uppercase tracking-wider">
                  数值 / 金额 {record.recordType === "barley" ? `(${group.equivalentName})` : "(元)"}
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  value={amount === undefined ? "" : amount}
                  onChange={(e) => setAmount(e.target.value === "" ? undefined : parseFloat(e.target.value))}
                  placeholder="0.00"
                  className="w-full bg-white border border-[#E7D2B0] rounded-xl px-3 py-2 text-xs text-[#231A0F] font-mono focus:outline-none focus:ring-1 focus:ring-[#006A64]"
                />
              </div>
            )}

            {/* Target Scope / Receiver */}
            <div className={isPriceless ? "col-span-2 space-y-1" : "space-y-1"}>
              <label className="block text-[10px] font-bold text-[#8B7E66] uppercase tracking-wider">
                {record.recordType === "barley" ? "受益者" : isPriceless ? "相关者" : "相关人"}
              </label>
              <select
                value={receiverScope}
                onChange={(e) => setReceiverScope(e.target.value as any)}
                className="w-full bg-white border border-[#E7D2B0] rounded-xl px-2.5 py-2 text-xs text-[#231A0F] font-serif focus:outline-none focus:ring-1 focus:ring-[#006A64]"
              >
                <option value="baoluo">宝萝</option>
                <option value="maguiren">马贵仁</option>
                <option value="both">双方 👥</option>
              </select>
            </div>
          </div>

          {/* Category */}
          <div className="space-y-1">
            <label className="block text-[10px] font-bold text-[#8B7E66] uppercase tracking-wider">
              所属类别
            </label>
            <input
              type="text"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="请输入分类"
              className="w-full bg-white border border-[#E7D2B0] rounded-xl px-3 py-2 text-xs text-[#231A0F] font-serif focus:outline-none focus:ring-1 focus:ring-[#006A64]"
            />
            {/* Presets */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {getCommonCategories().map((cat) => (
                <button
                  type="button"
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`text-[9px] px-2 py-0.5 rounded transition-all cursor-pointer ${
                    category === cat
                      ? "bg-[#006A64] text-white"
                      : "bg-[#F1DFC4]/30 hover:bg-[#F1DFC4]/50 text-[#8B7E66]"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1">
            <label className="block text-[10px] font-bold text-[#8B7E66] uppercase tracking-wider">
              记录备注 / 过程叙述
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              rows={3}
              placeholder="阐述你完成这项付出劳作或金钱往来的细节..."
              className="w-full bg-white border border-[#E7D2B0] rounded-xl px-3 py-2 text-xs text-[#231A0F] font-serif focus:outline-none focus:ring-1 focus:ring-[#006A64] resize-none"
            />
          </div>

          {/* Buttons */}
          <div className="flex space-x-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2 bg-white border border-[#E7D2B0] text-gray-700 rounded-xl text-xs font-semibold cursor-pointer shadow-sm hover:bg-gray-50 transition-all"
            >
              取消
            </button>
            <button
              type="submit"
              className="flex-1 py-2 bg-[#006A64] text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-1 shadow-sm hover:bg-[#005550] transition-all cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>提交修改提案</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
