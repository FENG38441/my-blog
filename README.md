﻿﻿﻿# 创作者个人博客系统（Next.js 15 + Cloudflare Pages 全栈部署）

> 一个全功能的创作者个人博客：**视频 + 文章作品发布（B 站 / YouTube 双平台自动解析）、Gitee 第三方登录、访客留言、作品点赞 & 评论、一键分享、关注创作者、站内私信（用户公开主页一键发私信）、作品分析 & 粉丝分析看板、资源工具导航、RSS 订阅、三语切换（简体 / 繁體 / English）、暗色模式**，100% 跑在 Cloudflare Pages + D1 + R2（`@cloudflare/next-on-pages` 构建，Edge Runtime）。
>
> 移动端适配：**纯 CSS 响应式**（无 UA 检测 / 无自动跳转 / 无手机分站），手机与电脑访问**同一个 URL**，靠 Tailwind 断点自适应排版。
>
> 线上演示：

---

## 目录

1. [技术栈](#技术栈)
2. [功能模块清单](#功能模块清单)
3. [快速开始（本地开发）](#1-快速开始本地开发)
4. [环境变量详解](#2-环境变量详解)
5. [部署（当前生产：Cloudflare Pages）](#3-部署当前生产cloudflare-pages)
6. [OAuth 应用创建详解](#4-oauth-应用创建详解)
7. [D1 数据库迁移](#5-d1-数据库迁移)
8. [移动端响应式适配 & 资源工具维护规范](#6-移动端响应式适配说明)
9. [项目目录结构](#7-项目目录结构)
10. [npm Script 速查表](#8-npm-script-速查表)
11. [常见问题 FAQ（故障排查）](#9-常见问题-faq故障排查)
12. [安全设计](#10-安全设计)
13. [性能与可访问性优化](#11-性能与可访问性优化)

---

## 技术栈

| 层级 | 技术 | 说明 |
|---|---|---|
| 框架 | **Next.js 15.5.18 (App Router)** | 全栈 React，动态路由声明 `runtime = "edge"` 跑在 Edge Runtime |
| 语言 | **TypeScript 5.5** | 严格类型安全 |
| 样式 | **Tailwind CSS 3.4** | 原子化 CSS，自定义断点 xs(380)/sm(640)/md(768)/lg(1024) |
| 部署 | **Cloudflare Pages** + `@cloudflare/next-on-pages` | Git push 自动构建部署 + 全球 CDN |
| 数据库 | **Cloudflare D1 (SQLite)** | 作品 / 留言 / 点赞 / 评论 |
| 对象存储 | **Cloudflare R2** | 视频 / 图片上传（10GB 免费） |
| 登录鉴权 | **Web Crypto HMAC + Cookie** + OAuth | 自研无第三方 SDK；仅 Gitee（GitHub 已移除） |
| 视频播放 | B 站 / YouTube 嵌入 + **R2 Range 206** | 双平台 Tab 切换播放器；R2 存储的 mp4 支持进度条拖动 |
| 视频解析 | 自研 `lib/video-parser.ts` | 输入 B 站/YouTube 链接自动拉取标题、封面、时长 |
| Markdown | `next-mdx-remote` + `remark-gfm` + `highlight.js` | 文章正文 + 代码高亮 |
| 邮件通知 | Resend / SMTP 二选 | 访客留言同步发邮件 + 异常登录即时告警 |
| 限流 | 内存 RateLimiter | 每个 IP 按端点粒度限流 |
| 图标 | `simple-icons 16` + **官方 favicon 本地化** | 86 个资源图标，其中 35 个站点官方 favicon 已落地到 `public/logos/official/` |
| 数据校验 | `zod 4` | API 入参校验 |

---

## 功能模块清单

### 🎨 前端页面（23 个路由）

| 路径 | 页面 | 登录要求 | 说明 |
|---|---|---|---|
| `/` | 首页（站点主页面） | 否 | 与 `/about` 共用 `AboutPage` 组件；含技术栈标签、合作方向、总浏览量指标（页脚）；`canonical` = `/`，sitemap 首条（priority 1.0） |
| `/about` | 关于我 | 否 | 与首页共用 `AboutPage` 组件；`canonical` 指向 `/`，故不列入 sitemap（保留为旧链接入口） |
| `/works` | 作品总览 | 否 | Tabs 切换 全部/视频/文章 + 横滑筛选 |
| `/works/articles` | 文章作品 | 否 | 响应式网格 1/2/3 列 |
| `/videos/[slug]` | 视频详情 | 否 | 播放器 + 描述 + 左侧操作按钮（喜欢/不喜欢/分享）+ 右侧推荐栏（含搜索） |
| `/works/articles/[slug]` | 文章详情 | 否 | MDX 正文 + 标签 + 代码高亮 + 左侧操作按钮 + 右侧推荐栏（含搜索） |
| `/resources` | 资源工具导航 | 否 | 86 个品牌图标 · 2 大类（海外 / 国内）· 9 子类，图标全部取自各站点官方 favicon |
| `/contact` | 访客留言 | 否 | 表单 → 邮件通知 + D1 存库 |
| `/login` | 登录 | 否 | **仅 Gitee 授权登录**（GitHub 登录 + 邮箱登录注册均已移除） |
| `/profile` | 个人资料 | 需登录 | OAuth 用户信息 + 简介/性别/地区/头像编辑（`PATCH /api/me/profile`） |
| `/messages` | 站内私信 | 需登录 | 会话列表 + 对话窗口 + 未读红点，与站长互发私信 |
| `/u/[username]` | 用户公开主页 | 否 | 用户昵称 / 头像（点击看原图） / 简介 / 地区；站长主页展示「发私信」按钮；站长本人可编辑简介 |
| `/publish` | 旧发布入口 | 否 | 仅重定向到后台发布页（兼容旧链接） |
| `/mgmt-7f3a-9b2c/publish` | 发布作品 | 白名单 | 视频 / 文章切换，Markdown 实时预览 |
| `/mgmt-7f3a-9b2c/works` | 作品管理 | 白名单 | 状态筛选 / 上下架 / 编辑 / 删除 |
| `/mgmt-7f3a-9b2c/comments` | 评论管理 | 白名单 | 全站评论列表（含所属作品）+ 删除；前端已支持「删除自己的评论」（登录用户） |
| `/mgmt-7f3a-9b2c/analytics` | 作品分析 | 白名单 | 全部作品浏览 / 点赞 / 评论数据汇总 + 排行 |
| `/mgmt-7f3a-9b2c/followers` | 粉丝分析 | 白名单 | 粉丝总数 + 最新关注者头像墙 |
| `/mgmt-7f3a-9b2c` | 留言管理 | 白名单 | 回复访客留言 |
| `/mgmt-7f3a-9b2c/security` | 安全中心 | 白名单 | 登录设备 / 异地登录提醒 / 审计日志 + 异常登录 ⚠ 徽标 |
| `/terms` | 用户协议 | 否 | 登录页协议弹窗同源内容 |
| `/privacy` | 隐私政策 | 否 | 登录页协议弹窗同源内容 |
| `/service` | 服务说明 | 否 | 代充值 / 关注服务说明 |

### 🔧 后端 API（36 个端点，Edge Runtime）

> 2026-11-29 起 **GitHub 登录**已完全移除（原 `/api/auth/github/*` 物理删除），同时彻底移除 MailChannels 邮件通道，邮件仅剩 Resend。登录仅保留 Gitee OAuth。

| 方法 | 路径 | 说明 | 权限 |
|---|---|---|---|
| GET | `/api/works` | 公开作品列表 | 公开 |
| GET/POST | `/api/works/[id]` | 作品详情 | 公开 |
| POST | `/api/works/[id]/like` | 点赞 / 取消 | 登录 |
| GET/POST | `/api/works/[id]/comments` | 评论列表 / 提交 | 登录 |
| POST | `/api/works/[id]/view` | 浏览计数上报（按 cookie 去重） | 公开 |
| GET | `/api/engagement/summary` | 全站作品互动统计（浏览/点赞/评论） | 公开 |
| GET/POST | `/api/follow` | 关注信息查询 / 关注切换 | 公开 / 登录（限流 10 次/分） |
| GET | `/api/followers` | 关注者列表 + 总数 | 公开 |
| GET | `/api/me` | 当前登录用户（未登录返回 null） | 公开 |
│ GET | `/api/me/full` | 当前用户完整资料（Gitee 用户信息 / 联系方式） | 登录 |
| GET | `/api/users/[username]` | 公开用户资料（昵称 / 头像 / 简介） | 公开 |
| GET | `/api/dm/contacts` | 可发起私信的联系人列表 | 登录 |
| GET | `/api/dm/conversations` | 私信会话列表（含未读数） | 登录 |
| POST | `/api/dm/send` | 发送私信 | 登录 |
| GET | `/api/dm/thread` | 拉取会话消息并批量标记已读 | 登录 |
| GET | `/api/dm/unread` | 未读私信总数 | 登录 |
| GET | `/feed.xml` | RSS 订阅（最新作品） | 公开 |
| GET | `/api/comments/latest` | 最新 5 条评论（含作品信息） | 公开 |
| GET | `/api/site/stats` | 全站总浏览 + 已发布作品数 | 公开 |
| GET/POST | `/api/contact` | 留言列表 / 提交留言（表单 → 邮件通知 + D1 存库） | GET 白名单 · POST 公开 |
| DELETE | `/api/contact/[id]` | 删除留言 | 白名单 |
| POST | `/api/contact/reply` | 回复留言 | 白名单 |
| POST | `/api/upload` | 文件上传（视频/图片） | 白名单 |
| GET/POST | `/api/admin/works` | 作品管理 CRUD | 白名单 |
| PATCH/DELETE | `/api/admin/works/[id]` | 作品更新/删除 | 白名单 |
| GET/DELETE | `/api/admin/comments` | 评论管理 / 删除 | 白名单 |
| DELETE | `/api/admin/comments/[id]` | 删除单条评论 | 白名单 |
| GET | `/api/admin/audit` | 审计日志查询 | 白名单 |
| GET | `/api/auth/gitee` | 发起 Gitee 授权 | 公开 |
| GET | `/api/auth/gitee/callback` | Gitee 回调（仅 OAuth 白名单可进后台） | 公开 |
| POST | `/api/logout` | 登出 | 公开 |
| GET | `/api/works/preview` | 作品预览 | 公开 |
| PATCH | `/api/me/profile` | 更新个人资料（昵称/简介/头像/性别/地区，带详细错误消息） | 登录 |
| POST | `/api/me/avatar` | 更新头像 | 登录 |
| GET | `/api/users/[username]/works` | 指定用户作品列表（站长显示名自动翻译为真实 login 查 works 表） | 公开 |
| GET | `/r2/[key]` | R2 文件代理（支持 Range） | 公开 |

---

## 1. 快速开始（本地开发）

### 1.1 前置条件

| 工具 | 最低版本 | 验证命令 |
|---|---|---|
| Node.js | `>= 18.17`（推荐 20.x LTS） | `node -v` |
| npm | `>= 9` | `npm -v` |
| Git | 最新版 | `git --version` |
|（可选）Wrangler CLI | `4.x` | `npx wrangler --version` |

> **Windows 用户特别提示**：Windows 下 OpenNext 构建需要 fs.symlinkSync 权限（开发者模式或管理员运行终端），若报 `EPERM: operation not permitted on symlink`，本项目已内置 [patch-symlink-preload.js](patch-symlink-preload.js)（自动回退到复制文件），构建/部署前设置：
> ```powershell
> $env:NODE_OPTIONS='--require d:\my-blog\patch-symlink-preload.js'   # 换成你的项目绝对路径
> ```

### 1.2 克隆 & 安装依赖

```bash
git clone https://github.com/FENG38441/my-blog.git
cd my-blog
npm install
```

### 1.3 配置本地环境变量

```bash
# Windows (CMD)
copy .env.example .env.local

# Windows (PowerShell)
Copy-Item .env.example .env.local

# macOS / Linux
cp .env.example .env.local
```

编辑 `.env.local`：**最少必须填 2 个变量**即可跑起本地：

```ini
# ========= 必须填（2 个） =========
# 32 位以上随机字符串，生产一定要换！
AUTH_SECRET=CHANGE-ME-A-RANDOM-32-BYTE-HEX-STRING

# 改成你自己的 Gitee login 名（这样才能登录访问发布后台）
ALLOWED_USERNAMES=Vvv1940905115

# ========= 本地开发保留 false，否则会尝试连 D1/R2 失败 =========
NEXT_PUBLIC_USE_CF_STORAGE=false
```

**一键生成 AUTH_SECRET 命令**：

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 1.4 启动本地开发

```bash
npm run dev
```

打开浏览器访问 **http://localhost:3000**（`/home` 会自动 308 重定向到根路径 `/`）。

> 💡 **本地数据存储说明**（`NEXT_PUBLIC_USE_CF_STORAGE=false`）：
> - 作品数据：读写 `data/user-works.json` 等本地 JSON 文件
> - 上传文件：存到 `public/uploads/` 目录
> - 点赞 / 评论 / 留言：内存存储（重启服务清空）
>
> 生产环境设为 `true` → 自动切换到 Cloudflare D1 + R2。

> 🔐 **本地密钥单独存放**：本地调试用的敏感变量（`AUTH_SECRET` / `GITEE_CLIENT_SECRET` / `MAIL_API_KEY` 等）建议写到仓库根目录 `.dev.vars`（Wrangler 本地密钥文件），该文件已被 `.gitignore` 排除，不会误提交。

---

## 2. 环境变量详解

### 2.1 快速对照表（按必填程度）

| 变量 | 类型 | 必填 | 本地默认值 | 说明 |
|---|---|---|---|---|
| **`AUTH_SECRET`** | Secret | ✅ | - | ≥32 位随机 hex，Cookie 签名密钥 |
| **`ALLOWED_USERNAMES`** | Normal | ✅ | - | 白名单用户名（仅 Gitee），逗号分隔 |
| `APP_ORIGIN` | Normal | ⭕ | - | 站点规范源（如 `https://my-blog.pages.dev`）：OAuth redirect_uri 锚定 + 写接口同源校验白名单，防 Host 头注入 |
| ~~`ADMIN_PASSWORD`~~ | Secret | ❌ | - | 后台二次验证（MFA）已移除，**不再使用** |
| ~~`TOTP_SECRET`~~ | Secret | ❌ | - | 后台二次验证（MFA）已移除，**不再使用**，可从 Cloudflare Secrets 删除 |
| ~~`GITHUB_CLIENT_ID`~~ | Normal | ❌ | - | GitHub 登录已完全移除，**不再使用** |
| ~~`GITHUB_CLIENT_SECRET`~~ | Secret | ❌ | - | GitHub 登录已完全移除，**不再使用** |
| `GITEE_CLIENT_ID` | Normal | ⭕ | - | 留空则不显示 Gitee 登录按钮 |
| `GITEE_CLIENT_SECRET` | Secret | ⭕ | - | 与上面成对 |
| `MAIL_TO` | Normal | ⭕ | - | 留言收件邮箱（你的） |
| `MAIL_FROM` | Normal | ⭕ | `onboarding@resend.dev` | 发件邮箱（Resend 验证域名后改自己域名） |
| `MAIL_API_URL` | Normal | ⭕ | `https://api.resend.com/emails` | Resend 邮件 API 端点 |
| `MAIL_API_KEY` | Secret | ⭕ | - | Resend API Key |
| `NODE_ENV` | Normal | 推荐 | - | 生产填 `production` |
| `NEXT_PUBLIC_USE_CF_STORAGE` | Normal | 推荐 | `false` | `false`=本地 JSON / `true`=Cloudflare D1+R2 |

### 2.2 环境变量模板（完整）

复制 `.env.example` 后参考下面逐项填：

```ini
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
#  1. 核心安全（2 个必填，缺一不可）
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
AUTH_SECRET=___________________________________________ （填 ≥32 位随机 hex）
ALLOWED_USERNAMES=你的Gitee用户名
APP_ORIGIN=https://my-blog.pages.dev （站点规范源，本地开发可留空）

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
#  2. GitHub OAuth（已完全移除，以下变量不再使用）
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# GITHUB_CLIENT_ID=
# GITHUB_CLIENT_SECRET=

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
#  3. Gitee OAuth（不用就留空）
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
GITEE_CLIENT_ID=
GITEE_CLIENT_SECRET=

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
#  4. 留言邮件通知（Resend，Edge 兼容，100 封/月免费）
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
MAIL_API_URL=https://api.resend.com/emails
MAIL_API_KEY=___________________________
MAIL_TO=your-email@qq.com
MAIL_FROM=onboarding@resend.dev

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
#  5. 存储开关
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
NEXT_PUBLIC_USE_CF_STORAGE=false
# 本地开发保持 false；生产环境在 Pages 项目的环境变量里设为 true
```

---

## 3. 部署（当前生产：Cloudflare Pages）

> ⭐ **当前生产方案：Cloudflare Pages（next-on-pages）+ Git 集成**——push 到 `main` 自动构建部署，见 [3.5 节](#35-git-自动部署cloudflare-pages-当前生产-)。
> 下面 3.1–3.4 为历史备用方案（Workers + OpenNext，`@opennextjs/cloudflare`），保留供参考。
> ⚠️ `wrangler.jsonc` 目前是 **Pages 形态**（含 `pages_build_output_dir`，Worker 专属字段已注释）。要用备用方案需先切回 Workers 形态：删掉 `pages_build_output_dir`，取消注释 `main` / `routes` / `assets` 三处。

### 3.0 前置准备（3 件事）

1. **注册 Cloudflare 账号**：https://dash.cloudflare.com/sign-up
2. **（可选）添加域名**：如果要用自己的域名（如 www.my-blog.pages.dev），把域名 NS 服务器切到 Cloudflare。
3. **安装 Wrangler 并登录**（仅方式 B 需要）：
   ```bash
   npm install -D wrangler@latest
   npx wrangler login
   # 浏览器授权后确认登录
   npx wrangler whoami
   ```

### 3.1 创建 D1 数据库 & R2 存储桶

```bash
# ━━━━━━━━━━ ① 创建 D1 数据库 ━━━━━━━━━━
npx wrangler d1 create my-blog-db
# ✅ 记下返回的 database_id（类似 c0f42e83-xxxx-xxxx-xxxx-xxxxxxxxxxxx）

# ━━━━━━━━━━ ② 本地执行迁移（本地调试 D1 需要） ━━━━━━━━━━
for f in ./migrations/*.sql; do npx wrangler d1 execute my-blog-db --local --file="$f"; done

# ━━━━━━━━━━ ③ 线上（remote）执行迁移 ⚠️ 部署前一定要跑！ ━━━━━━━━━━
for f in ./migrations/*.sql; do npx wrangler d1 execute my-blog-db --remote --file="$f"; done

# ━━━━━━━━━━ ④ 创建 R2 存储桶 ━━━━━━━━━━
npx wrangler r2 bucket create my-blog-uploads
```

> 📌 **R2 免费额度**：10 GB 存储 + 每月 100 万次 Class A 操作 + 1000 万次 Class B 操作，对个人博客完全够用。

### 3.2 一键部署（推荐 ✅）

```bash
# ① 构建（next build → OpenNext 输出 .open-next/）
npm run build
npm run cf:build

# ② 写入加密变量（敏感信息，仅需一次；命令交互式让你粘贴）
npx wrangler secret put AUTH_SECRET
# npx wrangler secret put GITEE_CLIENT_SECRET

# ③ 部署到 Cloudflare Workers
npm run cf:deploy
# 等价于：npx opennextjs-cloudflare build && npx opennextjs-cloudflare deploy
```

部署成功会输出：`🌐 https://my-blog.<subdomain>.workers.dev`（或 `wrangler.jsonc` 里绑定的自定义域名 `www.my-blog.pages.dev`）。

> 🪟 **Windows `EPERM: symlink` 构建失败**？先设置 preload 补丁环境变量（自动回退到复制文件）再构建部署：
> ```powershell
> $env:NODE_OPTIONS='--require d:\my-blog\patch-symlink-preload.js'
> npm run cf:deploy
> ```
> 或开启 Windows「开发者模式」一劳永逸（见 FAQ Q1）。

### 3.3 绑定说明（D1 / R2）

绑定关系已在仓库根目录 `wrangler.jsonc` 写死，**无需在 Dashboard 手动绑**：

| 资源 | binding 名（严格大小写） | 说明 |
|---|---|---|
| D1 数据库 | `DB` | `my-blog-db`（database_id 已在 wrangler.jsonc 填好） |
| R2 存储桶 | `UPLOADS` | `my-blog-uploads` |

环境变量分两类：
- **普通变量**（ALLOWED_USERNAMES / NEXT_PUBLIC_USE_CF_STORAGE / NODE_ENV / GITEE_CLIENT_ID / MAIL_*）：已写在 `wrangler.jsonc` 的 `vars` 里。
- **敏感变量**（AUTH_SECRET / GITEE_CLIENT_SECRET）：用 `wrangler secret put <NAME>` 注入（见 3.2 ②），不要写回 `wrangler.jsonc`。

> 改了 `wrangler.jsonc` 的 `vars` 或 secret 后，重新跑 `npm run cf:deploy` 让配置生效。

### 3.4 本地预览完整 Workers 环境

```bash
npm run cf:preview
# = cf:build + opennextjs-cloudflare preview（带 D1/R2 绑定的本地 Workers 环境）
```

---

### 3.5 Git 自动部署（Cloudflare Pages，当前生产 ✅）

本项目生产环境跑在 **Cloudflare Pages**（next-on-pages）：push 到 `main` 即自动构建部署。接入步骤：

1. Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** 标签 → **导入现有 Git 存储库** → 连接 GitHub 并选中仓库 `Vvv1940905115/my-blog`
2. 项目名称填 `my-blog`
3. 构建配置：
   - **生产分支**：`main`
   - **框架预设**：Next.js（选后自动填充下面两项）
   - **构建命令**：`npx @cloudflare/next-on-pages@1`
   - **构建输出目录**：`.vercel/output/static`
4. **首次构建前必须**点开「环境变量（高级）」添加 `NEXT_PUBLIC_USE_CF_STORAGE` = `true`（`NEXT_PUBLIC_` 前缀变量在构建期内联，部署后再加不生效）
5. 点「保存并部署」，之后每次 push 自动触发构建

首次部署成功后，还需在 Pages 项目的 **Settings** 里一次性配置（改动任意一项后需重新部署生效）：

| 类型 | 名称 | 值 / 说明 |
|---|---|---|
| D1 绑定 | `DB` | `my-blog-db` |
| R2 绑定 | `UPLOADS` | `my-blog-uploads` |
| 变量 | `ALLOWED_USERNAMES` / `GITEE_CLIENT_ID` / `MAIL_TO` / `MAIL_FROM` / `MAIL_API_URL` | 同 `.env` 模板 |
| 加密 | `AUTH_SECRET` / `GITEE_CLIENT_SECRET` / `MAIL_API_KEY` | 同 `.env` 模板，需重新录入 |

> 与 Workers（OpenNext）备用方案的差异：Pages 读取根目录 `wrangler.jsonc`（含 `pages_build_output_dir` 即视为 Pages 配置）——`wrangler pages deploy` 直传时会**自动同步**其中的 D1/R2 绑定与 `vars`（Git 集成构建同样读取），上表中的绑定/变量无需在 Dashboard 重复录入；仅加密变量（`AUTH_SECRET` / `*_CLIENT_SECRET`）无法写进配置文件，需 `wrangler pages secret put <NAME> --project-name=my-blog` 或在 Dashboard **Settings → Variables and Secrets** 录入。所有动态路由需声明 `export const runtime = "edge"`（本仓库已全部加上）。自定义域名 `my-blog.pages.dev` / `www.my-blog.pages.dev` 绑定在本 Pages 项目的 **Custom domains**。

**⚠️ Git 集成 webhook 断裂排查**：若 push 后 Pages 迟迟不触发构建（Dashboard 最新部署停留在旧 commit），到 GitHub 仓库 **Settings → Webhooks** 确认 Cloudflare 的 webhook 存在且 Recent Deliveries 返回 2xx；必要时在 Pages 项目 **Settings → Builds & deployments** 断开并重新连接 Git 仓库。修复前可用本地构建直传应急：

```bash
npx @cloudflare/next-on-pages@1
npx wrangler pages deploy .vercel/output/static   # 项目名/绑定/vars 取自 wrangler.jsonc，当前分支为 main 即生产部署
```

---

## 4. OAuth 应用创建详解

> ⚠️ **GitHub 登录已完全移除**（2026-11-29），原 `/api/auth/github/*` 路由、相关环境变量、登录页按钮均已物理删除。以下仅保留 Gitee OAuth 说明。

### 4.1 Gitee OAuth 应用 5 步创建

1. 打开：**https://gitee.com/oauth/applications**
2. 右上角 **创建应用**
3. 填表：

| 字段 | 填什么 |
|---|---|
| 应用名称 | `MyBlog Gitee 登录` |
| 应用描述 | 可选 |
| 应用主页 | `https://my-blog.pages.dev` |
| **应用回调地址** ⚠️⚠️⚠️ | `https://my-blog.pages.dev/api/auth/gitee/callback` |
| 权限 | 默认勾选 `user_info`、`emails` 就行，别多勾 |

4. ⚠️ **Gitee 回调地址必须精确匹配**：不能多末尾斜杠、不能写 http、不能少路径（`/api/auth/gitee/callback` 少任何一段都会报 `redirect_uri 不匹配`）。
5. 创建后复制 Client ID + Client Secret。

---

## 5. D1 数据库迁移

所有迁移 SQL 在 [migrations/](migrations/) 目录。

| 文件 | 功能 |
|---|---|
| `0001_init.sql` | 创建 4 张表：works / messages / likes / comments |
| `0002_add_owner_status.sql` | 给 works 加 owner_id（归属）和 status（published / draft / unpublished）字段 |
| `0003_engagement_features.sql` | 互动功能扩展：`work_views`（作品浏览计数）+ `follows`（本站关注者） |
| `0004_security_hardening.sql` | 安全加固三表：~~`admin_sessions`（后台门禁会话）~~ + ~~`login_attempts`（登录失败限流）~~ + `audit_logs`（审计日志）。前两张表随「后台二次验证」功能移除后已不再被代码读写，保留表结构不影响运行 |
| `0005_accounts_dm.sql` | 账号 + 私信两表：`users`（OAuth 登录自动建档，pbkdf2 密码字段留作扩展）+ `dm_messages`（站内私信，含已读 / 未读索引）。生产运行时 `ensureAccountTables()` 会自动建表，漏跑迁移也不影响 |
| `0006_audit_location.sql` | `audit_logs` 加 `location` 列（登录 / 操作时的 Cloudflare 地理位置 city + region） |
| `0007_audit_anomaly.sql` | `audit_logs` 加 `anomaly` 列（异常登录检测标记：`device` / `region` / `ip` 逗号分隔，安全中心 ⚠ 徽标 + 邮件红色告警） |
| `0008_works_platform.sql` | `works` 表扩展视频平台字段：`bilibili_url`、`youtube_url`、`aspect_ratio`（支持 B 站 / YouTube 双平台嵌入 + 视频比例标记） |
| `0009_user_profile.sql` | `users` 表扩展 `gender` / `region` 两列；历史作品 `owner_id` 统一回填到主账号；生产运行时 `ensureAccountTables()` 会自动补列，漏跑迁移也不影响 |

每次新增迁移文件后，同时跑本地 + 远程：

```bash
# 本地调试库
npx wrangler d1 execute my-blog-db --local  --file=./migrations/0003_xxx.sql

# 生产库 ⚠️ 上线前一定要跑
npx wrangler d1 execute my-blog-db --remote --file=./migrations/0003_xxx.sql
```

查看数据库：

```bash
# 列出所有 D1
npx wrangler d1 list

# 查某库里有哪些表
npx wrangler d1 info my-blog-db
```

---

## 6. 移动端响应式适配说明

> 🎯 **设计原则**：**同一链接、同一套代码、零跳转、纯 CSS 断点适配**，不靠 JS 判断 UA，不配置 m 子域名，不做手机端重定向。

### 6.1 Tailwind 自定义断点（5 档）

[tailwind.config.ts](tailwind.config.ts#L9-L16)

| 断点名 | 宽度 | 对应设备 | 示例 |
|---|---|---|---|
| `xs:` | ≥ 380px | 特小屏手机（iPhone SE / SE2 320px 不命中） | 字号缩小、间距减半 |
| `sm:` | ≥ 640px | 大屏手机 / 小屏平板（iPhone 14 Pro Max 430px 不命中） | 卡片变 2 列 |
| `md:` | ≥ 768px | 平板（iPad Mini / Air 竖屏） | 汉堡菜单消失 → 显示完整导航栏 |
| `lg:` | ≥ 1024px | 平板横屏 / 小屏笔记本 | 卡片 3 列、侧边栏展开 |
| `xl:` | ≥ 1280px | PC 桌面 | `max-w-container: 1200px` 居中 |

### 6.2 关键适配点速查

| 模块 | 适配策略 | 涉及文件 |
|---|---|---|
| **Viewport 移动端标签** | `width=device-width, initialScale=1, viewportFit=cover` | [app/layout.tsx](app/layout.tsx#L24-L30) |
| **刘海屏安全区** | `env(safe-area-inset-left/right)` 全局 body padding | [app/globals.css](app/globals.css#L582-L607) |
| **iOS 字体防放大** | `-webkit-text-size-adjust:100%`，输入框 `font-size:16px` | globals.css |
| **导航栏** | `md:hidden` 汉堡菜单 + 遮罩 + 外部点击关闭 + 滚动锁定 | [components/Navbar.tsx](components/Navbar.tsx#L185-L213) |
| **全局容器** | `px-4 sm:px-6 lg:px-0 max-w-container mx-auto` | layout.tsx |
| **卡片网格** | `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6` | Home、Works、RelatedVideos |
| **Tabs 筛选栏** | `overflow-x-auto + .no-scrollbar`（横滑不显示滚动条） | WorksPageClient、后台作品管理 |
| **最小触控 44×44** | 所有 `<button>` `<input>` 在 `max-width:767px` 强制 `min-height:44px` | globals.css |
| **详情页标题** | `text-xl sm:text-3xl leading-tight` 防止 2 行标题断行丑 | 文章页、视频页 |
| **发布表单** | 正文+预览 `grid-cols-1 md:grid-cols-2`（手机上下堆叠对照） | components/PublishForm.tsx |
| **弹窗 / Modal** | `items-end sm:items-center`（手机底部抽屉式，PC 居中） | ManageClient、作品管理编辑、删除确认 |
| **Profile 数据统计** | `grid-cols-2 sm:grid-cols-4`（手机 2×2，PC 一行 4） | app/profile/page.tsx |
| **移动端 hover 防抖** | `max-width:767px` 禁用 `.card:hover` transform（避免触摸触发伪 hover 卡顿） | globals.css |
| **MDX 代码块横滑** | `pre overflow-x-auto + -webkit-overflow-scrolling: touch` | globals.css |
| **Footer** | `flex-col sm:flex-row order-1 sm:order-2`（手机社交图标在上，版权在下） | components/Footer.tsx |
| **作品管理行** | `flex-col sm:flex-row`（手机封面 + 标题 + 按钮三段竖向） | components/ManageClient.tsx |

### 6.3 手机访问验证（推荐 2 种方式）

**方式 1：本机 Chrome DevTools 模拟器**
- Chrome 打开 `http://localhost:3000` → F12 → 左上角 **Toggle device toolbar**（手机图标）→ 选 iPhone 12 Pro / Pixel 7 等尺寸。
- 记得点 **Reload** 刷新一次，因为部分 Tailwind 断点要初始渲染才命中。

**方式 2：真实手机内网 IP 访问**
1. 本机跑：`npm run dev -H 0.0.0.0`（允许局域网访问）
2. 本机 `ipconfig` 查 Wi-Fi 网卡 IPv4（如 192.168.0.102）
3. 手机连同一 Wi-Fi → Safari/Chrome 访问 `http://192.168.0.102:3000`

### 6.4 资源工具维护规范（新增资源 / 官方图标）

资源导航数据集中在 [data/resources.json](data/resources.json)，结构为 `category → subCategory → items`，每条 `name` / `description` 都需提供 `zh` / `hk` / `en` 三语。当前共 **86 个资源 · 2 大类（海外平台 / 国内平台）· 9 子类**。

图标渲染优先级（[components/ResourceCard.tsx](components/ResourceCard.tsx)）：

| 优先级 | 来源 | 说明 |
|---|---|---|
| 1️⃣ | `officialLocalLogoMap` | `public/logos/official/` 下的本地官方图标文件（首选，离线可用、加载最快） |
| 2️⃣ | `officialLogoUrlMap` | 站点自身远程 logo URL（官方直链） |
| 3️⃣ | `officialVectorIconMap` | `simple-icons` 矢量图标 |
| 4️⃣ | 兜底 | 名称首字母 |

> ⚠️ **硬性要求：资源图标必须 100% 来自官方站点**——不自行绘制、不使用第三方图标镜像或近似替代品。

**新增一个资源的 4 步：**

1. 从官方 HTML 的 `<link rel="icon">` 取 favicon 真实地址：
   ```bash
   curl -sL https://example.com | grep -o '<link[^>]*rel="[^"]*icon[^"]*"[^>]*>'
   ```
2. 下载并统一转成 PNG（文件名规则：域名点换下划线，如 `skillhub_cn.png`），放进 `public/logos/official/`
3. 在 `ResourceCard.tsx` 的 `officialLocalLogoMap` 加一行：`"example.com": "/logos/official/example_com.png"`
4. 在 `data/resources.json` 对应分类的 `items` 追加条目（AI 类工具默认归入「国内平台 / AI 人工智能工具」）

验证（本地 dev server 已启动时）：

```bash
curl -s --noproxy '*' http://localhost:3000/resources | grep -c "example.com"
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/logos/official/example_com.png
```

---

## 7. 项目目录结构

```
my-blog/
├── app/                              # ⭐ Next.js App Router（页面 + API 同目录）
│   ├── about/                        #   /about 关于我（与首页共用 SiteIntro，canonical → /）
│   │   └── page.tsx
│   ├── api/                          #   📡 API Routes（Edge Runtime）
│   │   ├── admin/                    #     管理接口（白名单）
│   │   │   ├── audit/route.ts        #       审计日志查询
│   │   │   ├── comments/[id]/route.ts
│   │   │   ├── comments/route.ts     #       评论管理 / 删除
│   │   │   ├── works/[id]/route.ts
│   │   │   └── works/route.ts        #       作品管理 CRUD
│   │   ├── auth/                     #     OAuth 登录（仅 gitee，github 已移除）
│   │   │   ├── gitee/callback/route.ts
│   │   │   └── gitee/route.ts
│   │   ├── comments/latest/route.ts  #     最新 5 条评论（含作品信息）
│   │   ├── contact/                  #     留言 + 回复（白名单）
│   │   │   ├── [id]/route.ts
│   │   │   ├── reply/route.ts
│   │   │   └── route.ts
│   │   ├── dm/                       #     站内私信（contacts / conversations / send / thread / unread）
│   │   ├── engagement/summary/route.ts  #  全站作品互动统计
│   │   ├── follow/route.ts           #     关注信息查询 / 关注切换
│   │   ├── followers/route.ts        #     关注者列表 + 总数
│   │   ├── logout/route.ts
│   │   ├── me/(route | full/route).ts #    当前用户（完整资料含仓库 / 组织）
│   │   ├── site/stats/route.ts       #     全站总浏览 + 已发布作品数
│   │   ├── upload/route.ts           #     视频/图片上传 → R2
│   │   ├── users/[username]/route.ts #     公开用户资料
│   │   └── works/                    #     公开作品 API（浏览/点赞/评论）
│   │       └── [id]/(comments | like | view | route).ts
│   ├── contact/page.tsx              #   /contact 访客留言
│   ├── login/page.tsx                #   /login OAuth 登录页
│   ├── messages/page.tsx             #   /messages 站内私信（会话 + 对话 + 未读）
│   ├── mgmt-7f3a-9b2c/               #   ⚡ 创作者后台（路径哈希防扫 + 门禁）
│   │   ├── analytics/page.tsx        #     作品分析看板
│   │   ├── followers/page.tsx        #     粉丝分析（头像墙）
│   │   ├── publish/page.tsx          #     发布作品（Markdown 实时预览）
│   │   ├── security/page.tsx         #     安全中心（登录设备 / 审计日志）
│   │   ├── works/page.tsx            #     作品管理
│   │   ├── layout.tsx                #     后台布局（创作者 Tabs 导航）
│   │   └── page.tsx                  #     留言管理
│   ├── profile/page.tsx              #   /profile 个人资料
│   ├── publish/page.tsx              #   /publish 旧发布入口（重定向到后台）
│   ├── r2/[key]/route.ts             #   R2 文件代理（Range 支持）
│   ├── resources/page.tsx            #   /resources 资源导航
│   ├── u/[username]/page.tsx         #   /u/xxx 用户公开主页（站长主页可发私信）
│   ├── videos/[slug]/page.tsx        #   /videos/xxx 视频详情
│   ├── works/                        #   作品列表
│   │   ├── articles/[slug]/page.tsx  #     文章详情
│   │   ├── articles/page.tsx         #     文章列表
│   │   └── page.tsx                  #   / 作品总览
│   ├── feed.xml/route.ts             #   /feed.xml RSS 订阅
│   ├── error.tsx                     #   错误边界 UI
│   ├── globals.css                   #   ⭐ 全局样式 + Tailwind + 移动端适配
│   ├── layout.tsx                    #   ⭐ 根布局（viewport、Navbar、Footer）
│   ├── not-found.tsx                 #   404 页面
│   ├── page.tsx                      #   / 首页（真页面：SiteIntro + 站点级 title/description，canonical = /）
│   ├── robots.ts / sitemap.ts        #   SEO（robots.txt / sitemap.xml 动态生成）
│
├── components/                       # React 组件
│   ├── creator/
│   │   └── CreatorTabs.tsx           #   创作者后台 Tabs 导航（关于页/后台复用）
│   ├── AboutPage.tsx                 #   关于页（技术栈 / 联系方式）
│   ├── ActionBar.tsx                 #   详情页左侧操作按钮（喜欢 / 不喜欢 / 分享）
│   ├── ArticleCard.tsx               #   文章卡片
│   ├── AuthorIntroCard.tsx           #   关于页作者简介卡（「查看更多」→ /u/精神小伙）
│   ├── AuthorSocialButtons.tsx       #   公共主页社交链接按钮（B 站 / 快手 / YouTube）
│   ├── Avatar.tsx                    #   头像组件（点击看原图 + 渐变色 fallback）
│   ├── BrandIcon.tsx                 #   官方品牌图标（simple-icons）
│   ├── ContactClient.tsx             #   留言表单（客户端提交）
│   ├── ContactRows.tsx               #   私信联系人列表行
│   ├── EngagementBar.tsx             #   详情页底部操作条（浏览/点赞/评论输入框/评论列表，公众号式评论区）
│   ├── FollowButton.tsx              #   关注 / 取关按钮
│   ├── FollowSection.tsx             #   关注创作者板块（关于页）
│   ├── FollowerCharts.tsx            #   粉丝分析图表
│   ├── FollowerWall.tsx              #   粉丝头像墙（关于页）
│   ├── Footer.tsx                    #   页脚（响应式堆叠）
│   ├── HomeSections.tsx              #   ⚠️ 已弃用（首页旧版区块动态加载，现首页与 AboutPage 共用）
│   ├── IdleLogout.tsx                #   后台闲置 15 分钟自动登出
│   ├── LanguageProvider.tsx          #   三语上下文（简/繁/EN）
│   ├── LegalContent.tsx              #   法律条款/隐私政策/服务说明面板（34 章节，sticky 标题栏）
│   ├── ManageClient.tsx              #   作品管理移动端底部弹窗
│   ├── ManageMessages.tsx            #   留言管理
│   ├── MarkdownEditor.tsx            #   纯富文本 Markdown 编辑器（公众号式，所见即所得）
│   ├── MarkdownPreview.tsx           #   发布页 Markdown 实时预览
│   ├── MdxContent.tsx                #   文章正文 MDX 渲染
│   ├── Navbar.tsx                    #   ⭐ 导航栏（三列布局：Logo/菜单/操作区；Gitee 图标固定显示）
│   ├── PlatformVideoPlayer.tsx       #   B站 / YouTube 双平台 Tab 切换播放器（仅 16:9 横版）
│   ├── ProgressBar.tsx               #   阅读进度条
│   ├── ProductSection.tsx            #   ⚠️ 已弃用（首页旧版产品展示板块）
│   ├── PublishForm.tsx               #   发布表单（输入 B站/YouTube 链接自动拉取元信息回填）
│   ├── RecommendedArticles.tsx       #   右侧推荐栏（文章/视频通用，含搜索框）
│   ├── ResourceCard.tsx              #   资源卡片（品牌色）
│   ├── Reveal.tsx                    #   渐显动画容器
│   ├── ShareMenu.tsx                 #   分享菜单（复制链接 + 平台分享，卡片共用）
│   ├── SiteIntro.tsx                 #   站点介绍片段组件（首页和 AboutPage 片段复用）
│   ├── SmartVideoPlayer.tsx          #   ⭐ 视频播放器入口（自动识别 B站 / YouTube / mp4）
│   ├── VideoCard.tsx                 #   视频卡片
│   ├── VideoPlayer.tsx               #   ⭐ 视频播放器（mp4 内核，懒加载+Range）
│   ├── WorkStats.tsx                 #   作品浏览/点赞/评论统计展示
│   ├── WorksPageClient.tsx           #   作品列表 Tabs 横滑筛选
│   └── WorksVideoCard.tsx            #   作品页视频卡片
│
├── data/                             # 本地开发 JSON 数据（NEXT_PUBLIC_USE_CF_STORAGE=false）
│   └── resources.json                #   资源导航数据（三语 zh/hk/en，user-works.json 运行时生成，已 gitignore）
│
├── lib/                              # 业务逻辑库（Workers 兼容）
│   ├── account.ts                    #   账号数据层（users 表自动建表/补列（PRAGMA 逐列检查，兼容 SQLite ALTER TABLE 限制）/ OAuth 建档 / 联系人 / 资料更新）
│   ├── auth.ts                       #   认证 & 会话 & 白名单 & Cookie HMAC
│   ├── data.ts                       #   作品数据统一接口（D1 ↔ JSON）
│   ├── db.ts                         #   D1 访问层（带 try-catch 本地回退）
│   ├── dm.ts                         #   站内私信数据层（会话聚合 / 未读 / 标记已读）
│   ├── engagement.ts                 #   点赞 + 评论 + 关注 + 浏览统计
│   ├── file-check.ts                 #   文件上传魔数校验（防伪造）
│   ├── i18n/                         #   三语字典按语言拆分（zh/hk/en，非当前语言懒加载减首屏 JS）
│   ├── i18n.ts                       #   三语聚合入口 + 纯函数 translate / createT
│   ├── i18n-server.ts                #   服务端 locale 读取（locale Cookie → 三语 t 函数）
│   ├── imageMeta.ts                  #   正文图片尺寸探测（R2 Range 读文件头，SSR 注入 width/height）
│   ├── mail.ts                       #   邮件通道（仅 Resend，MailChannels 已移除）
│   ├── messages.ts                   #   留言 + 回复
│   ├── rate-limit.ts                 #   按 IP 限流
│   ├── security.ts                   #   OAuth 白名单守卫 + 审计日志 + 异常登录检测
│   ├── site.ts                       #   站点基础信息（标题 / 描述 / 社交链接）
│   ├── slug.ts                       #   文章 slug 生成（日期+拼音）
│   ├── storage.ts                    #   存储（R2 ↔ public/uploads 回退）
│   ├── validation.ts                 #   Zod schema 校验
│   ├── video-parser.ts               #   视频平台解析（B 站 / YouTube 链接 → 标题/封面/时长）
│   └── youtube.ts                    #   YouTube 频道数据抓取（带缓存）
│
├── migrations/                       # D1 数据库迁移
│   ├── 0001_init.sql                 #   4 张核心表
│   ├── 0002_add_owner_status.sql     #   作品归属 & 状态字段
│   ├── 0003_engagement_features.sql  #   浏览计数 work_views + 关注 follows
│   ├── 0004_security_hardening.sql   #   审计日志等三表（前两张随 MFA 移除弃用）
│   ├── 0005_accounts_dm.sql          #   users 账号表 + dm_messages 私信表
│   ├── 0006_audit_location.sql       #   audit_logs 加 location（city + region）
│   ├── 0007_audit_anomaly.sql        #   audit_logs 加 anomaly（异常登录标记）
│   ├── 0008_works_platform.sql       #   works 加 bilibili_url / youtube_url / aspect_ratio
│   └── 0009_user_profile.sql         #   users 加 gender / region + 历史作品 owner_id 回填
│
├── public/                           # 静态资源
│   └── logos/official/               #   资源工具官方图标库（35 个站点官方 favicon，新增规范见 6.4）
│
├── scripts/                          # 构建辅助脚本（官方图标校验）
│
├── .env.example                      # ⭐ 环境变量模板（完整注释）
├── patch-symlink-preload.js          # ⭐ Windows symlink EPERM 补丁（NODE_OPTIONS preload 加载）
├── middleware.ts                     # ⚡ 路由守卫（白名单拦截 + 写接口同源校验 + CSP nonce 动态注入 + 自动语言 Cookie）
├── next.config.mjs                   # Next.js 配置（重定向 + 静态安全头；CSP 已迁移 middleware）
├── tailwind.config.ts                # Tailwind 断点 xs/sm/md/lg
├── tsconfig.json
├── wrangler.jsonc                    # Cloudflare 配置（Pages 主方案：D1/R2 绑定 + vars 自动同步；Workers 备用字段已注释）
├── package.json
└── README.md

（历史遗留，可忽略：deploy.js / deploy-pages.js / build-patched.js / patch-symlink.cjs
 为 Cloudflare Pages 时代的过渡脚本，当前部署流程不使用；cf_create.txt 为 Pages 项目创建历史输出）
```

---

## 8. npm Script 速查表

| 命令 | 做了什么 | 什么时候用 |
|---|---|---|
| `npm run dev` | `next dev -p 3000` | 日常本地开发 |
| `npm run build` | `next build` | 仅做 Next 构建（检查编译错误） |
| `npx @cloudflare/next-on-pages@1` | Pages 构建（当前生产） | 把 `.next` 转成 Pages 格式 → 输出 `.vercel/output/static` |
| `npm run cf:build` | `opennextjs-cloudflare build` | 把 `.next` 转成 Workers 格式 → 输出 `.open-next/`（备用） |
| `npm run cf:preview` | `opennextjs-cloudflare preview` | 构建 + 本地预览完整 Workers 环境（带 D1/R2 绑定） |
| `npm run cf:deploy` | `opennextjs-cloudflare deploy` | 构建 + 部署到 Cloudflare Workers |
| `npm run cf:typegen` | `wrangler types cloudflare-env.d.ts` | 根据 wrangler.jsonc 生成 D1/R2 TS 绑定类型 |
| `npm run lint` | `next lint` | ESLint 检查（推荐 push 前跑一次） |
| `npm start` | `next start` | 本地生产模式启动（一般不用） |

---

## 9. 常见问题 FAQ（故障排查）

### ❌ Q1：构建失败 — `Error: EPERM: operation not permitted, symlink`（Windows 特有）

**原因**：OpenNext 构建时会 `fs.symlinkSync` 创建符号链接，普通用户权限被 Windows 拒绝。

**3 种解决方式（按推荐程度）：**

| 方案 | 操作 |
|---|---|
| ✅ 方案 A（最快） | 构建前设置 `$env:NODE_OPTIONS='--require <项目路径>\patch-symlink-preload.js'`（PowerShell），自动回退到复制目录 |
| ✅ 方案 B（最稳） | 打开「开发者模式」：Windows 设置 → 隐私和安全性 → 面向开发人员 → **开发人员模式** 开启 → 重开终端 |
| 方案 C（临时） | 用管理员权限运行 CMD / PowerShell（不推荐，日常开发别总用管理员） |

---

### ❌ Q2：部署后打开 500 — `Binding "DB" not found: {DB}`

**原因**：Worker 里没绑定 D1 变量名，或变量名不是严格的大写 `DB`。

**精确修复步骤**：

1. 确认仓库根目录 `wrangler.jsonc` 里有 `"d1_databases"` 配置且 `binding` 为严格 `DB`（本项目已配好）
2. 重新跑 `npm run cf:deploy`（Workers Builds 则 push 触发重新构建），绑定以 `wrangler.jsonc` 为准
3. 也可在 Dashboard → **Workers & Pages** → **my-blog** → **Settings** → **Bindings** 核对 D1 与 R2 绑定是否存在

---

### ❌ Q3：登录失败 — `AUTH_SECRET must be set to at least 32 characters`

**原因**：没配置 `AUTH_SECRET` 或长度不够。

**修复**：
```bash
# 生成新的
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
复制 → 注入到 Worker（二选一）：
```bash
npx wrangler secret put AUTH_SECRET
```
或 Dashboard → **Workers & Pages** → **my-blog** → **Settings** → **Variables and Secrets** → **Add** → Type 选 **Secret** → 名字 `AUTH_SECRET` → 粘贴值 → 保存 → 重新部署。

---

### ❌ Q4：Gitee 回调报错 — `redirect_uri 不匹配`

**原因（99%）**：Gitee OAuth 应用后台填的「应用回调地址」与实际请求的不完全一致。

**精确对照**：

```
✅ 正确：   https://my-blog.pages.dev/api/auth/gitee/callback
❌ 错误 1：https://my-blog.pages.dev/api/auth/gitee/callback/  （末尾多斜杠）
❌ 错误 2：http://www.my-blog.pages.dev/api/auth/gitee/callback    （http 不是 https）
❌ 错误 3：https://my-blog.pages.dev/api/auth/gitee/callback       （少了 www）
❌ 错误 4：https://my-blog.pages.dev/gitee/callback           （路径少了 /api/auth）
```

---

### ❌ Q5：上传视频后进度条拖动要重下整个视频（Range 不生效）

**排查 3 点**：
1. 确认是通过 `/r2/[key]` 代理访问的 R2 文件（`storage.ts` 默认会拼这个路径），代理路由自动支持 Range
2. 视频文件格式：上传前 `ffmpeg` 处理时一定要加 `-movflags +faststart`，把 moov atom 移到文件头，浏览器才能秒开并正确发 Range：
   ```bash
   ffmpeg -i input.mp4 -c:v libx264 -crf 28 -c:a aac -movflags +faststart -vf "scale=-2:720" out.mp4
   ```
3. Cloudflare Cache Rules 别把视频 mp4 设成不缓存一切（默认配置 OK，别瞎改 Cache-Control no-store）

---

### ❌ Q6：发布作品后台 403 无权限 / 被重定向到首页

**三层权限检查**（middleware → API → Navbar 隐藏），只要有一层不过就会拦：

| 检查点 | 怎么确认 | 修复 |
|---|---|---|
| ① 你登录了没？ | 顶部导航栏左侧显示名字还是「登录」 | 点登录先走一次 OAuth |
| ② 用户名在白名单吗？ | `ALLOWED_USERNAMES=Vvv1940905115,dataspac` 逗号分隔，**大小写敏感**！ | 在 `wrangler.jsonc` 的 `vars` 里修正你的 login 名 |
| ③ 环境变量生效了吗？ | Dashboard → **Workers & Pages** → **my-blog** → **Settings** → **Variables and Secrets** 确认读到了 `ALLOWED_USERNAMES` | 改完变量一定要**重新部署**（`npm run cf:deploy` 或 push 触发） |

---

### ❌ Q7：手机访问样式错乱 / 横向滚动条

**最常见 3 原因**：
1. **没写 viewport meta**：本项目 [app/layout.tsx](app/layout.tsx#L24-L30) 已通过 Next.js `viewport` 导出标准配置，确认你打开的是线上最新部署。
2. **硬编码宽度**：某处组件你自己改了 `w-[640px]` 这种固定宽度 → 改成 `max-w-[640px] w-full`。
3. **缓存**：手机浏览器缓存了旧版 CSS，微信内置浏览器 / Safari 手动清除缓存或开无痕模式。

---

### ❌ Q8：R2 上传后访问 `/r2/xxx.jpg` 返回 404

**排查**：
1. R2 binding 名是不是严格 `UPLOADS`？
2. `NEXT_PUBLIC_USE_CF_STORAGE` 是否设为 `true`？
3. 直接上 Cloudflare Dashboard → **R2** → 点 `my-blog-uploads` 桶 → 确认文件真实存在（文件名 / key 正确，大小写敏感）
4. Worker 重新部署一次（`npm run cf:deploy` 或 push 触发 Workers Builds）

---

### ❌ Q9：Workers Builds（Git 自动构建）`npm ci` 安装依赖失败 — `lockfile` 报错

**原因**：你改了 `package.json`（比如加依赖、改版本）但忘了 push 同步更新的 `package-lock.json`。

**修复**：
```bash
npm install              # 本地重算 lockfile
git add package-lock.json package.json
git commit -m "chore: sync package-lock with dependencies"
git push
```
**不要**删 `package-lock.json`，Workers Builds 默认跑 `npm ci`，没有 lockfile 会失败或构建结果不确定。

---

### ❌ Q10：D1 操作报错 — `no such column: email`（users 表缺列）

**根因**：SQLite 的 `ALTER TABLE ADD COLUMN` **不支持 UNIQUE 约束**！之前代码里带 UNIQUE 的补列语句会静默失败，加上 try-catch 把错误吞了 → email / gender / region / email_verified 这 4 列从未被补上。

**修复**（已在 `lib/account.ts` 的 `ensureAccountTables()` 内修复）：
1. 用 `PRAGMA table_info(users)` 先查现有列名集合，精准判断哪些列缺失
2. ALTER 时不带 UNIQUE（兼容 SQLite 限制）
3. 所有 users 表相关函数入口都调 `await ensureAccountTables()`，每次请求都会检查并补列

**紧急手动修复**（wrangler auth 过期时用 Dashboard SQL Editor）：
```sql
ALTER TABLE users ADD COLUMN email TEXT COLLATE NOCASE;
ALTER TABLE users ADD COLUMN gender TEXT DEFAULT '';
ALTER TABLE users ADD COLUMN region TEXT DEFAULT '';
ALTER TABLE users ADD COLUMN email_verified INTEGER DEFAULT 0;
```
部署最新代码后，Cloudflare 会在第一次请求时自动执行这些 ALTER。

---

### ❌ Q11：`/u/精神小伙` 公共主页简介显示「暂无简介」但 `/profile` 有值

**根因**：`ALLOWED_USERNAMES` 有多个值（如 `Vvv1940905115,dataspac`），旧代码用 `.values().next().value` 只取了第一个（可能是 Gitee UID 而非 login），但 users 表里 username 存的是 Gitee login（`dataspac`）→ 查不到真实资料 → 返回空 bio 的虚拟资料。

**修复**（已在 `app/api/users/[username]/route.ts` 内修复）：
用 `WHERE LOWER(username) IN (?, ?)` 遍历所有白名单 login，找到 users 表里真实存在的那条记录。

---

## 10. 安全设计

本项目在安全上采用「多层防御」策略，共 18 项保护：

| 防护层 | 说明 |
|---|---|
| 1️⃣ 白名单访问控制 | `ALLOWED_USERNAMES` 环境变量动态配置，不硬编码用户名 |
| 2️⃣ 三层路由守卫 | ① middleware.ts 路径拦截 → ② 每个 /api/admin/* 二次校验 → ③ Navbar 动态隐藏入口 |
| 3️⃣ Cookie 安全 | `httpOnly: true` / `secure: true` / `sameSite: lax` / 7 天过期 / Web Crypto HMAC-SHA256 防篡改 |
| 4️⃣ OAuth CSRF | state 参数存在同名 Cookie，回调校验一致性，5 分钟过期 |
| 5️⃣ 文件上传三重校验 | ① 白名单权限 → ② 大小限制：视频 300MB / 图片 20MB → ③ **魔数校验**（读文件头字节判断真实类型，防 txt 改 .jpg 伪造） |
| 6️⃣ 全路径安全头 | `next.config.mjs` 全站注入静态头：HSTS / X-Frame-Options DENY / X-Content-Type-Options nosniff / Referrer-Policy / Permissions-Policy / COOP/CORP/COEP 全套；**CSP 已迁移至 middleware 每请求动态生成**（见 1️⃣6️⃣） |
| 7️⃣ 按 IP 限流 | `lib/rate-limit.ts` 端点级限流：留言 10 次/分、上传 5 次/分、点赞 20 次/分 |
| 8️⃣ Zod Schema 校验 | 所有 API 入参通过 zod schema 校验，拒绝畸形请求 |
| 9️⃣ 评论/留言 XSS | 评论内容 React 渲染不做 innerHTML；留言通过邮件 API 发送前转义 |
| 🔟 根域 301 跳转 | `my-blog.pages.dev → www.my-blog.pages.dev`，避免 Cookie 跨子域问题 |
| 1️⃣1️⃣ 加密变量存储 | 所有 Secrets（AUTH_SECRET / OAuth）通过 `wrangler pages secret put` 或 Dashboard **Variables and Secrets** 加密存储 |
| 1️⃣2️⃣ 后台鉴权 | 后台页与所有管理 API 仅认可 `ALLOWED_USERNAMES` 白名单内的 OAuth 身份（middleware 拦截 + 每个接口再校验一次）；**后台二次验证（MFA / TOTP）已按需求移除** |
| 1️⃣3️⃣ 后台闲置自动登出 | 后台页面闲置 15 分钟自动登出（`IdleLogout` 组件 → `/api/logout` 清除登录 Cookie） |
| 1️⃣4️⃣ 操作审计日志 | 登录 IP / 时间 / 设备 / 地理位置与后台增删改操作全部落库（D1 `audit_logs`），安全中心页可查 |
| 1️⃣5️⃣ 高危操作二次确认 | 评论删除等高危操作改为样式化确认弹窗，防误触 |
| 1️⃣6️⃣ CSP script nonce（SEC-001） | CSP 由 `middleware.ts` 每请求生成随机 nonce 注入，生产环境 `script-src` 以 `nonce-xxx` 取代 `'unsafe-inline'`，Next.js 框架脚本自动打 nonce，阻断注入的内联脚本执行 |
| 1️⃣7️⃣ 写接口同源校验 | 所有非 GET/HEAD/OPTIONS 的 `/api/*` 请求在 middleware 校验 Origin / Referer 同源（自身源 + `APP_ORIGIN` 白名单），不匹配返回 403，作为会话 Cookie SameSite=Lax 之外的 CSRF 纵深防御 |
| 1️⃣8️⃣ 异常登录检测与主动告警 | 每次登录与历史成功登录（最近 200 条）比对设备 / 地区 / IP，命中新特征即在安全中心标记 ⚠ 琥珀色徽标并**即时发送红色告警邮件**；正常登录不发电邮（降噪），首次登录建立基准不误报 |

---

## 11. 性能与可访问性优化

围绕 PageSpeed Insights 的 LCP / TBT / CLS / a11y 做过一轮系统优化：

| 指标 | 优化手段 | 涉及文件 |
|---|---|---|
| **LCP** | 首卡作品图 `priority` 预载 + `fetchPriority=high`，直连 R2 原路径（跳过多一跳的图片优化器） | [WorksVideoCard.tsx](components/WorksVideoCard.tsx) |
| **LCP** | `/r2/` 图片 `.webp` 孪生回退：同名 `.webp` 存在则优先回源（最大 1221KB → 54KB） | [r2/[key]/route.ts](app/r2/[key]/route.ts)、[imageMeta.ts](lib/imageMeta.ts) |
| **LCP** | 站名 logo 按 28 / 64px 拆分小文件，导航栏加载约省 129 KiB | public/logo-32.png、public/logo-64.png |
| **TBT** | i18n 三语字典按语言拆分（`lib/i18n/{zh,hk,en}.ts`），非当前语言懒加载，首屏同步 JS 约减 80KB | [lib/i18n](lib/i18n/)、[i18n.ts](lib/i18n.ts) |
| **TBT** | 品牌图标表 core/full 拆分，86 个全量图标按需补载 | [BrandIcon.tsx](components/BrandIcon.tsx) |
| **TBT** | 关于页留言 / 关注 / 产品板块 `next/dynamic` 动态加载，不进初始脚本清单 | [HomeSections.tsx](components/HomeSections.tsx) |
| **CLS** | 正文图片 SSR 阶段从 R2 按 Range 读文件头解析 PNG / GIF / WebP / JPEG 尺寸并注入 width/height（按 URL 缓存），消除 PSI「图片缺少明确宽高」诊断 + 防布局偏移 | [imageMeta.ts](lib/imageMeta.ts)、[MdxContent.tsx](components/MdxContent.tsx) |
| **Speed Index** | 首张正文图 eager 低优先级，与封面并行加载 | [MdxContent.tsx](components/MdxContent.tsx) |
| **a11y** | 页面标题层级修正（消除 PSI 标题降序违规）、评论区 / 视频页对比度 gray-400→gray-500、登录链接补下划线（不只靠颜色辨识） | 关于 / 文章页等 |

---

## 快速部署备忘（墙裂推荐截图保存）

```
┌──────────────────────────────────────────────────────────────────────┐
│  Cloudflare Pages 部署（当前生产，next-on-pages + Git 集成）            │
├──────────────────────────────────────────────────────────────────────┤
│  1. wrangler d1 create my-blog-db
│  2. wrangler r2 bucket create my-blog-uploads
│  3. for f in ./migrations/*.sql; do                                  │
│        wrangler d1 execute my-blog-db --remote --file="$f"; done
│  4. Dashboard → Workers & Pages → Pages → 连接 Git 仓库 my-blog
│        构建命令 npx @cloudflare/next-on-pages@1
│        输出目录 .vercel/output/static
│  5. Settings 绑定 D1(DB)/R2(UPLOADS) + 环境变量
│        （AUTH_SECRET / ALLOWED_USERNAMES / GITEE 凭据 / 邮件凭据）
│  6. push main 自动部署 → ✅ https://my-blog.pages.dev
│  应急直传（webhook 断裂时）：
│        npx @cloudflare/next-on-pages@1
│        npx wrangler pages deploy .vercel/output/static \
│            --project-name=my-blog --branch=main
└──────────────────────────────────────────────────────────────────────┘
```

---

## 更新记录

| 日期 | 变更 |
|---|---|
| 2026-12-02 | **全站评论区修复 + 公共主页打通 + 简介可编辑**：① 评论输入框改公众号式（头像+输入框+内嵌发送）；② 评论区支持「删除自己的评论」（登录用户）+ creator 删全部；③ 头像组件默认支持点击看原图 + 渐变色 fallback；④ 评论区名字：自己跳 `/profile`，别人跳 `/u/[username]`；⑤ 站长显示名白名单（`['精神小伙']`）自动翻译为 `creator`/真实 login 查 works/users 表；⑥ `/profile` 和 `/u/[username]` 站长本人均可编辑简介（`PATCH /api/me/profile`）；⑦ EngagementBar 移到文章/视频详情页主内容列最底部；⑧ MarkdownEditor 砍源码模式，纯富文本（公众号式，turndown HTML→Markdown） |
| 2026-12-02 | **ESLint `no-empty` + SQLite ALTER TABLE UNIQUE + ownerUsernames 单值** 三连修复：① catch {} 空块加 `/* 忽略 */` 注释过 ESLint（Cloudflare build 严格 lint）；② SQLite ALTER TABLE ADD COLUMN 不支持 UNIQUE，导致 email/gender/region/email_verified 四列从未补上（try-catch 静默吞错）→ 改用 PRAGMA table_info 逐列检查 + ALTER 不带 UNIQUE + 所有 users 函数入口补 ensureAccountTables；③ `ownerUsernames.values().next()` 只取白名单第一个值，users 表里存的是第二个 login → 改用 `IN (?, ?)` 遍历全部白名单值 |
| 2026-11-29 | **README.md 全量校准**：移除 GitHub OAuth 所有提及（变量模板 / 对照表 / OAuth 创建章节 / API auth 路由描述）；更新首页描述为与 `/about` 共用 `AboutPage`；补充 D1 迁移 `0008_works_platform.sql`（bilibili_url/youtube_url/aspect_ratio）和 `0009_user_profile.sql`（gender/region/owner_id 回填）；目录树补充 `lib/video-parser.ts`、`lib/site.ts`、`components/LegalContent.tsx`；删除 `RechargeService.tsx`、`ProductSection.tsx` 已弃用描述；部署迁移命令改为 glob `for f in ./migrations/*.sql` 自动覆盖；邮件说明更新为「仅 Resend，MailChannels 已移除」 |
| 2026-11-29 | **GitHub 登录完全移除**：删除 `/api/auth/github/*` 路由、`GITHUB_CLIENT_ID`/`GITHUB_CLIENT_SECRET` 环境变量读取、登录页 GitHub 按钮；全站仅保留 Gitee 单一 OAuth 通道 |
| 2026-11-29 | **视频平台自动解析 + 管理后台自动回填**：新增 `lib/video-parser.ts` 公共模块（B站/YouTube 链接 → 标题/封面/时长），管理后台发布页输入平台链接自动拉取元信息；新增 D1 迁移 0008 扩展 works 表支持双平台 URL + 视频比例标记；新增 `PlatformVideoPlayer`（B站/YouTube Tab 切换，仅 16:9 横版）和 `SmartVideoPlayer` 自动识别入口 |
| 2026-11-29 | **首页大改 + 暗色模式 + 导航栏重构**：首页四板块（关注/产品/充值/留言）全部移除，改为与 `/about` 共用 `AboutPage` 组件（技术栈标签 + 合作方向列表）；新增暗色模式（中性灰阶配色，三层灰度 #161616/#1F1F1F/#242424）；导航栏改为三列独立布局（Logo/菜单/操作区），Gitee 图标固定显示 |
| 2026-11-28 | 物理删除邮箱登录注册残留文件：7 个 `/api/auth/email/*/route.ts` + `lib/email-auth.ts` + `lib/email-token.ts`（共 9 个）。清理 `.next/types/app/api/auth/email/` 旧类型声明；README API 数校准为 **36 个端点**。`tsc --noEmit` 通过、源码残留引用 0 |
| 2026-11-28 | 按站长要求移除邮箱登录注册，仅保留 Gitee OAuth：登录页删除邮箱表单与模式切换，只留 Gitee 按钮 + 协议勾选；7 个 `/api/auth/email/*` 接口统一停用返回 410（文件保留占位，未物理删除）；三语 `login.desc` 改为「使用 Gitee 登录」。实测 7/7 PASS |
| 2026-11-28 | 邮箱验证链路体验修复：验证成功改跳 `/login?verified=1`（首页 `redirect("/works")` 会丢参数）；未验证登录停在登录页显示提示 + 重发 / 进入站点按钮；私信页优先显示后端中文 message 并补齐 `account.EMAIL_NOT_VERIFIED` 三语文案；清理废弃的 `login.existingNotice` |
| 2026-11-28 | 邮箱域名白名单扩展至 12 个（新增 126 / 139 / foxmail / sina / sohu / outlook / hotmail / yahoo / icloud），红字提示简化为「仅支持主流邮箱（QQ / 163 / 126 / Gmail / Outlook 等）」，前后端与三语文案同步 |
| 2026-11-28 | 按站长要求取消注册接口的防枚举软成功：已注册邮箱 / 并发唯一约束冲突一律返回 409「该邮箱已注册，不能重复注册」，前端改为红色报错，不再签发登录 Cookie；mock D1 实测 2/2 PASS。代价：接口会暴露邮箱是否已注册 |
| 2026-11-28 | 邮箱注册体验补齐：新增验证邮件重发接口与按钮；密码强度实时提示（弱 / 中 / 强）；注册成功引导改为明确「已自动登录 + 验证后解锁私信」；已注册邮箱改为软成功响应防枚举；注册后端密码门槛补齐为 8 位。README API 数校准为 **43 个端点** |
| 2026-11-28 | 邮箱登录注册安全加固：去掉注册验证码，改为注册后异步邮件验证链接（未验证禁发私信）+ 密码重置流程；修复邮箱账号用户名撞白名单可进后台的越权漏洞（创作者判定强制校验 OAuth provider）；注册/登录/发信/重置接 KV 双维度限流，登录假哈希防时序枚举；密码 ≥8 位 + 确认密码 + 显示切换；PBKDF2 升至 21 万次；Cookie `secure` 按环境判断；审计日志覆盖邮箱注册/登录；migrations/0005 补齐 email/avatar/gender/region/email_verified。README 统计校准为 **42 个 API 端点 · 23 个页面路由** |
| 2026-11-27 | 视频/文章详情页重构为三栏布局：左侧操作按钮（喜欢 / 不喜欢 / 分享，`ActionBar`）+ 右侧推荐栏（含搜索框，`RecommendedArticles`），搜索回车跳转 `/works?type=&q=`；暗色主题 CSS 变量按实测色值重调；新增 `SmartVideoPlayer`（自动识别 mp4 / B站 / YouTube）、`PlatformVideoPlayer`、`ShareMenu`、`AboutPage`、`FollowerCharts` 等组件 |
| 2026-10-01 | 首页 `/` 由 307 跳转改为真页面（SEO 修复）：新增 `components/SiteIntro.tsx`，首页与 `/about` 共用同一份内容；首页 `title` 用 `absolute` 直取「精神小伙部落 - VPS · AI · 剪片 · 全栈自学」、`description` 取 `site.desc`、`canonical = /`；`/about` 的 `canonical` 改为 `/` 并移出 sitemap，sitemap 首条补上 `/`（priority 1.0）。修复搜索引擎把首页标题显示成「关于 \| 精神小伙部落」的问题；统计数字复核无变化（86 个资源 · 2 大类 9 子类 · 34 个 API 端点 · 20 个页面路由） |
| 2026-09-30 | 资源工具新增 **Dify 创作者中心**（`creators.dify.ai/dashboard/templates`）与 **SkillHub**（`skillhub.cn`），图标均取自各自站点官方 favicon 并本地化；README 数据校准（86 个资源 · 2 大类 9 子类 · 34 个 API 端点 · 20 个页面路由），新增 [6.4 资源工具维护规范](#64-资源工具维护规范新增资源--官方图标) |

---

## License

MIT © Brion
