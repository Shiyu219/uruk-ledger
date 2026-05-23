/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LedgerRecord, RelationshipGroup, Member, ServiceRate } from "../types";

export const LOCAL_STORAGE_KEY = "relationship-ledger-demo-state";

/** Demo 成员默认头像（public 目录） */
export const DEMO_AVATAR_BAOLUO = "/baoluo.png";
export const DEMO_AVATAR_MAGUIREN = "/maguiren.png";

function applyDemoAvatarSync(state: LedgerState): { state: LedgerState; changed: boolean } {
  let changed = false;
  const members = state.group.members.map((m) => {
    if (m.id === "baoluo") {
      if (m.avatarUrl !== DEMO_AVATAR_BAOLUO || m.egyptianAvatarUrl !== DEMO_AVATAR_BAOLUO) {
        changed = true;
        return {
          ...m,
          avatarUrl: DEMO_AVATAR_BAOLUO,
          egyptianAvatarUrl: DEMO_AVATAR_BAOLUO,
        };
      }
    }
    if (m.id === "maguiren") {
      if (m.avatarUrl !== DEMO_AVATAR_MAGUIREN || m.egyptianAvatarUrl !== DEMO_AVATAR_MAGUIREN) {
        changed = true;
        return {
          ...m,
          avatarUrl: DEMO_AVATAR_MAGUIREN,
          egyptianAvatarUrl: DEMO_AVATAR_MAGUIREN,
        };
      }
    }
    return m;
  });
  if (!changed) return { state, changed: false };
  return {
    state: { ...state, group: { ...state.group, members } },
    changed: true,
  };
}

export interface LedgerState {
  group: RelationshipGroup;
  records: LedgerRecord[];
  serviceRates: ServiceRate[];
}

const now = () => new Date().toISOString();

export const INITIAL_SERVICE_RATES: ServiceRate[] = [
  {
    id: "sr-baoluo-1",
    groupId: "group-1",
    ownerId: "baoluo",
    title: "论文修改",
    category: "学习支持",
    unit: "per_session",
    amount: 6,
    description: "从结构到表达的完整修改",
    createdAt: now(),
    updatedAt: now(),
  },
  {
    id: "sr-baoluo-2",
    groupId: "group-1",
    ownerId: "baoluo",
    title: "书稿与预审单整理",
    category: "学习支持",
    unit: "per_session",
    amount: 4,
    createdAt: now(),
    updatedAt: now(),
  },
  {
    id: "sr-baoluo-3",
    groupId: "group-1",
    ownerId: "baoluo",
    title: "借展清单整理",
    category: "整理协助",
    unit: "per_session",
    amount: 3,
    createdAt: now(),
    updatedAt: now(),
  },
  {
    id: "sr-baoluo-4",
    groupId: "group-1",
    ownerId: "baoluo",
    title: "发票整理",
    category: "整理协助",
    unit: "per_session",
    amount: 4,
    createdAt: now(),
    updatedAt: now(),
  },
  {
    id: "sr-maguiren-1",
    groupId: "group-1",
    ownerId: "maguiren",
    title: "道馆学习陪伴",
    category: "陪伴支持",
    unit: "per_session",
    amount: 7.5,
    description: "长时间学习与练习的陪伴",
    createdAt: now(),
    updatedAt: now(),
  },
  {
    id: "sr-maguiren-2",
    groupId: "group-1",
    ownerId: "maguiren",
    title: "凌晨机场接机",
    category: "生活照顾",
    unit: "per_session",
    amount: 3,
    createdAt: now(),
    updatedAt: now(),
  },
];

export const DEV_MEMBER_BAOLUO: Member = {
  id: "baoluo",
  name: "宝萝",
  avatarUrl: DEMO_AVATAR_BAOLUO,
  egyptianAvatarUrl: DEMO_AVATAR_BAOLUO,
  joinedAt: "2026-05-23T02:55:00Z"
};

export const DEV_MEMBER_MAGUIREN: Member = {
  id: "maguiren",
  name: "马贵仁",
  avatarUrl: DEMO_AVATAR_MAGUIREN,
  egyptianAvatarUrl: DEMO_AVATAR_MAGUIREN,
  joinedAt: "2026-05-23T02:55:00Z"
};

export const INITIAL_GROUP: RelationshipGroup = {
  id: "group-1",
  name: "宝萝 & 马贵仁的乌鲁克账本",
  equivalentName: "森林币",
  equivalentIcon: "🌾",
  cnyPerUnit: 500,
  inviteCode: "BAOLUO-MAGUIREN-LOVE",
  members: [DEV_MEMBER_BAOLUO, DEV_MEMBER_MAGUIREN],
  createdAt: "2026-05-23T02:55:00Z"
};

function demoApprovedCnyRecord(
  id: string,
  date: string,
  title: string,
  description: string,
  receiverScope: "baoluo" | "maguiren" | "both",
  amount: number,
  category: string,
  settlementMode: "settle" | "gift" = "settle"
): LedgerRecord {
  return {
    id,
    groupId: "group-1",
    recordType: "cny",
    providerId: "maguiren",
    receiverId: receiverScope,
    receiverScope,
    date,
    title,
    description,
    amount,
    category,
    settlementMode,
    status: "approved",
    createdBy: "maguiren",
    createdAt: `${date}T10:00:00Z`,
    approvedBy: "baoluo",
    approvedAt: `${date}T16:00:00Z`,
  };
}

function demoApprovedRecord(
  id: string,
  date: string,
  title: string,
  description: string,
  providerId: "baoluo" | "maguiren",
  receiverScope: "baoluo" | "maguiren",
  amount: number,
  category: string
): LedgerRecord {
  return {
    id,
    groupId: "group-1",
    recordType: "barley",
    providerId,
    receiverId: receiverScope,
    receiverScope,
    date,
    title,
    description,
    amount,
    category,
    status: "approved",
    createdBy: providerId,
    createdAt: `${date}T10:00:00Z`,
    approvedBy: providerId === "baoluo" ? "maguiren" : "baoluo",
    approvedAt: `${date}T16:00:00Z`,
  };
}

/** Demo 故事线：森林币劳动记录 + 马贵仁承担的人民币往来 */
export const INITIAL_RECORDS: LedgerRecord[] = [
  demoApprovedRecord(
    "record-demo-1",
    "2026-03-22",
    "论文第一次修改",
    "宝萝第一次帮马贵仁修改论文。她一边看结构，一边帮他把表达理顺。",
    "baoluo",
    "maguiren",
    6,
    "学习支持"
  ),
  demoApprovedRecord(
    "record-demo-2",
    "2026-03-26",
    "书稿修改与预审单",
    "马贵仁的书稿需要修改，还要填写预审单。宝萝把材料重新梳理了一遍，帮他把原本散乱的部分整理得更清楚。",
    "baoluo",
    "maguiren",
    4,
    "学习支持"
  ),
  demoApprovedRecord(
    "record-demo-3",
    "2026-04-18",
    "借展清单整理",
    "借展清单一开始很乱，宝萝帮马贵仁重新整理了一遍。",
    "baoluo",
    "maguiren",
    3,
    "整理协助"
  ),
  demoApprovedRecord(
    "record-demo-4",
    "2026-04-23",
    "写作建议",
    "马贵仁给宝萝留下一段剑道运动的建议。",
    "maguiren",
    "baoluo",
    0.5,
    "写作支持"
  ),
  demoApprovedRecord(
    "record-demo-5",
    "2026-04-30",
    "论文第二次修改",
    "论文又回到宝萝手里。她第二次帮马贵仁修改，从结构、语言和发表可能性上继续细修。",
    "baoluo",
    "maguiren",
    6,
    "学习支持"
  ),
  demoApprovedRecord(
    "record-demo-6",
    "2026-05-03",
    "道馆学习陪伴",
    "马贵仁陪宝萝完成了一次长时间的学习和练习。",
    "maguiren",
    "baoluo",
    7.5,
    "陪伴支持"
  ),
  demoApprovedRecord(
    "record-demo-7",
    "2026-05-13",
    "发票整理",
    "宝萝帮马贵仁整理发票。",
    "baoluo",
    "maguiren",
    4,
    "整理协助"
  ),
  demoApprovedRecord(
    "record-demo-8",
    "2026-05-20",
    "文章修改",
    "宝萝帮马贵仁修文章。",
    "baoluo",
    "maguiren",
    6,
    "学习支持"
  ),
  demoApprovedRecord(
    "record-demo-10",
    "2026-05-22",
    "凌晨机场接机",
    "凌晨，马贵仁去机场接宝萝。",
    "maguiren",
    "baoluo",
    3,
    "生活照顾"
  ),
  demoApprovedRecord(
    "record-demo-11",
    "2026-05-22",
    "论文修改",
    "文章终于改好了。宝萝把文章放进邮件附件里发给马贵仁。",
    "baoluo",
    "maguiren",
    10,
    "学习支持"
  ),
  demoApprovedCnyRecord(
    "record-demo-cny-bracelet",
    "2026-05-21",
    "手镯",
    "马贵仁送给宝萝一只手镯。",
    "baoluo",
    1000,
    "礼物",
    "gift"
  ),
  demoApprovedCnyRecord(
    "record-demo-cny-dinner",
    "2026-05-22",
    "晚餐",
    "晚餐是马贵仁付的。",
    "both",
    128,
    "共同支出",
    "settle"
  ),
];

function syncDemoGroupDefaults(group: RelationshipGroup): RelationshipGroup {
  return {
    ...group,
    name: INITIAL_GROUP.name,
    equivalentName: INITIAL_GROUP.equivalentName,
    cnyPerUnit: INITIAL_GROUP.cnyPerUnit,
  };
}

export function loadState(): LedgerState {
  try {
    const rawState = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (rawState) {
      const parsed = JSON.parse(rawState) as LedgerState;
      if (parsed.group && Array.isArray(parsed.records)) {
        if (!Array.isArray(parsed.serviceRates) || parsed.serviceRates.length === 0) {
          parsed.serviceRates = INITIAL_SERVICE_RATES;
          saveState(parsed);
        }
        if (parsed.group?.inviteCode === INITIAL_GROUP.inviteCode) {
          const nextGroup = syncDemoGroupDefaults(parsed.group);
          if (
            nextGroup.name !== parsed.group.name ||
            nextGroup.cnyPerUnit !== parsed.group.cnyPerUnit ||
            nextGroup.equivalentName !== parsed.group.equivalentName
          ) {
            parsed.group = nextGroup;
            saveState(parsed);
          }
        }
        const { state: synced, changed } = applyDemoAvatarSync(parsed);
        if (changed) saveState(synced);
        return synced;
      }
    }
  } catch (err) {
    console.error("加载乌鲁克的账本本地状态由于错误失败：", err);
  }

  // Fallback to initial state and save it
  const initialState: LedgerState = {
    group: INITIAL_GROUP,
    records: INITIAL_RECORDS,
    serviceRates: INITIAL_SERVICE_RATES,
  };
  saveState(initialState);
  return initialState;
}

export function saveState(state: LedgerState): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error("保存乌鲁克的账本到本地状态失败：", err);
  }
}

export function resetState(): LedgerState {
  const defaultState: LedgerState = {
    group: INITIAL_GROUP,
    records: INITIAL_RECORDS,
    serviceRates: INITIAL_SERVICE_RATES,
  };
  saveState(defaultState);
  return defaultState;
}
