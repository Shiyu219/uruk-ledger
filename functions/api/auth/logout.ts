import type { PagesFunction } from "@cloudflare/workers-types";
import { json } from "../../lib/cloud/responses";
import { bearerFromRequest, revokeSession } from "../../lib/cloud/auth";
import type { CloudEnv } from "../../lib/cloud/types";

export const onRequestPost: PagesFunction<CloudEnv> = async ({ request, env }) => {
  const token = bearerFromRequest(request);
  if (token && env.DB) await revokeSession(env, token);
  return json({ ok: true });
};
