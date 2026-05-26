/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from "react";
import { apiFetch } from "../api/client";

export const AdminPage: React.FC = () => {
  const [stats, setStats] = useState<Record<string, number>>({});
  const [codes, setCodes] = useState<unknown[]>([]);
  const [codeType, setCodeType] = useState("monthly_days");
  const [codeDays, setCodeDays] = useState(30);
  const [msg, setMsg] = useState("");
  const [wxLogs, setWxLogs] = useState<unknown[]>([]);
  const [wxBound, setWxBound] = useState(0);

  const load = async () => {
    const s = await apiFetch<{ stats: Record<string, number> }>("/api/admin/stats");
    setStats(s.stats);
    const c = await apiFetch<{ codes: unknown[] }>("/api/admin/codes");
    setCodes(c.codes);
    const w = await apiFetch<{ messages: unknown[]; boundUsers: number }>(
      "/api/admin/wechat-messages"
    );
    setWxLogs(w.messages);
    setWxBound(w.boundUsers);
  };

  useEffect(() => {
    load().catch((e) => setMsg(e instanceof Error ? e.message : "加载失败"));
  }, []);

  const createCode = async () => {
    try {
      const res = await apiFetch<{ code: string }>("/api/admin/codes", {
        method: "POST",
        body: JSON.stringify({
          type: codeType,
          value: codeType === "monthly_days" ? { days: codeDays } : { lifetime: true },
          maxUses: 10,
        }),
      });
      setMsg(`已生成：${res.code}`);
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "失败");
    }
  };

  return (
    <div className="h-full overflow-y-auto bg-[#FFF8F4] p-5 space-y-4 text-sm">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-xl font-bold">管理后台</h1>
        <a href="/admin/health" className="text-xs text-[#006A64] font-bold underline">
          上线检查
        </a>
      </div>
      <pre className="bg-white border rounded-lg p-3 text-xs overflow-auto">
        {JSON.stringify(stats, null, 2)}
      </pre>
      <div className="bg-white border rounded-xl p-4 space-y-2">
        <h2 className="font-bold">生成兑换码</h2>
        <select value={codeType} onChange={(e) => setCodeType(e.target.value)} className="w-full border rounded px-2 py-1">
          <option value="monthly_days">月会员天数</option>
          <option value="lifetime">买断</option>
          <option value="ai_pack">AI 次数包</option>
        </select>
        {codeType === "monthly_days" && (
          <input
            type="number"
            value={codeDays}
            onChange={(e) => setCodeDays(Number(e.target.value))}
            className="w-full border rounded px-2 py-1"
          />
        )}
        <button type="button" onClick={createCode} className="w-full py-2 bg-[#006A64] text-white rounded-lg cursor-pointer">
          生成
        </button>
      </div>
      {msg && <p className="text-xs text-[#006A64]">{msg}</p>}
      <div className="bg-white border rounded-xl p-4 space-y-2">
        <h2 className="font-bold">微信消息日志</h2>
        <p className="text-[10px] text-[#8B7E66]">已绑定 openid 用户：{wxBound}</p>
        <pre className="text-[9px] overflow-auto max-h-40">{JSON.stringify(wxLogs, null, 2)}</pre>
      </div>
      <pre className="bg-white border rounded-lg p-3 text-[10px] overflow-auto max-h-48">
        {JSON.stringify(codes, null, 2)}
      </pre>
    </div>
  );
};
