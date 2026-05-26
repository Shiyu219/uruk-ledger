/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import type { LedgerBookPayload, LedgerBookType } from "../types";
import { newId } from "../utils/recordHelpers";
import { ChevronLeft, User, Users } from "lucide-react";

const DEFAULT_AVATAR = "/logo.png";

export const CreateLedgerPage: React.FC = () => {
  const { createBook, setScreen } = useApp();
  const [step, setStep] = useState(1);
  const [bookType, setBookType] = useState<LedgerBookType | null>(null);
  const [bookName, setBookName] = useState("");
  const [forestCoinName, setForestCoinName] = useState("森林币");
  const [cnyPerUnit, setCnyPerUnit] = useState(500);
  const [selfName, setSelfName] = useState("我");
  const [otherName, setOtherName] = useState("对方");
  const [selfAvatar, setSelfAvatar] = useState(DEFAULT_AVATAR);
  const [otherAvatar, setOtherAvatar] = useState(DEFAULT_AVATAR);

  const handleCreate = async () => {
    if (!bookType || !bookName.trim()) return;
    const ts = new Date().toISOString();
    const bookId = newId("book");
    const selfId = newId("member");
    const otherId = bookType === "dual" ? newId("member") : selfId;

    const members =
      bookType === "dual"
        ? [
            { id: selfId, name: selfName.trim() || "我", avatarUrl: selfAvatar, egyptianAvatarUrl: selfAvatar, joinedAt: ts },
            { id: otherId, name: otherName.trim() || "对方", avatarUrl: otherAvatar, egyptianAvatarUrl: otherAvatar, joinedAt: ts },
          ]
        : [
            { id: selfId, name: selfName.trim() || "我", avatarUrl: selfAvatar, egyptianAvatarUrl: selfAvatar, joinedAt: ts },
          ];

    const payload: LedgerBookPayload = {
      book: {
        id: bookId,
        name: bookName.trim(),
        type: bookType,
        forestCoinName: forestCoinName.trim() || "森林币",
        forestCoinIcon: "🌾",
        cnyPerUnit: cnyPerUnit || 500,
        activeMemberId: selfId,
        createdAt: ts,
        updatedAt: ts,
      },
      members,
      records: [],
      serviceRates: [],
      dailyReports: [],
    };

    await createBook(payload);
  };

  return (
    <div className="h-full min-h-0 overflow-y-auto bg-[#FFF8F4] px-5 py-6 select-none">
      <button
        type="button"
        onClick={() => (step > 1 ? setStep(step - 1) : setScreen("list"))}
        className="flex items-center gap-1 text-sm text-[#006A64] font-bold mb-4 cursor-pointer"
      >
        <ChevronLeft className="w-4 h-4" /> 返回
      </button>

      <h1 className="font-serif text-2xl font-black text-[#231A0F] mb-1">新建账本</h1>
      <p className="text-xs text-[#8B7E66] mb-6">步骤 {step} / 4 · 数据将仅保存在本设备</p>

      {step === 1 && (
        <div className="space-y-3">
          <p className="text-sm text-[#6E7978]">选择账本类型</p>
          <button
            type="button"
            onClick={() => {
              setBookType("single");
              setStep(2);
            }}
            className="w-full p-4 bg-white border-2 border-[#E7D2B0] rounded-2xl text-left hover:border-[#006A64] cursor-pointer"
          >
            <User className="w-6 h-6 text-[#006A64] mb-2" />
            <div className="font-bold text-[#231A0F]">单边账本</div>
            <p className="text-xs text-[#8B7E66] mt-1">个人记录与自我回顾，提交后直接生效</p>
          </button>
          <button
            type="button"
            onClick={() => {
              setBookType("dual");
              setStep(2);
            }}
            className="w-full p-4 bg-white border-2 border-[#E7D2B0] rounded-2xl text-left hover:border-[#006A64] cursor-pointer"
          >
            <Users className="w-6 h-6 text-[#006A64] mb-2" />
            <div className="font-bold text-[#231A0F]">双人账本</div>
            <p className="text-xs text-[#8B7E66] mt-1">双方确认后生效，可在本机切换身份演示</p>
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <label className="block text-xs font-bold text-[#8B7E66]">账本名称</label>
          <input
            value={bookName}
            onChange={(e) => setBookName(e.target.value)}
            placeholder="例如：我们的乌鲁克账本"
            className="w-full bg-white border border-[#E7D2B0] rounded-xl px-4 py-3 text-sm"
          />
          <button
            type="button"
            disabled={!bookName.trim()}
            onClick={() => setStep(3)}
            className="w-full py-3 bg-[#006A64] text-white rounded-xl font-bold text-sm disabled:opacity-40 cursor-pointer"
          >
            下一步
          </button>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#8B7E66] mb-1">我的称呼</label>
            <input
              value={selfName}
              onChange={(e) => setSelfName(e.target.value)}
              className="w-full bg-white border border-[#E7D2B0] rounded-xl px-4 py-3 text-sm"
            />
          </div>
          {bookType === "dual" && (
            <div>
              <label className="block text-xs font-bold text-[#8B7E66] mb-1">对方称呼</label>
              <input
                value={otherName}
                onChange={(e) => setOtherName(e.target.value)}
                className="w-full bg-white border border-[#E7D2B0] rounded-xl px-4 py-3 text-sm"
              />
            </div>
          )}
          <p className="text-[10px] text-[#8B7E66]">头像可在设置中后续更换（默认使用品牌图）</p>
          <button
            type="button"
            onClick={() => setStep(4)}
            className="w-full py-3 bg-[#006A64] text-white rounded-xl font-bold text-sm cursor-pointer"
          >
            下一步
          </button>
        </div>
      )}

      {step === 4 && (
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#8B7E66] mb-1">森林币名称</label>
            <input
              value={forestCoinName}
              onChange={(e) => setForestCoinName(e.target.value)}
              className="w-full bg-white border border-[#E7D2B0] rounded-xl px-4 py-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#8B7E66] mb-1">1 单位等于多少人民币（元）</label>
            <input
              type="number"
              value={cnyPerUnit}
              onChange={(e) => setCnyPerUnit(Number(e.target.value) || 500)}
              className="w-full bg-white border border-[#E7D2B0] rounded-xl px-4 py-3 text-sm"
            />
          </div>
          <button
            type="button"
            onClick={handleCreate}
            className="w-full py-3.5 bg-[#006A64] text-white rounded-xl font-bold cursor-pointer"
          >
            创建账本
          </button>
        </div>
      )}
    </div>
  );
};
