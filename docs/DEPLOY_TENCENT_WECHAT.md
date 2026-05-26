# 部署：Cloudflare 与腾讯云迁移

## 当前推荐（已跑通）

**Cloudflare Pages + D1 + Pages Functions**

- 静态：`npm run build` → `dist/`
- API：`functions/api/*`
- 数据库：D1，迁移 `npm run db:migrate:local` / 生产 `wrangler d1 migrations apply uruk-ledger-db --remote`

### Cloudflare 环境变量

在 Pages 项目 **Settings → Environment variables** 配置（见根目录 `.env.example`）：

| 类型 | 变量 |
|------|------|
| Secret | `TOKEN_DANCE_API_KEY`, `ENCRYPTION_KEY`, `SESSION_SECRET`, `WECHAT_*` |
| Plain | `APP_PUBLIC_URL`, `ADMIN_USER_IDS`, `FREE_*`, `MONTHLY_*` |

`APP_PUBLIC_URL` 必须为 **https 已备案域名**，与微信后台授权域名一致。

### 本地联调

```bash
cp .dev.vars.example .dev.vars
npm run db:migrate:local
npm run pages:dev
```

访问 `http://localhost:8788`，演示登录可用；微信授权需公网域名与真实 AppID。

上线前请用 **`/admin/health`** 检查 D1、OAuth、支付 RSA、回调 URL。

### 微信支付 V3 变量（Cloudflare Secrets）

```
WECHAT_MCH_ID=16xxxxxxxx
WECHAT_API_V3_KEY=32位APIv3密钥
WECHAT_MERCHANT_SERIAL_NO=证书序列号十六进制
WECHAT_PRIVATE_KEY=-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----
WECHAT_PAY_NOTIFY_URL=https://你的域名/api/billing/wechat/notify
```

未设置 `WECHAT_PAY_NOTIFY_URL` 时自动使用 `{APP_PUBLIC_URL}/api/billing/wechat/notify`。

---

## 腾讯云服务器部署（迁移路线）

代码已抽象：

- `functions/lib/db/adapter.ts` — 可换 MySQL 驱动
- `functions/lib/oauth/*` — 微信 OAuth
- `functions/lib/payment/*` — 微信支付

迁移步骤概要：

1. **购买**：轻量应用服务器 2C4G+（上海/广州）、已备案域名
2. **解析**：域名 A 记录 → 服务器公网 IP
3. **HTTPS**：Let’s Encrypt（certbot）或腾讯云 SSL 证书
4. **Nginx** 反向代理示例：

```nginx
server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate     /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;

    root /var/www/uruk/dist;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

5. **Node API**：将 `functions/api` 迁为 Express/Hono 路由，复用 `lib/db`、`lib/oauth`、`lib/payment`
6. **数据库**：D1 SQL 导出后导入 **腾讯云 MySQL/TDSQL**（表结构见 `schema.sql`）
7. **进程**：`pm2 start server.js` 或 Docker

### 腾讯云环境变量

与 Cloudflare 相同键名，在服务器 `/etc/uruk.env` 或 SCF 控制台配置，**不要**打进前端构建。

| 场景 | 建议 |
|------|------|
| 仅静态+API 同机 | Nginx + Node 3000 |
| 弹性流量 | 云函数 SCF + API 网关 + COS 静态 |
| 微信低延迟 | 大陆节点 + 备案域名 |

---

## ICP 备案

- 域名在腾讯云购买后，在备案控制台提交 **网站备案**
- 备案通过前，微信 **网页授权域名**、**支付回调** 可能无法正式生效
- 开发期可用 Cloudflare 临时域名 + 演示登录；生产务必使用备案域名

---

## Cloudflare → 腾讯云 对照

| Cloudflare | 腾讯云 |
|------------|--------|
| Pages `dist/` | COS + CDN 或 Nginx `root` |
| Pages Functions | Node 服务 / SCF |
| D1 | MySQL |
| Secrets | 环境变量 / 密钥管理 |

业务逻辑保持在 `functions/lib/`，迁移时主要替换 **HTTP 入口** 与 **DatabaseAdapter** 实现。
