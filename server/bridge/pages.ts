import type { Request as ExpressRequest, Response as ExpressResponse } from "express";
import type { CloudEnv } from "../lib/cloud/types.js";
import { wrapEnv } from "../runtime.js";

export type PagesContext = {
  request: Request;
  env: CloudEnv;
  params: Record<string, string>;
};

export type PagesHandler = (ctx: PagesContext) => Promise<Response> | Response;

export async function forwardWebResponse(res: ExpressResponse, web: Response): Promise<void> {
  if (web.status >= 300 && web.status < 400) {
    const loc = web.headers.get("Location") ?? web.headers.get("location");
    if (loc) {
      res.redirect(web.status, loc);
      return;
    }
  }
  const body = await web.text();
  res.status(web.status);
  web.headers.forEach((v, k) => {
    const key = k.toLowerCase();
    if (key === "transfer-encoding") return;
    res.setHeader(k, v);
  });
  res.send(body);
}

/** 兼容 handlers 里使用的 Web Request API（json/text/url） */
export function wrapExpressRequest(req: ExpressRequest): Request {
  const url = `${req.protocol}://${req.get("host")}${req.originalUrl}`;
  const raw = (req as ExpressRequest & { rawBody?: string | Buffer }).rawBody;
  return {
    headers: req.headers as unknown as Headers,
    url,
    async json() {
      return req.body;
    },
    async text() {
      if (typeof raw === "string") return raw;
      if (Buffer.isBuffer(raw)) return raw.toString("utf8");
      if (typeof req.body === "string") return req.body;
      return "";
    },
  } as unknown as Request;
}

export function bindPages(handler: PagesHandler) {
  return async (req: ExpressRequest, res: ExpressResponse): Promise<void> => {
    try {
      const result = await handler({
        request: wrapExpressRequest(req),
        env: wrapEnv(),
        params: req.params as Record<string, string>,
      });
      await forwardWebResponse(res, result);
    } catch (e) {
      console.error("[api]", e);
      res.status(500).json({ error: "服务器错误" });
    }
  };
}

const PAGES_METHOD_KEY: Record<
  "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  string
> = {
  GET: "onRequestGet",
  POST: "onRequestPost",
  PUT: "onRequestPut",
  PATCH: "onRequestPatch",
  DELETE: "onRequestDelete",
};

export function bindPagesMethod(
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  handlers: Record<string, PagesHandler | undefined>
) {
  const h = handlers[PAGES_METHOD_KEY[method]];
  if (!h) {
    return (_req: ExpressRequest, res: ExpressResponse) => {
      res.status(405).json({ error: "Method Not Allowed" });
    };
  }
  return bindPages(h);
}
