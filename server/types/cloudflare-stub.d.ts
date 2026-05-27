/** 兼容自 Pages Functions 迁移的 handler 类型占位 */
declare module "@cloudflare/workers-types" {
  export type PagesFunction<Env = unknown> = (ctx: {
    request: Request;
    env: Env;
    params: Record<string, string>;
  }) => Promise<Response> | Response;
}
