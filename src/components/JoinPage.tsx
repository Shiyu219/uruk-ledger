/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from "react";
import { apiFetch } from "../api/client";
import type { LedgerBookPayload } from "../types";

interface JoinPageProps {
  onJoined: (ledgerId: string) => void;
  onNeedLogin: () => void;
}

export const JoinPage: React.FC<JoinPageProps> = ({ onJoined, onNeedLogin }) => {
  const [status, setStatus] = useState("正在加入账本…");
  const params = new URLSearchParams(window.location.search);
  const ledgerId = params.get("ledgerId");
  const token = params.get("token");

  useEffect(() => {
    if (!ledgerId || !token) {
      setStatus("邀请链接无效");
      return;
    }
    (async () => {
      try {
        const res = await apiFetch<{ ledger: LedgerBookPayload }>("/api/invites/join", {
          method: "POST",
          body: JSON.stringify({ ledgerId, token }),
        });
        setStatus("加入成功");
        onJoined(res.ledger.book.id);
      } catch (e) {
        const msg = e instanceof Error ? e.message : "加入失败";
        if (msg.includes("未登录") || msg.includes("401")) {
          onNeedLogin();
          setStatus("请先登录再加入");
        } else {
          setStatus(msg);
        }
      }
    })();
  }, [ledgerId, token, onJoined, onNeedLogin]);

  return (
    <div className="h-full flex flex-col items-center justify-center bg-[#FFF8F4] px-6 text-center">
      <p className="font-serif text-lg font-bold text-[#231A0F]">加入双人账本</p>
      <p className="text-sm text-[#8B7E66] mt-3">{status}</p>
    </div>
  );
};
