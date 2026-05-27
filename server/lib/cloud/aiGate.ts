import type { CloudEnv } from "./types";
import { bearerFromRequest, requireUser } from "./auth";
import { resolveAiApiKey, consumeAiQuota } from "./entitlements";
import { error } from "./responses";

/** 服务端任务（微信消息等）按 userId 校验并扣减 AI 额度 */
export async function gateAiForUser(
  env: CloudEnv,
  userId: string,
  action: string,
  ledgerId?: string | null
): Promise<
  | { ok: true; apiKey: string; usedOwnKey: boolean }
  | { ok: false; reason: string; code: "NO_QUOTA" | "NO_KEY" | "RATE_LIMIT" }
> {
  const gate = await resolveAiApiKey(env, userId);
  if (!gate.ok) return gate;
  await consumeAiQuota(env, userId, action, ledgerId ?? null, gate.usedOwnKey);
  return { ok: true, apiKey: gate.apiKey, usedOwnKey: gate.usedOwnKey };
}

export async function gateAiRequest(
  env: CloudEnv,
  request: Request,
  action: string,
  ledgerId?: string | null
): Promise<
  | { ok: true; userId: string; apiKey: string; usedOwnKey: boolean }
  | Response
> {
  const user = await requireUser(env, request);
  if (user instanceof Response) return user;

  const gate = await resolveAiApiKey(env, user.id);
  if (!gate.ok) {
    return error(gate.reason, 402, gate.code);
  }

  await consumeAiQuota(env, user.id, action, ledgerId ?? null, gate.usedOwnKey);

  return { ok: true, userId: user.id, apiKey: gate.apiKey, usedOwnKey: gate.usedOwnKey };
}
