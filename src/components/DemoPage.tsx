/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { useLedger } from "../context/LedgerContext";
import { DEMO_AVATAR_BAOLUO, DEMO_AVATAR_MAGUIREN } from "../utils/storage";
import { ArrowRightLeft, Sparkles, BookOpen } from "lucide-react";
import { BrandHeaderStacked } from "./BrandLogo";

export const DemoPage: React.FC = () => {
  const { navigate, group } = useLedger();

  const handleEnter = (userId: "baoluo" | "maguiren") => {
    navigate(userId);
  };

  return (
    <div className="flex flex-col min-h-full bg-[#FFF8F4] px-5 py-8 justify-between select-none">
      {/* Top Header Design */}
      <BrandHeaderStacked
        className="mt-2"
        logoSize="hero"
        badge={
          <div className="px-3 py-1 bg-[#006A64]/10 border border-[#006A64]/20 rounded-full text-[#006A64] text-[11px] font-semibold tracking-wider uppercase mb-2.5 flex items-center gap-1.5 animate-pulse">
            <Sparkles className="w-3.5 h-3.5" />
            双边关系记账 MVP 演示
          </div>
        }
        title="乌鲁克账本"
        titleClassName="font-serif text-3xl font-bold text-[#231A0F] leading-tight"
        subtitle="让付出被看见"
        subtitleClassName="text-sm text-[#8B7E66] font-serif max-w-xs mt-1.5"
      />

      {/* Selector Cards container */}
      <div className="space-y-4 my-6">
        <span className="text-[11px] font-bold text-[#8B7E66] uppercase tracking-wider block text-center mb-1">
          请选择一个身份，进入关系世界
        </span>

        {/* 1. Baoluo Portal */}
        <div 
          onClick={() => handleEnter("baoluo")}
          className="group cursor-pointer bg-[#FFF9EF] hover:bg-[#FFF3E6] border border-[#E7D2B0] hover:border-[#006A64] rounded-2xl p-5 flex items-start space-x-4 transition-all hover:shadow-md hover:shadow-[#006A64]/5 active:scale-[0.99]"
        >
          <div className="w-14 h-14 rounded-full bg-[#FFF1E6] border-2 border-[#006A64] p-0.5 overflow-hidden flex-shrink-0">
            <img src={DEMO_AVATAR_BAOLUO} alt="宝萝" className="w-full h-full object-cover rounded-full" />
          </div>
          <div className="flex-grow space-y-1">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold text-[#231A0F] group-hover:text-[#006A64] transition-colors">
                宝萝
              </h3>
              <span className="text-xs text-[#006A64] font-medium bg-[#e6f4f3] px-2 py-0.5 rounded-full">当前账本主事人</span>
            </div>
            <p className="text-xs text-[#6E7978] leading-5">
             
            </p>
            <div className="text-[11px] text-[#006A64] font-semibold flex items-center pt-2 group-hover:translate-x-1 transition-transform">
              以 宝萝 身份进入账本 <span className="ml-1">→</span>
            </div>
          </div>
        </div>

        {/* 2. Maguiren Portal */}
        <div 
          onClick={() => handleEnter("maguiren")}
          className="group cursor-pointer bg-[#FFF9EF] hover:bg-[#FFF3E6] border border-[#E7D2B0] hover:border-[#006A64] rounded-2xl p-5 flex items-start space-x-4 transition-all hover:shadow-md hover:shadow-[#006A64]/5 active:scale-[0.99]"
        >
          <div className="w-14 h-14 rounded-full bg-[#FFF1E6] border-2 border-[#936F00] p-0.5 overflow-hidden flex-shrink-0">
            <img src={DEMO_AVATAR_MAGUIREN} alt="马贵仁" className="w-full h-full object-cover rounded-full" />
          </div>
          <div className="flex-grow space-y-1">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold text-[#231A0F] group-hover:text-[#936F00] transition-colors">
                马贵仁
              </h3>
              <span className="text-xs text-[#936F00] font-medium bg-[#ffdf9b]/30 px-2 py-0.5 rounded-full">协同守护者</span>
            </div>
            <p className="text-xs text-[#6E7978] leading-5">
              
            </p>
            <div className="text-[11px] text-[#936F00] font-semibold flex items-center pt-2 group-hover:translate-x-1 transition-transform">
              以 马贵仁 身份进入账本 <span className="ml-1">→</span>
            </div>
          </div>
        </div>
      </div>

      {/* Guide Banner for Synchronization */}
      <div className="bg-[#FFF1E6] border border-[#E7D2B0] rounded-2xl p-4 space-y-2">
        <div className="flex items-center space-x-2 text-[#936F00] font-bold text-xs font-serif">
          <ArrowRightLeft className="w-4 h-4" />
          <span>💡 演示指南</span>
        </div>
        <p className="text-xs text-[#6E7978] leading-5">
          宝萝常帮马贵仁改文章、整理材料；马贵仁也会用自己的方式回应她。他们用<b>森林币</b>记下那些容易被忽略的时间与心力——不是冷冰冰的账，而是彼此「看见付出」的刻度。
          建议在<b>两个标签页</b>分别打开宝萝与马贵仁，体验双边认同与总账变化。
        </p>
      </div>

      {/* Create New Ledger block */}
      <div className="mt-8 pt-4 border-t border-[#E7D2B0]/40 flex flex-col items-center">
        <button
          onClick={() => navigate("register")}
          className="px-6 py-3 border border-[#006A64] text-[#006A64] hover:bg-[#e6f4f3] rounded-full text-xs font-bold transition-all flex items-center cursor-pointer active:scale-98"
        >
          <BookOpen className="w-4 h-4 mr-2" />
          重塑设定：创建我们专属的乌鲁克的账本
        </button>
      </div>
    </div>
  );
};
