import type { PagesFunction } from "@cloudflare/workers-types";
import type { CloudEnv } from "../../lib/cloud/types";
import { gateAiRequest } from "../../lib/cloud/aiGate";
import { chatCompletion } from "../../lib/tokendance";
import {
  extractAndParseJson,
  validateDailyReportPayload,
  truncateDailyReportSections,
  type DailyReportPayload,
} from "../../lib/json";
import { mockDailyReport } from "../../lib/mocks";
import { jsonResponse, errorResponse, readJsonBody } from "../../lib/http";

interface DailyRequestBody {
  date?: string;
  group?: { equivalentName?: string; name?: string };
  records?: unknown[];
  balances?: unknown;
}

const DAILY_SYSTEM_PROMPT = `你是“乌鲁克的账本”的日报撰写助手。根据提供的日期、关系组、账本记录与余额摘要，生成一份中文关系日报。

要求：
- 风格温暖、有仪式感，但不要鸡汤
- 不要出现“关系结算平衡”这类冷冰冰的结算措辞
- 一般等价物名称使用用户提供的 equivalentName
- sections.barleyFlow / sections.cnyFlow / sections.pricelessMoments 每条不超过 60 个中文字符，1-2 句，不要长段落
- 统计卡片文案要短：森林币示例「宝萝累计付出 39 森林币，马贵仁回应 11 森林币。净额：马贵仁欠宝萝 28 森林币。」
- 人民币示例「马贵仁记录人民币支出 1128 元，其中包含晚餐与手镯。」
- 礼物类人民币（category 礼物）同样计入人民币流动与总额，不要写「不计入收支」「不进入结算」
- 长故事放在 warmMoment 或 summary，不要放在 sections 流动字段里
- 只输出 JSON，不要 markdown，不要解释

JSON 格式必须是：
{
  "title": string,
  "summary": string,
  "warmMoment": string,
  "motto": string,
  "sections": {
    "barleyFlow": string,
    "cnyFlow": string,
    "pricelessMoments": string
  }
}`;

export const onRequestPost: PagesFunction<CloudEnv> = async ({ request, env }) => {
  const body = await readJsonBody<DailyRequestBody>(request);
  if (!body) {
    return errorResponse("Invalid JSON body");
  }

  const equivalentName = body.group?.equivalentName || "森林币";
  const date = body.date || new Date().toISOString().split("T")[0];

  let apiKey = env.TOKEN_DANCE_API_KEY;
  if (env.DB) {
    const gate = await gateAiRequest(env, request, "daily_report", null);
    if (gate instanceof Response) {
      const err = (await gate.json().catch(() => ({}))) as { error?: string; code?: string };
      if (err.code === "NO_QUOTA" || err.code === "NO_KEY") {
        return jsonResponse({
          ...mockDailyReport(equivalentName),
          billingError: err.error,
        });
      }
      return gate;
    }
    apiKey = gate.apiKey;
  }
  if (!apiKey) {
    return jsonResponse(mockDailyReport(equivalentName));
  }

  const userPrompt = `日期：${date}
关系组：${body.group?.name || "乌鲁克"}
一般等价物：${equivalentName}

记录列表（JSON）：
${JSON.stringify(body.records ?? [], null, 0)}

余额摘要（JSON）：
${JSON.stringify(body.balances ?? {}, null, 0)}`;

  const raw = await chatCompletion(apiKey, DAILY_SYSTEM_PROMPT, userPrompt);
  if (!raw) {
    return jsonResponse(mockDailyReport(equivalentName));
  }

  const parsed = extractAndParseJson<DailyReportPayload>(raw);
  if (!parsed || !validateDailyReportPayload(parsed)) {
    return jsonResponse(mockDailyReport(equivalentName));
  }

  return jsonResponse(truncateDailyReportSections(parsed));
};
