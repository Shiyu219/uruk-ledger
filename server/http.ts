import type { Request as ExpressRequest, Response as ExpressResponse } from "express";

export function sendJson(res: ExpressResponse, data: unknown, status = 200): void {
  res.status(status).setHeader("Cache-Control", "no-store").json(data);
}

export function sendError(
  res: ExpressResponse,
  message: string,
  status = 400,
  code?: string
): void {
  res.status(status).json({ error: message, ...(code ? { code } : {}) });
}

export async function forwardResponse(
  res: ExpressResponse,
  web: globalThis.Response
): Promise<void> {
  const body = await web.text();
  res.status(web.status);
  web.headers.forEach((v: string, k: string) => {
    if (k.toLowerCase() !== "transfer-encoding") res.setHeader(k, v);
  });
  res.send(body);
}

export function getBearer(req: ExpressRequest): string | null {
  const auth = req.headers.authorization;
  if (auth?.startsWith("Bearer ")) return auth.slice(7).trim();
  const cookie = req.headers.cookie;
  if (!cookie) return null;
  const m = cookie.match(/(?:^|;\s*)uruk_session=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : null;
}
