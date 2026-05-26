import type { PagesFunction } from "@cloudflare/workers-types";
import { json, error } from "../../../../lib/cloud/responses";
import { requireUser } from "../../../../lib/cloud/auth";
import { userCanAccessLedger } from "../../../../lib/cloud/permissions";
import { getDatabase } from "../../../../lib/db/adapter";
import {
  deleteWechatDraft,
  markWechatDraftConsumed,
} from "../../../../lib/db/repos/wechat";
import type { CloudEnv } from "../../../../lib/cloud/types";

export const onRequestDelete: PagesFunction<CloudEnv> = async ({ request, env, params }) => {
  if (!env.DB) return error("数据库未配置", 503);
  const user = await requireUser(env, request);
  if (user instanceof Response) return user;

  const ledgerId = params.ledgerId as string;
  const draftId = params.draftId as string;
  if (!(await userCanAccessLedger(env, user.id, ledgerId))) return error("无权访问", 403);

  const db = getDatabase(env);
  await deleteWechatDraft(db, draftId);
  return json({ ok: true });
};

export const onRequestPost: PagesFunction<CloudEnv> = async ({ request, env, params }) => {
  if (!env.DB) return error("数据库未配置", 503);
  const user = await requireUser(env, request);
  if (user instanceof Response) return user;

  const ledgerId = params.ledgerId as string;
  const draftId = params.draftId as string;
  if (!(await userCanAccessLedger(env, user.id, ledgerId))) return error("无权访问", 403);

  const body = (await request.json().catch(() => ({}))) as { action?: string };
  if (body.action === "consume") {
    const db = getDatabase(env);
    await markWechatDraftConsumed(db, draftId);
    return json({ ok: true });
  }
  return error("未知 action");
};
