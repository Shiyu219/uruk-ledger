/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { apiFetch, setAuthToken } from "../api/client";
import type { AuthSession } from "../types/cloud";
import { isWeChatBrowser } from "../utils/wechat";
import { BrandLogo } from "./BrandLogo";

interface LoginPageProps {
  onLoggedIn: (session: AuthSession) => void;
  onUseLocal: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoggedIn, onUseLocal }) => {
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const inWeChat = isWeChatBrowser();

  const demoLogin = async (profile: "baoluo" | "maguiren" | "guest") => {
    setLoading(true);
    setMsg("");
    try {
      const session = await apiFetch<AuthSession>("/api/auth/demo", {
        method: "POST",
        body: JSON.stringify({ profile }),
      });
      setAuthToken(session.token);
      onLoggedIn(session);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "登录失败");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-full min-h-0 overflow-y-auto bg-[#FFF8F4] px-6 py-10 flex flex-col items-center">
      <BrandLogo size="lg" />
      <h1 className="font-serif text-2xl font-black mt-4 text-[#231A0F]">乌鲁克的账本</h1>
      <p className="text-xs text-[#8B7E66] mt-2 text-center max-w-xs">
        云端版 · 数据保存在服务器 · 支持会员与双人邀请
      </p>

      <div className="w-full max-w-sm mt-8 space-y-3">
        {inWeChat && (
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              window.location.href = "/api/auth/wechat/start";
            }}
            className="w-full py-3.5 bg-[#07C160] text-white rounded-2xl font-bold text-sm cursor-pointer disabled:opacity-50"
          >
            微信授权登录
          </button>
        )}
        <button
          type="button"
          disabled={loading}
          onClick={() => demoLogin("guest")}
          className="w-full py-3 bg-[#006A64] text-white rounded-2xl font-bold text-sm cursor-pointer disabled:opacity-50"
        >
          进入演示账号（云端）
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={() => demoLogin("baoluo")}
          className="w-full py-2.5 border border-[#E7D2B0] rounded-xl text-sm font-bold text-[#231A0F] cursor-pointer"
        >
          演示：宝萝
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={() => demoLogin("maguiren")}
          className="w-full py-2.5 border border-[#E7D2B0] rounded-xl text-sm font-bold text-[#231A0F] cursor-pointer"
        >
          演示：马贵仁
        </button>
        <p className="text-[10px] text-center text-[#8B7E66] pt-2">
          {inWeChat
            ? "未配置微信 AppID 时，授权将提示「尚未配置」"
            : "浏览器内可使用演示账号；微信内可授权登录"}
        </p>
        <button
          type="button"
          onClick={onUseLocal}
          className="w-full py-2 text-[11px] text-[#006A64] underline cursor-pointer"
        >
          仅本机演示（IndexedDB，无账号）
        </button>
      </div>
      {msg && <p className="text-xs text-[#BA1A1A] mt-4">{msg}</p>}
    </div>
  );
};
