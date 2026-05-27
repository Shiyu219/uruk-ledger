/**
 * Server-side mock fallbacks when TokenDance is unavailable or output is invalid
 */

export interface ParsedRecordMock {
  recordType: "barley" | "cny" | "priceless";
  providerId: "baoluo" | "maguiren";
  receiverScope: "baoluo" | "maguiren" | "both";
  title: string;
  description: string;
  amount?: number;
  category: string;
  date: string;
}

export function mockLedgerParseRecords(equivalentName = "森林币"): {
  records: (ParsedRecordMock & { settlementMode?: "settle" | "gift" })[];
} {
  const today = new Date().toISOString().split("T")[0];
  return {
    records: [
      {
        recordType: "cny",
        providerId: "maguiren",
        receiverScope: "both",
        title: "付晚餐",
        description: "马贵仁今天付了晚餐 128 元",
        amount: 128,
        category: "共同支出",
        date: today,
        settlementMode: "settle",
      },
      {
        recordType: "cny",
        providerId: "maguiren",
        receiverScope: "baoluo",
        title: "手镯",
        description: "送给宝萝一只 1000 元的手镯",
        amount: 1000,
        category: "礼物",
        date: today,
        settlementMode: "gift",
      },
    ],
  };
}

export function mockDailyReport(equivalentName = "森林币") {
  return {
    title: "乌鲁克关系日报",
    summary: `今日你们在${equivalentName}往来里，把改稿、整理与陪伴都记成了可被看见的付出。`,
    warmMoment: "凌晨机场接机那刻，疲惫被具体地接住——比任何数字都更像被看见。",
    motto: "森林币记下的，是彼此愿意承认的那份时间与心力。",
    sections: {
      barleyFlow: `宝萝累计付出 39 ${equivalentName}，马贵仁回应 11 ${equivalentName}。净额：马贵仁欠宝萝 28 ${equivalentName}。`,
      cnyFlow: "马贵仁记录人民币支出 1128 元，其中包含晚餐与手镯。",
      pricelessMoments: "那些尚未入账的温柔瞬间，仍值得被口头提起、被记住。",
    },
  };
}

export function mockEstimate(equivalentName = "森林币", titleHint = "") {
  const hay = titleHint;
  let suggested = 4;
  let min = 3;
  let max = 5;
  if (/(会议纪要|论文|报告)/.test(hay)) {
    suggested = 4;
    min = 3;
    max = 6;
  } else if (/(做饭|晚饭|买菜)/.test(hay)) {
    suggested = 2;
    min = 2;
    max = 4;
  }
  return {
    suggestedAmount: suggested,
    minAmount: min,
    maxAmount: max,
    confidence: "medium" as const,
    reasons: [
      "参考了账本内类似服务的常见数值",
      "这类付出通常需要持续注意力和时间投入",
    ],
    explanation: `可以先记 ${suggested} 个${equivalentName}，并把 ${min} 到 ${max} 个${equivalentName}作为可讨论的公平参考区间。最终仍需对方认同。`,
    sources: ["Mock：账本历史与常识估值", "AI 常识估值，未联网"],
    generatedAt: new Date().toISOString(),
    externalReferences: [],
  };
}

/** MVP: deterministic mock avatar (inline SVG data URI) */
export function mockAvatarUrl(): string {
  const svg = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <circle cx="50" cy="50" r="48" fill="#FFF8F4" stroke="#E7D2B0" stroke-width="2"/>
    <ellipse cx="44" cy="28" rx="6" ry="18" fill="#d5c4aa" transform="rotate(-15 44 28)"/>
    <ellipse cx="58" cy="25" rx="6" ry="20" fill="#d5c4aa" transform="rotate(20 58 25)"/>
    <ellipse cx="52" cy="56" rx="20" ry="18" fill="#d5c4aa"/>
    <circle cx="44" cy="52" r="2.5" fill="#231A0F"/>
    <circle cx="70" cy="74" r="6" fill="#006A64"/>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
