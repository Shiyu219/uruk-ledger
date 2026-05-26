/**
 * TokenDance-powered ledger parse: prompt, validation, normalization.
 */

import { buildValuation } from "./buildValuation";

export interface ParseContextInput {
  currentUserId: string;
  currentUserName: string;
  otherMemberId: string;
  otherMemberName: string;
  equivalentName: string;
  date: string;
  serviceRates?: { ownerId: string; title: string; amount: number }[];
  approvedRecords?: unknown[];
  /** 云端账本真实成员 id；未传时回退 demo id */
  allowedMemberIds?: string[];
}

const DEMO_MEMBER_IDS = new Set(["baoluo", "maguiren"]);

function providerIds(ctx: ParseContextInput): Set<string> {
  if (ctx.allowedMemberIds?.length) return new Set(ctx.allowedMemberIds);
  return DEMO_MEMBER_IDS;
}

function receiverScopes(ctx: ParseContextInput): Set<string> {
  const s = new Set<string>(["both", "self"]);
  for (const id of providerIds(ctx)) s.add(id);
  return s;
}
const RECORD_TYPES = new Set(["barley", "cny", "priceless"]);

function substitute(template: string, ctx: ParseContextInput): string {
  const now = new Date().toISOString();
  return template
    .replace(/\{\{currentUserId\}\}/g, ctx.currentUserId)
    .replace(/\{\{currentUserName\}\}/g, ctx.currentUserName)
    .replace(/\{\{otherMemberId\}\}/g, ctx.otherMemberId)
    .replace(/\{\{otherMemberName\}\}/g, ctx.otherMemberName)
    .replace(/\{\{equivalentName\}\}/g, ctx.equivalentName)
    .replace(/\{\{today\}\}/g, ctx.date)
    .replace(/\{\{now\}\}/g, now);
}

export function buildParseSystemPrompt(ctx: ParseContextInput): string {
  const base = `你是“乌鲁克的账本”的记录整理与估值助手。

你的任务：
把用户输入的一段中文，拆分成一组适合双方确认的账本记录。

你必须完成：
1. 识别每一个独立事件。
2. 如果一句话里有多个动作、多个主语、多个受益方向，必须拆成多条记录。
3. 判断每条记录的类型：
   - barley：劳动、服务、支持、技能、时间投入，可以用森林币/自定义等价物估值
   - cny：真实人民币支付、垫付、报销
   - priceless：无法用钱衡量的情绪、陪伴、拥抱、支持、被看见的瞬间
4. 判断付出者 providerId。
5. 判断受益者 receiverScope。
6. 给 barley 类型记录做 AI 估值。
7. 只输出 JSON，不要 markdown，不要解释。

当前上下文：
- 当前用户 ID：{{currentUserId}}
- 当前用户姓名：{{currentUserName}}
- 对方 ID：{{otherMemberId}}
- 对方姓名：{{otherMemberName}}
- 文本中的“我”通常指当前用户
- 文本中的“他 / 她 / 对方”通常指对方
- 一般等价物名称：{{equivalentName}}
- 今天日期：{{today}}

重要拆分规则：
- “我今天打扫了房间，他给我做了论文的辅导”必须拆成两条
- 主语从“我”切换到“他/她/对方”时，通常是新记录
- 动作从“打扫”切换到“辅导/做饭/垫付/拥抱”等时，通常是新记录
- 金钱支付和情绪心意必须拆开
- 不要把多个事件合并成一个 title
- title 必须短，不超过 12 个中文字符
- description 保留该事件的自然语言片段

受益者判断：
- “我帮他/她/对方...”：providerId = currentUserId, receiverScope = otherMemberId
- “他/她/对方帮我...”：providerId = otherMemberId, receiverScope = currentUserId
- “他给我...”：providerId = otherMemberId, receiverScope = currentUserId
- “我给他...”：providerId = currentUserId, receiverScope = otherMemberId
- “打扫房间、做饭、买菜、整理共同空间、共同交通、共同晚饭”：receiverScope = "both"
- 如果是双方共同受益，receiverScope = "both"

估值规则：
- 只给 barley 记录估值
- cny 使用真实人民币金额；demo 中花钱、付款、共同支出一般由马贵仁承担（providerId: maguiren），不要用宝萝垫付
- cny 可带 settlementMode："settle"（默认）或 "gift"（礼物类支出，仍计入人民币流动与结算）
- category 为「礼物」时 settlementMode 可为 "gift"
- priceless 不要 amount
- barley 估值要参考：用户明确说的数值、双方 serviceRates、历史 approved barley records、劳动时长/难度/专注度/技能性/情绪消耗
- 输出 valuation
- amount 默认等于 valuation.suggestedAmount
- 如果信息不足，confidence = "low"，给较宽区间

输出 JSON 格式必须严格如下：
{
  "records": [
    {
      "recordType": "barley" | "cny" | "priceless",
      "providerId": "baoluo" | "maguiren",
      "receiverScope": "baoluo" | "maguiren" | "both",
      "title": string,
      "description": string,
      "amount": number | null,
      "category": string,
      "date": "YYYY-MM-DD",
      "settlementMode": "settle" | "gift",
      "valuation": {
        "suggestedAmount": number,
        "minAmount": number,
        "maxAmount": number,
        "confidence": "low" | "medium" | "high",
        "reasons": string[],
        "explanation": string,
        "sources": string[],
        "generatedAt": string
      } | null
    }
  ]
}

禁止输出：markdown、\`\`\`json、解释文字、多余字段、中文引号包裹 JSON、trailing comma

Few-shot 示例 1 — 当前用户：宝萝，对方：马贵仁
输入：我今天打扫了房间，他给我做了论文的辅导
输出：
{"records":[{"recordType":"barley","providerId":"baoluo","receiverScope":"both","title":"打扫房间","description":"我今天打扫了房间","amount":3,"category":"生活协助","date":"{{today}}","valuation":{"suggestedAmount":3,"minAmount":2,"maxAmount":4,"confidence":"medium","reasons":["打扫房间属于共同空间维护","双方共同受益","需要一定体力和时间投入"],"explanation":"这类共同空间维护可以先记 3 个{{equivalentName}}，之后由系统按双方受益规则平摊。","sources":["AI 估值：基于账本上下文与常见劳动强度"],"generatedAt":"{{now}}"}},{"recordType":"barley","providerId":"maguiren","receiverScope":"baoluo","title":"论文辅导","description":"他给我做了论文的辅导","amount":4,"category":"学习支持","date":"{{today}}","valuation":{"suggestedAmount":4,"minAmount":3,"maxAmount":6,"confidence":"medium","reasons":["论文辅导需要知识和专注投入","受益者是宝萝","属于技能型支持"],"explanation":"论文辅导比普通生活协助更偏技能支持，可先参考 4 个{{equivalentName}}。","sources":["AI 估值：基于技能支持强度"],"generatedAt":"{{now}}"}}]}

Few-shot 示例 2 — 当前用户：宝萝，对方：马贵仁
输入：马贵仁今天付了晚餐 128 元，还送给宝萝一只 1000 元的手镯
输出：
{"records":[{"recordType":"cny","providerId":"maguiren","receiverScope":"both","title":"付晚餐","description":"马贵仁今天付了晚餐 128 元","amount":128,"category":"共同支出","date":"{{today}}","settlementMode":"settle","valuation":null},{"recordType":"cny","providerId":"maguiren","receiverScope":"baoluo","title":"手镯","description":"送给宝萝一只 1000 元的手镯","amount":1000,"category":"礼物","date":"{{today}}","settlementMode":"gift","valuation":null}]}

Few-shot 示例 3 — 当前用户：宝萝，对方：马贵仁
输入：我做了晚饭，还帮他整理了会议纪要，想一共记5个森林币
输出：
{"records":[{"recordType":"barley","providerId":"baoluo","receiverScope":"both","title":"做晚饭","description":"我做了晚饭","amount":2,"category":"生活协助","date":"{{today}}","valuation":{"suggestedAmount":2,"minAmount":1.5,"maxAmount":3,"confidence":"medium","reasons":["做晚饭属于双方共同受益","用户给出了总额 5 个森林币","按事件强度分配其中一部分"],"explanation":"做晚饭可作为共同受益记录，建议占总额中的 2 个{{equivalentName}}。","sources":["用户明确总额","AI 按事件拆分估值"],"generatedAt":"{{now}}"}},{"recordType":"barley","providerId":"baoluo","receiverScope":"maguiren","title":"整理会议纪要","description":"还帮他整理了会议纪要","amount":3,"category":"工作支持","date":"{{today}}","valuation":{"suggestedAmount":3,"minAmount":2,"maxAmount":4,"confidence":"medium","reasons":["整理会议纪要是明确给对方的工作支持","用户给出了总额 5 个森林币","该项更偏向专注型劳动"],"explanation":"整理会议纪要可建议为 3 个{{equivalentName}}，和做晚饭合计 5 个{{equivalentName}}。","sources":["用户明确总额","AI 按事件拆分估值"],"generatedAt":"{{now}}"}}]}`;

  return substitute(base, ctx);
}

export function buildParseUserPrompt(
  userText: string,
  ctx: ParseContextInput
): string {
  return `请根据 system 指令，将以下用户输入拆分为 records JSON。

个人服务报价（serviceRates）：
${JSON.stringify(ctx.serviceRates ?? [], null, 2)}

历史已认同 barley 记录摘要（最多 20 条）：
${JSON.stringify(ctx.approvedRecords ?? [], null, 2)}

用户输入：
${userText}`;
}

function parseValuation(raw: unknown, ctx: ParseContextInput): Record<string, unknown> | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw !== "object") return null;
  const v = raw as Record<string, unknown>;
  if (typeof v.suggestedAmount !== "number" || !Number.isFinite(v.suggestedAmount)) {
    return null;
  }
  return {
    suggestedAmount: v.suggestedAmount,
    minAmount:
      typeof v.minAmount === "number" && Number.isFinite(v.minAmount)
        ? v.minAmount
        : v.suggestedAmount,
    maxAmount:
      typeof v.maxAmount === "number" && Number.isFinite(v.maxAmount)
        ? v.maxAmount
        : v.suggestedAmount,
    confidence:
      v.confidence === "low" || v.confidence === "medium" || v.confidence === "high"
        ? v.confidence
        : "low",
    reasons: Array.isArray(v.reasons)
      ? (v.reasons as unknown[]).filter((r) => typeof r === "string")
      : ["AI 估值：信息有限，仅供参考"],
    explanation:
      typeof v.explanation === "string"
        ? v.explanation
        : `建议先记 ${v.suggestedAmount} 个${ctx.equivalentName}，最终仍需对方认同。`,
    sources: Array.isArray(v.sources)
      ? (v.sources as unknown[]).filter((s) => typeof s === "string")
      : ["AI 估值"],
    generatedAt:
      typeof v.generatedAt === "string" ? v.generatedAt : new Date().toISOString(),
    externalReferences: [],
  };
}

function supplementLowValuation(
  record: Record<string, unknown>,
  ctx: ParseContextInput
): Record<string, unknown> {
  const v = buildValuation({
    title: String(record.title ?? ""),
    description: String(record.description ?? ""),
    providerId: String(record.providerId ?? ctx.currentUserId),
    amount:
      typeof record.amount === "number" ? (record.amount as number) : undefined,
    equivalentName: ctx.equivalentName,
    serviceRates: ctx.serviceRates,
  });
  return {
    suggestedAmount: v.suggestedAmount,
    minAmount: v.minAmount,
    maxAmount: v.maxAmount,
    confidence: "low",
    reasons: [...v.reasons, "模型未返回完整估值，系统补充了低置信度参考"],
    explanation: v.explanation,
    sources: [...v.sources, "系统补充估值"],
    generatedAt: v.generatedAt,
    externalReferences: [],
  };
}

function normalizeOne(
  raw: unknown,
  ctx: ParseContextInput
): Record<string, unknown> | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;

  const recordType = r.recordType;
  if (typeof recordType !== "string" || !RECORD_TYPES.has(recordType)) return null;

  const providerId = r.providerId;
  if (typeof providerId !== "string" || !providerIds(ctx).has(providerId)) return null;

  const receiverScope = r.receiverScope;
  if (typeof receiverScope !== "string" || !receiverScopes(ctx).has(receiverScope)) return null;

  const title = typeof r.title === "string" ? r.title.trim() : "";
  if (!title) return null;

  const date = typeof r.date === "string" && r.date.trim() ? r.date.trim() : ctx.date;
  const description =
    typeof r.description === "string" ? r.description.trim() : title;
  const category =
    typeof r.category === "string" && r.category.trim() ? r.category.trim() : "生活协助";

  let amount: number | null = null;
  if (r.amount !== null && r.amount !== undefined) {
    if (typeof r.amount !== "number" || !Number.isFinite(r.amount)) return null;
    amount = r.amount;
  }

  let valuation: Record<string, unknown> | null = null;

  if (recordType === "barley") {
    valuation = parseValuation(r.valuation, ctx);
    if (!valuation) {
      valuation = supplementLowValuation(
        { title, description, providerId, amount: amount ?? undefined },
        ctx
      );
    }
    if (amount === null && valuation) {
      amount = (valuation as { suggestedAmount: number }).suggestedAmount;
    }
    if (amount === null) amount = (valuation as { suggestedAmount: number }).suggestedAmount;
  } else {
    valuation = null;
    if (recordType === "cny" && amount === null) return null;
  }

  let settlementMode: "settle" | "gift" | undefined;
  if (recordType === "cny") {
    if (r.settlementMode === "gift" || category === "礼物") {
      settlementMode = "gift";
    } else {
      settlementMode = "settle";
    }
  }

  return {
    recordType,
    providerId,
    receiverScope,
    title: title.slice(0, 12),
    description,
    amount,
    category,
    date,
    valuation,
    settlementMode,
    needsManualReview: false,
  };
}

/** Returns normalized records or null if validation fails (caller should fallback). */
export function validateAndNormalizeRecords(
  records: unknown,
  ctx: ParseContextInput
): Record<string, unknown>[] | null {
  if (!Array.isArray(records) || records.length === 0) return null;

  const out: Record<string, unknown>[] = [];
  for (const item of records) {
    const norm = normalizeOne(item, ctx);
    if (!norm) return null;
    out.push(norm);
  }

  return out.length > 0 ? out : null;
}
