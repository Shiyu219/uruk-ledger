# 微信服务号与支付接入指南

## 服务号菜单

1. 登录 [微信公众平台](https://mp.weixin.qq.com/)
2. 自定义菜单 → 添加菜单项
3. 类型：**跳转网页**
4. URL：`https://你的域名/`（与 `APP_PUBLIC_URL` 一致）

用户点击菜单即在微信内置浏览器打开 H5。

## 服务器配置（聊天记账）

在公众号后台：**设置与开发 → 基本配置 → 服务器配置**

| 项 | 填写 |
|----|------|
| URL | `https://你的域名/api/wechat/message` |
| Token | 与后端环境变量 `WECHAT_TOKEN` 完全一致（自行随机字符串） |
| EncodingAESKey | 可随机生成；**明文模式**下可不参与解密 |
| 消息加解密方式 | 先选 **明文模式** |
| 启用 | 保存并启用 |

环境变量：

```
WECHAT_TOKEN=你设置的Token
WECHAT_MESSAGE_MODE=plain
WECHAT_ENCODING_AES_KEY=   # 明文模式可留空
APP_PUBLIC_URL=https://你的域名
```

用户向服务号发送文字后：

1. 微信 POST 到 `/api/wechat/message`
2. 后端用 `FromUserName`（openid）匹配 `users.wechat_openid`（须先网页授权登录）
3. 按默认账本 AI 拆分 → 写入 `wechat_drafts`（待提交草稿，非正式记录）
4. 被动回复文本 + 账本链接

**异步说明**：当前版本在 4 秒内同步调用 AI；超时则保留原文草稿。代码已预留队列结构（`WECHAT_MESSAGE_MODE`、日志表），后续可接 Cloudflare Queues 或腾讯云 CMQ。

## 网页授权域名

路径：**设置与开发 → 公众号设置 → 功能设置 → 网页授权域名**

填写：`你的域名.com`（不带 `https://`、不带路径）

授权回调由后端处理：

- 发起：`GET https://你的域名/api/auth/wechat/start`
- 回调：`GET https://你的域名/api/auth/wechat/callback`

`redirect_uri` 自动为 `{APP_PUBLIC_URL}/api/auth/wechat/callback`。

## JS 接口安全域名

路径：**设置与开发 → 公众号设置 → 功能设置 → JS接口安全域名**

填写与站点相同域名，用于微信内 JSAPI（支付、分享等）。

## OAuth 流程

```mermaid
sequenceDiagram
  participant U as 用户微信内浏览器
  participant F as 前端
  participant S as Pages Functions
  participant WX as 微信服务器

  U->>F: 打开站点
  U->>S: GET /api/auth/wechat/start
  S->>U: 302 微信授权页
  U->>WX: 用户确认授权
  WX->>S: GET /callback?code=...
  S->>WX: code 换 access_token + userinfo
  S->>S: upsert user + session
  S->>F: 302 /?auth_token=...
  F->>F: 存 token，进入账本
```

未配置 `WECHAT_APP_ID` / `WECHAT_APP_SECRET` 时：

- `/api/auth/wechat/start` 返回 **503**「微信登录尚未配置」
- 仍可使用 **演示登录**

## 微信支付 V3 JSAPI 流程（已实现）

1. 用户须 **微信授权登录**（需 `wechat_openid`）
2. 前端在微信内调用 `POST /api/billing/wechat/create-order`，body：`{ "planId": "monthly_standard" }`
3. 后端从 `subscription_plans` 读取价格（**分**），调用  
   `POST https://api.mch.weixin.qq.com/v3/pay/transactions/jsapi`
4. `out_trade_no` = 本地 `payment_orders.id`，`notify_url` 见下文
5. 保存 `prepay_id`，用商户私钥生成 `paySign`，返回 JSAPI 调起参数
6. 前端 `WeixinJSBridge.invoke('getBrandWCPayRequest', ...)` 后 **轮询** `GET /api/billing/orders/:id`
7. 微信 `POST` 回调 → **平台证书验签** → **APIv3 密钥解密 resource** → 开通会员

未配置商户参数时，`create-order` 返回 **503**「微信支付尚未配置」。无 openid 返回 **400**「请先使用微信授权登录」。

### WECHAT_PRIVATE_KEY 如何填入环境变量

从微信商户平台下载 **API 证书**，使用 `apiclient_key.pem`（PKCS#8，`BEGIN PRIVATE KEY`）。

**Cloudflare Pages Secret** 支持两种方式：

1. **多行 PEM 原文**（推荐在 Dashboard 粘贴完整证书）
2. **单行**：把换行换成 `\n`，代码会自动 `replace(/\\n/g, '\n')`

同时配置：

| 变量 | 来源 |
|------|------|
| `WECHAT_MCH_ID` | 商户号 |
| `WECHAT_MERCHANT_SERIAL_NO` | 商户 API 证书序列号 |
| `WECHAT_API_V3_KEY` | 商户平台 → API 安全 → 设置 APIv3 密钥（**32 位**） |
| `WECHAT_APP_ID` | 与公众号 AppID 一致（支付绑定） |

### 微信内测试 JSAPI 支付步骤

1. 配置全部支付环境变量，部署到 **https 备案域名**
2. 管理员访问 `/admin/health`，确认「商户私钥 RSA 签名」「支付回调 URL」为绿色
3. 在微信内打开站点 → **微信授权登录**（非演示账号）
4. 进入 `/membership` → 购买月会员 → 完成支付
5. 若会员未即时更新，等待 1–2 分钟（回调）或查看 D1 `payment_orders.status`

### 常见错误

| 现象 | 原因 | 处理 |
|------|------|------|
| 请先使用微信授权登录 | 演示账号无 openid | 用 `/api/auth/wechat/start` 登录 |
| 微信支付尚未配置 | 缺商户环境变量 | 填齐 MCH / APIv3 / 私钥 / 序列号 |
| 签名错误 / 401 | 私钥格式或序列号不匹配 | 检查 PKCS#8 PEM 与证书序列号 |
| 回调验签失败 | 平台证书拉取失败或 APIv3 错 | 核对 APIv3 密钥；看 Functions 日志 |
| notify_url 不一致 | `APP_PUBLIC_URL` 与商户平台回调域名不同 | 统一 https 域名 |
| 非微信浏览器无法支付 | JSAPI 仅微信内 | 提示用户从服务号菜单进入 |
| 还没有绑定账本 | 未网页授权登录 | 菜单进 H5 → 微信授权登录 |
| 多个账本未设默认 | 无 `default_ledger_id` | 设置页 → 设为微信默认账本 |
| 这条已经记录过啦 | 同一 `MsgId` 重试 | 正常幂等，无需处理 |

## 支付回调地址

在微信支付商户平台配置：

| 项 | 值 |
|----|-----|
| 支付回调 URL | `https://你的域名/api/billing/wechat/notify` |
| 环境变量 | `WECHAT_PAY_NOTIFY_URL`（与上一致） |

## 环境变量清单（仅后端）

| 变量 | 说明 |
|------|------|
| `WECHAT_APP_ID` | 服务号 AppID |
| `WECHAT_APP_SECRET` | 服务号 AppSecret |
| `WECHAT_TOKEN` | 服务器配置 Token（消息校验，可选） |
| `WECHAT_ENCODING_AES_KEY` | 消息加解密（可选） |
| `WECHAT_MCH_ID` | 商户号 |
| `WECHAT_API_V3_KEY` | APIv3 密钥 |
| `WECHAT_MERCHANT_SERIAL_NO` | 商户证书序列号 |
| `WECHAT_PRIVATE_KEY` | 商户 API 私钥 PEM |
| `WECHAT_PAY_NOTIFY_URL` | 支付通知 URL |
| `APP_PUBLIC_URL` | 站点根 URL |

**切勿**写入前端或提交到 Git。

## Cloudflare 填写方式

Dashboard → Workers & Pages → 项目 → Settings → Environment variables：

- Production：上述 Secret 类型变量
- `APP_PUBLIC_URL` = `https://你的已备案域名`

本地：`cp .dev.vars.example .dev.vars` 后填写。

## 上线检查

管理员登录后访问 **`/admin/health`**（接口 `GET /api/admin/health`）：

- 不返回任何 secret 原文，仅 `configured` / 状态 / 建议
- 可复制 **支付回调 URL** 到微信支付后台

## 兑换码（内测收费）

- 用户：设置页或 `/membership` → 兑换码
- 管理员：`/admin` + `ADMIN_USER_IDS` → 生成兑换码
- 防刷：每用户每码仅可兑一次（`redemption_logs` 唯一索引）
