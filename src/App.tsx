/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from "react";
import { LedgerProvider, useLedger } from "./context/LedgerContext";
import { RegisterPage } from "./components/RegisterPage";
import { InvitePage } from "./components/InvitePage";
import { DemoPage } from "./components/DemoPage";
import { RecordTab } from "./components/RecordTab";
import { PendingTab } from "./components/PendingTab";
import { OverviewTab } from "./components/OverviewTab";
import { ReportTab } from "./components/ReportTab";
import { SettingsTab } from "./components/SettingsTab";
import { RatesTab } from "./components/RatesTab";
import { BrandLogo } from "./components/BrandLogo";

// Lucide-react icons config
import { 
  Edit3, 
  CheckSquare, 
  Wallet, 
  Newspaper, 
  Settings, 
  Bell, 
  ArrowRightLeft, 
  ChevronRight,
  Tag,
} from "lucide-react";

const MainAppContent: React.FC = () => {
  const { 
    currentRoute, 
    currentTab, 
    setTab, 
    currentUser, 
    records, 
    navigate,
    group 
  } = useLedger();

  // Watch query params to auto-initialize / adjust routes on mount or deep link
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const inviteParam = params.get("invite");
    if (inviteParam && currentRoute === "demo") {
      // If someone opens an invitation link, automatically set them as maguiren (or join same group)
      navigate("maguiren");
    }
  }, []);

  // Compute total pending counts that require ACTION from current user
  const actionRequiredCount = records.filter((r) => {
    if (!currentUser || r.receiverId !== currentUser.id) return false;
    return r.recordType === "priceless" ? r.status === "pending_seen" : r.status === "pending";
  }).length;

  // Swapper utility helper header (floating tool for testing bilateral sync)
  const isBilateralRoute = currentRoute === "baoluo" || currentRoute === "maguiren";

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

  // Render non-dashboard fullscreen screens
  if (!isBilateralRoute) {
    return (
      <div className="h-full min-h-0 overflow-y-auto overscroll-y-contain bg-[#FFF8F4]">
        {currentRoute === "register" && <RegisterPage />}
        {currentRoute === "invite" && <InvitePage />}
        {currentRoute === "demo" && <DemoPage />}
      </div>
    );
  }

  return (
    <div className="app-shell h-full min-h-0 flex flex-col overflow-hidden bg-[#FFF8F4] select-none text-[#231A0F]">
      
      {/* 1. Header component (Point 4) */}
      <header className="shrink-0 bg-[#FFF8F4] border-b border-[#E7D2B0]/60 z-30 px-5 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-2.5 min-w-0">
          {/* Current Avatar Frame */}
          <div 
            onClick={() => navigate("demo")}
            className="w-10 h-10 rounded-full border-2 border-[#006A64] p-0.5 overflow-hidden shadow-sm bg-[#FFF9EF] cursor-pointer hover:opacity-85 transition-opacity shrink-0"
            title="点击切换身份"
          >
            <img 
              src={currentUser?.avatarUrl} 
              alt={currentUser?.name} 
              className="w-full h-full object-cover rounded-full"
            />
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <BrandLogo size="sm" />
            <div className="min-w-0">
              {/* Relationship configuration ledger name */}
              <h1 className="font-serif text-[15px] font-black tracking-tight text-[#231A0F] truncate">
                {group.name}
              </h1>
            <span className="text-[10px] text-[#8B7E66] font-medium flex items-center gap-1">
              <span>扮演：{currentUser?.name}</span>
              <span className="w-1 h-1 bg-green-500 rounded-full"></span>
              <span className="text-[9px] text-gray-400">在线协作中</span>
            </span>
            </div>
          </div>
        </div>

        {/* Floating alerts bell widget */}
        <div className="flex items-center space-x-2">
          {/* Top Quick Role Swap Link */}
          <button
            onClick={() => navigate(currentUser?.id === "baoluo" ? "maguiren" : "baoluo")}
            className="px-2 py-1 bg-[#F1DFC4]/30 hover:bg-[#F1DFC4]/60 border border-[#E7D2B0] rounded-lg text-[9px] font-bold text-[#8B7E66] flex items-center gap-1 cursor-pointer transition-all"
            title="快速轮转至对方身份标签"
          >
            <ArrowRightLeft className="w-3 h-3 text-[#936F00]" />
            切到 Ta
          </button>

          <button 
            onClick={() => setTab("待认同")}
            className="relative p-2 text-[#8B7E66] hover:text-[#006A64] bg-[#FFF9EF]/45 hover:bg-white rounded-full border border-transparent hover:border-[#E7D2B0] transition-colors cursor-pointer"
          >
            <Bell className="w-4.5 h-4.5" />
            {actionRequiredCount > 0 && (
              <span className="absolute top-1.5 right-1.5 block w-2.5 h-2.5 bg-[#BA1A1A] border-2 border-[#FFF8F4] rounded-full animate-pulse"></span>
            )}
          </button>
        </div>
      </header>

      {/* 2. Main Content viewport — sole scroll area inside the phone shell */}
      <main className="app-content flex-1 min-h-0 overflow-y-auto overscroll-y-contain px-5 py-6">
        {renderActiveTab()}
      </main>

      {/* 3. Bottom Navigation Tab bar (Point 4) */}
      <nav className="bottom-nav shrink-0 bg-[#FFF8F4] border-t border-[#E7D2B0]/80 px-2 py-2 flex justify-around items-center shadow-lg shadow-black/5 z-40">
        
        {/* Tab 1: 记账 */}
        <button
          onClick={() => setTab("记账")}
          className={`flex flex-col items-center py-1 flex-1 relative cursor-pointer ${
            currentTab === "记账" ? "text-[#006A64]" : "text-[#8B7E66] hover:text-[#231A0F]"
          }`}
        >
          <Edit3 className={`w-4 h-4 mb-0.5 ${currentTab === "记账" ? "stroke-[2.5px]" : "stroke-[1.8px]"}`} />
          <span className="text-[9px] font-bold tracking-wide">记账</span>
        </button>

        {/* Tab 2: 待认同 (Requires user count notification alert) */}
        <button
          onClick={() => setTab("待认同")}
          className={`flex flex-col items-center py-1 flex-1 relative cursor-pointer ${
            currentTab === "待认同" ? "text-[#006A64]" : "text-[#8B7E66] hover:text-[#231A0F]"
          }`}
        >
          <div className="relative">
            <CheckSquare className={`w-5 h-5 mb-0.5 ${currentTab === "待认同" ? "stroke-[2.5px]" : "stroke-[1.8px]"}`} />
            {actionRequiredCount > 0 && (
              <span className="absolute -top-1 -right-2 bg-[#BA1A1A] text-white text-[9px] font-bold font-mono px-1 rounded-full border border-white">
                {actionRequiredCount}
              </span>
            )}
          </div>
          <span className="text-[10px] font-bold tracking-wider">待认同</span>
        </button>

        {/* Tab 3: 总账 */}
        <button
          onClick={() => setTab("总账")}
          className={`flex flex-col items-center py-1 flex-1 relative cursor-pointer ${
            currentTab === "总账" ? "text-[#006A64]" : "text-[#8B7E66] hover:text-[#231A0F]"
          }`}
        >
          <Wallet className={`w-5 h-5 mb-0.5 ${currentTab === "总账" ? "stroke-[2.5px]" : "stroke-[1.8px]"}`} />
          <span className="text-[10px] font-bold tracking-wider">总账</span>
        </button>

        {/* Tab 4: 日报 */}
        <button
          onClick={() => setTab("日报")}
          className={`flex flex-col items-center py-1 flex-1 relative cursor-pointer ${
            currentTab === "日报" ? "text-[#006A64]" : "text-[#8B7E66] hover:text-[#231A0F]"
          }`}
        >
          <Newspaper className={`w-4 h-4 mb-0.5 ${currentTab === "日报" ? "stroke-[2.5px]" : "stroke-[1.8px]"}`} />
          <span className="text-[9px] font-bold tracking-wide">日报</span>
        </button>

        {/* Tab 5: 报价 */}
        <button
          onClick={() => setTab("报价")}
          className={`flex flex-col items-center py-1 flex-1 relative cursor-pointer ${
            currentTab === "报价" ? "text-[#006A64]" : "text-[#8B7E66] hover:text-[#231A0F]"
          }`}
        >
          <Tag className={`w-4 h-4 mb-0.5 ${currentTab === "报价" ? "stroke-[2.5px]" : "stroke-[1.8px]"}`} />
          <span className="text-[9px] font-bold tracking-wide">报价</span>
        </button>

        {/* Tab 6: 设置 */}
        <button
          onClick={() => setTab("设置")}
          className={`flex flex-col items-center py-1 flex-1 relative cursor-pointer ${
            currentTab === "设置" ? "text-[#006A64]" : "text-[#8B7E66] hover:text-[#231A0F]"
          }`}
        >
          <Settings className={`w-4 h-4 mb-0.5 ${currentTab === "设置" ? "stroke-[2.5px]" : "stroke-[1.8px]"}`} />
          <span className="text-[9px] font-bold tracking-wide">设置</span>
        </button>
      </nav>
    </div>
  );
};

export default function App() {
  return (
    <LedgerProvider>
      {/* Desktop demo: viewport-locked outer shell; phone interior scrolls only */}
      <div className="preview-root h-full w-full overflow-hidden flex flex-col items-center justify-start gap-2 bg-[#F7EBE1] px-4 py-2 md:py-3">
        
        {/* Top Floating Simulator Helper Bar for the review workspace */}
        <div className="debug-bar w-[min(430px,calc(100vw-32px))] shrink-0 bg-[#006A64]/10 backdrop-blur-md rounded-2xl px-5 py-3 border border-[#006A64]/20 flex items-center justify-between text-xs text-[#006A64]">
          <div className="flex items-center space-x-2 min-w-0">
            <span className="flex h-2 w-2 relative shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
            </span>
            <span className="font-bold truncate">双轴实时协作调试工具</span>
          </div>
          <div className="flex space-x-2 font-semibold shrink-0">
            <a href="/baoluo" target="_blank" className="hover:underline flex items-center text-[#231A0F]">
              宝萝端 (新开页) <ChevronRight className="w-3.5 h-3.5" />
            </a>
            <span className="text-gray-300">|</span>
            <a href="/maguiren" target="_blank" className="hover:underline flex items-center text-[#231A0F]">
              马贵仁端 (新开页) <ChevronRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Phone Shell representation container (Stitch spec) */}
        <div className="phone-frame relative w-[min(430px,calc(100vw-32px))] h-[min(820px,calc(100vh-120px))] min-h-0 flex flex-col overflow-hidden bg-white shadow-2xl md:rounded-[40px] border-2 md:border-8 border-amber-900/10">
          {/* Phone Speakers & Camera Notch decoration on desktops */}
          <div className="hidden md:flex absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-[#231A0F] rounded-b-xl z-50 items-center justify-center pointer-events-none">
            <div className="w-12 h-1 bg-white/20 rounded-full mb-1"></div>
            <div className="w-2.5 h-2.5 bg-sky-900/60 rounded-full absolute right-4 bottom-1.5 border border-white/10"></div>
          </div>

          <div className="phone-screen flex-1 min-h-0 flex flex-col overflow-hidden overscroll-y-contain">
            <MainAppContent />
          </div>
        </div>
      </div>
    </LedgerProvider>
  );
}
