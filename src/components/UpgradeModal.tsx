/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { X, Sparkles } from "lucide-react";

interface UpgradeModalProps {
  open: boolean;
  message: string;
  onClose: () => void;
  onOpenSettings: () => void;
}

export const UpgradeModal: React.FC<UpgradeModalProps> = ({
  open,
  message,
  onClose,
  onOpenSettings,
}) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/40">
      <div className="bg-[#FFF9EF] border border-[#E7D2B0] rounded-2xl p-5 max-w-sm w-full shadow-xl">
        <div className="flex justify-between items-start mb-3">
          <Sparkles className="w-5 h-5 text-[#006A64]" />
          <button type="button" onClick={onClose} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-sm text-[#231A0F] leading-relaxed">{message}</p>
        <div className="mt-4 flex flex-col gap-2">
          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full py-2.5 bg-[#006A64] text-white rounded-xl text-xs font-bold cursor-pointer"
          >
            前往设置：会员 / 兑换码 / API Key
          </button>
          <button type="button" onClick={onClose} className="text-xs text-[#8B7E66] cursor-pointer">
            稍后再说
          </button>
        </div>
      </div>
    </div>
  );
};
