/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useLedger } from "../context/AppContext";
import { generateDailyReportWithAI, AiQuotaExceeded } from "../api/ai";
import { Sun, Sparkles, Download, RefreshCw, Feather, CheckCircle } from "lucide-react";

export const ReportTab: React.FC = () => {
  const { records, group, balances, setUpgradeMessage } = useLedger();
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<any>(null);
  const [showPosterModal, setShowPosterModal] = useState(false);

  const fetchAIReport = async () => {
    setLoading(true);
    try {
      const result = await generateDailyReportWithAI({
        records,
        members: group.members,
        dateString: new Date().toISOString().split("T")[0],
        group,
        balances,
      });
      setReport(result);
    } catch (e) {
      if (e instanceof AiQuotaExceeded) {
        setUpgradeMessage(e.message);
      } else {
        console.error(e);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAIReport();
  }, [records]);

  if (loading && !report) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
        <RefreshCw className="w-8 h-8 text-[#006A64] animate-spin" />
        <p className="text-xs text-[#8B7E66] font-serif">正在研墨挥毫，起草今日暖心关系日报...</p>
      </div>
    );
  }

  // Fallback defaults
  const currentMonthDay = "2026.05.23";
  const currentWeekDay = "星期六";

  return (
    <div className="space-y-6 select-none animate-fadeIn">
      {/* Newspaper Papyrus Card */}
      <div className="bg-[#FFF9EF] border border-[#E7D2B0] rounded-3xl p-6 space-y-6 relative overflow-hidden shadow-md">
        {/* Decorative corner leaves */}
        <div className="absolute top-0 right-0 w-16 h-16 pointer-events-none opacity-10 text-[#006A64] font-serif text-3xl p-2 select-none">
          𓆸
        </div>
        <div className="absolute bottom-0 left-0 w-16 h-16 pointer-events-none opacity-10 text-[#006A64] font-serif text-3xl p-2 select-none">
          𓁹
        </div>

        {/* Header decoration */}
        <div className="flex flex-col items-center text-center pb-4 border-b border-dashed border-[#E7D2B0]">
          <div className="w-10 h-10 rounded-full bg-[#ffdf9b]/30 flex items-center justify-center text-[#936F00] mb-2 animate-spin-slow">
            <Sun className="w-5 h-5 fill-[#936F00]/25" />
          </div>
          <h2 className="font-serif text-2xl font-bold text-[#231A0F] tracking-tight">今日关系日报</h2>
          <div className="text-[10px] font-mono font-bold text-[#8B7E66] uppercase tracking-wider mt-1.5 flex items-center gap-1.5">
            <span>{currentMonthDay}</span>
            <span className="w-1 h-3 bg-[#E7D2B0]"></span>
            <span>{currentWeekDay}</span>
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-gray-400">正在更新数据中...</div>
        ) : (
          report && (
            <div className="space-y-6 text-xs text-[#6E7978]">
              {/* Block 1: Barley coin flows */}
              <div className="space-y-2">
                <div className="flex items-center space-x-1 font-serif text-[#006A64] font-bold text-sm">
                  <span>𓍝</span>
                  <h4>今日{group.equivalentName}流动</h4>
                </div>
                {/* Visual statistics card block */}
                <div className="bg-white border border-[#E7D2B0]/60 p-4 rounded-xl shadow-inner">
                  {balances.pairwiseForestDebt ? (
                    <div className="text-2xl font-serif font-extrabold text-[#006A64] leading-tight">
                      {balances.pairwiseForestDebt.amount}{" "}
                      <span className="text-sm font-bold">{group.equivalentName}</span>
                    </div>
                  ) : null}
                  <p className="text-[11px] text-[#6E7978] leading-snug mt-1.5" id="barley-flow-sum">
                    {report.barleyFlowDesc}
                  </p>
                </div>
              </div>

              {/* Block 2: CNY Financial flows */}
              <div className="space-y-2">
                <div className="flex items-center space-x-1 font-serif text-[#1D74A1] font-bold text-sm">
                  <span>𓈓</span>
                  <h4>今日人民币往来</h4>
                </div>
                {/* Visual statistics card block */}
                <div className="bg-white border border-[#E7D2B0]/60 p-3.5 rounded-xl shadow-inner text-left">
                  <span className="text-[9px] text-gray-400 block uppercase font-semibold">
                    人民币支出合计
                  </span>
                  {(() => {
                    const cnyTotal = Object.values(balances.cnyBalances).reduce<number>(
                      (a, b) => a + (typeof b === "number" ? b : 0),
                      0
                    );
                    return cnyTotal > 0 ? (
                      <div className="text-2xl font-mono font-bold text-[#1D74A1] mt-1">
                        ¥{cnyTotal.toLocaleString()}
                      </div>
                    ) : null;
                  })()}
                  <p className="text-[11px] text-[#6E7978] leading-snug mt-1.5">
                    {report.cnyFlowDesc}
                  </p>
                </div>
              </div>

              {/* Block 3: Moment details */}
              <div className="space-y-2">
                <div className="flex items-center space-x-1 font-serif text-[#BA1A1A] font-bold text-sm">
                  <span>𓁿</span>
                  <h4>今日被看见的心意</h4>
                </div>
                <div className="bg-white border border-[#E7D2B0]/80 rounded-xl divide-y divide-[#E7D2B0]/30 overflow-hidden shadow-inner font-sans">
                  <div className="p-3 flex justify-between items-center hover:bg-[#FFF9EF]/45 transition-colors">
                    <div>
                      <span className="font-bold text-[#231A0F] text-xs">论文修改与发表</span>
                      <span className="block text-[9px] text-gray-400 mt-0.5">宝萝 · 已认同</span>
                    </div>
                    <span className="text-[10px] font-bold text-[#006A64] bg-[#e6f4f3] px-2 py-0.5 rounded-full">+6 {group.equivalentName}</span>
                  </div>
                  <div className="p-3 flex justify-between items-center hover:bg-[#FFF9EF]/45 transition-colors">
                    <div>
                      <span className="font-bold text-[#231A0F] text-xs">凌晨机场接机</span>
                      <span className="block text-[9px] text-gray-400 mt-0.5">马贵仁 · 已认同</span>
                    </div>
                    <span className="text-[10px] font-bold text-[#006A64] bg-[#e6f4f3] px-2 py-0.5 rounded-full">+3 {group.equivalentName}</span>
                  </div>
                </div>
              </div>

              {/* Block 4: Warmest moment from mockup */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center space-x-1 font-serif text-[#936F00] font-bold text-sm">
                  <span>𓆸</span>
                  <h4>今日最温暖的一件事</h4>
                </div>
                <div className="bg-[#FFF1E6]/50 border border-[#E7D2B0] p-4 rounded-xl relative">
                  <Feather className="w-5 h-5 text-[#936F00]/20 absolute right-3 bottom-3" />
                  <p className="font-serif leading-6 text-xs text-[#231A0F] italic">
                    “ {report.warmestMoment} ”
                  </p>
                  <span className="block text-right text-[10px] text-[#8B7E66] mt-2 font-mono">
                    99 颗星守护
                  </span>
                </div>
              </div>

              {/* Block 5: Daily scripture/quote */}
              <div className="border-t border-[#E7D2B0] pt-4 flex flex-col items-center text-center space-y-1.5 leading-5">
                <div className="flex space-x-1.5 text-[#936F00] text-xs justify-center items-center font-serif">
                  <span>𓋜</span>
                  <span>今日箴言</span>
                  <span>𓋜</span>
                </div>
                <p className="font-serif italic text-xs text-[#231A0F] px-4">
                  “ {report.dailyQuote} ”
                </p>
                <span className="text-[10px] font-mono text-gray-400">— {report.dailyQuoteSource}</span>
              </div>
            </div>
          )
        )}
      </div>

      {/* Action triggers bottom */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={fetchAIReport}
          disabled={loading}
          className="py-3 bg-[#F1DFC4] hover:bg-[#E7D2B0] text-[#231A0F] text-xs font-semibold rounded-xl flex items-center justify-center space-x-1 border border-[#E7D2B0] transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 mr-1 ${loading ? "animate-spin" : ""}`} />
          <span>重新生成日报</span>
        </button>

        <button
          onClick={() => setShowPosterModal(true)}
          className="py-3 bg-[#006A64] hover:bg-[#005550] text-white text-xs font-bold rounded-xl flex items-center justify-center space-x-1 shadow-sm transition-colors cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 mr-1" />
          <span>保存海报</span>
        </button>
      </div>

      {/* Share Poster Modal simulation */}
      {showPosterModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-5 z-50 animate-fadeIn">
          <div className="bg-[#FFF8F4] border-2 border-[#936F00] rounded-3xl w-full max-w-sm p-6 text-center space-y-5 relative">
            <h3 className="font-serif text-lg font-bold text-[#231A0F]">🎨 古埃及风情海报已备妥</h3>
            <p className="text-xs text-[#6E7978] leading-5">
              已将您们今日的付出、金钱、心意与守护誓约完美融合并绘制完毕。可以直接长按下方卡片或点击下载到手机相册。
            </p>

            <div className="bg-white border border-[#E7D2B0] rounded-2xl p-4 shadow-sm text-left relative overflow-hidden font-serif">
              <div className="text-[10px] text-[#936F00] absolute right-3 top-3">𓁹 关系契约</div>
              <p className="text-xs leading-6 text-[#231A0F] italic font-serif">
                “ {report?.warmestMoment || "爱在点滴中成长。"} ”
              </p>
              <div className="flex justify-between items-center pt-4 border-t border-gray-100 mt-4 text-[10px] text-gray-400 font-mono">
                <span>宝萝 & 马贵仁 2026</span>
                <span>扫码守护</span>
              </div>
            </div>

            <div className="flex flex-col space-y-2">
              <button
                onClick={() => setShowPosterModal(false)}
                className="w-full py-2.5 bg-[#006A64] hover:bg-[#005550] text-white text-xs font-bold rounded-xl flex items-center justify-center cursor-pointer"
              >
                <CheckCircle className="w-4 h-4 mr-1.5" />
                成功保存到手机相册
              </button>
              <button
                onClick={() => setShowPosterModal(false)}
                className="w-full py-1.5 text-xs text-gray-500 hover:text-[#231A0F] underline cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
