/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useLedger } from "../context/LedgerContext";
import { generateEgyptianAvatar, getPresetAvatar } from "../api/ai";
import { Sparkles, Upload, Share2, HelpCircle } from "lucide-react";
import { BrandHeaderStacked } from "./BrandLogo";

export const RegisterPage: React.FC = () => {
  const { registerRelationship, navigate } = useLedger();

  const [nickname, setNickname] = useState("");
  const [cnyPerUnit, setCnyPerUnit] = useState(500);
  const [avatar, setAvatar] = useState(getPresetAvatar(4)); // Default rabbit
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerateEgyptianAvatar = async () => {
    setIsGenerating(true);
    try {
      const generated = await generateEgyptianAvatar();
      setAvatar(generated);
    } catch (err) {
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        if (uploadEvent.target?.result) {
          setAvatar(uploadEvent.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCreate = () => {
    registerRelationship(nickname || "宝萝", cnyPerUnit, avatar);
  };

  return (
    <div className="flex flex-col min-h-full bg-[#FFF8F4] px-5 py-8 pb-20 justify-between select-none">
      {/* Top Brand Logo */}
      <BrandHeaderStacked
        className="mt-3 mb-6"
        title="创建你的乌鲁克的账本"
        titleClassName="font-serif text-[28px] font-bold text-[#231A0F] tracking-tight leading-9"
        subtitle="让彼此的付出看得见。"
        subtitleClassName="text-sm text-[#6E7978] mt-1"
      />

      {/* Main Containers */}
      <div className="space-y-5 flex-grow">
        {/* Nickname Container */}
        <div className="bg-[#FFF9EF] rounded-2xl border border-[#E7D2B0] p-5">
          <label className="block text-xs font-semibold text-[#8B7E66] uppercase tracking-wider mb-2">
            你的昵称
          </label>
          <input
            type="text"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="输入你在关系中的称呼..."
            className="w-full text-lg text-[#231A0F] bg-transparent border-b border-[#E7D2B0] focus:border-[#006A64] focus:outline-none pb-2 transition-colors placeholder:text-gray-400"
          />
        </div>

        {/* Barley Coin Ratio Setup */}
        <div className="bg-[#FFF9EF] rounded-2xl border border-[#E7D2B0] p-5">
          <div className="flex justify-between items-center mb-3">
            <span className="text-xs font-semibold text-[#8B7E66] uppercase tracking-wider">
              森林币价值设置
            </span>
            <HelpCircle className="w-4 h-4 text-[#8B7E66] opacity-60 cursor-pointer" />
          </div>

          <div className="flex items-center justify-between py-1">
            <span className="text-lg font-serif font-semibold text-[#231A0F]">1 森林币</span>
            <div className="flex items-center space-x-3">
              <span className="text-xl font-serif font-bold text-[#231A0F]">=</span>
              <div className="flex items-center bg-[#F1DFC4]/30 rounded-xl px-3 py-1.5 border border-[#E7D2B0]">
                <input
                  type="number"
                  value={cnyPerUnit}
                  onChange={(e) => setCnyPerUnit(Math.max(1, parseFloat(e.target.value) || 0))}
                  className="w-16 text-center text-lg font-mono font-bold text-[#936F00] bg-transparent focus:outline-none"
                />
                <span className="text-xs text-[#6E7978] font-semibold ml-2">CNY</span>
              </div>
            </div>
          </div>

          <p className="text-xs text-[#8B7E66] leading-5 mt-4 pt-3 border-t border-[#F1DFC4]/40">
            森林币是双方约定用来记录劳动、照顾和支持的刻度。此处设定 1 森林币对应多少人民币，便于日后对照真实支出。
          </p>
        </div>

        {/* Avatar Upload / Generation Panel */}
        <div className="bg-[#FFF9EF] rounded-2xl border border-[#E7D2B0] p-5">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-base font-bold font-serif text-[#231A0F]">上传头像</h3>
            <Sparkles className="w-4 h-4 text-[#936F00]" />
          </div>

          {/* Avatar Canvas Representation */}
          <div className="flex flex-col items-center py-4">
            <div className={`relative w-40 h-40 rounded-full bg-[#FFEEDF] border-2 border-[#006A64] flex items-center justify-center p-1 overflow-hidden transition-all duration-300 ${isGenerating ? "scale-95 opacity-85" : ""}`}>
              {isGenerating ? (
                <div className="absolute inset-0 bg-[#FFF8F4]/80 flex flex-col items-center justify-center z-10">
                  <div className="w-10 h-10 border-4 border-t-[#006A64] border-[#E7D2B0] rounded-full animate-spin mb-2"></div>
                  <span className="text-[10px] text-[#006A64] font-medium tracking-wider">正在生成头像...</span>
                </div>
              ) : null}
              <img
                src={avatar}
                alt="关系头像"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover rounded-full"
              />
              <span className="absolute bottom-2 right-6 block w-3 h-3 rounded-full bg-[#006A64] border-2 border-white"></span>
            </div>

            {/* Action buttons matching specifications */}
            <div className="grid grid-cols-2 gap-3 w-full mt-6">
              <label className="flex flex-col items-center justify-center py-2.5 px-4 bg-white hover:bg-[#FFF9EF] border border-[#E7D2B0] rounded-xl cursor-pointer transition-colors active:scale-98">
                <Upload className="w-5 h-5 text-[#8B7E66] mb-1" />
                <span className="text-xs font-semibold text-[#8B7E66]">上传照片</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={handleGenerateEgyptianAvatar}
                disabled={isGenerating}
                className="flex flex-col items-center justify-center py-2.5 px-4 bg-[#F1DFC4] hover:bg-[#EBD7BC] text-[#231A0F] rounded-xl font-semibold transition-colors disabled:opacity-50 active:scale-98"
              >
                <Sparkles className="w-5 h-5 text-[#936F00] mb-1" />
                <span className="text-xs">生成头像</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Primary Submit Button */}
      <div className="mt-8 space-y-3">
        <button
          type="button"
          onClick={handleCreate}
          className="w-full py-4 bg-[#006A64] hover:bg-[#005550] text-white text-base font-bold rounded-full transition-colors flex items-center justify-center shadow-sm cursor-pointer shadow-[#006A64]/10 active:scale-99"
        >
          <Share2 className="w-5 h-5 mr-2" />
          生成关系并共享给 Ta
        </button>

        <button
          type="button"
          onClick={() => navigate("demo")}
          className="w-full py-2.5 text-xs text-[#6E7978] hover:text-[#231A0F] underline text-center transition-colors cursor-pointer"
        >
          返回身份选择 / 体验 Demo 数据
        </button>
      </div>
    </div>
  );
};
