# 乌鲁克的账本 · 云端商业版架构

## 推荐部署方案

**首期：继续 Cloudflare Pages + D1（推荐）**

| 理由 | 说明 |
|------|------|
| 与现有代码一致 | 已有 Pages Functions、TokenDance AI 代理 |
| 全球 CDN | 静态资源与 API 同域，微信 H5 配置简单 |
| D1 SQLite | 关系型表结构清晰，可导出 SQL 迁移到腾讯云 TDSQL/MySQL |
| 成本 | 早期用户量下 Pages + D1 免费额度足够 |

**何时迁腾讯云**

- 必须接微信支付 JSAPI 且要求大陆机房低延迟
- 需要与公众号/小程序同 VPC
- D1 单库规模或合规要求超出 Cloudflare 范围

迁移路径：将 `functions/api/*` 迁为 Node.js（Express/Hono）+ 腾讯云 SCF 或轻量服务器，**SQL schema 基本不变**。

## 数据库

- **Cloudflare D1**（SQLite 语法）
- Schema：`schema.sql` / `migrations/0001_init.sql`
- 本地：`npx wrangler d1 migrations apply uruk-ledger-db --local`

## 环境变量清单

见项目根目录 `.env.example`。

| 变量 | 用途 |
|------|------|
| `TOKEN_DANCE_API_KEY` | 平台 AI（仅服务端） |
| `ENCRYPTION_KEY` | 用户自带 API Key AES-GCM 加密 |
| `ADMIN_USER_IDS` | 逗号分隔管理员 user id |
| `WECHAT_*` | 微信 OAuth / 支付（预留） |
| `APP_PUBLIC_URL` | 邀请链接域名 |
| `FREE_*` / `MONTHLY_*` | 权益配额 |

## 微信公众平台 / 腾讯云准备材料

1. **已备案域名**（腾讯云购买 + ICP）
2. **微信公众号（服务号）**：AppID、AppSecret；菜单配置 H5 链接 `https://域名/`
3. **网页授权域名**、**JS 安全域名**（微信开放平台 / 公众号后台）
4. **微信支付商户号**（后续）：商户号、APIv3 密钥、证书（仅后端）
5. **Cloudflare**：Pages 项目、D1 数据库、生产环境变量
6. **ENCRYPTION_KEY**：32 字节随机（hex 64 字符）

## API 路由（已实现）

- `POST /api/auth/demo` — 演示登录
- `GET /api/auth/me` — 当前用户与权益
- `GET/POST /api/ledgers` — 列表 / 创建
- `GET/PATCH/DELETE /api/ledgers/:id`
- `PUT /api/ledgers/:id/sync` — 记录同步
- `POST /api/invites/create` · `POST /api/invites/join`
- `GET /api/billing/status` · `PUT/DELETE /api/billing/api-key`
- `POST /api/redemption/redeem`
- `GET/POST /api/admin/stats` · `GET/POST /api/admin/codes`
- AI：`/api/ledger/parse` · `/api/ledger/estimate` · `/api/report/daily`（带权益校验）

## 微信与腾讯云

- 微信接入详解：[WECHAT_INTEGRATION.md](./WECHAT_INTEGRATION.md)
- 腾讯云部署与迁移：[DEPLOY_TENCENT_WECHAT.md](./DEPLOY_TENCENT_WECHAT.md)

## 本地开发

```bash
npm install
npx wrangler d1 migrations apply uruk-ledger-db --local
# .dev.vars 配置 TOKEN_DANCE_API_KEY、ENCRYPTION_KEY、ADMIN_USER_IDS
npm run pages:dev
```

前端 `VITE_DATA_MODE=cloud` 时用演示登录进入云端模式。
