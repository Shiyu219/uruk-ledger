import type { PagesFunction } from "@cloudflare/workers-types";
import { json, error } from "../../lib/cloud/responses";
import { requireUser } from "../../lib/cloud/auth";
import { getDatabase } from "../../lib/db/adapter";
import {
  getUserDefaultLedgerId,
  setUserDefaultLedgerId,
  listUserLedgerIds,
} from "../../lib/db/repos/wechat";
import { userCanAccessLedger } from "../../lib/cloud/permissions";
import type { CloudEnv } from "../../lib/cloud/types";

export const onRequestGet: PagesFunction<CloudEnv> = async ({ request, env }) => {
  if (!env.DB) return error("数据库未配置", 503);
  const user = await requireUser(env, request);
  if (user instanceof Response) return user;

  const db = getDatabase(env);
  const defaultLedgerId = await getUserDefaultLedgerId(db, user.id);
  const ledgerIds = await listUserLedgerIds(db, user.id);

  return json({
    defaultLedgerId,
    ledgerCount: ledgerIds.length,
    wechatMessageMode: env.WECHAT_MESSAGE_MODE ?? "plain",
  });
};

export const onRequestPatch: PagesFunction<CloudEnv> = async ({ request, env }) => {
  if (!env.DB) return error("数据库未配置", 503);
  const user = await requireUser(env, request);
  if (user instanceof Response) return user;

  const body = (await request.json().catch(() => ({}))) as {
    defaultLedgerId?: string | null;
  };

  const db = getDatabase(env);

  if (body.defaultLedgerId === null || body.defaultLedgerId === "") {
    await setUserDefaultLedgerId(db, user.id, null);
    return json({ defaultLedgerId: null });
  }

  const ledgerId = body.defaultLedgerId?.trim();
  if (!ledgerId) return error("缺少 defaultLedgerId");

  if (!(await userCanAccessLedger(env, user.id, ledgerId))) {
    return error("无权设置该账本", 403);
  }

  await setUserDefaultLedgerId(db, user.id, ledgerId);
  return json({ defaultLedgerId: ledgerId });
};
