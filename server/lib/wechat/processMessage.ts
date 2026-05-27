import type { CloudEnv } from "../cloud/types";
import { getDatabase } from "../db/adapter";
import { findUserByOpenId } from "../db/repos/users";
import {
  findMessageByMsgId,
  insertMessageLog,
  updateMessageLog,
  insertWechatDraft,
  getUserDefaultLedgerId,
  listUserLedgerIds,
} from "../db/repos/wechat";
import { loadLedgerPayload, touchLedger } from "../cloud/ledgerPayload";
import { getMemberIdForUser } from "../cloud/permissions";
import { parseLedgerText } from "../ledger/parseLedgerText";
import type { ParseContextInput } from "../parseLedger";
import type { IncomingWeChatMessage } from "./xml";
import { buildTextReply } from "./xml";

function bookUrl(env: CloudEnv, ledgerId: string): string {
  const base = (env.APP_PUBLIC_URL ?? "").replace(/\/$/, "");
  return `${base}/book/${ledgerId}?tab=record`;
}

async function resolveTargetLedger(
  env: CloudEnv,
  userId: string
): Promise<{ ledgerId: string } | { error: string }> {
  const db = getDatabase(env);
  const defaultId = await getUserDefaultLedgerId(db, userId);
  if (defaultId) {
    const member = await getMemberIdForUser(env, defaultId, userId);
    if (member) return { ledgerId: defaultId };
  }

  const ids = await listUserLedgerIds(db, userId);
  if (ids.length === 1) return { ledgerId: ids[0] };
  if (ids.length === 0) return { error: "你还没有账本，请先打开菜单创建账本。" };
  return {
    error:
      "你有多个账本，请先进入网页选择一个默认账本（设置 → 设为微信聊天默认账本），我才能帮你记进去。",
  };
}

function buildParseContext(
  payload: Awaited<ReturnType<typeof loadLedgerPayload>>,
  memberId: string
): ParseContextInput | null {
  if (!payload) return null;
  const members = payload.members;
  const current = members.find((m) => m.id === memberId);
  if (!current) return null;
  const other = members.find((m) => m.id !== memberId) ?? current;
  const isSingle = payload.book.type === "single";
  const approved = (payload.records as Record<string, unknown>[]).filter(
    (r) => r.status === "approved" && !r.deletedAt
  );

  return {
    currentUserId: memberId,
    currentUserName: current.name,
    otherMemberId: isSingle ? "self" : other.id,
    otherMemberName: other.name,
    equivalentName: payload.book.forestCoinName,
    date: new Date().toISOString().split("T")[0],
    serviceRates: payload.serviceRates as ParseContextInput["serviceRates"],
    approvedRecords: approved,
    allowedMemberIds: members.map((m) => m.id),
  };
}

export async function processWeChatTextMessage(
  env: CloudEnv,
  msg: IncomingWeChatMessage
): Promise<string> {
  const openid = msg.fromUserName;
  const officialId = msg.toUserName;
  const content = msg.content?.trim() ?? "";

  if (!content) {
    return buildTextReply(openid, officialId, "请发送文字描述，例如：今天做了什么。");
  }

  const db = getDatabase(env);

  const existing = await findMessageByMsgId(db, msg.msgId);
  if (existing?.status === "success") {
    return buildTextReply(openid, officialId, "这条已经记录过啦。");
  }
  if (existing?.status === "processing") {
    return buildTextReply(openid, officialId, "收到，正在整理。");
  }

  if (!existing) {
    await insertMessageLog(db, {
      msgId: msg.msgId,
      openid,
      content,
      status: "processing",
    });
  } else {
    await updateMessageLog(db, msg.msgId, { status: "processing" });
  }

  const userRow = await findUserByOpenId(db, openid);
  if (!userRow) {
    await updateMessageLog(db, msg.msgId, {
      status: "failed",
      error: "user_not_bound",
    });
    return buildTextReply(
      openid,
      officialId,
      "还没有绑定账本。请先点击菜单进入乌鲁克的账本完成微信登录。"
    );
  }

  const ledgerRes = await resolveTargetLedger(env, userRow.id);
  if ("error" in ledgerRes) {
    await updateMessageLog(db, msg.msgId, {
      status: "failed",
      userId: userRow.id,
      error: "no_default_ledger",
    });
    return buildTextReply(openid, officialId, ledgerRes.error);
  }

  const ledgerId = ledgerRes.ledgerId;
  const memberId = await getMemberIdForUser(env, ledgerId, userRow.id);
  if (!memberId) {
    await updateMessageLog(db, msg.msgId, {
      status: "failed",
      userId: userRow.id,
      ledgerId,
      error: "not_member",
    });
    return buildTextReply(openid, officialId, "你无权访问该账本。");
  }

  const payload = await loadLedgerPayload(env, ledgerId, memberId);
  const ctx = buildParseContext(payload, memberId);
  if (!ctx) {
    await updateMessageLog(db, msg.msgId, {
      status: "failed",
      userId: userRow.id,
      ledgerId,
      error: "load_ledger",
    });
    return buildTextReply(openid, officialId, "账本加载失败，请稍后再试。");
  }

  const parsed = await parseLedgerText(env, {
    userId: userRow.id,
    text: content,
    ctx,
    ledgerId,
    timeoutMs: 4000,
  });

  const kind = parsed.aiUnavailable && parsed.records.length <= 1 ? "raw_text" : "ai_parsed";
  const items = parsed.records.map((r, i) => ({
    ...r,
    tempId: `wechat-${msg.msgId}-${i}`,
    wechatSource: true,
  }));

  await insertWechatDraft(db, {
    ledgerId,
    userId: userRow.id,
    msgId: msg.msgId,
    sourceText: content,
    kind,
    items,
  });

  await touchLedger(env, ledgerId);

  await updateMessageLog(db, msg.msgId, {
    status: "success",
    userId: userRow.id,
    ledgerId,
  });

  const link = bookUrl(env, ledgerId);

  if (parsed.aiUnavailable && kind === "raw_text") {
    return buildTextReply(
      openid,
      officialId,
      `AI 暂时不可用，已保留原文。稍后进入账本确认：${link}`
    );
  }

  const n = items.length;
  return buildTextReply(
    openid,
    officialId,
    `收到啦，已为你整理出 ${n} 条账目草稿。点击进入账本确认：${link}`
  );
}
