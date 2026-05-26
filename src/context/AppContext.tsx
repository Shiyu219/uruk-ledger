/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type {
  AppState,
  LedgerBook,
  LedgerBookPayload,
  LedgerMember,
  LedgerRecord,
  RelationshipGroup,
  ServiceRate,
  BalancesResult,
  AiFeatureStatus,
  WechatDraft,
} from "../types";
import { bookToGroupView } from "../types";
import {
  loadAppState,
  persistAppState,
  upsertBook,
  removeBook,
  findBook,
  resetSampleBook,
  touchBook,
} from "../storage/repository";
import { exportFullBackup, exportBookBackup, downloadJson, parseImportFile } from "../storage/backup";
import { createSampleBookPayload, SAMPLE_BOOK_ID } from "../storage/sampleBook";
import { calculateBalances } from "../utils/balances";
import { initialStatusForSubmit, newId } from "../utils/recordHelpers";
import { apiFetch, isCloudMode, setAuthToken } from "../api/client";
import type { AuthSession, DataMode, LedgerListItem, UserAccount, UserEntitlements } from "../types/cloud";

export type AppScreen = "list" | "create" | "book";
export type TabType = "记账" | "待认同" | "总账" | "日报" | "报价" | "设置";

interface AppContextType {
  ready: boolean;
  appState: AppState;
  screen: AppScreen;
  setScreen: (s: AppScreen) => void;
  activeBookId: string | null;
  openBook: (bookId: string) => void;
  closeBook: () => void;
  books: LedgerBookPayload[];
  book: LedgerBook | null;
  group: RelationshipGroup | null;
  members: LedgerMember[];
  records: LedgerRecord[];
  serviceRates: ServiceRate[];
  isDualLedger: boolean;
  isSingleLedger: boolean;
  currentTab: TabType;
  setTab: (tab: TabType) => void;
  currentUser: LedgerMember | null;
  opponentUser: LedgerMember | null;
  balances: BalancesResult;
  aiStatus: AiFeatureStatus;
  setAiStatus: (s: AiFeatureStatus) => void;
  refresh: () => Promise<void>;
  createBook: (payload: LedgerBookPayload) => Promise<void>;
  updateActiveBook: (updater: (p: LedgerBookPayload) => LedgerBookPayload) => Promise<void>;
  renameBook: (bookId: string, name: string) => Promise<void>;
  deleteBook: (bookId: string) => Promise<void>;
  setActiveMember: (memberId: string) => Promise<void>;
  addRecord: (rec: Omit<LedgerRecord, "id" | "ledgerId" | "createdAt" | "updatedAt">) => Promise<void>;
  addMultipleRecords: (recs: Omit<LedgerRecord, "id" | "ledgerId" | "createdAt" | "updatedAt">[]) => Promise<void>;
  updateRecordStatus: (id: string, status: LedgerRecord["status"]) => Promise<void>;
  deleteRecord: (id: string) => Promise<void>;
  editRecordValue: (id: string, updates: Partial<LedgerRecord>) => Promise<void>;
  updateBookConfig: (name: string, cnyPerUnit: number, forestCoinName?: string) => Promise<void>;
  resetSampleData: () => Promise<void>;
  proposeRevision: (
    id: string,
    fields: {
      title: string;
      description: string;
      amount?: number;
      category: string;
      receiverScope: string;
    },
    note?: string
  ) => Promise<void>;
  approveRevision: (id: string) => Promise<void>;
  rejectRevision: (id: string) => Promise<void>;
  softDeleteRecord: (id: string, reason?: string) => Promise<void>;
  rejectRecordWithReason: (id: string, reason: string) => Promise<void>;
  resubmitRecord: (
    id: string,
    fields: {
      title: string;
      description: string;
      amount?: number;
      category: string;
      receiverScope: string;
    }
  ) => Promise<void>;
  proposeDeleteRecord: (id: string, reason?: string) => Promise<void>;
  approveDeleteRecord: (id: string) => Promise<void>;
  rejectDeleteRecord: (id: string) => Promise<void>;
  exportCurrentBook: () => void;
  exportAllData: () => void;
  importFromFile: (file: File, mode: "merge" | "replace") => Promise<string>;
  addServiceRate: (rate: Omit<ServiceRate, "id" | "ledgerId" | "createdAt" | "updatedAt">) => Promise<void>;
  updateServiceRate: (id: string, updates: Partial<ServiceRate>) => Promise<void>;
  deleteServiceRate: (id: string) => Promise<void>;
  dataMode: DataMode;
  session: UserAccount | null;
  entitlements: UserEntitlements | null;
  ledgerList: LedgerListItem[];
  upgradeMessage: string | null;
  setUpgradeMessage: (msg: string | null) => void;
  logout: () => Promise<void>;
  refreshEntitlements: () => Promise<void>;
  createInviteLink: () => Promise<string>;
  redeemCode: (code: string) => Promise<string>;
  setUserApiKey: (key: string) => Promise<void>;
  removeUserApiKey: () => Promise<void>;
  wechatDrafts: WechatDraft[];
  dismissWechatDraft: (draftId: string) => Promise<void>;
  consumeWechatDraft: (draftId: string) => Promise<void>;
  defaultLedgerId: string | null;
  setDefaultLedger: (ledgerId: string | null) => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

let syncTimer: ReturnType<typeof setTimeout> | null = null;

function parseRoute(): { screen: AppScreen; bookId: string | null } {
  const path = window.location.pathname;
  if (path === "/create") return { screen: "create", bookId: null };
  const m = path.match(/^\/book\/([^/]+)/);
  if (m) return { screen: "book", bookId: m[1] };
  return { screen: "list", bookId: null };
}

export const AppProvider: React.FC<{
  children: React.ReactNode;
  dataMode?: DataMode;
  session?: AuthSession | null;
  onSessionChange?: (s: AuthSession | null) => void;
}> = ({ children, dataMode: dataModeProp, session: sessionProp, onSessionChange }) => {
  const [ready, setReady] = useState(false);
  const [dataMode, setDataMode] = useState<DataMode>(dataModeProp ?? (isCloudMode() ? "cloud" : "local"));
  const [session, setSession] = useState<AuthSession | null>(sessionProp ?? null);
  const [ledgerList, setLedgerList] = useState<LedgerListItem[]>([]);
  const [cloudCache, setCloudCache] = useState<Record<string, LedgerBookPayload>>({});
  const [upgradeMessage, setUpgradeMessage] = useState<string | null>(null);
  const [defaultLedgerId, setDefaultLedgerIdState] = useState<string | null>(null);
  const [appState, setAppState] = useState<AppState | null>(null);
  const [screen, setScreenState] = useState<AppScreen>("list");
  const [activeBookId, setActiveBookId] = useState<string | null>(null);
  const [currentTab, setCurrentTab] = useState<TabType>("记账");

  const syncRoute = useCallback((s: AppScreen, bookId: string | null) => {
    if (s === "list") window.history.pushState({}, "", "/");
    else if (s === "create") window.history.pushState({}, "", "/create");
    else if (s === "book" && bookId) window.history.pushState({}, "", `/book/${bookId}`);
  }, []);

  const loadCloudList = useCallback(async () => {
    const res = await apiFetch<{ ledgers: LedgerListItem[] }>("/api/ledgers");
    setLedgerList(res.ledgers);
  }, []);

  const syncCloudBook = useCallback(
    async (payload: LedgerBookPayload) => {
      if (!activeBookId || dataMode !== "cloud") return;
      await apiFetch(`/api/ledgers/${activeBookId}/sync`, {
        method: "PUT",
        body: JSON.stringify({
          records: payload.records,
          serviceRates: payload.serviceRates,
          members: payload.members.map((m) => ({
            id: m.id,
            name: m.name,
            avatarUrl: m.avatarUrl,
          })),
        }),
      });
      await loadCloudList();
    },
    [activeBookId, dataMode, loadCloudList]
  );

  const scheduleCloudSync = useCallback(
    (payload: LedgerBookPayload) => {
      setCloudCache((c) => ({ ...c, [payload.book.id]: payload }));
      if (syncTimer) clearTimeout(syncTimer);
      syncTimer = setTimeout(() => void syncCloudBook(payload), 600);
    },
    [syncCloudBook]
  );

  useEffect(() => {
    const boot = async () => {
      if (dataMode === "cloud" && sessionProp) {
        setSession(sessionProp);
      }
      if (dataMode === "cloud") {
        try {
          await loadCloudList();
          const route = parseRoute();
          setScreenState(route.screen);
          setActiveBookId(route.bookId);
          if (route.bookId) {
            const res = await apiFetch<{ ledger: LedgerBookPayload }>(
              `/api/ledgers/${route.bookId}`
            );
            setCloudCache((c) => ({ ...c, [route.bookId!]: res.ledger }));
            setAppState({
              schemaVersion: 1,
              settings: { aiStatus: "enabled" },
              books: [res.ledger],
            });
          } else {
            setAppState({ schemaVersion: 1, settings: { aiStatus: "enabled" }, books: [] });
          }
        } catch {
          setDataMode("local");
          const s = await loadAppState();
          setAppState(s);
        }
      } else {
        const s = await loadAppState();
        setAppState(s);
        const route = parseRoute();
        setScreenState(route.screen);
        setActiveBookId(route.bookId);
      }
      setReady(true);
    };
    void boot();
    const onPop = () => {
      const route = parseRoute();
      setScreenState(route.screen);
      setActiveBookId(route.bookId);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [dataMode, sessionProp, loadCloudList]);

  useEffect(() => {
    if (dataMode !== "cloud" || !sessionProp) return;
    apiFetch<{ defaultLedgerId: string | null }>("/api/user/settings")
      .then((r) => setDefaultLedgerIdState(r.defaultLedgerId))
      .catch(() => setDefaultLedgerIdState(null));
  }, [dataMode, sessionProp]);

  const persist = useCallback(
    async (next: AppState) => {
      setAppState(next);
      if (dataMode === "cloud" && activeBookId) {
        const p = findBook(next, activeBookId);
        if (p) scheduleCloudSync(p);
      } else {
        await persistAppState(next);
      }
    },
    [dataMode, activeBookId, scheduleCloudSync]
  );

  const activePayload = useMemo(() => {
    if (dataMode === "cloud" && activeBookId && cloudCache[activeBookId]) {
      return cloudCache[activeBookId];
    }
    return appState && activeBookId ? findBook(appState, activeBookId) : undefined;
  }, [appState, activeBookId, dataMode, cloudCache]);

  const books = useMemo(() => {
    if (dataMode === "cloud") {
      return Object.values(cloudCache);
    }
    return appState?.books ?? [];
  }, [dataMode, cloudCache, appState]);

  const book = activePayload?.book ?? null;
  const members = activePayload?.members ?? [];
  const records = activePayload?.records ?? [];
  const serviceRates = activePayload?.serviceRates ?? [];
  const wechatDrafts = activePayload?.wechatDrafts ?? [];
  const isDualLedger = book?.type === "dual";
  const isSingleLedger = book?.type === "single";

  const currentUser = useMemo(() => {
    if (!book || members.length === 0) return null;
    if (book.type === "single") return members[0];
    if (dataMode === "cloud" && session?.user) {
      const linked = members.find(
        (m) => (m as LedgerMember & { userId?: string }).userId === session.user.id
      );
      if (linked) return linked;
    }
    const mid = book.activeMemberId ?? members[0].id;
    return members.find((m) => m.id === mid) ?? members[0];
  }, [book, members, dataMode, session]);

  const opponentUser = useMemo(() => {
    if (!currentUser || !isDualLedger || members.length < 2) return null;
    return members.find((m) => m.id !== currentUser.id) ?? null;
  }, [currentUser, isDualLedger, members]);

  const group = useMemo(
    () => (book ? bookToGroupView(book, members) : null),
    [book, members]
  );

  const balances = useMemo(
    () => calculateBalances(records, members),
    [records, members]
  );

  const setScreen = (s: AppScreen) => {
    setScreenState(s);
    syncRoute(s, activeBookId);
  };

  const openBook = async (bookId: string) => {
    if (dataMode === "cloud") {
      try {
        const res = await apiFetch<{ ledger: LedgerBookPayload }>(`/api/ledgers/${bookId}`);
        setCloudCache((c) => ({ ...c, [bookId]: res.ledger }));
        setAppState((prev) =>
          prev
            ? { ...prev, books: upsertBook(prev, res.ledger).books }
            : { schemaVersion: 1, settings: { aiStatus: "enabled" }, books: [res.ledger] }
        );
      } catch (e) {
        console.error(e);
        return;
      }
    }
    setActiveBookId(bookId);
    setScreenState("book");
    setCurrentTab("记账");
    syncRoute("book", bookId);
  };

  const closeBook = () => {
    setActiveBookId(null);
    setScreenState("list");
    syncRoute("list", null);
  };

  const updateActiveBook = async (updater: (p: LedgerBookPayload) => LedgerBookPayload) => {
    if (!appState || !activeBookId) return;
    const current = findBook(appState, activeBookId);
    if (!current) return;
    const next = upsertBook(appState, updater(current));
    await persist(next);
  };

  const refresh = async () => {
    const s = await loadAppState();
    setAppState(s);
  };

  const createBook = async (payload: LedgerBookPayload) => {
    if (dataMode === "cloud") {
      const res = await apiFetch<{ ledger: LedgerBookPayload }>("/api/ledgers", {
        method: "POST",
        body: JSON.stringify({
          name: payload.book.name,
          type: payload.book.type,
          forestCoinName: payload.book.forestCoinName,
          cnyPerUnit: payload.book.cnyPerUnit,
          selfName: payload.members[0]?.name,
          otherName: payload.members[1]?.name,
        }),
      });
      setCloudCache((c) => ({ ...c, [res.ledger.book.id]: res.ledger }));
      await loadCloudList();
      await openBook(res.ledger.book.id);
      return;
    }
    if (!appState) return;
    const next = upsertBook(appState, payload);
    await persist(next);
    await openBook(payload.book.id);
  };

  const renameBook = async (bookId: string, name: string) => {
    if (dataMode === "cloud") {
      const res = await apiFetch<{ ledger: LedgerBookPayload }>(`/api/ledgers/${bookId}`, {
        method: "PATCH",
        body: JSON.stringify({ name }),
      });
      setCloudCache((c) => ({ ...c, [bookId]: res.ledger }));
      await loadCloudList();
      return;
    }
    if (!appState) return;
    const b = findBook(appState, bookId);
    if (!b) return;
    const next = upsertBook(appState, touchBook({ ...b, book: { ...b.book, name } }));
    await persist(next);
  };

  const deleteBook = async (bookId: string) => {
    if (dataMode === "cloud") {
      await apiFetch(`/api/ledgers/${bookId}`, { method: "DELETE" });
      setCloudCache((c) => {
        const n = { ...c };
        delete n[bookId];
        return n;
      });
      await loadCloudList();
      if (activeBookId === bookId) closeBook();
      return;
    }
    if (!appState) return;
    const next = removeBook(appState, bookId);
    await persist(next);
    if (activeBookId === bookId) closeBook();
  };

  const setActiveMember = async (memberId: string) => {
    await updateActiveBook((p) => ({
      ...p,
      book: { ...p.book, activeMemberId: memberId },
    }));
  };

  const patchRecords = async (mapper: (records: LedgerRecord[]) => LedgerRecord[]) => {
    await updateActiveBook((p) => ({ ...p, records: mapper(p.records) }));
  };

  const addRecord = async (
    newRec: Omit<LedgerRecord, "id" | "ledgerId" | "createdAt" | "updatedAt">
  ) => {
    if (!book) return;
    const ts = new Date().toISOString();
    const record: LedgerRecord = {
      ...newRec,
      id: newId("record"),
      ledgerId: book.id,
      createdAt: ts,
      updatedAt: ts,
      status: newRec.status ?? initialStatusForSubmit(book, newRec.recordType),
    };
    await updateActiveBook((p) => ({ ...p, records: [record, ...p.records] }));
  };

  const addMultipleRecords = async (
    newRecords: Omit<LedgerRecord, "id" | "ledgerId" | "createdAt" | "updatedAt">[]
  ) => {
    if (!book) return;
    const ts = new Date().toISOString();
    const processed = newRecords.map((rec) => ({
      ...rec,
      id: newId("record"),
      ledgerId: book.id,
      createdAt: ts,
      updatedAt: ts,
      status: rec.status ?? initialStatusForSubmit(book, rec.recordType),
    }));
    await updateActiveBook((p) => ({ ...p, records: [...processed, ...p.records] }));
  };

  const updateRecordStatus = async (id: string, status: LedgerRecord["status"]) => {
    const uid = currentUser?.id;
    await patchRecords((records) =>
      records.map((r) => {
        if (r.id !== id) return r;
        const approval = { ...(r.approval ?? {}) };
        if (status === "approved") {
          approval.approvedBy = uid;
          approval.approvedAt = new Date().toISOString();
        } else if (status === "rejected") {
          approval.rejectedBy = uid;
          approval.rejectedAt = new Date().toISOString();
        } else if (status === "seen") {
          approval.seenBy = uid;
          approval.seenAt = new Date().toISOString();
        }
        return { ...r, status, approval, updatedAt: new Date().toISOString() };
      })
    );
  };

  const deleteRecord = async (id: string) => {
    await patchRecords((records) => records.filter((r) => r.id !== id));
  };

  const editRecordValue = async (id: string, updates: Partial<LedgerRecord>) => {
    await patchRecords((records) =>
      records.map((r) =>
        r.id === id ? { ...r, ...updates, updatedAt: new Date().toISOString() } : r
      )
    );
  };

  const proposeRevision = async (
    id: string,
    fields: {
      title: string;
      description: string;
      amount?: number;
      category: string;
      receiverScope: string;
    },
    note?: string
  ) => {
    await patchRecords((records) =>
      records.map((r) => {
        if (r.id !== id) return r;
        return {
          ...r,
          revision: {
            proposedBy: currentUser?.id ?? "unknown",
            proposedAt: new Date().toISOString(),
            ...fields,
            note,
            status: "pending",
          },
          updatedAt: new Date().toISOString(),
        };
      })
    );
  };

  const approveRevision = async (id: string) => {
    await patchRecords((records) =>
      records.map((r) => {
        if (r.id !== id || !r.revision) return r;
        const rev = r.revision;
        const updated: LedgerRecord = {
          ...r,
          title: rev.title ?? r.title,
          description: rev.description ?? r.description,
          amount: rev.amount ?? r.amount,
          category: rev.category ?? r.category,
          receiverScope: rev.receiverScope ?? r.receiverScope,
          revision: {
            ...rev,
            status: "approved",
            approvedBy: currentUser?.id,
            approvedAt: new Date().toISOString(),
          },
          updatedAt: new Date().toISOString(),
        };
        if (r.status === "pending") {
          updated.status = "approved";
          updated.approval = {
            ...(r.approval ?? {}),
            approvedBy: currentUser?.id,
            approvedAt: new Date().toISOString(),
          };
        } else if (r.status === "pending_seen") {
          updated.status = "seen";
          updated.approval = {
            ...(r.approval ?? {}),
            seenBy: currentUser?.id,
            seenAt: new Date().toISOString(),
          };
        }
        return updated;
      })
    );
  };

  const rejectRevision = async (id: string) => {
    await patchRecords((records) =>
      records.map((r) => {
        if (r.id !== id || !r.revision) return r;
        return {
          ...r,
          revision: {
            ...r.revision,
            status: "rejected",
            rejectedBy: currentUser?.id,
            rejectedAt: new Date().toISOString(),
          },
          updatedAt: new Date().toISOString(),
        };
      })
    );
  };

  const softDeleteRecord = async (id: string, reason?: string) => {
    await patchRecords((records) =>
      records.map((r) =>
        r.id === id
          ? {
              ...r,
              deletedAt: new Date().toISOString(),
              deletedBy: currentUser?.id,
              deleteReason: reason,
              updatedAt: new Date().toISOString(),
            }
          : r
      )
    );
  };

  const rejectRecordWithReason = async (id: string, reason: string) => {
    await patchRecords((records) =>
      records.map((r) => {
        if (r.id !== id) return r;
        return {
          ...r,
          status: "rejected",
          approval: {
            ...(r.approval ?? {}),
            rejectedBy: currentUser?.id,
            rejectedAt: new Date().toISOString(),
            rejectionReason: reason,
          },
          updatedAt: new Date().toISOString(),
        };
      })
    );
  };

  const resubmitRecord = async (
    id: string,
    fields: {
      title: string;
      description: string;
      amount?: number;
      category: string;
      receiverScope: string;
    }
  ) => {
    if (!book) return;
    await patchRecords((records) =>
      records.map((r) => {
        if (r.id !== id) return r;
        return {
          ...r,
          ...fields,
          status: initialStatusForSubmit(book, r.recordType),
          approval: undefined,
          updatedAt: new Date().toISOString(),
        };
      })
    );
  };

  const proposeDeleteRecord = async (id: string, reason?: string) => {
    await patchRecords((records) =>
      records.map((r) => {
        if (r.id !== id) return r;
        return {
          ...r,
          deletion: {
            requestedBy: currentUser?.id ?? "unknown",
            requestedAt: new Date().toISOString(),
            reason,
            status: "pending",
          },
          updatedAt: new Date().toISOString(),
        };
      })
    );
  };

  const approveDeleteRecord = async (id: string) => {
    await patchRecords((records) =>
      records.map((r) => {
        if (r.id !== id || !r.deletion) return r;
        return {
          ...r,
          deletedAt: new Date().toISOString(),
          deletedBy: r.deletion.requestedBy,
          deleteReason: r.deletion.reason,
          deletion: {
            ...r.deletion,
            status: "approved",
            approvedBy: currentUser?.id,
            approvedAt: new Date().toISOString(),
          },
          updatedAt: new Date().toISOString(),
        };
      })
    );
  };

  const rejectDeleteRecord = async (id: string) => {
    await patchRecords((records) =>
      records.map((r) => {
        if (r.id !== id || !r.deletion) return r;
        return {
          ...r,
          deletion: {
            ...r.deletion,
            status: "rejected",
            rejectedBy: currentUser?.id,
            rejectedAt: new Date().toISOString(),
          },
          updatedAt: new Date().toISOString(),
        };
      })
    );
  };

  const updateBookConfig = async (name: string, cnyPerUnit: number, forestCoinName?: string) => {
    await updateActiveBook((p) => ({
      ...p,
      book: {
        ...p.book,
        name,
        cnyPerUnit,
        forestCoinName: forestCoinName ?? p.book.forestCoinName,
      },
    }));
  };

  const resetSampleData = async () => {
    if (!appState) return;
    const next = await resetSampleBook(appState);
    await persist(next);
    setCurrentTab("记账");
  };

  const setAiStatus = async (s: AiFeatureStatus) => {
    if (!appState) return;
    await persist({
      ...appState,
      settings: { ...appState.settings, aiStatus: s, lastAiProbeAt: new Date().toISOString() },
    });
  };

  const refreshEntitlements = async () => {
    const me = await apiFetch<AuthSession>("/api/auth/me");
    setSession((prev) =>
      prev ? { ...prev, entitlements: me.entitlements, user: me.user } : null
    );
    onSessionChange?.(
      session
        ? { ...session, entitlements: me.entitlements, user: me.user }
        : null
    );
  };

  const logout = async () => {
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } catch {
      /* ignore */
    }
    setAuthToken(null);
    setSession(null);
    onSessionChange?.(null);
    window.location.href = "/";
  };

  const createInviteLink = async () => {
    if (!activeBookId) throw new Error("无活跃账本");
    const res = await apiFetch<{ inviteUrl: string }>("/api/invites/create", {
      method: "POST",
      body: JSON.stringify({ ledgerId: activeBookId }),
    });
    return res.inviteUrl;
  };

  const redeemCode = async (code: string) => {
    const res = await apiFetch<{ entitlements: UserEntitlements }>("/api/redemption/redeem", {
      method: "POST",
      body: JSON.stringify({ code }),
    });
    setSession((prev) => (prev ? { ...prev, entitlements: res.entitlements } : prev));
    await refreshEntitlements();
    return "兑换成功";
  };

  const setUserApiKey = async (apiKey: string) => {
    await apiFetch("/api/billing/api-key", {
      method: "PUT",
      body: JSON.stringify({ apiKey }),
    });
    await refreshEntitlements();
  };

  const removeUserApiKey = async () => {
    await apiFetch("/api/billing/api-key", { method: "DELETE" });
    await refreshEntitlements();
  };

  const reloadActiveBook = async () => {
    if (!activeBookId || dataMode !== "cloud") return;
    const res = await apiFetch<{ ledger: LedgerBookPayload }>(`/api/ledgers/${activeBookId}`);
    setCloudCache((c) => ({ ...c, [activeBookId]: res.ledger }));
    setAppState((prev) =>
      prev ? { ...prev, books: upsertBook(prev, res.ledger).books } : prev
    );
  };

  const dismissWechatDraft = async (draftId: string) => {
    if (!activeBookId || dataMode !== "cloud") return;
    await apiFetch(`/api/ledgers/${activeBookId}/wechat-drafts/${draftId}`, {
      method: "DELETE",
    });
    await reloadActiveBook();
  };

  const consumeWechatDraft = async (draftId: string) => {
    if (!activeBookId || dataMode !== "cloud") return;
    await apiFetch(`/api/ledgers/${activeBookId}/wechat-drafts/${draftId}`, {
      method: "POST",
      body: JSON.stringify({ action: "consume" }),
    });
    await reloadActiveBook();
  };

  const setDefaultLedger = async (ledgerId: string | null) => {
    if (dataMode !== "cloud") return;
    const res = await apiFetch<{ defaultLedgerId: string | null }>("/api/user/settings", {
      method: "PATCH",
      body: JSON.stringify({ defaultLedgerId: ledgerId }),
    });
    setDefaultLedgerIdState(res.defaultLedgerId);
  };

  const exportCurrentBook = () => {
    if (!activePayload) return;
    downloadJson(
      `uruk-ledger-${activePayload.book.name}-${Date.now()}.json`,
      exportBookBackup(activePayload)
    );
  };

  const exportAllData = () => {
    if (!appState) return;
    downloadJson(`uruk-ledger-full-${Date.now()}.json`, exportFullBackup(appState));
  };

  const importFromFile = async (file: File, mode: "merge" | "replace"): Promise<string> => {
    const text = await file.text();
    const result = parseImportFile(text);
    if (result.ok === false) return result.error;
    if (!appState) return "应用未就绪";

    if (result.mode === "full") {
      if (mode === "replace") {
        await persist(result.state);
        return `已导入 ${result.state.books.length} 个账本`;
      }
      let merged = { ...appState };
      for (const b of result.state.books) {
        const exists = merged.books.some((x) => x.book.id === b.book.id);
        if (exists) {
          const newBookId = newId("book");
          const copy = {
            ...b,
            book: { ...b.book, id: newBookId, name: `${b.book.name}（导入）` },
            records: b.records.map((r) => ({ ...r, id: newId("record"), ledgerId: newBookId })),
            serviceRates: b.serviceRates.map((sr) => ({
              ...sr,
              id: newId("sr"),
              ledgerId: newBookId,
            })),
          };
          merged = upsertBook(merged, copy);
        } else {
          merged = upsertBook(merged, b);
        }
      }
      await persist(merged);
      return `已合并导入 ${result.state.books.length} 个账本`;
    }

    const b = result.book;
    const duplicate = appState.books.some((x) => x.book.id === b.book.id);
    let payload = b;
    if (duplicate) {
      const newBookId = newId("book");
      payload = {
        ...b,
        book: { ...b.book, id: newBookId, name: `${b.book.name}（导入）` },
        records: b.records.map((r) => ({ ...r, id: newId("record"), ledgerId: newBookId })),
        serviceRates: b.serviceRates.map((sr) => ({
          ...sr,
          id: newId("sr"),
          ledgerId: newBookId,
        })),
      };
    }
    await persist(upsertBook(appState, payload));
    return duplicate ? `已导入为副本：${payload.book.name}` : `已导入：${payload.book.name}`;
  };

  const addServiceRate = async (
    rate: Omit<ServiceRate, "id" | "ledgerId" | "createdAt" | "updatedAt">
  ) => {
    if (!book) return;
    const ts = new Date().toISOString();
    const entry: ServiceRate = { ...rate, id: newId("sr"), ledgerId: book.id, createdAt: ts, updatedAt: ts };
    await updateActiveBook((p) => ({ ...p, serviceRates: [...p.serviceRates, entry] }));
  };

  const updateServiceRate = async (id: string, updates: Partial<ServiceRate>) => {
    await updateActiveBook((p) => ({
      ...p,
      serviceRates: p.serviceRates.map((r) =>
        r.id === id ? { ...r, ...updates, updatedAt: new Date().toISOString() } : r
      ),
    }));
  };

  const deleteServiceRate = async (id: string) => {
    await updateActiveBook((p) => ({
      ...p,
      serviceRates: p.serviceRates.filter((r) => r.id !== id),
    }));
  };

  if (!ready || !appState) {
    return (
      <div className="h-full flex items-center justify-center bg-[#FFF8F4] text-[#8B7E66] text-sm">
        正在载入本地账本…
      </div>
    );
  }

  return (
    <AppContext.Provider
      value={{
        ready,
        appState,
        screen,
        setScreen,
        activeBookId,
        openBook,
        closeBook,
        books,
        dataMode,
        session: session?.user ?? null,
        entitlements: session?.entitlements ?? null,
        ledgerList,
        upgradeMessage,
        setUpgradeMessage,
        logout,
        refreshEntitlements,
        createInviteLink,
        redeemCode,
        setUserApiKey,
        removeUserApiKey,
        book,
        group,
        members,
        records,
        serviceRates,
        isDualLedger,
        isSingleLedger,
        currentTab,
        setTab: setCurrentTab,
        currentUser,
        opponentUser,
        balances,
        aiStatus: appState.settings.aiStatus,
        setAiStatus,
        refresh,
        createBook,
        updateActiveBook,
        renameBook,
        deleteBook,
        setActiveMember,
        addRecord,
        addMultipleRecords,
        updateRecordStatus,
        deleteRecord,
        editRecordValue,
        updateBookConfig,
        resetSampleData,
        proposeRevision,
        approveRevision,
        rejectRevision,
        softDeleteRecord,
        rejectRecordWithReason,
        resubmitRecord,
        proposeDeleteRecord,
        approveDeleteRecord,
        rejectDeleteRecord,
        exportCurrentBook,
        exportAllData,
        importFromFile,
        addServiceRate,
        updateServiceRate,
        deleteServiceRate,
        wechatDrafts,
        dismissWechatDraft,
        consumeWechatDraft,
        defaultLedgerId,
        setDefaultLedger,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp 必须在 AppProvider 内使用");
  return ctx;
};

/** @deprecated 兼容旧组件名 */
export const useLedger = useApp;

export const LedgerProvider = AppProvider;
