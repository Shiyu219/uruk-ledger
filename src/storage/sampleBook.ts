/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { LedgerBookPayload, LedgerRecord, ServiceRate } from "../types";

export const SAMPLE_BOOK_ID = "book-sample-uruk";
export const SAMPLE_MEMBER_BAOLUO = "member-baoluo";
export const SAMPLE_MEMBER_MAGUIREN = "member-maguiren";
export const DEMO_AVATAR_BAOLUO = "/baoluo.png";
export const DEMO_AVATAR_MAGUIREN = "/maguiren.png";

const now = () => new Date().toISOString();

function approvedForest(
  id: string,
  date: string,
  title: string,
  description: string,
  providerId: string,
  receiverScope: string,
  amount: number,
  category: string
): LedgerRecord {
  const ts = `${date}T10:00:00Z`;
  return {
    id,
    ledgerId: SAMPLE_BOOK_ID,
    recordType: "forest",
    providerId,
    receiverScope,
    title,
    description,
    amount,
    category,
    date,
    status: "approved",
    createdBy: providerId,
    createdAt: ts,
    updatedAt: ts,
    approval: {
      approvedBy: providerId === SAMPLE_MEMBER_BAOLUO ? SAMPLE_MEMBER_MAGUIREN : SAMPLE_MEMBER_BAOLUO,
      approvedAt: `${date}T16:00:00Z`,
    },
  };
}

function approvedCny(
  id: string,
  date: string,
  title: string,
  description: string,
  receiverScope: string,
  amount: number,
  category: string,
  settlementMode: "settle" | "gift" = "settle"
): LedgerRecord {
  const ts = `${date}T10:00:00Z`;
  return {
    id,
    ledgerId: SAMPLE_BOOK_ID,
    recordType: "cny",
    providerId: SAMPLE_MEMBER_MAGUIREN,
    receiverScope,
    title,
    description,
    amount,
    category,
    settlementMode,
    date,
    status: "approved",
    createdBy: SAMPLE_MEMBER_MAGUIREN,
    createdAt: ts,
    updatedAt: ts,
    approval: {
      approvedBy: SAMPLE_MEMBER_BAOLUO,
      approvedAt: `${date}T16:00:00Z`,
    },
  };
}

const SAMPLE_RECORDS: LedgerRecord[] = [
  approvedForest("record-demo-1", "2026-03-22", "论文第一次修改", "宝萝第一次帮马贵仁修改论文。", SAMPLE_MEMBER_BAOLUO, SAMPLE_MEMBER_MAGUIREN, 6, "学习支持"),
  approvedForest("record-demo-2", "2026-03-26", "书稿修改与预审单", "马贵仁的书稿需要修改，还要填写预审单。", SAMPLE_MEMBER_BAOLUO, SAMPLE_MEMBER_MAGUIREN, 4, "学习支持"),
  approvedForest("record-demo-3", "2026-04-18", "借展清单整理", "借展清单整理。", SAMPLE_MEMBER_BAOLUO, SAMPLE_MEMBER_MAGUIREN, 3, "整理协助"),
  approvedForest("record-demo-4", "2026-04-23", "写作建议", "马贵仁给宝萝留下剑道运动建议。", SAMPLE_MEMBER_MAGUIREN, SAMPLE_MEMBER_BAOLUO, 0.5, "写作支持"),
  approvedForest("record-demo-5", "2026-04-30", "论文第二次修改", "论文第二次修改。", SAMPLE_MEMBER_BAOLUO, SAMPLE_MEMBER_MAGUIREN, 6, "学习支持"),
  approvedForest("record-demo-6", "2026-05-03", "道馆学习陪伴", "马贵仁陪宝萝完成长时间学习。", SAMPLE_MEMBER_MAGUIREN, SAMPLE_MEMBER_BAOLUO, 7.5, "陪伴支持"),
  approvedForest("record-demo-7", "2026-05-13", "发票整理", "宝萝帮马贵仁整理发票。", SAMPLE_MEMBER_BAOLUO, SAMPLE_MEMBER_MAGUIREN, 4, "整理协助"),
  approvedForest("record-demo-8", "2026-05-20", "文章修改", "宝萝帮马贵仁修文章。", SAMPLE_MEMBER_BAOLUO, SAMPLE_MEMBER_MAGUIREN, 6, "学习支持"),
  approvedForest("record-demo-10", "2026-05-22", "凌晨机场接机", "凌晨接机。", SAMPLE_MEMBER_MAGUIREN, SAMPLE_MEMBER_BAOLUO, 3, "生活照顾"),
  approvedForest("record-demo-11", "2026-05-22", "论文修改", "文章定稿发出。", SAMPLE_MEMBER_BAOLUO, SAMPLE_MEMBER_MAGUIREN, 10, "学习支持"),
  approvedCny("record-demo-cny-bracelet", "2026-05-21", "手镯", "马贵仁送给宝萝一只手镯。", SAMPLE_MEMBER_BAOLUO, 1000, "礼物", "gift"),
  approvedCny("record-demo-cny-dinner", "2026-05-22", "晚餐", "晚餐由马贵仁支付。", "both", 128, "共同支出", "settle"),
];

const SAMPLE_RATES: ServiceRate[] = [
  { id: "sr-baoluo-1", ledgerId: SAMPLE_BOOK_ID, ownerId: SAMPLE_MEMBER_BAOLUO, title: "论文修改", category: "学习支持", unit: "per_session", amount: 6, description: "从结构到表达的完整修改", createdAt: now(), updatedAt: now() },
  { id: "sr-baoluo-2", ledgerId: SAMPLE_BOOK_ID, ownerId: SAMPLE_MEMBER_BAOLUO, title: "书稿与预审单整理", category: "学习支持", unit: "per_session", amount: 4, createdAt: now(), updatedAt: now() },
  { id: "sr-baoluo-3", ledgerId: SAMPLE_BOOK_ID, ownerId: SAMPLE_MEMBER_BAOLUO, title: "借展清单整理", category: "整理协助", unit: "per_session", amount: 3, createdAt: now(), updatedAt: now() },
  { id: "sr-baoluo-4", ledgerId: SAMPLE_BOOK_ID, ownerId: SAMPLE_MEMBER_BAOLUO, title: "发票整理", category: "整理协助", unit: "per_session", amount: 4, createdAt: now(), updatedAt: now() },
  { id: "sr-maguiren-1", ledgerId: SAMPLE_BOOK_ID, ownerId: SAMPLE_MEMBER_MAGUIREN, title: "道馆学习陪伴", category: "陪伴支持", unit: "per_session", amount: 7.5, description: "长时间学习与练习的陪伴", createdAt: now(), updatedAt: now() },
  { id: "sr-maguiren-2", ledgerId: SAMPLE_BOOK_ID, ownerId: SAMPLE_MEMBER_MAGUIREN, title: "凌晨机场接机", category: "生活照顾", unit: "per_session", amount: 3, createdAt: now(), updatedAt: now() },
];

export function createSampleBookPayload(): LedgerBookPayload {
  const ts = "2026-05-23T02:55:00Z";
  return {
    book: {
      id: SAMPLE_BOOK_ID,
      name: "乌鲁克示例账本",
      type: "dual",
      forestCoinName: "森林币",
      forestCoinIcon: "🌾",
      cnyPerUnit: 500,
      activeMemberId: SAMPLE_MEMBER_BAOLUO,
      isSample: true,
      createdAt: ts,
      updatedAt: ts,
    },
    members: [
      { id: SAMPLE_MEMBER_BAOLUO, name: "宝萝", avatarUrl: DEMO_AVATAR_BAOLUO, egyptianAvatarUrl: DEMO_AVATAR_BAOLUO, joinedAt: ts },
      { id: SAMPLE_MEMBER_MAGUIREN, name: "马贵仁", avatarUrl: DEMO_AVATAR_MAGUIREN, egyptianAvatarUrl: DEMO_AVATAR_MAGUIREN, joinedAt: ts },
    ],
    records: SAMPLE_RECORDS,
    serviceRates: SAMPLE_RATES,
    dailyReports: [],
  };
}
