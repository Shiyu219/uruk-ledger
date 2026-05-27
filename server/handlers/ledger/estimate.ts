import type { PagesFunction } from "@cloudflare/workers-types";
import type { CloudEnv } from "../../lib/cloud/types";
import { gateAiRequest } from "../../lib/cloud/aiGate";
import { chatCompletion } from "../../lib/tokendance";
import { extractAndParseJson, validateEstimatePayload } from "../../lib/json";
import { mockEstimate } from "../../lib/mocks";
import { jsonResponse, errorResponse, readJsonBody } from "../../lib/http";
import { buildValuation } from "../../lib/buildValuation";

interface EstimateDraft {
  recordType?: string;
  providerId?: string;
  receiverScope?: string;
  title?: string;
  description?: string;
  category?: string;
  date?: string;
}

interface HistoryRow {
  title?: string;
  description?: string;
  amount?: number;
  category?: string;
  providerId?: string;
  receiverScope?: string;
  date?: string;
}

interface EstimateRequestBody {
  draft?: EstimateDraft;
  context?: {
    group?: { equivalentName?: string; name?: string };
    members?: { id: string; name: string }[];
    approvedRecords?: HistoryRow[];
    recentRecords?: HistoryRow[];
    serviceRates?: { ownerId: string; title: string; amount: number }[];
  };
}

const ESTIMATE_SYSTEM_PROMPT = `你是“乌鲁克的账本”的 AI 估值助手。
帮助双方形成温和、公平、可讨论的森林币建议值（公平参考，不是裁判）。

参考优先级：
1. 用户明确写的数量意图
2. 个人服务报价 serviceRates
3. 历史已认同记录
4. 劳动时长、技能、情绪劳动等常识

必须遵守：
- 只输出 JSON，不要 markdown
- 不要用审判、裁决、判罚、谁占便宜等词
- 用“建议”“可参考”“可以和对方确认”
- receiverScope 为 both 时仍估总价值

输出 JSON：
{
  "suggestedAmount": number,
  "minAmount": number,
  "maxAmount": number,
  "confidence": "low" | "medium" | "high",
  "reasons": string[],
  "explanation": string,
  "sources": string[],
  "externalReferences": []
}`;

function summarizeHistory(rows: HistoryRow[] | undefined, max = 20): HistoryRow[] {
  if (!Array.isArray(rows)) return [];
  return rows.slice(0, max).map((r) => ({
    title: r.title,
    description: r.description?.slice(0, 120),
    amount: r.amount,
    category: r.category,
    providerId: r.providerId,
    receiverScope: r.receiverScope,
    date: r.date,
  }));
}

export const onRequestPost: PagesFunction<CloudEnv> = async ({ request, env }) => {
  const body = await readJsonBody<EstimateRequestBody>(request);
  const rt = body?.draft?.recordType;
  if (!body?.draft || (rt !== "barley" && rt !== "forest")) {
    return errorResponse("Invalid draft: forest record required");
  }
  if (!body.draft.title?.trim()) {
    return errorResponse("Draft title is required for estimation");
  }

  const equivalentName = body.context?.group?.equivalentName || "森林币";
  const members =
    body.context?.members?.map((m) => `${m.id}=${m.name}`).join(", ") ||
    "baoluo=宝萝, maguiren=马贵仁";
  const serviceRates = body.context?.serviceRates ?? [];

  const approved = summarizeHistory(body.context?.approvedRecords);
  const recent = summarizeHistory(body.context?.recentRecords);

  const mockFromDraft = () => {
    const v = buildValuation({
      title: body.draft!.title!,
      description: body.draft!.description || "",
      providerId: body.draft!.providerId || "baoluo",
      equivalentName,
      serviceRates,
    });
    return {
      ...v,
      generatedAt: new Date().toISOString(),
    };
  };

  let apiKey = env.TOKEN_DANCE_API_KEY;
  if (env.DB) {
    const gate = await gateAiRequest(env, request, "estimate", null);
    if (gate instanceof Response) {
      const err = (await gate.json().catch(() => ({}))) as { error?: string; code?: string };
      if (err.code === "NO_QUOTA" || err.code === "NO_KEY") {
        return jsonResponse({ ...mockFromDraft(), billingError: err.error });
      }
      return gate;
    }
    apiKey = gate.apiKey;
  }
  if (!apiKey) {
    return jsonResponse(mockFromDraft());
  }

  const userPrompt = `一般等价物：${equivalentName}
成员：${members}

个人服务报价：
${JSON.stringify(serviceRates, null, 2)}

当前待估值记录：
${JSON.stringify(body.draft, null, 2)}

最近已认同的同类记录摘要（最多20条）：
${JSON.stringify(approved, null, 2)}

近期相关记录摘要：
${JSON.stringify(recent, null, 2)}`;

  const raw = await chatCompletion(apiKey, ESTIMATE_SYSTEM_PROMPT, userPrompt);
  if (!raw) {
    return jsonResponse(mockEstimate(equivalentName, body.draft!.title));
  }

  const parsed = extractAndParseJson<Record<string, unknown>>(raw);
  if (!parsed || !validateEstimatePayload(parsed)) {
    return jsonResponse(mockEstimate(equivalentName, body.draft!.title));
  }

  const result = {
    ...parsed,
    sources: Array.isArray(parsed.sources) ? parsed.sources : ["参考双方历史与报价"],
    generatedAt: new Date().toISOString(),
    externalReferences: parsed.externalReferences ?? [],
  };

  return jsonResponse(result);
};
