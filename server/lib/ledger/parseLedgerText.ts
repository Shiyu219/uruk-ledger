import type { CloudEnv } from "../cloud/types";
import { gateAiForUser } from "../cloud/aiGate";
import { chatCompletion } from "../tokendance";
import { extractAndParseJson } from "../json";
import {
  buildParseSystemPrompt,
  buildParseUserPrompt,
  validateAndNormalizeRecords,
  type ParseContextInput,
} from "../parseLedger";
import { buildManualReviewFallback } from "../parseFallback";

export interface ParseLedgerTextResult {
  records: Record<string, unknown>[];
  aiUnavailable: boolean;
  billingError?: string;
}

function mapToFrontendDrafts(records: Record<string, unknown>[]): Record<string, unknown>[] {
  return records.map((r) => {
    const rt = r.recordType === "barley" ? "forest" : r.recordType;
    return { ...r, recordType: rt };
  });
}

/**
 * 内部 AI 拆分（微信消息、后台任务），支持超时。
 */
export async function parseLedgerText(
  env: CloudEnv,
  input: {
    userId: string;
    text: string;
    ctx: ParseContextInput;
    ledgerId: string;
    timeoutMs?: number;
  }
): Promise<ParseLedgerTextResult> {
  const userText = input.text.trim();
  const timeoutMs = input.timeoutMs ?? 4000;

  const runParse = async (): Promise<ParseLedgerTextResult> => {
    let apiKey = env.TOKEN_DANCE_API_KEY;
    if (env.DB) {
      const gate = await gateAiForUser(env, input.userId, "parse", input.ledgerId);
      if (!gate.ok) {
        if (gate.code === "NO_QUOTA" || gate.code === "NO_KEY") {
          const fallback = buildManualReviewFallback(userText, input.ctx);
          return {
            records: mapToFrontendDrafts(fallback.records as Record<string, unknown>[]),
            aiUnavailable: true,
            billingError: gate.reason,
          };
        }
        const fallback = buildManualReviewFallback(userText, input.ctx);
        return {
          records: mapToFrontendDrafts(fallback.records as Record<string, unknown>[]),
          aiUnavailable: true,
        };
      }
      apiKey = gate.apiKey;
    }

    if (!apiKey) {
      const fallback = buildManualReviewFallback(userText, input.ctx);
      return {
        records: mapToFrontendDrafts(fallback.records as Record<string, unknown>[]),
        aiUnavailable: true,
      };
    }

    const systemPrompt = buildParseSystemPrompt(input.ctx);
    const userPrompt = buildParseUserPrompt(userText, input.ctx);
    const raw = await chatCompletion(apiKey, systemPrompt, userPrompt, {
      temperature: 0.1,
      max_tokens: 3000,
      response_format: { type: "json_object" },
      timeoutMs: Math.min(timeoutMs, 55000),
    });

    if (!raw) {
      const fallback = buildManualReviewFallback(userText, input.ctx);
      return {
        records: mapToFrontendDrafts(fallback.records as Record<string, unknown>[]),
        aiUnavailable: true,
      };
    }

    const parsed = extractAndParseJson<{ records?: unknown[] }>(raw);
    if (!parsed) {
      const fallback = buildManualReviewFallback(userText, input.ctx);
      return {
        records: mapToFrontendDrafts(fallback.records as Record<string, unknown>[]),
        aiUnavailable: true,
      };
    }

    const normalized = validateAndNormalizeRecords(parsed.records, input.ctx);
    if (!normalized) {
      const fallback = buildManualReviewFallback(userText, input.ctx);
      return {
        records: mapToFrontendDrafts(fallback.records as Record<string, unknown>[]),
        aiUnavailable: true,
      };
    }

    return {
      records: mapToFrontendDrafts(normalized),
      aiUnavailable: false,
    };
  };

  const timeout = new Promise<ParseLedgerTextResult>((resolve) => {
    setTimeout(() => {
      const fallback = buildManualReviewFallback(userText, input.ctx);
      resolve({
        records: mapToFrontendDrafts(fallback.records as Record<string, unknown>[]),
        aiUnavailable: true,
      });
    }, timeoutMs);
  });

  return Promise.race([runParse(), timeout]);
}
