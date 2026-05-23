/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useLedger } from "../context/LedgerContext";
import type { ServiceRate, ServiceRateUnit } from "../types";
import { Plus, Trash2, Pencil, Tag } from "lucide-react";

const UNIT_LABEL: Record<ServiceRateUnit, string> = {
  per_time: "次",
  per_hour: "小时",
  per_item: "项",
  per_session: "次",
};

export const RatesTab: React.FC = () => {
  const {
    group,
    currentUser,
    opponentUser,
    serviceRates,
    addServiceRate,
    updateServiceRate,
    deleteServiceRate,
  } = useLedger();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("生活协助");
  const [unit, setUnit] = useState<ServiceRateUnit>("per_session");
  const [amount, setAmount] = useState(3);
  const [description, setDescription] = useState("");

  if (!currentUser || !opponentUser) return null;

  const myRates = serviceRates.filter((r) => r.ownerId === currentUser.id);
  const theirRates = serviceRates.filter((r) => r.ownerId === opponentUser.id);

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setCategory("生活协助");
    setUnit("per_session");
    setAmount(3);
    setDescription("");
  };

  const startEdit = (r: ServiceRate) => {
    setEditingId(r.id);
    setTitle(r.title);
    setCategory(r.category);
    setUnit(r.unit);
    setAmount(r.amount);
    setDescription(r.description || "");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const payload = {
      ownerId: currentUser.id,
      title: title.trim(),
      category,
      unit,
      amount: Number(amount) || 1,
      description: description.trim() || undefined,
    };
    if (editingId) {
      updateServiceRate(editingId, payload);
    } else {
      addServiceRate(payload);
    }
    resetForm();
  };

  const renderList = (list: ServiceRate[], label: string) => (
    <div className="space-y-2">
      <h3 className="text-xs font-bold text-[#8B7E66] uppercase tracking-wider">{label}</h3>
      {list.length === 0 ? (
        <p className="text-[11px] text-gray-400 italic py-2">暂无报价</p>
      ) : (
        list.map((r) => (
          <div
            key={r.id}
            className="bg-white border border-[#E7D2B0]/60 rounded-xl p-3 flex justify-between items-start gap-2"
          >
            <div className="min-w-0">
              <div className="font-serif font-bold text-sm text-[#231A0F]">{r.title}</div>
              <div className="text-[11px] text-[#006A64] font-semibold mt-0.5">
                {r.amount} {group.equivalentName} / {UNIT_LABEL[r.unit]}
              </div>
              <div className="text-[10px] text-gray-400 mt-0.5">
                {r.category}
                {r.description ? ` · ${r.description}` : ""}
              </div>
            </div>
            {r.ownerId === currentUser.id && (
              <div className="flex gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => startEdit(r)}
                  className="p-1.5 text-[#8B7E66] hover:text-[#006A64] cursor-pointer"
                  aria-label="编辑"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteServiceRate(r.id)}
                  className="p-1.5 text-gray-400 hover:text-red-600 cursor-pointer"
                  aria-label="删除"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );

  return (
    <div className="space-y-6 select-none animate-fadeIn text-left pb-4">
      <div className="space-y-1">
        <h2 className="font-serif text-[24px] font-bold text-[#231A0F] flex items-center gap-2">
          <Tag className="w-5 h-5 text-[#006A64]" />
          我的服务报价
        </h2>
        <p className="text-xs text-[#6E7978] leading-5">
          为常见服务设定默认{group.equivalentName}参考价，供 AI 估值与双方讨论。报价对本账本成员公开，用于公平参考，不是强制标准。
        </p>
        <p className="text-[10px] text-[#8B7E66] italic">
          当前估值参考账本历史与双方报价；未来可接入公开价格参考。
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-[#FFF9EF] border border-[#E7D2B0] rounded-2xl p-4 space-y-3"
      >
        <h3 className="text-sm font-bold text-[#231A0F] font-serif">
          {editingId ? "编辑报价" : "新增报价"}
        </h3>
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="服务名称，如：整理会议纪要"
          className="w-full bg-white border border-[#E7D2B0] rounded-xl px-3 py-2 text-xs"
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0.5}
            step={0.5}
            value={amount}
            onChange={(e) => setAmount(parseFloat(e.target.value) || 1)}
            className="bg-white border border-[#E7D2B0] rounded-xl px-3 py-2 text-xs"
          />
          <select
            value={unit}
            onChange={(e) => setUnit(e.target.value as ServiceRateUnit)}
            className="bg-white border border-[#E7D2B0] rounded-xl px-2 py-2 text-xs"
          >
            {(Object.keys(UNIT_LABEL) as ServiceRateUnit[]).map((u) => (
              <option key={u} value={u}>
                / {UNIT_LABEL[u]}
              </option>
            ))}
          </select>
        </div>
        <input
          type="text"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          placeholder="分类"
          className="w-full bg-white border border-[#E7D2B0] rounded-xl px-3 py-2 text-xs"
        />
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="说明（可选）"
          className="w-full bg-white border border-[#E7D2B0] rounded-xl px-3 py-2 text-xs"
        />
        <div className="flex gap-2">
          <button
            type="submit"
            className="flex-1 py-2 bg-[#006A64] text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {editingId ? "保存修改" : "添加报价"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2 border border-[#E7D2B0] text-xs rounded-xl cursor-pointer"
            >
              取消
            </button>
          )}
        </div>
      </form>

      {renderList(myRates, `我的报价（${currentUser.name}）`)}
      {renderList(theirRates, `对方公开报价（${opponentUser.name}）`)}
    </div>
  );
};
