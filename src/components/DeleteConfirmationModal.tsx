/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { LedgerRecord } from "../types";
import { Trash2, X } from "lucide-react";

interface DeleteConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  record: LedgerRecord | null;
  onConfirm: (reason: string) => void;
}

export const DeleteConfirmationModal: React.FC<DeleteConfirmationModalProps> = ({
  isOpen,
  onClose,
  record,
  onConfirm
}) => {
  const [reason, setReason] = useState("");

  if (!isOpen || !record) return null;

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm(reason.trim());
    setReason("");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-fadeIn select-none">
      <div 
        className="w-full max-w-sm bg-white border border-[#E7D2B0] rounded-2xl shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 space-y-4">
          <div className="flex items-center space-x-3 text-red-600">
            <div className="p-2 bg-red-50 rounded-full">
              <Trash2 className="w-5 h-5" />
            </div>
            <h3 className="font-serif text-base font-bold text-[#231A0F]">
              申请删除此项记录
            </h3>
          </div>

          <div className="text-xs text-[#6E7978] leading-5 space-y-2">
            <p>
              删除已生效账目需<b>经过对方确认通过</b>。发送删除申请后，在对方确认前该账目仍保持原有余额计算。
            </p>
            <p className="p-2.5 bg-[#FFF9EF] border border-[#E7D2B0]/60 rounded-xl font-serif italic text-gray-600">
              “ {record.title} ”
            </p>
          </div>

          <form onSubmit={handleConfirm} className="space-y-4">
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-[#8B7E66] uppercase tracking-wider">
                删除原因 / 说明反馈 (可选)
              </label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="例如：打错金额、账目重复等..."
                className="w-full bg-white border border-[#E7D2B0] rounded-xl px-3 py-2 text-xs text-[#231A0F] font-serif focus:outline-none focus:ring-1 focus:ring-red-600"
              />
            </div>

            <div className="flex space-x-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2 bg-gray-50 border border-gray-200 text-gray-700 rounded-xl text-xs font-semibold cursor-pointer hover:bg-gray-100 transition-all"
              >
                取消
              </button>
              <button
                type="submit"
                className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                发送删除申请
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
