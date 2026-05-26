/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from "react";
import { useApp } from "../context/AppContext";
import { RecordTab } from "./RecordTab";
import { PendingTab } from "./PendingTab";
import { OverviewTab } from "./OverviewTab";
import { ReportTab } from "./ReportTab";
import { SettingsTab } from "./SettingsTab";
import { RatesTab } from "./RatesTab";
import { BrandLogo } from "./BrandLogo";
import {
  Edit3,
  CheckSquare,
  Wallet,
  Newspaper,
  Settings,
  Bell,
  ArrowRightLeft,
  ChevronLeft,
  Tag,
} from "lucide-react";
import { receiverNeedsAction } from "../utils/recordHelpers";

export const LedgerBookShell: React.FC = () => {
  const {
    book,
    group,
    currentTab,
    setTab,
    currentUser,
    opponentUser,
    records,
    closeBook,
    isDualLedger,
    setActiveMember,
    members,
  } = useApp();

  useEffect(() => {
    const tab = new URLSearchParams(window.location.search).get("tab");
    if (tab === "record") setTab("记账");
  }, [setTab]);

  if (!book || !group || !currentUser) return null;

  const actionRequiredCount = isDualLedger
    ? records.filter(
        (r) => currentUser && receiverNeedsAction(r, currentUser.id, book)
      ).length
    : 0;

  const renderActiveTab = () => {
    switch (currentTab) {
      case "记账":
        return <RecordTab />;
      case "待认同":
        return <PendingTab />;
      case "总账":
        return <OverviewTab />;
      case "日报":
        return <ReportTab />;
      case "报价":
        return <RatesTab />;
      case "设置":
        return <SettingsTab />;
      default:
        return <RecordTab />;
    }
  };

  const switchMember = () => {
    if (!isDualLedger || members.length < 2) return;
    const other = members.find((m) => m.id !== currentUser.id);
    if (other) setActiveMember(other.id);
  };

  return (
    <div className="app-shell h-full min-h-0 flex flex-col overflow-hidden bg-[#FFF8F4] select-none text-[#231A0F]">
      <header className="shrink-0 bg-[#FFF8F4] border-b border-[#E7D2B0]/60 z-30 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-2 min-w-0 flex-1">
          <button
            type="button"
            onClick={closeBook}
            className="p-1.5 -ml-1 text-[#8B7E66] hover:text-[#006A64] cursor-pointer shrink-0"
            aria-label="返回账本列表"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div
            className="w-9 h-9 rounded-full border-2 border-[#006A64] p-0.5 overflow-hidden shrink-0"
            onClick={isDualLedger ? switchMember : undefined}
            title={isDualLedger ? "切换本机扮演身份" : undefined}
          >
            <img
              src={currentUser.avatarUrl}
              alt={currentUser.name}
              className="w-full h-full object-cover rounded-full"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <BrandLogo size="sm" />
              <h1 className="font-serif text-[14px] font-black truncate">{book.name}</h1>
            </div>
            <span className="text-[10px] text-[#8B7E66]">
              {isDualLedger ? `本机身份：${currentUser.name}` : "单边账本"}
            </span>
          </div>
        </div>

        {isDualLedger && opponentUser && (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={switchMember}
              className="px-2 py-1 bg-[#F1DFC4]/30 border border-[#E7D2B0] rounded-lg text-[9px] font-bold text-[#8B7E66] flex items-center gap-1 cursor-pointer"
            >
              <ArrowRightLeft className="w-3 h-3 text-[#936F00]" />
              {opponentUser.name}
            </button>
            {actionRequiredCount > 0 && (
              <button
                type="button"
                onClick={() => setTab("待认同")}
                className="relative p-2 text-[#8B7E66] cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-[#BA1A1A] rounded-full" />
              </button>
            )}
          </div>
        )}
      </header>

      <main className="app-content flex-1 min-h-0 overflow-y-auto overscroll-y-contain px-5 py-6">
        {renderActiveTab()}
      </main>

      <nav className="bottom-nav shrink-0 bg-[#FFF8F4] border-t border-[#E7D2B0]/80 px-1 py-2 flex justify-around z-40">
        <NavBtn active={currentTab === "记账"} onClick={() => setTab("记账")} icon={Edit3} label="记账" />
        {isDualLedger && (
          <NavBtn
            active={currentTab === "待认同"}
            onClick={() => setTab("待认同")}
            icon={CheckSquare}
            label="待认同"
            badge={actionRequiredCount}
          />
        )}
        <NavBtn active={currentTab === "总账"} onClick={() => setTab("总账")} icon={Wallet} label="总账" />
        <NavBtn active={currentTab === "日报"} onClick={() => setTab("日报")} icon={Newspaper} label="日报" small />
        <NavBtn active={currentTab === "报价"} onClick={() => setTab("报价")} icon={Tag} label="报价" small />
        <NavBtn active={currentTab === "设置"} onClick={() => setTab("设置")} icon={Settings} label="设置" small />
      </nav>
    </div>
  );
};

function NavBtn({
  active,
  onClick,
  icon: Icon,
  label,
  badge,
  small,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  badge?: number;
  small?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-col items-center py-1 flex-1 relative cursor-pointer ${
        active ? "text-[#006A64]" : "text-[#8B7E66]"
      }`}
    >
      <div className="relative">
        <Icon className={`${small ? "w-4 h-4" : "w-5 h-5"} mb-0.5`} />
        {badge != null && badge > 0 && (
          <span className="absolute -top-1 -right-2 bg-[#BA1A1A] text-white text-[8px] font-bold px-1 rounded-full">
            {badge}
          </span>
        )}
      </div>
      <span className="text-[9px] font-bold">{label}</span>
    </button>
  );
}
