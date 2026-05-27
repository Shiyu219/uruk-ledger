import { Router } from "express";
import { bindPagesMethod } from "../bridge/pages.js";

import * as authMe from "../handlers/auth/me.js";
import * as authDemo from "../handlers/auth/demo.js";
import * as authLogout from "../handlers/auth/logout.js";
import * as authWechatStart from "../handlers/auth/wechat/start.js";
import * as authWechatCallback from "../handlers/auth/wechat/callback.js";

import * as ledgers from "../handlers/ledgers.js";
import * as ledgerId from "../handlers/ledgers/[ledgerId].js";
import * as ledgerSync from "../handlers/ledgers/[ledgerId]/sync.js";
import * as wechatDrafts from "../handlers/ledgers/[ledgerId]/wechat-drafts/[draftId].js";

import * as parse from "../handlers/ledger/parse.js";
import * as estimate from "../handlers/ledger/estimate.js";
import * as daily from "../handlers/report/daily.js";

import * as inviteCreate from "../handlers/invites/create.js";
import * as inviteJoin from "../handlers/invites/join.js";

import * as billingStatus from "../handlers/billing/status.js";
import * as billingPlans from "../handlers/billing/plans.js";
import * as billingApiKey from "../handlers/billing/api-key.js";
import * as billingSubscribe from "../handlers/billing/subscribe.js";
import * as billingCreateOrder from "../handlers/billing/wechat/create-order.js";
import * as billingNotify from "../handlers/billing/wechat/notify.js";
import * as billingOrder from "../handlers/billing/orders/[orderId].js";

import * as redeem from "../handlers/redemption/redeem.js";
import * as userSettings from "../handlers/user/settings.js";
import * as wechatMessage from "../handlers/wechat/message.js";

import * as adminHealth from "../handlers/admin/health.js";
import * as adminStats from "../handlers/admin/stats.js";
import * as adminUsers from "../handlers/admin/users.js";
import * as adminCodes from "../handlers/admin/codes.js";
import * as adminWx from "../handlers/admin/wechat-messages.js";

import * as avatar from "../handlers/avatar/generate.js";

const router = Router();

router.get("/api/auth/me", bindPagesMethod("GET", authMe));
router.post("/api/auth/demo", bindPagesMethod("POST", authDemo));
router.post("/api/auth/logout", bindPagesMethod("POST", authLogout));
router.get("/api/auth/wechat/start", bindPagesMethod("GET", authWechatStart));
router.get("/api/auth/wechat/callback", bindPagesMethod("GET", authWechatCallback));

router.get("/api/ledgers", bindPagesMethod("GET", ledgers));
router.post("/api/ledgers", bindPagesMethod("POST", ledgers));
router.get("/api/ledgers/:ledgerId", bindPagesMethod("GET", ledgerId));
router.patch("/api/ledgers/:ledgerId", bindPagesMethod("PATCH", ledgerId));
router.delete("/api/ledgers/:ledgerId", bindPagesMethod("DELETE", ledgerId));
router.put("/api/ledgers/:ledgerId/sync", bindPagesMethod("PUT", ledgerSync));
router.delete(
  "/api/ledgers/:ledgerId/wechat-drafts/:draftId",
  bindPagesMethod("DELETE", wechatDrafts)
);
router.post(
  "/api/ledgers/:ledgerId/wechat-drafts/:draftId",
  bindPagesMethod("POST", wechatDrafts)
);

router.post("/api/ledger/parse", bindPagesMethod("POST", parse));
router.post("/api/ledger/estimate", bindPagesMethod("POST", estimate));
router.post("/api/report/daily", bindPagesMethod("POST", daily));

router.post("/api/invites/create", bindPagesMethod("POST", inviteCreate));
router.post("/api/invites/join", bindPagesMethod("POST", inviteJoin));

router.get("/api/billing/status", bindPagesMethod("GET", billingStatus));
router.get("/api/billing/plans", bindPagesMethod("GET", billingPlans));
router.get("/api/billing/api-key", bindPagesMethod("GET", billingApiKey));
router.put("/api/billing/api-key", bindPagesMethod("PUT", billingApiKey));
router.delete("/api/billing/api-key", bindPagesMethod("DELETE", billingApiKey));
router.post("/api/billing/subscribe", bindPagesMethod("POST", billingSubscribe));
router.post("/api/billing/wechat/create-order", bindPagesMethod("POST", billingCreateOrder));
router.post("/api/billing/wechat/notify", bindPagesMethod("POST", billingNotify));
router.get("/api/billing/orders/:orderId", bindPagesMethod("GET", billingOrder));

router.post("/api/redemption/redeem", bindPagesMethod("POST", redeem));
router.get("/api/user/settings", bindPagesMethod("GET", userSettings));
router.patch("/api/user/settings", bindPagesMethod("PATCH", userSettings));

router.get("/api/wechat/message", bindPagesMethod("GET", wechatMessage));
router.post("/api/wechat/message", bindPagesMethod("POST", wechatMessage));

router.get("/api/admin/health", bindPagesMethod("GET", adminHealth));
router.get("/api/admin/stats", bindPagesMethod("GET", adminStats));
router.get("/api/admin/users", bindPagesMethod("GET", adminUsers));
router.patch("/api/admin/users", bindPagesMethod("PATCH", adminUsers));
router.get("/api/admin/codes", bindPagesMethod("GET", adminCodes));
router.post("/api/admin/codes", bindPagesMethod("POST", adminCodes));
router.get("/api/admin/wechat-messages", bindPagesMethod("GET", adminWx));

router.post("/api/avatar/generate", bindPagesMethod("POST", avatar));

router.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "uruk-ledger" });
});

export default router;
