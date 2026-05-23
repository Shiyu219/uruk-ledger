/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useLedger } from "../context/LedgerContext";
import { Copy, ArrowRight, Check, CheckCircle2 } from "lucide-react";

export const InvitePage: React.FC = () => {
  const { navigate, group } = useLedger();
  const [copied, setCopied] = useState(false);

  // Generate a mock clean web joint link
  const mockSharedLink = `${window.location.origin}/maguiren?invite=${group.inviteCode}`;

  const handleCopy = async () => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(mockSharedLink);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      // In sandbox fallback
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="flex flex-col min-h-full bg-[#FFF8F4] px-5 py-10 justify-between select-none">
      {/* Top Bar spacing */}
      <div></div>

      {/* Main Content Area */}
      <div className="flex flex-col items-center text-center space-y-8 my-auto">
        {/* Ancient inspired scroll visual card */}
        <div className="relative w-32 h-32 rounded-full bg-[#FFF1E6] border border-[#E7D2B0] flex items-center justify-center">
          <div className="absolute right-4 top-4 text-[#936F00] text-sm font-serif">☽</div>
          <div className="absolute left-8 bottom-6 text-[#936F00] text-[10px]">𓆸</div>
          
          <div className="w-16 h-16 rounded-xl bg-[#006A64] flex flex-col items-center justify-center p-3 text-white shadow-md shadow-[#006A64]/10">
            {/* Scroll/Tablet paper representation */}
            <div className="w-full h-1 bg-white/45 rounded-full mb-1"></div>
            <div className="w-3/4 h-1 bg-white/45 rounded-full mb-1 self-start"></div>
            <div className="w-full h-2 bg-white/80 rounded-full mt-2"></div>
            <div className="w-1/2 h-1 bg-white/45 rounded-full mt-1.5 self-start"></div>
          </div>
        </div>

        {/* Text descriptions */}
        <div className="space-y-3 px-2">
          <h2 className="font-serif text-2xl font-bold text-[#231A0F] tracking-tight">
            邀请对方加入
          </h2>
          <p className="text-sm text-[#6E7978] leading-6 max-w-sm">
            复制专属邀请链接。对方在别处（或在新的标签页中）打开此链接即可自动以成员身份加入同一个双边乌鲁克的账本。
          </p>
        </div>

        {/* Dynamic Clipboard Container */}
        <div className="w-full bg-[#FFF9EF] rounded-2xl border border-[#E7D2B0] p-4 text-left space-y-2 mt-4">
          <span className="text-[10px] font-bold text-[#8B7E66] uppercase tracking-wider block">
            专属共享链接 (模拟)
          </span>
          <div className="flex items-center justify-between bg-white rounded-xl px-3 py-2.5 border border-[#F1DFC4]/40">
            <span className="text-xs text-[#231A0F] truncate font-mono select-all pr-4 max-w-[200px]">
              {mockSharedLink}
            </span>
            <button
              onClick={handleCopy}
              className={`p-2 rounded-lg transition-colors cursor-pointer ${copied ? "bg-[#e6f4f3] text-[#006A64]" : "bg-[#F1DFC4]/30 text-[#8B7E66] hover:bg-[#F1DFC4]/55"}`}
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Toast confirmation */}
        {copied && (
          <div className="flex items-center space-x-2 bg-[#e6f4f3] border border-[#006A64]/20 text-[#006A64] text-xs px-4 py-2 mt-2 rounded-xl animate-bounce">
            <CheckCircle2 className="w-4 h-4" />
            <span>已成功复制链接！快用微信或短信发送给 Ta 吧 ~</span>
          </div>
        )}
      </div>

      {/* Footer controls */}
      <div className="space-y-3 mt-8">
        <button
          onClick={() => navigate("baoluo")}
          className="w-full py-4 bg-[#006A64] hover:bg-[#005550] text-white text-base font-bold rounded-full transition-colors flex items-center justify-center shadow-sm shadow-[#006A64]/10 cursor-pointer active:scale-99"
        >
          我已发送，进入账本
          <ArrowRight className="w-4 h-4 ml-2" />
        </button>

        <div className="text-center pt-2">
          <p className="text-[10px] text-[#8B7E66] leading-4">
            进入账本后，你扮演<b>宝萝</b>。可以在新标签页打开该链接，模拟扮演<b>马贵仁</b>，测试双边实时审批。
          </p>
        </div>
      </div>
    </div>
  );
};
