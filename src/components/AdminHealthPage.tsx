/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from "react";
import { apiFetch } from "../api/client";

type HealthStatus = "ok" | "warn" | "error";

interface HealthCheckItem {
  id: string;
  label: string;
  status: HealthStatus;
  configured: boolean;
  hint: string;
  detail?: string;
}

interface HealthResponse {
  checkedAt: string;
  requestOrigin: string;
  summary: { ok: number; warn: number; error: number };
  checks: HealthCheckItem[];
}

const statusColor: Record<HealthStatus, string> = {
  ok: "text-[#006A64] bg-[#e6f4f3]",
  warn: "text-[#936F00] bg-[#FFF3D6]",
  error: "text-[#BA1A1A] bg-[#FFEBEE]",
};

const statusLabel: Record<HealthStatus, string> = {
  ok: "正常",
  warn: "待完善",
  error: "缺失",
};

export const AdminHealthPage: React.FC = () => {
  const [data, setData] = useState<HealthResponse | null>(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    apiFetch<HealthResponse>("/api/admin/health")
      .then(setData)
      .catch((e) => setMsg(e instanceof Error ? e.message : "加载失败"));
  }, []);

  return (
    <div className="h-full overflow-y-auto bg-[#FFF8F4] p-5 space-y-4 text-sm">
      <div className="flex items-center justify-between gap-2">
        <h1 className="font-serif text-xl font-bold">上线检查</h1>
        <a href="/admin" className="text-xs text-[#006A64] underline">
          返回管理
        </a>
      </div>

      {msg && <p className="text-xs text-[#BA1A1A]">{msg}</p>}

      {data && (
        <>
          <p className="text-[10px] text-[#8B7E66]">
            检查时间 {new Date(data.checkedAt).toLocaleString()} · 访问来源 {data.requestOrigin}
          </p>
          <div className="flex gap-2 text-[10px]">
            <span className="px-2 py-1 rounded bg-[#e6f4f3] text-[#006A64]">
              正常 {data.summary.ok}
            </span>
            <span className="px-2 py-1 rounded bg-[#FFF3D6] text-[#936F00]">
              待完善 {data.summary.warn}
            </span>
            <span className="px-2 py-1 rounded bg-[#FFEBEE] text-[#BA1A1A]">
              缺失 {data.summary.error}
            </span>
          </div>

          <ul className="space-y-2">
            {data.checks.map((c) => (
              <li
                key={c.id}
                className={`border border-[#E7D2B0] rounded-xl p-3 ${statusColor[c.status]}`}
              >
                <div className="flex justify-between items-start gap-2">
                  <span className="font-bold text-[#231A0F]">{c.label}</span>
                  <span className="text-[10px] font-bold shrink-0">{statusLabel[c.status]}</span>
                </div>
                <p className="text-[11px] mt-1 opacity-90">{c.hint}</p>
                {c.detail && (
                  <p className="text-[9px] font-mono mt-2 break-all opacity-80">{c.detail}</p>
                )}
                {c.id === "wechat_pay_notify" && c.detail && (
                  <button
                    type="button"
                    className="mt-2 text-[10px] underline cursor-pointer"
                    onClick={() => void navigator.clipboard.writeText(c.detail!)}
                  >
                    复制回调 URL
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
};
