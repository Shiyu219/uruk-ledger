import type { PagesFunction } from "@cloudflare/workers-types";
import { chatCompletion } from "../../lib/tokendance";
import { extractAndParseJson } from "../../lib/json";
import {
  buildParseSystemPrompt,
  buildParseUserPrompt,
  validateAndNormalizeRecords,
  type ParseContextInput,
} from "../../lib/parseLedger";
import { buildManualReviewFallback } from "../../lib/parseFallback";
import { jsonResponse, errorResponse, readJsonBody } from "../../lib/http";

interface ParseRequestBody {
  text?: string;
  context?: {
    currentUserId?: string;
    currentUserName?: string;
    otherMemberId?: string;
    otherMemberName?: string;
    date?: string;
    group?: { equivalentName?: string };
    members?: { id: string; name: string }[];
    approvedRecords?: unknown[];
    serviceRates?: { ownerId: string; title: string; amount: number; category?: string }[];
  };
}

function resolveContext(body: ParseRequestBody): ParseContextInput {
  const currentUserId = body.context?.currentUserId || "baoluo";
  return {
    currentUserId,
    currentUserName:
      body.context?.currentUserName ||
      (currentUserId === "baoluo" ? "宝萝" : "马贵仁"),
    otherMemberId:
      body.context?.otherMemberId ||
      (currentUserId === "baoluo" ? "maguiren" : "baoluo"),
    otherMemberName:
      body.context?.otherMemberName ||
      (currentUserId === "baoluo" ? "马贵仁" : "宝萝"),
    equivalentName: body.context?.group?.equivalentName || "森林币",
    date: body.context?.date || new Date().toISOString().split("T")[0],
    serviceRates: body.context?.serviceRates,
    approvedRecords: body.context?.approvedRecords,
  };
}

export const onRequestPost: PagesFunction<{ TOKEN_DANCE_API_KEY?: string }> = async ({
  request,
  env,
}) => {
  const body = await readJsonBody<ParseRequestBody>(request);
  if (!body || typeof body.text !== "string" || !body.text.trim()) {
    return errorResponse("Missing text in request body");
  }

  const ctx = resolveContext(body);
  const userText = body.text.trim();

  console.log("parse input text:", userText);

  const apiKey = env.TOKEN_DANCE_API_KEY;
  if (!apiKey) {
    console.warn("parse: no TOKEN_DANCE_API_KEY, manual review fallback");
    return jsonResponse(buildManualReviewFallback(userText, ctx));
  }

  const systemPrompt = buildParseSystemPrompt(ctx);
  const userPrompt = buildParseUserPrompt(userText, ctx);

  const raw = await chatCompletion(apiKey, systemPrompt, userPrompt, {
    temperature: 0.1,
    max_tokens: 3000,
    response_format: { type: "json_object" },
    timeoutMs: 60_000,
  });

  if (!raw) {
    console.warn("parse: TokenDance request failed, manual review fallback");
    return jsonResponse(buildManualReviewFallback(userText, ctx));
  }

  const parsed = extractAndParseJson<{ records?: unknown[] }>(raw);
  if (!parsed) {
    console.warn("parse: invalid JSON from model, manual review fallback");
    return jsonResponse(buildManualReviewFallback(userText, ctx));
  }

  const normalized = validateAndNormalizeRecords(parsed.records, ctx);
  if (!normalized) {
    console.warn("parse: schema validation failed, manual review fallback");
    return jsonResponse(buildManualReviewFallback(userText, ctx));
  }

  return jsonResponse({ records: normalized, aiUnavailable: false });
};
