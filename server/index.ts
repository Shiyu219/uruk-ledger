import { createApp } from "./app.js";
import { initDatabase } from "./db/index.js";
import { getEnv } from "./env.js";

initDatabase();

const env = getEnv();
const app = createApp();

app.listen(env.PORT, env.HOST, () => {
  console.log(`[uruk-ledger] API http://${env.HOST}:${env.PORT}`);
  console.log(`[uruk-ledger] public ${env.APP_PUBLIC_URL}`);
});
