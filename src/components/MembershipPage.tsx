/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from "react";
import { ArrowLeft, Sparkles, Key, Gift } from "lucide-react";
import { apiFetch, ApiError } from "../api/client";
import { isWeChatBrowser, invokeWeChatPay } from "../utils/wechat";
import type { UserEntitlements } from "../types/cloud";

interface PlanView {
  id: string;
  name: string;
  priceCents: number;
  durationDays: number;
  aiQuota: number;
  maxLedgers: number;
}

interface MembershipPageProps {
  entitlements: UserEntitlements | null;
  onBack: () => void;
  onOpenRedeem: () => void;
  onRefreshEntitlements: () => Promise<void>;
}

export const MembershipPage: React.FC<MembershipPageProps> = ({
  entitlements,
  onBack,
  onOpenRedeem,
  onRefreshEntitlements,
}) => {
  const [plans, setPlans] = useState<PlanView[]>([]);
  const [payConfigured, setPayConfigured] = useState(false);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const inWeChat = isWeChatBrowser();

  useEffect(() => {
    apiFetch<{ plans: PlanView[]; wechatPayConfigured: boolean }>("/api/billing/plans")
      .then((r) => {
        setPlans(r.plans);
        setPayConfigured(r.wechatPayConfigured);
      })
      .catch(() => setMsg("无法加载套餐"));
  }, []);

  const tierLabel =
    entitlements?.tier === "monthly"
      ? "月会员"
      : entitlements?.tier === "lifetime"
        ? "买断"
        : "免费版";

  const pollOrderPaid = async (orderId: string, attempts = 20): Promise<boolean> => {
    for (let i = 0; i < attempts; i++) {
      const poll = await apiFetch<{ status: string }>(`/api/billing/orders/${orderId}`);
      if (poll.status === "paid") return true;
      await new Promise((r) => setTimeout(r, 1500));
    }
    return false;
  };

  const buyMonthly = async (planId: string) => {
    setMsg("");
    if (!inWeChat) {
      setMsg("请在微信服务号菜单内打开本页后购买");
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch<{
        orderId: string;
        jsapi: {
          appId: string;
          timeStamp: string;
          nonceStr: string;
          package: string;
          signType: string;
          paySign: string;
        };
      }>("/api/billing/wechat/create-order", {
        method: "POST",
        body: JSON.stringify({ planId }),
      });

      await invokeWeChatPay(res.jsapi);
      setMsg("支付完成，正在确认订单…");
      const paid = await pollOrderPaid(res.orderId);
      if (paid) {
        setMsg("支付成功，会员已开通");
        await onRefreshEntitlements();
      } else {
        setMsg("支付已提交，若会员未更新请稍后刷新或联系支持");
        await onRefreshEntitlements();
      }
    } catch (e) {
      if (e instanceof ApiError) {
        setMsg(e.message);
      } else {
        setMsg(e instanceof Error ? e.message : "购买失败");
      }
    } finally {
      setLoading(false);
    }
  };

  const monthly = plans.find((p) => p.id === "monthly_standard") ?? plans[0];
  const lifetime = plans.find((p) => p.id === "lifetime_basic");

  return (
    <div className="h-full min-h-0 overflow-y-auto bg-[#FFF8F4] px-5 py-6 pb-10">
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-1 text-xs text-[#006A64] mb-4 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> 返回设置
      </button>

      <h1 className="font-serif text-2xl font-black text-[#231A0F]">会员与 AI 额度</h1>
      <p className="text-xs text-[#8B7E66] mt-1">
        {inWeChat ? "当前在微信内打开" : "建议在微信公众号菜单内打开以使用微信支付"}
      </p>

      <div className="mt-5 bg-white border border-[#E7D2B0] rounded-2xl p-4 space-y-2">
        <p className="text-sm font-bold">当前：{tierLabel}</p>
        {entitlements && (
          <>
            <p className="text-xs text-[#6E7978]">
              AI 剩余 {entitlements.aiQuotaRemaining} 次 · 最多 {entitlements.maxLedgers} 个账本
            </p>
            {entitlements.monthlyExpiresAt && (
              <p className="text-[10px] text-[#8B7E66]">
                月会员到期：{entitlements.monthlyExpiresAt.slice(0, 10)}
              </p>
            )}
          </>
        )}
      </div>

      <div className="mt-4 bg-[#f5f5f5] border border-[#E7D2B0] rounded-2xl p-4 text-[11px] text-[#6E7978] space-y-1">
        <p className="font-bold text-[#231A0F]">免费版</p>
        <p>· 有限账本数量与 AI 次数</p>
        <p>· 可手动记账，额度用尽后可升级</p>
      </div>

      {monthly && (
        <div className="mt-4 bg-white border-2 border-[#006A64]/30 rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#006A64]" />
            <h2 className="font-serif font-bold text-[#231A0F]">{monthly.name}</h2>
          </div>
          <p className="text-2xl font-black text-[#006A64]">
            ¥{(monthly.priceCents / 100).toFixed(2)}
            <span className="text-xs font-normal text-[#8B7E66]"> / {monthly.durationDays} 天</span>
          </p>
          <ul className="text-[11px] text-[#6E7978] space-y-1">
            <li>· AI 额度 {monthly.aiQuota} 次/月</li>
            <li>· 最多 {monthly.maxLedgers} 个账本</li>
            <li>· 日报、AI 估值、AI 拆分</li>
          </ul>
          <button
            type="button"
            disabled={loading}
            onClick={() => buyMonthly(monthly.id)}
            className="w-full py-3 bg-[#006A64] text-white rounded-xl text-sm font-bold cursor-pointer disabled:opacity-50"
          >
            {payConfigured && inWeChat ? "微信支付开通" : "开通月会员"}
          </button>
          {!inWeChat && (
            <p className="text-[10px] text-[#936F00]">请在微信服务号内打开后购买</p>
          )}
          {!payConfigured && (
            <p className="text-[10px] text-[#936F00]">支付尚未配置，可使用兑换码开通内测会员</p>
          )}
        </div>
      )}

      {lifetime && (
        <div className="mt-4 bg-white border border-[#E7D2B0] rounded-2xl p-4 space-y-2">
          <h2 className="font-serif font-bold text-sm">{lifetime.name}</h2>
          <p className="text-lg font-bold">¥{(lifetime.priceCents / 100).toFixed(2)} 一次性</p>
          <p className="text-[11px] text-[#6E7978]">
            买断后请配置自己的 TokenDance / OpenAI 兼容 API Key，AI 消耗自有额度。
          </p>
        </div>
      )}

      <div className="mt-4 bg-white border border-[#E7D2B0] rounded-2xl p-4 space-y-2">
        <div className="flex items-center gap-2 text-sm font-bold">
          <Key className="w-4 h-4 text-[#006A64]" /> 自带 API Key
        </div>
        <p className="text-[11px] text-[#6E7978]">
          在设置中配置后，AI 走您的 Key，不扣平台额度。Key 加密存于服务端，前端仅显示已配置状态。
        </p>
      </div>

      <button
        type="button"
        onClick={onOpenRedeem}
        className="mt-4 w-full py-3 border border-[#006A64] text-[#006A64] rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
      >
        <Gift className="w-4 h-4" /> 使用兑换码
      </button>

      {msg && <p className="text-xs text-[#231A0F] mt-4 text-center">{msg}</p>}
    </div>
  );
};
