import express from "express";
import apiRouter from "./routes/index.js";

export function createApp(): express.Application {
  const app = express();

  app.use(
    express.text({
      type: ["text/xml", "application/xml", "text/plain", "application/json"],
      limit: "2mb",
      verify: (req, _res, buf) => {
        if (
          req.url?.includes("/api/wechat/message") ||
          req.url?.includes("/api/billing/wechat/notify")
        ) {
          (req as express.Request & { rawBody?: string }).rawBody = buf.toString("utf8");
        }
      },
    })
  );
  app.use(
    express.json({
      limit: "2mb",
      verify: (req, _res, buf) => {
        if (req.url?.includes("/api/billing/wechat/notify")) {
          (req as express.Request & { rawBody?: Buffer }).rawBody = buf;
        }
      },
    })
  );

  app.use(apiRouter);

  return app;
}
