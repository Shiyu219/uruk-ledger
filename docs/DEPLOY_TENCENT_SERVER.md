# 腾讯云轻量服务器部署（uruk-ledger.cn）

本项目已从 **Cloudflare Pages + D1** 迁移为：

| 组件 | 技术 |
|------|------|
| 前端 | Vite → `dist/` |
| 后端 | Node.js 20 + Express（`server/`） |
| 数据库 | **本机 SQLite** ` /var/lib/uruk-ledger/uruk-ledger.sqlite` |
| 进程 | PM2 |
| 反向代理 | Nginx |

Cloudflare 仅可作为 DNS/CDN（可选），**数据不再经过 D1**。

## 1. 服务器准备（Ubuntu 22/24）

```bash
sudo apt update && sudo apt install -y nginx certbot python3-certbot-nginx
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs build-essential
sudo npm install -g pm2
```

创建数据目录：

```bash
sudo mkdir -p /var/lib/uruk-ledger/{uploads,backups}
sudo chown -R $USER:$USER /var/lib/uruk-ledger
```

## 2. 部署代码

```bash
sudo mkdir -p /var/www/uruk-ledger
cd /var/www/uruk-ledger
# git clone 或 rsync 上传
npm ci
cp .env.example .env
# 编辑 .env，填写微信/AI/密钥等
npm run build
npm run db:migrate
```

## 3. PM2 启动 API

```bash
pm2 start deploy/ecosystem.config.cjs
pm2 save
pm2 startup
```

API 默认监听 `127.0.0.1:3001`。

## 4. Nginx

```bash
sudo cp deploy/nginx-uruk-ledger.cn.conf /etc/nginx/sites-available/uruk-ledger.cn
sudo ln -sf /etc/nginx/sites-available/uruk-ledger.cn /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

HTTPS：

```bash
sudo certbot --nginx -d uruk-ledger.cn -d www.uruk-ledger.cn
```

## 5. 微信公众号 / 支付配置

- 服务器 URL：`https://uruk-ledger.cn/api/wechat/message`
- 网页授权回调：`https://uruk-ledger.cn/api/auth/wechat/callback`
- 支付回调：`https://uruk-ledger.cn/api/billing/wechat/notify`

详见 [WECHAT_INTEGRATION.md](./WECHAT_INTEGRATION.md)。

## 6. 本地开发

```bash
cp .env.example .env
# DATABASE_PATH 可改为 ./data/uruk-ledger.sqlite
npm install
npm run db:migrate
npm run dev
```

- 前端：http://localhost:3000  
- API：http://127.0.0.1:3001（Vite 已代理 `/api`）

## 7. 备份 SQLite

```bash
sqlite3 /var/lib/uruk-ledger/uruk-ledger.sqlite ".backup '/var/lib/uruk-ledger/backups/uruk-$(date +%F).sqlite'"
```

建议 crontab 每日备份。

## 8. 迁 MySQL（后续）

- `server/lib/db/adapter.ts` 已抽象，可新增 MySQL 实现
- 导出 SQLite → 导入 MySQL 后切换 `DATABASE_URL`

## 9. 旧 Cloudflare 资源

`functions/`、`wrangler.toml` 保留作参考，**生产不再使用**。可删除 Cloudflare Pages 项目或仅保留 DNS 解析到腾讯云 IP。
