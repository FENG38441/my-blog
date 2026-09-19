# 创作者个人博客系统（Next.js + Cloudflare Pages 全栈部署）

> 一个全功能的创作者个人博客：**视频 + 文章作品发布、GitHub / Gitee 第三方登录、访客留言、作品点赞 & 评论、资源工具导航、中英双语切换**，100% 跑在 Cloudflare Pages + D1 + R2 全栈 Edge 运行时。
>
> 移动端适配：**纯 CSS 响应式**（无 UA 检测 / 无自动跳转 / 无手机分站），手机与电脑访问**同一个 URL**，靠 Tailwind 断点自适应排版。
>
> 线上演示：🌐 https://www.bfbrion.top （默认分配域名：https://my-blog-1vf.pages.dev

---

## 目录

1. [技术栈](#技术栈)
2. [功能模块清单](#功能模块清单)
3. [快速开始（本地开发）](#1-快速开始本地开发)
4. [环境变量详解](#2-环境变量详解)
5. [部署到 Cloudflare Pages（完整版）](#3-部署到-cloudflare-pages完整版)
6. [OAuth 应用创建详解](#4-oauth-应用创建详解)
7. [D1 数据库迁移](#5-d1-数据库迁移)
8. [移动端响应式适配说明](#6-移动端响应式适配说明)
9. [项目目录结构](#7-项目目录结构)
10. [npm Script 速查表](#8-npm-script-速查表)
11. [常见问题 FAQ（故障排查）](#9-常见问题-faq故障排查)
12. [安全设计](#10-安全设计)

---

## 技术栈

| 层级 | 技术 | 说明 |
|---|---|---|
| 框架 | **Next.js 14.2.5 (App Router)** | 全栈 React，Edge Runtime 兼容 |
| 语言 | **TypeScript 5.5** | 严格类型安全 |
| 样式 | **Tailwind CSS 3.4** | 原子化 CSS，自定义断点 xs(380)/sm(640)/md(768)/lg(1024) |
| 部署 | **Cloudflare Pages** + `@cloudflare/next-on-pages 1.13` | 无服务器边缘函数 + 静态 CDN |
| 数据库 | **Cloudflare D1 (SQLite)** | 作品 / 留言 / 点赞 / 评论 |
| 对象存储 | **Cloudflare R2** | 视频 / 图片上传（10GB 免费） |
| 登录鉴权 | **Web Crypto HMAC + Cookie** + OAuth | 自研无第三方 SDK；支持 GitHub & Gitee |
| 视频播放 | `react-player` + **Range 206 Partial Content** | 流式分段播放，支持进度条拖动 |
| Markdown | `next-mdx-remote` + `remark-gfm` + `highlight.js` | 文章正文 + 代码高亮 |
| 邮件通知 | **Resend API** / MailChannels / SMTP 三选 | 访客留言同步发邮件 |
| 限流 | 内存 RateLimiter | 每个 IP 按端点粒度限流 |
| 图标 | `simple-icons 16` + favicon.im CDN | 81 个官方品牌 Logo |
| 数据校验 | `zod 4` | API 入参校验 |

---

## 功能模块清单

### 🎨 前端页面（20 个路由）

| 路径 | 页面 | 登录要求 | 说明 |
|---|---|---|---|
| `/` → `/home` | 首页 | 否 | Hero 展示 + 最新作品 6 篇 |
| `/about` | 关于我 | 否 | 个人介绍（Reveal 渐显） |
| `/works` | 作品总览 | 否 | Tabs 切换 全部/视频/文章 + 横滑筛选 |
| `/works/videos` | 视频作品 | 否 | 响应式网格 1/2/3 列 |
| `/works/articles` | 文章作品 | 否 | 响应式网格 1/2/3 列 |
| `/videos/[slug]` | 视频详情 | 否 | 播放器 + 描述 + 相关视频 3 条 |
| `/works/articles/[slug]` | 文章详情 | 否 | MDX 正文 + 标签 + 代码高亮 |
| `/resources` | 资源工具导航 | 否 | 81 个品牌图标 5 大类 7 子类 |
| `/contact` | 访客留言 | 否 | 表单 → 邮件通知 + D1 存库 |
| `/login` | OAuth 登录 | 否 | GitHub / Gitee 双按钮 |
| `/profile` | 个人资料 | 需登录 | 从 OAuth 拉取用户信息、仓库、组织 |
| `/publish` | 发布作品 | 白名单 | 视频 / 文章切换，Markdown 实时预览 |
| `/mgmt-7f3a-9b2c/works` | 作品管理 | 白名单 | 状态筛选 / 上下架 / 编辑 / 删除 |
| `/mgmt-7f3a-9b2c` | 留言管理 | 白名单 | 回复访客留言 |

### 🔧 后端 API（15+ 端点，Edge Runtime）

| 方法 | 路径 | 说明 | 权限 |
|---|---|---|---|
| GET | `/api/works` | 公开作品列表 | 公开 |
| GET/POST | `/api/works/[id]` | 作品详情 | 公开 |
| POST | `/api/works/[id]/like` | 点赞 / 取消 | 登录 |
| GET/POST | `/api/works/[id]/comments` | 评论列表 / 提交 | 登录 |
| POST | `/api/contact` | 留言提交 | 公开 |
| POST | `/api/contact/[id]` | 留言回复 | 白名单 |
| POST | `/api/upload` | 文件上传（视频/图片） | 白名单 |
| GET/POST | `/api/admin/works` | 作品管理 CRUD | 白名单 |
| PATCH/DELETE | `/api/admin/works/[id]` | 作品更新/删除 | 白名单 |
| GET | `/api/auth/github` | 发起 GitHub 授权 | 公开 |
| GET | `/api/auth/github/callback` | GitHub 回调 | 公开 |
| GET | `/api/auth/gitee` | 发起 Gitee 授权 | 公开 |
| GET | `/api/auth/gitee/callback` | Gitee 回调 | 公开 |
| GET | `/api/login` | 当前会话查询 | 公开 |
| POST | `/api/logout` | 登出 | 公开 |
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

> **Windows 用户特别提示**：Windows 下 `next-on-pages` 构建需要 fs.symlinkSync 权限（开发者模式或管理员运行终端），若报 `EPERM: operation not permitted on symlink`，本项目已内置 `patch-symlink.cjs` 自动回退到复制文件，也可用 `deploy.js` 构建脚本。

### 1.2 克隆 & 安装依赖

```bash
git clone https://github.com/Vvv1940905115/my-blog.git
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

# 改成你自己的 GitHub login 名（这样才能访问发布后台）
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

---

## 2. 环境变量详解

### 2.1 快速对照表（按必填程度）

| 变量 | 类型 | 必填 | 本地默认值 | 说明 |
|---|---|---|---|---|
| **`AUTH_SECRET`** | Secret | ✅ | - | ≥32 位随机 hex，Cookie 签名密钥 |
| **`ALLOWED_USERNAMES`** | Normal | ✅ | - | 白名单用户名，逗号分隔（GitHub + Gitee 都认） |
| `NEXT_PUBLIC_USE_CF_STORAGE` | Normal | 推荐 | `false` | `false`=本地 / `true`=Cloudflare D1+R2 |
| `GITHUB_CLIENT_ID` | Normal | ⭕ | - | 留空则登录页不显示 GitHub 按钮 |
| `GITHUB_CLIENT_SECRET` | Secret | ⭕ | - | 与上面成对 |
| `GITEE_CLIENT_ID` | Normal | ⭕ | - | 留空则不显示 Gitee 按钮 |
| `GITEE_CLIENT_SECRET` | Secret | ⭕ | - | 与上面成对 |
| `MAIL_API_URL` | Normal | ⭕ | `https://api.resend.com/emails` | 留言邮件 API 端点 |
| `MAIL_API_KEY` | Secret | ⭕ | - | Resend API Key |
| `MAIL_TO` | Normal | ⭕ | - | 留言收件邮箱（你的） |
| `MAIL_FROM` | Normal | ⭕ | `onboarding@resend.dev` | 发件邮箱（Resend 域名验证后改自己域名） |
| `MAILCHANNELS_ENABLED` | Normal | ⭕ | - | 填 `true` 启用 MailChannels（Cloudflare 免费方案） |
| `NODE_ENV` | Normal | 推荐 | - | 生产填 `production` |

### 2.2 环境变量模板（完整）

复制 `.env.example` 后参考下面逐项填：

```ini
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
#  1. 核心安全（2 个必填，缺一不可）
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
AUTH_SECRET=___________________________________________ （填 ≥32 位随机 hex）
ALLOWED_USERNAMES=你的GitHub用户名,你的Gitee用户名

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
#  2. GitHub OAuth（不用就留空）
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
#  3. Gitee OAuth（不用就留空）
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
GITEE_CLIENT_ID=
GITEE_CLIENT_SECRET=

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
#  4. 留言邮件通知（三选一，不用就留空）
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
#     A. Resend（推荐，Edge 兼容，100 封/月免费）
MAIL_API_URL=https://api.resend.com/emails
MAIL_API_KEY=___________________________
MAIL_TO=your-email@qq.com
MAIL_FROM=onboarding@resend.dev

#     B. MailChannels（Cloudflare 免费，需域名 SPF 验证）
# MAILCHANNELS_ENABLED=true
# MAIL_TO=your-email@qq.com
# MAIL_FROM=blog@你的域名

#     C. SMTP（仅本地 Node.js 开发，线上 Edge 不支持）
# MAIL_HOST=smtp.qq.com
# MAIL_PORT=465
# MAIL_SECURE=true
# MAIL_USER=your-email@qq.com
# MAIL_PASS=____________（邮箱授权码，不是密码）
# MAIL_TO=your-email@qq.com
# MAIL_FROM=your-email@qq.com

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
#  5. 存储开关
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
NEXT_PUBLIC_USE_CF_STORAGE=false
# 本地开发保持 false；部署到 Cloudflare Pages 后设为 true
```

---

## 3. 部署到 Cloudflare Pages（完整版）

> 推荐 **方式 A：Dashboard 连接 Git 自动部署**（push main 自动构建，零维护）。
>
> 方式 B：命令行手动部署（适合第一次上线或 CI 流程）。

### 3.0 前置准备（3 件事）

1. **注册 Cloudflare 账号**：https://dash.cloudflare.com/sign-up
2. **（可选）添加域名**：如果要用自己的域名（如 www.bfbrion.top），把域名 NS 服务器切到 Cloudflare。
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
npx wrangler d1 execute my-blog-db --local  --file=./migrations/0001_init.sql
npx wrangler d1 execute my-blog-db --local  --file=./migrations/0002_add_owner_status.sql

# ━━━━━━━━━━ ③ 线上（remote）执行迁移 ⚠️ 部署前一定要跑！ ━━━━━━━━━━
npx wrangler d1 execute my-blog-db --remote --file=./migrations/0001_init.sql
npx wrangler d1 execute my-blog-db --remote --file=./migrations/0002_add_owner_status.sql

# ━━━━━━━━━━ ④ 创建 R2 存储桶 ━━━━━━━━━━
npx wrangler r2 bucket create my-blog-uploads
```

> 📌 **R2 免费额度**：10 GB 存储 + 每月 100 万次 Class A 操作 + 1000 万次 Class B 操作，对个人博客完全够用。

### 3.2 方式 A：Dashboard 连接 Git 仓库自动部署（推荐 ✅）

#### 第 1 步：新建 Pages 项目

1. 登录 Cloudflare Dashboard → 左侧点 **Workers & Pages**
2. 右上角 **Create application** → 顶部切到 **Pages** 标签 → 点 **Connect to Git**
3. 选 GitHub → 授权仓库 `Vvv1940905115/my-blog` → **Begin setup**

#### 第 2 步：填写 Build & deployments 构建配置（⚠️ 不要填错）

| 输入框 | 填什么 | 说明 |
|---|---|---|
| **Project name** | `my-blog`（随意但最好和 wrangler.jsonc 一致） | 决定默认分配域名 `{project}.pages.dev` |
| **Production branch** | `main` | 保持默认 |
| **Framework preset** | 选 **Next.js** | 会自动填对部分字段 |
| **Build command** | `npm run build && npm run cf:build` | 先 `next build`，再 `next-on-pages` 转 Pages 格式 |
| **Build output directory** | `.vercel/output/static` | 填这个！**绝对不能填 `.next`！** |
| **Root directory** | `/`（留空） | 如果仓库不是根目录才填 |
| **Environment variables (advanced)** | 👇 下面一堆，展开 Add variables 一个个加 |

#### 第 3 步：在 Environment variables 里加下面一堆变量

> 🌳 **位置说明**：Environment variables (advanced) 就在 Build command 输入框下面，是个可折叠区块，点「Add variable」绿色按钮逐个添加。
>
> 分 **2 种**：
> - Normal（普通变量）：所有人可见，用在非敏感内容
> - Encrypt（加密变量 / Secrets）：敏感数据，保存后无法再看到明文（Cloudflare 建议：AUTH_SECRET / OAuth Client Secret / MAIL_API_KEY 一定要加密）

**✅ 普通变量（9 个）：**

```bash
ALLOWED_USERNAMES       = Vvv1940905115,dataspac
NEXT_PUBLIC_USE_CF_STORAGE = true
NODE_ENV                = production
GITHUB_CLIENT_ID        = ________________________（你的 GitHub OAuth Client ID）
GITEE_CLIENT_ID         = ________________________（你的 Gitee Client ID，不用就空）
MAIL_API_URL            = https://api.resend.com/emails
MAIL_TO                 = 1940905115@qq.com（改成你自己收件邮箱）
MAIL_FROM               = onboarding@resend.dev（Resend 验证域名后改自己的）
```

**🔒 加密变量（至少 2 个，Encrypt 打勾）：**

```bash
AUTH_SECRET             = 32位以上随机字符串（node -e 生成）
GITHUB_CLIENT_SECRET    = ________________________（你的 GitHub OAuth Client Secret）

# 可选加密变量（用到才加）：
GITEE_CLIENT_SECRET     = ________________________
MAIL_API_KEY            = ________________________（Resend API Key）
```

> 💡 **`setup-secrets.mjs` 一键脚本**（可选）：若你在命令行有 CLOUDFLARE_API_TOKEN，直接编辑脚本里 `CONFIG.secrets` 填好值后跑：
> ```bash
> node setup-secrets.mjs
> ```
> 自动把加密变量写入 Pages 项目并触发重新部署。

#### 第 4 步：Save and Deploy 等首次构建

点 **Save and Deploy** → Cloudflare 会开始 `npm install → npm run build → npm run cf:build → 部署`，一般 **2~5 分钟**。

> ❌ 常见首次构建失败原因：
> 1. **Build output directory 填错**（写 `.next` 或 `out`）→ 一定要改成 `.vercel/output/static`
> 2. **package-lock.json 与 package.json 版本不一致**（本机 npm install 过但没 push lockfile）
> 3. **Node.js 版本过低**（Cloudflare 默认 Node 20，一般没问题，可在 Settings → Builds & deployments → Environment variables 加 `NODE_VERSION=20`）

#### 第 5 步（⭐ 最关键！）：绑定 D1 & R2 到 Pages Functions

构建完成还没完，**必须绑定 D1 和 R2，否则 `/api/*` 全报 `Binding "DB" not found` 500 错误**。

🌳 **精确位置**：回到 Pages 项目页面 → 顶部 **Settings** 标签（不是 Cloudflare 全局 Settings，是 Pages 项目自己的 Settings）→ 左侧菜单 **Functions**。

滚到下面按如下 2 次 Add binding：

① **D1 database bindings** → Add binding：

| 字段 | 值 |
|---|---|
| Variable name | 必须填 `DB`（大小写严格） |
| D1 database | 选刚才创建的 `my-blog-db` |

② **R2 bucket bindings** → Add binding：

| 字段 | 值 |
|---|---|
| Variable name | 必须填 `UPLOADS`（大小写严格） |
| R2 Bucket | 选刚才创建的 `my-blog-uploads` |

③ （可选）**Kv namespace bindings / AI bindings**：本项目不需要。

#### 第 6 步：重新部署让绑定生效

绑定配置不会对已经存在的部署自动生效，**必须触发一次重新部署**，3 种方法任选其一：

| 方法 | 操作 |
|---|---|
| ① Git push（推荐） | `git commit --allow-empty -m "redeploy: bind D1/R2" && git push` |
| ② Dashboard Redeploy | Pages 项目 → Deployments → 最新那条点 「⋯」→ **Retry deployment** |
| ③ CLI 触发 | `node setup-secrets.mjs`（脚本最后会自动调 API 触发） |

✅ 完成！你的博客现在可以访问 `https://{project}.pages.dev` 了。

#### 第 7 步（可选）：绑定自定义域名

Pages 项目 → **Custom domains** → **Set up a custom domain** → 输入 `www.bfbrion.top` → 点 **Continue** → Cloudflare 会自动配置 DNS 记录。

如果你把根域名（`bfbrion.top`）也指过来，本项目 `next.config.mjs` 里已经写好 301 跳转：
```
https://bfbrion.top/* → https://www.bfbrion.top/*
```
不用额外配置。

---

### 3.3 方式 B：命令行手动部署

> 适合不想连接 Git、或在 CI/CD 里跑的情况。前提是 `wrangler login` 已登录。

#### 3.3.1 本地构建

```bash
# ① 先做普通 Next 构建
npm run build

# ② 用 @cloudflare/next-on-pages 转成 Pages 格式（核心步骤）
npm run cf:build
```

构建产物输出目录：`.vercel/output/static`（别手改里面的 `_worker.js`！）

#### 3.3.2 `wrangler.jsonc` 配置确认

项目根目录已存在 [wrangler.jsonc](file:///c:/Users/Brion/Desktop/my-blog/wrangler.jsonc)，请核对 3 处：

```jsonc
{
  "$schema": "./node_modules/wrangler/config-schema.json",
  "name": "my-blog",
  "compatibility_date": "2025-01-01",
  "compatibility_flags": ["nodejs_compat"],
  "pages_build_output_dir": ".vercel/output/static", // ← 这里要对

  "d1_databases": [
    {
      "binding": "DB",              // ← 不能变！
      "database_name": "my-blog-db",
      "database_id": "⚠️ 这里填你自己的 D1 database_id！从 wrangler d1 list 查"
    }
  ],
  "r2_buckets": [
    {
      "binding": "UPLOADS",         // ← 不能变！
      "bucket_name": "my-blog-uploads",
      "preview_bucket_name": "my-blog-uploads"
    }
  ],

  // ⚠️ 注意：敏感变量（AUTH_SECRET / CLIENT_SECRET 等）不要写在这里！
  // 它们通过 wrangler secret put 或 Dashboard 加密变量配置
  "vars": {
    "ALLOWED_USERNAMES": "Vvv1940905115,dataspac",
    "NEXT_PUBLIC_USE_CF_STORAGE": "true",
    "NODE_ENV": "production",
    "GITHUB_CLIENT_ID": "Ov23li70SguiKWimekBU",
    "GITEE_CLIENT_ID": "565066cd1a4eec90253bf94103fc53e710e1875a9d893bf7694d65a63a376490",
    "MAIL_API_URL": "https://api.resend.com/emails",
    "MAIL_TO": "1940905115@qq.com",
    "MAIL_FROM": "onboarding@resend.dev"
  }
}
```

#### 3.3.3 手动写入 Secrets（敏感变量）

```bash
# 依次输入（交互式）：
npx wrangler pages project secret put AUTH_SECRET
# > Enter a secret value: 【粘贴 32 位随机 hex】

npx wrangler pages project secret put GITHUB_CLIENT_SECRET
npx wrangler pages project secret put MAIL_API_KEY
# （用到就加：GITEE_CLIENT_SECRET 等）
```

#### 3.3.4 执行部署

```bash
npm run cf:deploy
# 等价于：
# npx next-on-pages && npx wrangler pages deploy .vercel/output/static
```

输出里会有：
```
✨ Deployment complete!
🌐 https://my-blog-xxxxxxx.pages.dev
```

> 🪟 **Windows `EPERM: symlink` 构建失败**？用 `deploy.js` 脚本（已内置 patch-symlink 自动回退复制）：
> ```bash
> node deploy.js
> ```

---

## 4. OAuth 应用创建详解

### 4.1 GitHub OAuth App 5 步创建

1. 浏览器打开：**https://github.com/settings/developers**
2. 左侧选 **OAuth Apps** → 右上角 **New OAuth App**
3. 填表：

| 字段 | 填什么 |
|---|---|
| Application name | `MyBlog 登录`（随意，用户授权页会看到） |
| Homepage URL | `https://www.bfbrion.top` |
| Application description | 可选，写个「我的个人博客第三方登录」即可 |
| **Authorization callback URL** ⚠️ | `https://www.bfbrion.top/api/auth/github/callback` |
| ☑️ Enable Device Flow | **不勾选** |

4. 点 **Register application**
5. 进入详情页：
   - 复制 **Client ID** → 粘贴到环境变量 `GITHUB_CLIENT_ID`
   - 点 **Generate a new client secret** → 立即复制（只显示 1 次！）→ 粘贴到加密变量 `GITHUB_CLIENT_SECRET`

> 🧪 本地调试：临时加个回调地址 `http://localhost:3000/api/auth/github/callback` 也行（建议新建一个专门的 GitHub OAuth App 给本地用，别用生产的）。

### 4.2 Gitee OAuth 应用 5 步创建

1. 打开：**https://gitee.com/oauth/applications**
2. 右上角 **创建应用**
3. 填表：

| 字段 | 填什么 |
|---|---|
| 应用名称 | `MyBlog Gitee 登录` |
| 应用描述 | 可选 |
| 应用主页 | `https://www.bfbrion.top` |
| **应用回调地址** ⚠️⚠️⚠️ | `https://www.bfbrion.top/api/auth/gitee/callback` |
| 权限 | 默认勾选 `user_info`、`emails` 就行，别多勾 |

4. ⚠️ **Gitee 回调地址必须精确匹配**：不能多末尾斜杠、不能写 http、不能少路径（`/api/auth/gitee/callback` 少任何一段都会报 `redirect_uri 不匹配`）。
5. 创建后复制 Client ID + Client Secret。

### 4.3 Resend API Key 创建（邮件通知方案）

1. 注册 https://resend.com
2. 左侧 **API Keys** → **Create API Key**
3. 名字随便，Permission 选 **Full access**（或仅 sending）
4. 复制 key → 存到加密变量 `MAIL_API_KEY`
5. 首次用默认发件人 `onboarding@resend.dev` 测试，后续验证自己域名后换成 `blog@你的域名`（避免进垃圾邮件）。

---

## 5. D1 数据库迁移

所有迁移 SQL 在 [migrations/](file:///c:/Users/Brion/Desktop/my-blog/migrations/) 目录。

| 文件 | 功能 |
|---|---|
| `0001_init.sql` | 创建 4 张表：works / messages / likes / comments |
| `0002_add_owner_status.sql` | 给 works 加 owner_id（归属）和 status（published / draft / unpublished）字段 |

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

[tailwind.config.ts](file:///c:/Users/Brion/Desktop/my-blog/tailwind.config.ts#L9-L16)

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
| **Viewport 移动端标签** | `width=device-width, initialScale=1, viewportFit=cover` | [app/layout.tsx](file:///c:/Users/Brion/Desktop/my-blog/app/layout.tsx#L24-L30) |
| **刘海屏安全区** | `env(safe-area-inset-left/right)` 全局 body padding | [app/globals.css](file:///c:/Users/Brion/Desktop/my-blog/app/globals.css#L582-L607) |
| **iOS 字体防放大** | `-webkit-text-size-adjust:100%`，输入框 `font-size:16px` | globals.css |
| **导航栏** | `md:hidden` 汉堡菜单 + 遮罩 + 外部点击关闭 + 滚动锁定 | [components/Navbar.tsx](file:///c:/Users/Brion/Desktop/my-blog/components/Navbar.tsx#L185-L213) |
| **全局容器** | `px-4 sm:px-6 lg:px-0 max-w-container mx-auto` | layout.tsx |
| **卡片网格** | `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6` | Home、Works、RelatedVideos |
| **Tabs 筛选栏** | `overflow-x-auto + .no-scrollbar`（横滑不显示滚动条） | WorksPageClient、后台作品管理 |
| **最小触控 44×44** | 所有 `<button>` `<input>` 在 `max-width:767px` 强制 `min-height:44px` | globals.css |
| **Hero 头像/标题** | `w-14 sm:w-[72px] md:w-[88px]`，`clamp()` 动态字号 | components/Hero.tsx + globals.css |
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

---

## 7. 项目目录结构

```
my-blog/
├── app/                              # ⭐ Next.js App Router（页面 + API 同目录）
│   ├── about/                        #   /about 关于我
│   │   └── page.tsx
│   ├── api/                          #   📡 API Routes（全 Edge Runtime）
│   │   ├── admin/works/              #     作品管理 CRUD（白名单）
│   │   │   ├── [id]/route.ts
│   │   │   └── route.ts
│   │   ├── auth/                     #     OAuth 登录（github + gitee）
│   │   │   ├── github/callback/route.ts
│   │   │   ├── github/route.ts
│   │   │   ├── gitee/callback/route.ts
│   │   │   └── gitee/route.ts
│   │   ├── contact/                  #     留言 + 回复（白名单）
│   │   │   ├── [id]/route.ts
│   │   │   ├── reply/route.ts
│   │   │   └── route.ts
│   │   ├── login/route.ts
│   │   ├── logout/route.ts
│   │   ├── me/route.ts
│   │   ├── upload/route.ts           #     视频/图片上传 → R2
│   │   └── works/                    #     公开作品 API（点赞/评论）
│   │       └── [id]/(comments | like | route).ts
│   ├── contact/page.tsx              #   /contact 访客留言
│   ├── home/page.tsx                 #   /home 首页（/ 重定向到这）
│   ├── login/page.tsx                #   /login OAuth 登录页
│   ├── mgmt-7f3a-9b2c/               #   ⚡ 创作者后台（路径哈希防扫）
│   │   ├── works/page.tsx            #     作品管理
│   │   └── page.tsx                  #     留言管理
│   ├── profile/page.tsx              #   /profile 个人资料
│   ├── publish/page.tsx              #   /publish 发布作品
│   ├── r2/[key]/route.ts             #   R2 文件代理（Range 支持）
│   ├── resources/page.tsx            #   /resources 资源导航
│   ├── videos/[slug]/page.tsx        #   /videos/xxx 视频详情
│   ├── works/                        #   作品列表
│   │   ├── articles/[slug]/page.tsx  #     文章详情
│   │   ├── articles/page.tsx         #     文章列表
│   │   ├── videos/page.tsx           #     视频列表
│   │   └── page.tsx                  #     作品总览
│   ├── error.tsx                     #   错误边界 UI
│   ├── globals.css                   #   ⭐ 全局样式 + Tailwind + 移动端适配
│   ├── layout.tsx                    #   ⭐ 根布局（viewport、Navbar、Footer）
│   ├── not-found.tsx                 #   404 页面
│   └── page.tsx                      #   / → redirect to /home
│
├── components/                       # React 组件（22 个）
│   ├── AboutContent.tsx              #   关于我（Reveal 渐显）
│   ├── ArticleCard.tsx               #   文章卡片
│   ├── BrandIcon.tsx                 #   官方品牌图标（simple-icons）
│   ├── ContactClient.tsx             #   留言表单（客户端提交）
│   ├── EngagementBar.tsx             #   点赞/评论操作条
│   ├── Footer.tsx                    #   页脚（响应式堆叠）
│   ├── Hero.tsx                      #   首页 Hero（光斑动效）
│   ├── LanguageProvider.tsx          #   中英双语上下文
│   ├── ManageClient.tsx              #   作品管理移动端底部弹窗
│   ├── ManageMessages.tsx            #   留言管理
│   ├── MarkdownPreview.tsx           #   发布页 Markdown 实时预览
│   ├── MdxContent.tsx                #   文章正文 MDX 渲染
│   ├── Navbar.tsx                    #   ⭐ 导航栏（汉堡菜单）
│   ├── ProgressBar.tsx               #   阅读进度条
│   ├── PublishForm.tsx               #   发布表单（视频/文章切换）
│   ├── ResourceCard.tsx              #   资源卡片（品牌色）
│   ├── Reveal.tsx                    #   渐显动画容器
│   ├── VideoCard.tsx                 #   视频卡片
│   ├── VideoPlayer.tsx               #   ⭐ 视频播放器（懒加载+Range）
│   ├── WorksPageClient.tsx           #   作品列表 Tabs 横滑筛选
│   └── WorksVideoCard.tsx            #   作品页视频卡片
│
├── data/                             # 本地开发 JSON 数据（NEXT_PUBLIC_USE_CF_STORAGE=false）
│   ├── user-works.json
│   └── resources.json
│
├── lib/                              # 业务逻辑库（Edge 兼容）
│   ├── auth.ts                       #   认证 & 会话 & 白名单 & Cookie HMAC
│   ├── data.ts                       #   作品数据统一接口（D1 ↔ JSON）
│   ├── db.ts                         #   D1 访问层（带 try-catch 本地回退）
│   ├── engagement.ts                 #   点赞 + 评论
│   ├── file-check.ts                 #   文件上传魔数校验（防伪造）
│   ├── i18n-server.ts / i18n.ts      #   中英双语翻译字典
│   ├── mail.ts                       #   邮件三通道（Resend/MailChannels/SMTP）
│   ├── messages.ts                   #   留言 + 回复
│   ├── rate-limit.ts                 #   按 IP 限流
│   ├── slug.ts                       #   文章 slug 生成（日期+拼音）
│   ├── storage.ts                    #   存储（R2 ↔ public/uploads 回退）
│   └── validation.ts                 #   Zod schema 校验
│
├── migrations/                       # D1 数据库迁移
│   ├── 0001_init.sql                 #   4 张核心表
│   └── 0002_add_owner_status.sql     #   作品归属 & 状态字段
│
├── public/                           # 静态资源
│   ├── _redirects                    #   Pages 重定向（可加自定义规则）
│   └── robots.txt
│
├── .env.example                      # ⭐ 环境变量模板（完整注释）
├── deploy.js                         # ⭐ Windows 一键部署脚本（自动 patch symlink）
├── deploy-pages.js                   # 直接上传 Pages 资产脚本（传 CLOUDFLARE_API_TOKEN）
├── setup-secrets.mjs                 # 加密变量一键写入脚本（Cloudflare API）
├── patch-symlink.cjs                 # Windows symlink EPERM 补丁
├── build-patched.js                  # 旧版 vercel build → next-on-pages 过渡脚本
├── middleware.ts                     # ⚡ 路由守卫（白名单 3 层保护第 1 层）
├── next.config.mjs                   # Next.js 配置（重定向 + 安全头 + CSP）
├── tailwind.config.ts                # Tailwind 断点 xs/sm/md/lg
├── tsconfig.json
├── wrangler.jsonc                    # ⭐ Cloudflare Pages + D1 + R2 配置
├── package.json
├── cf_create.txt                     # wrangler pages project create 历史输出（默认域名参考）
└── README.md
```

---

## 8. npm Script 速查表

| 命令 | 做了什么 | 什么时候用 |
|---|---|---|
| `npm run dev` | `next dev -p 3000` | 日常本地开发 |
| `npm run build` | `next build` | 仅做 Next 构建（检查编译错误） |
| `npm run cf:build` | `npx @cloudflare/next-on-pages` | 把 `.next` 转成 Pages 格式 → 输出 `.vercel/output/static` |
| `npm run cf:deploy` | `cf:build` + `wrangler pages deploy ...` | 方式 B：手动部署到 Pages |
| `npm run cf:dev` | `wrangler pages dev --d1=DB=... --r2=UPLOADS=... -- npm run dev` | 本地开发同时直连云上 D1/R2 |
| `npm run cf:preview` | `cf:build` + `wrangler pages dev ...` | 本地预览完整 Pages 环境 |
| `npm run cf:typegen` | `wrangler types cloudflare-env.d.ts` | 根据 wrangler.jsonc 生成 D1/R2 TS 绑定类型 |
| `npm run lint` | `next lint` | ESLint 检查（推荐 push 前跑一次） |
| `npm start` | `next start` | 本地生产模式启动（一般不用） |

---

## 9. 常见问题 FAQ（故障排查）

### ❌ Q1：构建失败 — `Error: EPERM: operation not permitted, symlink`（Windows 特有）

**原因**：`next-on-pages` 构建时会 `fs.symlinkSync` 创建符号链接，普通用户权限被 Windows 拒绝。

**3 种解决方式（按推荐程度）：**

| 方案 | 操作 |
|---|---|
| ✅ 方案 A（最快） | 直接跑 `node deploy.js`，项目自带 `patch-symlink.cjs` 自动回退到 cpSync 复制目录 |
| ✅ 方案 B（最稳） | 打开「开发者模式」：Windows 设置 → 隐私和安全性 → 面向开发人员 → **开发人员模式** 开启 → 重开终端 |
| 方案 C（临时） | 用管理员权限运行 CMD / PowerShell（不推荐，日常开发别总用管理员） |

---

### ❌ Q2：部署后打开 500 — `Binding "DB" not found: {DB}`

**原因**：Pages Functions 里没绑定 D1 变量名，或变量名不是严格的大写 `DB`。

**精确修复步骤**：

1. Pages 项目 → **Settings**（注意是 Pages 项目子页面的顶部 Settings Tab，不是 Cloudflare 全局 Settings）
2. 左侧选 **Functions**
3. 滚到 **D1 database bindings** → **Add binding**：
   - Variable name：**严格填 `DB`（两个大写字母）**
   - D1 database：选 `my-blog-db`
4. 顺便检查 **R2 bucket bindings** → Add binding → Variable name 严格 `UPLOADS`
5. 一定要 **Redeploy**（Deployments → ⋯ → Retry），绑定不会对旧部署生效

---

### ❌ Q3：登录失败 — `AUTH_SECRET must be set to at least 32 characters`

**原因**：没配置 `AUTH_SECRET` 或长度不够。

**修复**：
```bash
# 生成新的
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
复制 → Cloudflare Pages 项目 → Settings → Environment variables → **Add variable** → 名字 `AUTH_SECRET`，勾 **Encrypt** → 粘贴值 → 保存 → 重新部署。

---

### ❌ Q4：Gitee 回调报错 — `redirect_uri 不匹配`

**原因（99%）**：Gitee OAuth 应用后台填的「应用回调地址」与实际请求的不完全一致。

**精确对照**：

```
✅ 正确：   https://www.bfbrion.top/api/auth/gitee/callback
❌ 错误 1：https://www.bfbrion.top/api/auth/gitee/callback/  （末尾多斜杠）
❌ 错误 2：http://www.bfbrion.top/api/auth/gitee/callback    （http 不是 https）
❌ 错误 3：https://bfbrion.top/api/auth/gitee/callback       （少了 www）
❌ 错误 4：https://www.bfbrion.top/gitee/callback           （路径少了 /api/auth）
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
| ② 用户名在白名单吗？ | `ALLOWED_USERNAMES=Vvv1940905115,dataspac` 逗号分隔，**大小写敏感**！ | 在 Pages Environment variables 里修正你的 login 名 |
| ③ 环境变量生效了吗？ | Dashboard → Pages 项目 → **Deployments** → 点最新 deployment ID → Environment variables 确认读到了 `ALLOWED_USERNAMES` | 改完变量一定要**重新部署** |

---

### ❌ Q7：手机访问样式错乱 — Hero 溢出 / 卡片横向滚动条

**最常见 3 原因**：
1. **没写 viewport meta**：本项目 [app/layout.tsx](file:///c:/Users/Brion/Desktop/my-blog/app/layout.tsx#L24-L30) 已通过 Next.js `viewport` 导出标准配置，确认你打开的是线上最新部署。
2. **硬编码宽度**：某处组件你自己改了 `w-[640px]` 这种固定宽度 → 改成 `max-w-[640px] w-full`。
3. **缓存**：手机浏览器缓存了旧版 CSS，微信内置浏览器 / Safari 手动清除缓存或开无痕模式。

---

### ❌ Q8：R2 上传后访问 `/r2/xxx.jpg` 返回 404

**排查**：
1. R2 binding 名是不是严格 `UPLOADS`？
2. `NEXT_PUBLIC_USE_CF_STORAGE` 是否设为 `true`？
3. 直接上 Cloudflare Dashboard → **R2** → 点 `my-blog-uploads` 桶 → 确认文件真实存在（文件名 / key 正确，大小写敏感）
4. Pages 重新部署一次

---

### ❌ Q9：Cloudflare Pages `npm ci` 安装依赖失败 — `lockfile` 报错

**原因**：你改了 `package.json`（比如加依赖、改版本）但忘了 push 同步更新的 `package-lock.json`。

**修复**：
```bash
npm install              # 本地重算 lockfile
git add package-lock.json package.json
git commit -m "chore: sync package-lock with dependencies"
git push
```
**不要**删 `package-lock.json`，Cloudflare Pages 默认跑 `npm ci`，没有 lockfile 会失败或构建结果不确定。

---

## 10. 安全设计

本项目在安全上采用「多层防御」策略，共 11 项保护：

| 防护层 | 说明 |
|---|---|
| 1️⃣ 白名单访问控制 | `ALLOWED_USERNAMES` 环境变量动态配置，不硬编码用户名 |
| 2️⃣ 三层路由守卫 | ① middleware.ts 路径拦截 → ② 每个 /api/admin/* 二次校验 → ③ Navbar 动态隐藏入口 |
| 3️⃣ Cookie 安全 | `httpOnly: true` / `secure: true` / `sameSite: lax` / 7 天过期 / Web Crypto HMAC-SHA256 防篡改 |
| 4️⃣ OAuth CSRF | state 参数存在同名 Cookie，回调校验一致性，5 分钟过期 |
| 5️⃣ 文件上传三重校验 | ① 白名单权限 → ② 大小限制：视频 300MB / 图片 20MB → ③ **魔数校验**（读文件头字节判断真实类型，防 txt 改 .jpg 伪造） |
| 6️⃣ 全路径安全头 | `next.config.mjs` 里全站注入：HSTS / CSP / X-Frame-Options DENY / X-Content-Type-Options nosniff / Permissions-Policy / COOP/CORP/COEP 全套 |
| 7️⃣ 按 IP 限流 | `lib/rate-limit.ts` 端点级限流：留言 10 次/分、上传 5 次/分、点赞 20 次/分 |
| 8️⃣ Zod Schema 校验 | 所有 API 入参通过 zod schema 校验，拒绝畸形请求 |
| 9️⃣ 评论/留言 XSS | 评论内容 React 渲染不做 innerHTML；留言通过邮件 API 发送前转义 |
| 🔟 根域 301 跳转 | `bfbrion.top → www.bfbrion.top`，避免 Cookie 跨子域问题 |
| 1️⃣1️⃣ 加密变量存储 | 所有 Secrets（AUTH_SECRET / OAuth / MAIL_API_KEY）通过 Cloudflare Pages Encrypt 加密存储，`wrangler.jsonc` 不写明文 |

---

## 快速部署备忘（墙裂推荐截图保存）

```
┌────────────────────────────────────────────────────────────┐
│  Cloudflare Pages 首次部署 8 步走                          │
├────────────────────────────────────────────────────────────┤
│  1. wrangler d1 create my-blog-db                        ←记 ID
│  2. wrangler r2 bucket create my-blog-uploads
│  3. wrangler d1 execute my-blog-db --remote \
│        --file=./migrations/0001_init.sql
│  4. wrangler d1 execute my-blog-db --remote \
│        --file=./migrations/0002_add_owner_status.sql
│  5. Dashboard → Workers & Pages → Create → Pages
│        → Connect Git → Build command:
│        npm run build && npm run cf:build
│        Build output: .vercel/output/static
│  6. Environment variables: ALLOWED_USERNAMES / AUTH_SECRET
│        / NEXT_PUBLIC_USE_CF_STORAGE=true / OAuth IDs...
│  7. Pages 项目 → Settings → Functions
│        D1 binding:  DB = my-blog-db
│        R2 binding:  UPLOADS = my-blog-uploads
│  8. Redeploy → ✅ 访问 {project}.pages.dev
└────────────────────────────────────────────────────────────┘
```

---

## License

MIT © Brion
