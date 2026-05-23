/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect } from "react";
import {
  LedgerRecord,
  RelationshipGroup,
  Member,
  BalancesResult,
  ServiceRate,
} from "../types";
import {
  loadState,
  saveState,
  resetState,
  LOCAL_STORAGE_KEY,
  DEV_MEMBER_BAOLUO,
  DEV_MEMBER_MAGUIREN,
  INITIAL_SERVICE_RATES,
} from "../utils/storage";
import { calculateBalances } from "../utils/balances";

export type RouteType = "register" | "invite" | "demo" | "baoluo" | "maguiren";
export type TabType = "记账" | "待认同" | "总账" | "日报" | "报价" | "设置";

interface LedgerContextType {
  group: RelationshipGroup;
  records: LedgerRecord[];
  currentRoute: RouteType;
  currentTab: TabType;
  currentUser: Member | null;
  opponentUser: Member | null;
  balances: BalancesResult;
  serviceRates: ServiceRate[];
  addServiceRate: (rate: Omit<ServiceRate, "id" | "groupId" | "createdAt" | "updatedAt">) => void;
  updateServiceRate: (id: string, updates: Partial<ServiceRate>) => void;
  deleteServiceRate: (id: string) => void;
  navigate: (route: RouteType) => void;
  setTab: (tab: TabType) => void;
  addRecord: (record: Omit<LedgerRecord, "id" | "groupId" | "createdAt">) => void;
  addMultipleRecords: (records: Omit<LedgerRecord, "id" | "groupId" | "createdAt">[]) => void;
  updateRecordStatus: (id: string, status: LedgerRecord["status"]) => void;
  deleteRecord: (id: string) => void;
  editRecordValue: (id: string, updates: Partial<LedgerRecord>) => void;
  updateGroupConfig: (name: string, cnyPerUnit: number) => void;
  registerRelationship: (nickname: string, cnyPerUnit: number, avatarUrl: string) => void;
  resetDemoData: () => void;
  proposeRevision: (
    id: string,
    fields: { title: string; description: string; amount?: number; category: string; receiverScope: "baoluo" | "maguiren" | "both" },
    note?: string
  ) => void;
  approveRevision: (id: string) => void;
  rejectRevision: (id: string) => void;
  softDeleteRecord: (id: string, reason?: string) => void;
  rejectRecordWithReason: (id: string, reason: string) => void;
  resubmitRecord: (
    id: string,
    fields: { title: string; description: string; amount?: number; category: string; receiverScope: "baoluo" | "maguiren" | "both" }
  ) => void;
  proposeDeleteRecord: (id: string, reason?: string) => void;
  approveDeleteRecord: (id: string) => void;
  rejectDeleteRecord: (id: string) => void;
}

const LedgerContext = createContext<LedgerContextType | undefined>(undefined);

export const LedgerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // 1. Pathname Routing Logic
  const getRouteFromPath = (): RouteType => {
    const path = window.location.pathname;
    if (path === "/register") return "register";
    if (path === "/invite") return "invite";
    if (path === "/demo") return "demo";
    if (path === "/baoluo") return "baoluo";
    if (path === "/maguiren") return "maguiren";
    
    // Hash routing fallback for static setups
    const hash = window.location.hash;
    if (hash === "#register") return "register";
    if (hash === "#invite") return "invite";
    if (hash === "#demo") return "demo";
    if (hash === "#baoluo") return "baoluo";
    if (hash === "#maguiren") return "maguiren";

    // Query fallback
    const params = new URLSearchParams(window.location.search);
    const userParam = params.get("user") || params.get("p");
    if (userParam === "baoluo") return "baoluo";
    if (userParam === "maguiren") return "maguiren";
    if (userParam === "register") return "register";
    if (userParam === "invite") return "invite";
    if (userParam === "demo") return "demo";

    // Default to identity selector demo screen
    return "demo";
  };

  const [currentRoute, setCurrentRoute] = useState<RouteType>(getRouteFromPath());
  const [currentTab, setTabState] = useState<TabType>("记账");
  
  // Load core relationship records state from storage
  const [state, setState] = useState(() => loadState());

  // Watch route changes (popstate)
  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentRoute(getRouteFromPath());
    };
    window.addEventListener("popstate", handleLocationChange);
    window.addEventListener("hashchange", handleLocationChange);
    return () => {
      window.removeEventListener("popstate", handleLocationChange);
      window.removeEventListener("hashchange", handleLocationChange);
    };
  }, []);

  // Synchronize state across tabs from storage events
  useEffect(() => {
    const handleStorageEvent = (e: StorageEvent) => {
      if (e.key === LOCAL_STORAGE_KEY) {
        setState(loadState());
      }
    };
    window.addEventListener("storage", handleStorageEvent);
    return () => {
      window.removeEventListener("storage", handleStorageEvent);
    };
  }, []);

  // Determine current active user based on route/context
  const currentUser = currentRoute === "baoluo" 
    ? (state.group.members.find(m => m.id === "baoluo") || DEV_MEMBER_BAOLUO)
    : currentRoute === "maguiren"
      ? (state.group.members.find(m => m.id === "maguiren") || DEV_MEMBER_MAGUIREN)
      : null;

  const opponentUser = currentUser 
    ? state.group.members.find(m => m.id !== currentUser.id) || null
    : null;

  // Intercept routing push
  const navigate = (route: RouteType) => {
    const path = `/${route}`;
    window.history.pushState({}, "", path);
    setCurrentRoute(route);
  };

  const setTab = (tab: TabType) => {
    setTabState(tab);
  };

  // State actions
  const addRecord = (newRec: Omit<LedgerRecord, "id" | "groupId" | "createdAt">) => {
    const record: LedgerRecord = {
      ...newRec,
      id: "record-" + Date.now() + "-" + Math.random().toString(36).substr(2, 5),
      groupId: state.group.id,
      createdAt: new Date().toISOString()
    };
    const newState = {
      ...state,
      records: [record, ...state.records]
    };
    setState(newState);
    saveState(newState);
  };

  const addMultipleRecords = (newRecords: Omit<LedgerRecord, "id" | "groupId" | "createdAt">[]) => {
    const processed = newRecords.map((rec) => ({
      ...rec,
      id: "record-" + Date.now() + "-" + Math.random().toString(36).substr(2, 5),
      groupId: state.group.id,
      createdAt: new Date().toISOString()
    }));
    const newState = {
      ...state,
      records: [...processed, ...state.records]
    };
    setState(newState);
    saveState(newState);
  };

  const updateRecordStatus = (id: string, status: LedgerRecord["status"]) => {
    const updated = state.records.map((r) => {
      if (r.id !== id) return r;
      const updates: Partial<LedgerRecord> = { status };
      if (status === "approved") {
        updates.approvedBy = currentUser?.id || undefined;
        updates.approvedAt = new Date().toISOString();
      } else if (status === "rejected") {
        updates.rejectedBy = currentUser?.id || undefined;
        updates.rejectedAt = new Date().toISOString();
      } else if (status === "seen") {
        updates.seenBy = currentUser?.id || undefined;
        updates.seenAt = new Date().toISOString();
      }
      return { ...r, ...updates };
    });
    const newState = { ...state, records: updated };
    setState(newState);
    saveState(newState);
  };

  const deleteRecord = (id: string) => {
    const filtered = state.records.filter((r) => r.id !== id);
    const newState = { ...state, records: filtered };
    setState(newState);
    saveState(newState);
  };

  const editRecordValue = (id: string, updates: Partial<LedgerRecord>) => {
    const updated = state.records.map((r) => {
      if (r.id !== id) return r;
      return { ...r, ...updates };
    });
    const newState = { ...state, records: updated };
    setState(newState);
    saveState(newState);
  };

  const proposeRevision = (
    id: string,
    fields: { title: string; description: string; amount?: number; category: string; receiverScope: "baoluo" | "maguiren" | "both" },
    note?: string
  ) => {
    const updated = state.records.map((r) => {
      if (r.id !== id) return r;
      return {
        ...r,
        revision: {
          proposedBy: currentUser?.id || "unknown",
          proposedAt: new Date().toISOString(),
          title: fields.title,
          description: fields.description,
          amount: fields.amount,
          category: fields.category,
          receiverScope: fields.receiverScope,
          note: note,
          status: "pending" as const
        }
      };
    });
    const newState = { ...state, records: updated };
    setState(newState);
    saveState(newState);
  };

  const approveRevision = (id: string) => {
    const updated = state.records.map((r) => {
      if (r.id !== id || !r.revision) return r;
      
      const rev = r.revision;
      const updatedRecord: LedgerRecord = {
        ...r,
        title: rev.title !== undefined ? rev.title : r.title,
        description: rev.description !== undefined ? rev.description : r.description,
        amount: rev.amount !== undefined ? rev.amount : r.amount,
        category: rev.category !== undefined ? rev.category : r.category,
        receiverScope: rev.receiverScope !== undefined ? rev.receiverScope : r.receiverScope,
        receiverId: rev.receiverScope === "both" ? "both" : (rev.receiverScope || r.receiverId),
        revision: {
          ...rev,
          status: "approved" as const,
          approvedBy: currentUser?.id || "unknown",
          approvedAt: new Date().toISOString()
        }
      };

      if (r.status === "pending") {
        updatedRecord.status = "approved";
        updatedRecord.approvedBy = currentUser?.id || undefined;
        updatedRecord.approvedAt = new Date().toISOString();
      } else if (r.status === "pending_seen") {
        updatedRecord.status = "seen";
        updatedRecord.seenBy = currentUser?.id || undefined;
        updatedRecord.seenAt = new Date().toISOString();
      }

      return updatedRecord;
    });
    const newState = { ...state, records: updated };
    setState(newState);
    saveState(newState);
  };

  const rejectRevision = (id: string) => {
    const updated = state.records.map((r) => {
      if (r.id !== id || !r.revision) return r;
      return {
        ...r,
        revision: {
          ...r.revision,
          status: "rejected" as const,
          rejectedBy: currentUser?.id || "unknown",
          rejectedAt: new Date().toISOString()
        }
      };
    });
    const newState = { ...state, records: updated };
    setState(newState);
    saveState(newState);
  };

  const softDeleteRecord = (id: string, reason?: string) => {
    const updated = state.records.map((r) => {
      if (r.id !== id) return r;
      return {
        ...r,
        deletedAt: new Date().toISOString(),
        deletedBy: currentUser?.id || "unknown",
        deleteReason: reason
      };
    });
    const newState = { ...state, records: updated };
    setState(newState);
    saveState(newState);
  };

  const rejectRecordWithReason = (id: string, reason: string) => {
    const updated = state.records.map((r) => {
      if (r.id !== id) return r;
      return {
        ...r,
        status: "rejected" as const,
        rejectedBy: currentUser?.id || "unknown",
        rejectedAt: new Date().toISOString(),
        rejectionReason: reason
      };
    });
    const newState = { ...state, records: updated };
    setState(newState);
    saveState(newState);
  };

  const resubmitRecord = (
    id: string,
    fields: { title: string; description: string; amount?: number; category: string; receiverScope: "baoluo" | "maguiren" | "both" }
  ) => {
    const updated = state.records.map((r) => {
      if (r.id !== id) return r;
      return {
        ...r,
        title: fields.title,
        description: fields.description,
        amount: fields.amount,
        category: fields.category,
        receiverScope: fields.receiverScope,
        receiverId: fields.receiverScope === "both" ? "both" : fields.receiverScope,
        status: (r.recordType === "priceless" ? "pending_seen" : "pending") as any,
        rejectedBy: undefined,
        rejectedAt: undefined,
        rejectionReason: undefined
      };
    });
    const newState = { ...state, records: updated };
    setState(newState);
    saveState(newState);
  };

  const proposeDeleteRecord = (id: string, reason?: string) => {
    const updated = state.records.map((r) => {
      if (r.id !== id) return r;
      return {
        ...r,
        deleteRequest: {
          requestedBy: currentUser?.id || "unknown",
          requestedAt: new Date().toISOString(),
          reason: reason,
          status: "pending" as const
        }
      };
    });
    const newState = { ...state, records: updated };
    setState(newState);
    saveState(newState);
  };

  const approveDeleteRecord = (id: string) => {
    const updated = state.records.map((r) => {
      if (r.id !== id || !r.deleteRequest) return r;
      const req = r.deleteRequest;
      return {
        ...r,
        deletedAt: new Date().toISOString(),
        deletedBy: req.requestedBy,
        deleteReason: req.reason,
        deleteRequest: {
          ...req,
          status: "approved" as const,
          approvedBy: currentUser?.id || "unknown",
          approvedAt: new Date().toISOString()
        }
      };
    });
    const newState = { ...state, records: updated };
    setState(newState);
    saveState(newState);
  };

  const rejectDeleteRecord = (id: string) => {
    const updated = state.records.map((r) => {
      if (r.id !== id || !r.deleteRequest) return r;
      const req = r.deleteRequest;
      return {
        ...r,
        deleteRequest: {
          ...req,
          status: "rejected" as const,
          rejectedBy: currentUser?.id || "unknown",
          rejectedAt: new Date().toISOString()
        }
      };
    });
    const newState = { ...state, records: updated };
    setState(newState);
    saveState(newState);
  };

  const updateGroupConfig = (name: string, cnyPerUnit: number) => {
    const newState = {
      ...state,
      group: {
        ...state.group,
        name: name,
        cnyPerUnit: cnyPerUnit
      }
    };
    setState(newState);
    saveState(newState);
  };

  const registerRelationship = (nickname: string, cnyPerUnit: number, avatarUrl: string) => {
    // 注册时把 宝萝 作为初始注册者，把头像和价值重设
    const registeredBaoluo: Member = {
      ...DEV_MEMBER_BAOLUO,
      name: nickname || "宝萝",
      avatarUrl: avatarUrl || DEV_MEMBER_BAOLUO.avatarUrl,
      egyptianAvatarUrl: avatarUrl || DEV_MEMBER_BAOLUO.avatarUrl
    };

    const newGroup: RelationshipGroup = {
      ...state.group,
      name: `${registeredBaoluo.name} & 马贵仁的乌鲁克账本`,
      cnyPerUnit: cnyPerUnit || 500,
      members: [registeredBaoluo, DEV_MEMBER_MAGUIREN]
    };

    const newState = {
      group: newGroup,
      records: state.records,
      serviceRates: state.serviceRates?.length ? state.serviceRates : INITIAL_SERVICE_RATES,
    };

    setState(newState);
    saveState(newState);
    navigate("invite");
  };

  const resetDemoData = () => {
    const fresh = resetState();
    setState(fresh);
    setTabState("记账");
  };

  const addServiceRate = (
    rate: Omit<ServiceRate, "id" | "groupId" | "createdAt" | "updatedAt">
  ) => {
    const ts = new Date().toISOString();
    const entry: ServiceRate = {
      ...rate,
      id: "sr-" + Date.now(),
      groupId: state.group.id,
      createdAt: ts,
      updatedAt: ts,
    };
    const newState = { ...state, serviceRates: [...state.serviceRates, entry] };
    setState(newState);
    saveState(newState);
  };

  const updateServiceRate = (id: string, updates: Partial<ServiceRate>) => {
    const newState = {
      ...state,
      serviceRates: state.serviceRates.map((r) =>
        r.id === id ? { ...r, ...updates, updatedAt: new Date().toISOString() } : r
      ),
    };
    setState(newState);
    saveState(newState);
  };

  const deleteServiceRate = (id: string) => {
    const newState = {
      ...state,
      serviceRates: state.serviceRates.filter((r) => r.id !== id),
    };
    setState(newState);
    saveState(newState);
  };

  // Derive balances (rice, CNY, priceless stats) dynamically using our pure function
  const balances = calculateBalances(state.records, state.group.members);

  return (
    <LedgerContext.Provider
      value={{
        group: state.group,
        records: state.records,
        currentRoute,
        currentTab,
        currentUser,
        opponentUser,
        balances,
        serviceRates: state.serviceRates ?? INITIAL_SERVICE_RATES,
        addServiceRate,
        updateServiceRate,
        deleteServiceRate,
        navigate,
        setTab,
        addRecord,
        addMultipleRecords,
        updateRecordStatus,
        deleteRecord,
        editRecordValue,
        updateGroupConfig,
        registerRelationship,
        resetDemoData,
        proposeRevision,
        approveRevision,
        rejectRevision,
        softDeleteRecord,
        rejectRecordWithReason,
        resubmitRecord,
        proposeDeleteRecord,
        approveDeleteRecord,
        rejectDeleteRecord
      }}
    >
      {children}
    </LedgerContext.Provider>
  );
};

export const useLedger = () => {
  const context = useContext(LedgerContext);
  if (!context) {
    throw new Error("useLedger 必须在 LedgerProvider 内使用");
  }
  return context;
};
