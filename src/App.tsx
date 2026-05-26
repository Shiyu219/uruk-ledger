/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from "react";
import { AppProvider, useApp } from "./context/AppContext";
import { LedgerListPage } from "./components/LedgerListPage";
import { CreateLedgerPage } from "./components/CreateLedgerPage";
import { LedgerBookShell } from "./components/LedgerBookShell";
import { LoginPage } from "./components/LoginPage";
import { JoinPage } from "./components/JoinPage";
import { AdminPage } from "./components/AdminPage";
import { AdminHealthPage } from "./components/AdminHealthPage";
import { UpgradeModal } from "./components/UpgradeModal";
import { MembershipPage } from "./components/MembershipPage";
import { getAuthToken, isCloudMode, setAuthToken, apiFetch } from "./api/client";
import type { AuthSession, DataMode } from "./types/cloud";

const AppRouter: React.FC = () => {
  const { screen, upgradeMessage, setUpgradeMessage, setTab } = useApp();

  if (screen === "list") {
    return (
      <div className="phone-screen flex-1 min-h-0 flex flex-col overflow-hidden">
        <LedgerListPage />
        <UpgradeModal
          open={Boolean(upgradeMessage)}
          message={upgradeMessage ?? ""}
          onClose={() => setUpgradeMessage(null)}
          onOpenSettings={() => {
            setUpgradeMessage(null);
            setTab("设置");
          }}
        />
      </div>
    );
  }

  if (screen === "create") {
    return (
      <div className="phone-screen flex-1 min-h-0 flex flex-col overflow-hidden">
        <CreateLedgerPage />
      </div>
    );
  }

  return (
    <>
      <LedgerBookShell />
      <UpgradeModal
        open={Boolean(upgradeMessage)}
        message={upgradeMessage ?? ""}
        onClose={() => setUpgradeMessage(null)}
        onOpenSettings={() => {
          setUpgradeMessage(null);
          setTab("设置");
        }}
      />
    </>
  );
};

function RootShell() {
  const [dataMode, setDataMode] = useState<DataMode>(() =>
    import.meta.env.VITE_DATA_MODE === "local" ? "local" : isCloudMode() ? "cloud" : "local"
  );
  const [session, setSession] = useState<AuthSession | null>(null);
  const [authReady, setAuthReady] = useState(dataMode === "local");

  const path = window.location.pathname;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("auth_token");
    const authErr = params.get("auth_error");
    if (token) {
      setAuthToken(token);
      setDataMode("cloud");
      params.delete("auth_token");
      params.delete("auth_error");
      const q = params.toString();
      window.history.replaceState({}, "", path + (q ? `?${q}` : ""));
    }
    if (authErr) {
      console.warn("auth_error", authErr);
      params.delete("auth_error");
      window.history.replaceState({}, "", path);
    }
  }, [path]);

  useEffect(() => {
    if (dataMode !== "cloud" || !getAuthToken()) {
      setAuthReady(true);
      return;
    }
    apiFetch<AuthSession>("/api/auth/me")
      .then((s) => {
        setSession({
          token: getAuthToken()!,
          user: s.user,
          entitlements: s.entitlements,
          wechatOAuthAvailable: s.wechatOAuthAvailable,
        });
        setAuthReady(true);
      })
      .catch(() => {
        setAuthToken(null);
        setDataMode("local");
        setAuthReady(true);
      });
  }, [dataMode]);

  if (path === "/admin/health") {
    return (
      <div className="h-full w-full max-w-lg mx-auto bg-white">
        <AdminHealthPage />
      </div>
    );
  }

  if (path === "/admin") {
    return (
      <div className="h-full w-full max-w-lg mx-auto bg-white">
        <AdminPage />
      </div>
    );
  }

  if (path === "/membership") {
    if (!session && getAuthToken()) {
      return (
        <div className="h-full flex items-center justify-center text-[#8B7E66] text-sm">加载会员信息…</div>
      );
    }
    if (!session) {
      window.location.href = "/";
      return null;
    }
    return (
      <div className="preview-root h-full w-full overflow-hidden flex flex-col items-center justify-center bg-[#F7EBE1] px-4 py-3">
        <div className="phone-frame relative w-[min(430px,calc(100vw-32px))] h-[min(860px,calc(100vh-48px))] min-h-0 flex flex-col overflow-hidden bg-white shadow-2xl md:rounded-[40px]">
          <MembershipPage
            entitlements={session.entitlements}
            onBack={() => {
              window.history.back();
            }}
            onOpenRedeem={() => {
              window.location.href = "/";
            }}
            onRefreshEntitlements={async () => {
              const s = await apiFetch<AuthSession>("/api/auth/me");
              setSession({
                token: getAuthToken()!,
                user: s.user,
                entitlements: s.entitlements,
                wechatOAuthAvailable: s.wechatOAuthAvailable,
              });
            }}
          />
        </div>
      </div>
    );
  }

  if (path === "/join") {
    return (
      <div className="preview-root h-full w-full overflow-hidden flex flex-col items-center justify-center bg-[#F7EBE1] px-4 py-3">
        <div className="phone-frame relative w-[min(430px,calc(100vw-32px))] h-[min(860px,calc(100vh-48px))] min-h-0 flex flex-col overflow-hidden bg-white shadow-2xl md:rounded-[40px]">
          <JoinPage
            onJoined={(id) => {
              window.history.replaceState({}, "", `/book/${id}`);
              window.location.reload();
            }}
            onNeedLogin={() => {
              setDataMode("cloud");
              setAuthReady(false);
            }}
          />
        </div>
      </div>
    );
  }

  if (dataMode === "cloud" && !authReady) {
    return (
      <div className="h-full flex items-center justify-center text-[#8B7E66] text-sm">加载中…</div>
    );
  }

  if (dataMode === "cloud" && !session && !getAuthToken()) {
    return (
      <div className="preview-root h-full w-full overflow-hidden flex flex-col items-center justify-center bg-[#F7EBE1] px-4 py-3">
        <div className="phone-frame relative w-[min(430px,calc(100vw-32px))] h-[min(860px,calc(100vh-48px))] min-h-0 flex flex-col overflow-hidden bg-white shadow-2xl md:rounded-[40px]">
          <LoginPage
            onLoggedIn={(s) => {
              setSession(s);
              setAuthReady(true);
            }}
            onUseLocal={() => {
              setDataMode("local");
              setAuthReady(true);
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <AppProvider dataMode={dataMode} session={session} onSessionChange={setSession}>
      <div className="preview-root h-full w-full overflow-hidden flex flex-col items-center justify-center bg-[#F7EBE1] px-4 py-3">
        <div className="phone-frame relative w-[min(430px,calc(100vw-32px))] h-[min(860px,calc(100vh-48px))] min-h-0 flex flex-col overflow-hidden bg-white shadow-2xl md:rounded-[40px]">
          <div className="phone-screen flex-1 min-h-0 flex flex-col overflow-hidden">
            <AppRouter />
          </div>
        </div>
      </div>
    </AppProvider>
  );
}

export default function App() {
  return <RootShell />;
}
