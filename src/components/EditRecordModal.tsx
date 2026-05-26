/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { LedgerRecord } from "../types";
import { X, Check } from "lucide-react";
import { useLedger } from "../context/AppContext";

interface EditRecordModalProps {
  isOpen: boolean;
  onClose: () => void;
  record: LedgerRecord | null;
  onSave: (fields: {
    title: string;
    description: string;
    amount?: number;
    category: string;
    receiverScope: string;
  }) => void;
}

export const EditRecordModal: React.FC<EditRecordModalProps> = ({
  isOpen,
  onClose,
  record,
  onSave,
}) => {
  const { group, members, isSingleLedger } = useLedger();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState<number | undefined>(undefined);
  const [category, setCategory] = useState("");
  const [receiverScope, setReceiverScope] = useState<string>("both");

  useEffect(() => {
    if (record) {
      setTitle(record.title);
      setDescription(record.description);
      setAmount(record.amount);
      setCategory(record.category);
      setReceiverScope(record.receiverScope || "both");
    }
  }, [record]);

  if (!isOpen || !record || !group) return null;

  const isPriceless = record.recordType === "priceless";

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      title: title.trim(),
      description: description.trim(),
      amount: isPriceless ? undefined : Number(amount) || 0,
      category: category.trim(),
      receiverScope,
    });
    onClose();
  };

  const getCommonCategories = () => {
    if (record.recordType === "forest") {
      return ["学习支持", "生活协助", "共同支出", "其他"];
    }
    if (record.recordType === "cny") {
      return ["日用支出", "餐饮外卖", "礼物", "共同支出"];
    }
    return ["温暖瞬间", "浪漫惊喜", "感动行为", "默契时刻"];
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-fadeIn select-none">
      <div
        className="w-full max-w-md bg-[#FFF9EF] border border-[#E7D2B0] rounded-2xl shadow-xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E7D2B0]/40 bg-white/40">
          <div className="space-y-0.5">
            <h3 className="font-serif text-[17px] font-bold text-[#231A0F]">提案修改账目记录</h3>
            <p className="text-[10px] text-[#8B7E66]">修改需对方确认后生效</p>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded-lg cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4 flex-1 overflow-y-auto max-h-[75vh]">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full bg-white border border-[#E7D2B0] rounded-xl px-3 py-2 text-xs"
          />
          {!isPriceless && (
            <input
              type="number"
              required
              value={amount === undefined ? "" : amount}
              onChange={(e) =>
                setAmount(e.target.value === "" ? undefined : parseFloat(e.target.value))
              }
              className="w-full bg-white border border-[#E7D2B0] rounded-xl px-3 py-2 text-xs font-mono"
            />
          )}
          <select
            value={receiverScope}
            onChange={(e) => setReceiverScope(e.target.value)}
            className="w-full bg-white border border-[#E7D2B0] rounded-xl px-2.5 py-2 text-xs"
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
          <input
            type="text"
            required
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full bg-white border border-[#E7D2B0] rounded-xl px-3 py-2 text-xs"
          />
          <div className="flex flex-wrap gap-1.5">
            {getCommonCategories().map((cat) => (
              <button
                type="button"
                key={cat}
                onClick={() => setCategory(cat)}
                className="text-[9px] px-2 py-0.5 rounded bg-[#F1DFC4]/30 cursor-pointer"
              >
                {cat}
              </button>
            ))}
          </div>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            rows={3}
            className="w-full bg-white border border-[#E7D2B0] rounded-xl px-3 py-2 text-xs resize-none"
          />
          <button
            type="submit"
            className="w-full py-2 bg-[#006A64] text-white rounded-xl text-xs font-bold cursor-pointer"
          >
            提交修改提案
          </button>
        </form>
      </div>
    </div>
  );
};
