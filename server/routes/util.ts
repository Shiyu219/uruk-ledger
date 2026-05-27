import type { Request, Response } from "express";
import { wrapExpressRequest } from "../bridge/pages.js";
import { wrapEnv } from "../runtime.js";
import type { CloudEnv } from "../lib/cloud/types.js";
import type { AuthUser } from "../lib/cloud/auth.js";
import { requireUser } from "../lib/cloud/auth.js";
import { forwardResponse } from "../http.js";

export async function withUser(
  req: Request,
  res: Response,
  fn: (user: AuthUser, env: CloudEnv) => Promise<void>
): Promise<void> {
  const env = wrapEnv();
  const user = await requireUser(env, wrapExpressRequest(req));
  if (user instanceof Response) {
    await forwardResponse(res, user);
    return;
  }
  await fn(user, env);
}

export function envWrap(): CloudEnv {
  return wrapEnv();
}
