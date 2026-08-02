# 创作者个人博客系统（Next.js + Cloudflare Pages）

一个全功能的创作者个人博客，支持**视频/文章发布、GitHub/Gitee OAuth 登录、访客留言、作品点赞评论、资源工具导航**，部署在 Cloudflare Pages（全栈 Edge 运行时）。

---

## 📦 技术栈

| 层级 | 技术 | 说明 |
|---|---|---|
| 框架 | Next.js 14 (App Router) | 全栈 React 框架，Edge Runtime 兼容 |
| 样式 | Tailwind CSS 3 + TypeScript | 类型安全的原子化 CSS |
| 部署 | Cloudflare Pages | 无服务器边缘函数 |
| 数据库 | Cloudflare D1 (SQLite) | 作品/ 数据 | 本地开发回退到 data/*.json |
| 对象存储 | Cloudflare R2 | 视频/图片上传存储 | 本地开发回退到 public/uploads |
| 登录鉴权 | 自研 Web Crypto HMAC + Cookie | GitHub OAuth + Gitee OAuth | 无第三方 SDK，纯 Web 标准 |
| 视频播放 | react-player + Range 请求 | 流式分段播放 206 | 支持进度条拖动 |
| 图标 | simple-icons + 远程 favicon | 81 个官方品牌 Logo |
| 邮件 | Resend API / MailChannels / SMTP | 留言邮件通知 |
| 限流 | 内存速率限制器 | 每个 IP 按端点限流 |

---

## 🎯 功能模块

### 1. 作品管理（仅白名单用户）
- **作品类型**：视频 (video) / 文章 (article)
- **路由**：
  - 前端：`/mgmt-7f3a-9b2c/works`（作品管理）、`/publish`（发布新作品）
  - API：`/api/admin/works`（列表/创建）`、`/api/admin/works/[id]`（更新/删除）
- 权限：三层防护
  1. **Middleware 路由守卫** ([middleware.ts](middleware.ts)）— 拦截受保护路径
  2. **API 白名单二次校验** — 每个 `/api/admin/* 端点独立校验
  3. **前端 Navbar 隐藏入口** — 非白名单用户看不到「作品管理」菜单
- **支持字段：标题、分类、子分类、标签（JSON 数组）、封面图、视频 URL、时长、文章正文（Markdown）、状态（published/draft/unpublished）

### 2. OAuth 登录（GitHub + Gitee）
- **路由**：
  - 发起授权：`/api/auth/github`、`/api/auth/gitee`
  - 回调处理：`/api/auth/github/callback`、`/api/auth/gitee/callback`
  - 会话：`myblog_visitor` Cookie（HMAC-SHA256 签名，7 天有效期）
- **GitHub OAuth 配置：**
  - Scope：`read:user user:email`（读取个人信息 + 查看邮箱）
  - 参数：`prompt: consent` —— 强制每次显示授权页
- **Gitee OAuth 配置：**
  - Scope：**不传递**（不传 scope 参数，强制每次显示授权页**
  - 回调地址（必须精确匹配：`https://www.bfbrion.top/api/auth/gitee/callback`
- **Cookie 内容：** 仅存储 `login`（用户名）和 `provider`（github/gitee），不存 token，**带 `secure: true`

### 3. 访客留言 + 邮件通知
- **路由**：`/contact` 页面，`/api/contact` API
- **邮件方案**三选一（按优先级：
  - 方案 A：**Resend API**（推荐，Edge 兼容，每月 100 封免费
  - 方案 B：**MailChannels**（Cloudflare 免费，需 DNS SPF 验证）
  - 方案 C：**SMTP**（仅本地 Node.js 可用，线上 Edge 不可用）

### 4. 作品点赞 & 评论
- 点赞：`/api/works/[id]/like
- 评论：`/api/works/[id]/comments`（需 OAuth 登录）

### 5. 资源工具导航
- 81 个官方品牌 Logo，覆盖开发/设计/AI/效率/视频平台，懒加载

### 6. 视频播放器
- IntersectionObserver 懒加载（不进视口不发请求
- Range 请求 206 Partial Content，支持进度条拖动
- Poster 封面占位 + 淡入过渡
- 移动端内联播放 playsInline

---

## 🚀 快速开始（本地开发）

### 前置要求

- Node.js >= 18
- npm >= 9
-（可选）Cloudflare 账号 + Wrangler CLI（生产部署需要

### 步骤 1：安装依赖

```bash
cd my-blog
npm install
```

### 步骤 2：配置环境变量

```bash
# Windows 复制模板
copy .env.example .env.local

# macOS/Linux
cp .env.example .env.local
```

编辑 `.env.local`，填写配置（详见下方「环境变量详解」）

### 步骤 3：启动本地开发

```bash
# 纯本地模式（D1/R2，使用 data/*.json + public/uploads
npm run dev

# 打开浏览器访问
# http://localhost:3000
```

> 💡 **本地开发开关**：`NEXT_PUBLIC_USE_CF_STORAGE=false`（数据存在 `data/*.json`，文件存 `public/uploads`

---

## 🔧 环境变量详解

打开 `.env.example` 模板按 5 大类：

### 1. 核心安全（必填

| 变量 | 必填 | 说明 | 示例 |
|---|---|---|---|
| `AUTH_SECRET` | ✅ | 会话签名密钥，**长度必须 ≥ 32 字符** | 生产环境缺省直接报错 | 用 node -e "console.log(require('crypto').randomBytes(32).toString('hex') | 生成 |
| `ALLOWED_USERNAMES` | ✅ | 创作者白名单（逗号分隔 GitHub login 和 Gitee username | `Vvv1940905115,dataspac` |

### 2. GitHub OAuth（可选，不用留空

| 变量 | 说明 |
|---|---|
| `GITHUB_CLIENT_ID` | GitHub OAuth App Client ID |
| `GITHUB_CLIENT_SECRET` | GitHub OAuth App Client Secret |

### 3. Gitee OAuth（可选，不用留空

| 变量 | 说明 |
|---|---|
| `GITEE_CLIENT_ID` | Gitee OAuth 应用 Client ID |
| `GITEE_CLIENT_SECRET` | Gitee OAuth 应用 Client Secret |

### 4. 留言邮件通知（可选，可选

**方案 A - Resend API（推荐

| 变量 | 说明 | 示例 |
|---|---|---|
| `MAIL_API_URL` | 邮件 API 端点 | `https://api.resend.com/emails` |
| `MAIL_API_KEY` | Resend API Key | `re_xxxxxxxxxxxxx` |
| `MAIL_TO` | 收件人邮箱 | `1940905115@qq.com` |
| `MAIL_FROM` | 发件人（本地调试用 `onboarding@resend.dev` |

**方案 B - MailChannels（免费**

| 变量 | 说明 |
|---|---|
| `MAILCHANNELS_ENABLED` | 设为 `true` 启用 |
| `MAIL_TO` | 收件人邮箱 |
| `MAIL_FROM` | 发件人（需验证的域名邮箱 |

**方案 C - SMTP（仅本地

| 变量 | 默认值 | 说明 |
|---|---|---|
| `MAIL_HOST` | `smtp.qq.com` | SMTP 服务器 |
| `MAIL_PORT` | `465` | SMTP 端口 |
| `MAIL_SECURE` | `true` | 是否 SSL |
| `MAIL_USER` | - | 发件邮箱 |
| `MAIL_PASS` | - | 邮箱授权码（非密码 |
| `MAIL_TO` | - | 收件人 |
| `MAIL_FROM` | - | 发件人 |

### 5. 存储开关

| 变量 | 默认值 | 说明 |
|---|---|---|
| `NEXT_PUBLIC_USE_CF_STORAGE` | `false` | `false`=本地 JSON + public/uploads<br>`true`=Cloudflare D1 + R2 |

---

## ☁️ Cloudflare 配置教程（生产部署）

### 一、准备工作

1. 注册 Cloudflare 账号：https://dash.cloudflare.com/
2. 绑定你的域名（如需独立域名到 Cloudflare
3. 安装 wrangler CLI 并登录：

```bash
npm install -g wrangler
wrangler login
```

### 二、创建 D1 数据库

```bash
# 1. 创建数据库（记下返回的 database_id
wrangler d1 create my-blog-db

# 2. 执行迁移文件初始化表结构
# 本地（--local 是本地调试用）
wrangler d1 execute my-blog-db --local --file=./migrations/0001_init.sql
wrangler d1 execute my-blog-db --local --file=./migrations/0002_add_owner_status.sql

# 生产（--remote）
wrangler d1 execute my-blog-db --remote --file=./migrations/0001_init.sql
wrangler d1 execute my-blog-db --remote --file=./migrations/0002_add_owner_status.sql
```

### 三、创建 R2 存储桶

```bash
# 创建存储桶
wrangler r2 bucket create my-blog-uploads
```

> R2 免费额度：10 GB 存储，每月 100 万次读取

### 四、配置 wrangler.jsonc

项目根目录的 [wrangler.jsonc](file:///c:/Users/Brion/Desktop/my-blog/wrangler.jsonc) 填入：

```json
{
  "name": "my-blog",
  "compatibility_date": "2025-01-01",
  "compatibility_flags": ["nodejs_compat"],
  "pages_build_output_dir": ".vercel/output/static",

  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "my-blog-db",
      "database_id": "【上面创建 D1 返回的 ID】
    }
  ],

  "r2_buckets": [
    {
      "binding": "UPLOADS",
      "bucket_name": "my-blog-uploads",
      "preview_bucket_name": "my-blog-uploads"
    }
  ],

  "vars": {
    "ALLOWED_USERNAMES": "Vvv1940905115,dataspac",
    "NEXT_PUBLIC_USE_CF_STORAGE": "true",
    "NODE_ENV": "production"
  }
}
```

> ⚠️ **重要：** `AUTH_SECRET`、`GITHUB_CLIENT_SECRET`、`GITEE_CLIENT_SECRET`、`MAIL_API_KEY` 等**敏感变量不要写在 wrangler.jsonc，在 Cloudflare Dashboard Pages 项目里配置。

---

## 🔐 OAuth 应用创建教程

### GitHub OAuth App 创建步骤

1. 打开：https://github.com/settings/developers → 「OAuth Apps」→「New OAuth App」

2. 填写信息：

| 字段 | 值 |
|---|---|
| Application name | 随意，例如「我的博客登录」 |
| Homepage URL | `https://www.bfbrion.top` |
| Application description | 可选 |
| **Authorization callback URL** | `https://www.bfbrion.top/api/auth/github/callback` |

> 本地调试时回调地址可以填 `http://localhost:3000/api/auth/github/callback`

3. 点击「Register application」后，复制 **Client ID**，然后点击「Generate a new client secret」生成 **Client Secret**，填入环境变量。

### Gitee OAuth 应用创建步骤

1. 打开：https://gitee.com/oauth/applications → 「创建应用」

2. 填写信息：

| 字段 | 值 |
|---|---|
| 应用名称 | 随意 |
| 应用描述 | 可选 |
| 应用主页 | `https://www.bfbrion.top` |
| 应用回调地址 | **⚠️ `https://www.bfbrion.top/api/auth/gitee/callback` |
| 权限范围 `user_info` `emails`（默认勾选即可 |

3. 创建后复制 Client ID 和 Client Secret，填入环境变量。

> ⚠️ **Gitee 回调地址必须精确匹配**，不能有多余的斜杠，否则回调时会报「redirect_uri 不匹配」。

---

## 📤 部署到 Cloudflare Pages

### 方式 A：Dashboard 连接 Git 仓库自动部署（推荐）

1. 打开 Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**

2. 选择你的 GitHub 仓库，配置：

| 配置项 | 值 |
|---|---|
| **Build command** | `npm run build && npm run cf:build` |
| **Build output directory** | `.vercel/output/static` |
| **Root directory** | `/` (留空) |

3. 在 **Environment variables (advanced) 添加所有变量：

**非敏感变量（普通变量）：

```
ALLOWED_USERNAMES=Vvv1940905115,dataspac
NEXT_PUBLIC_USE_CF_STORAGE=true
NODE_ENV=production
GITHUB_CLIENT_ID=【你的 GitHub Client ID】
GITEE_CLIENT_ID=【你的 Gitee Client ID】
MAIL_API_URL=https://api.resend.com/emails
MAIL_TO=1940905115@qq.com
MAIL_FROM=onboarding@resend.dev
```

**敏感变量（Encrypt 加密）：

```
AUTH_SECRET=【32 位以上随机字符串】
GITHUB_CLIENT_SECRET=【你的 GitHub Client Secret】
GITEE_CLIENT_SECRET=【你的 Gitee Client Secret】
MAIL_API_KEY=【你的 Resend API Key（如用 Resend】
```

4. 点击 **Save and Deploy** 等待首次构建完成。

5. 绑定 D1 和 R2：

进入 Pages 项目 → **Settings** → **Functions**：

- **D1 database bindings** → Add binding：
  - Variable name：`DB`
  - D1 database：选 `my-blog-db`

- **R2 bucket bindings** → Add binding：
  - Variable name：`UPLOADS`
  - R2 bucket：选 `my-blog-uploads`

绑定后**重新部署**（触发一次重新部署生效。

### 方式 B：命令行手动部署

```bash
# 1. 构建
npm run build
npm run cf:build

# 2. 部署
npm run cf:deploy
```

---

## 📝 各端点速率限制

| API 端点 | 限制 | 说明 |
|---|---|---|
| `POST /api/contact | 10 次/分钟 | 留言提交 |
| `POST /api/upload | 5 次/分钟 | 文件上传 |
| `GET /api/admin/* | 30 次/分钟 | 后台管理 API |
| `POST /api/works/*/like` | 20 次/分钟 | 点赞 |
| `POST /api/works/*/comments` | 10 次/分钟 | 评论 |

> 这是 per-instance 内存限流，如需严格全局限流可在 Cloudflare Dashboard 开启 **Rate Limiting 规则。

---

## 🎨 路由列表

| 路径 | 页面/API | 说明 |
|---|---|---|
| `/home` | 页面 | 首页 |
| `/about` | 页面 | 关于我 |
| `/works` | 页面 | 作品总览 |
| `/works/videos` | 页面 | 视频作品列表 |
| `/works/articles` | 页面 | 文章作品列表 |
| `/videos/[slug]` | 页面 | 视频播放详情页 |
| `/works/articles/[slug]` | 页面 | 文章详情页 |
| `/resources` | 页面 | 资源工具导航 |
| `/contact` | 页面 | 访客留言 |
| `/login` | 页面 | OAuth 登录页 |
| `/profile` | 页面 | 个人资料（需登录） |
| `/publish` | 页面 | 发布作品（需白名单） |
| `/mgmt-7f3a-9b2c/works` | 页面 | 作品管理（需白名单） |
| `/api/works` | API | 公开作品列表 |
| `/api/works/[id]` | API | 作品详情 |
| `/api/works/[id]/like` | API | 点赞/取消点赞 |
| `/api/works/[id]/comments` | API | 评论列表/提交 |
| `/api/contact` | API | 留言提交 |
| `/api/contact/reply` | API | 留言回复（白名单） |
| `/api/upload` | API | 文件上传（白名单） |
| `/api/admin/works` | API | 作品管理 CRUD（白名单） |
| `/api/auth/github` | API | GitHub OAuth 授权入口 |
| `/api/auth/gitee` | API | Gitee OAuth 授权入口 |
| `/api/login` | API | 会话查询 |
| `/api/logout` | API | 登出 |
| `/r2/[key]` | API | R2 文件代理（Range 支持） |

---

## ❓ 常见问题 FAQ

### Q1：部署后打开页面报错「AUTH_SECRET 未设置」

**原因**：生产环境 AUTH_SECRET 缺失或长度 < 32 字符。

**解决**：
1. Cloudflare Dashboard → Pages 项目 → Settings → Environment variables
2. 添加变量名 `AUTH_SECRET`，值为 32 位以上随机 hex 字符串
3. 勾选「Encrypt」加密
4. 重新触发一次重新部署

生成随机密钥命令：
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Q2：Gitee 登录回调报错「redirect_uri 不匹配」

**原因**：Gitee OAuth 应用的回调地址与代码中动态拼接的不一致。

**解决**：Gitee 后台回调地址必须精确填写为：
```
https://www.bfbrion.top/api/auth/gitee/callback
```
（注意末尾不要加斜杠，域名不要写错。

### Q3：上传视频后拖动进度条重新下载整个视频？

**原因**：R2 的 Range 请求没走了旧版本不支持 ReadableStream 分段，已在新版本修复，确保部署的版本 ≥ 2026-08-02 之后的代码。

### Q4：部署后 D1 数据查不到数据？

**原因**：D1 绑定未生效或迁移未在远程执行。

**解决**：
```bash
# 确认 D1 表是否创建
wrangler d1 list
# 执行远程迁移
wrangler d1 execute my-blog-db --remote --file=./migrations/0001_init.sql
wrangler d1 execute my-blog-db --remote --file=./migrations/0002_add_owner_status.sql
# 确认 Pages 项目 Functions 里绑定了 Variable name = `DB`
```

### Q5：R2 上传后访问 404？

**原因**：
1. R2 绑定名不是 `UPLOADS`
2. `NEXT_PUBLIC_USE_CF_STORAGE` 未设为 `true`

### Q6：HTTPS 环境下登录后刷新就退出？

**原因**：Cookie 的 secure 标志在非 HTTPS 下不保存。

**解决**：本地开发用 `http://localhost`（localhost 不受 secure 影响，生产必须是 HTTPS。

### Q7：视频播放很卡？

**优化建议**：

1. **视频文件压缩**（最重要：
```bash
ffmpeg -i input.mp4 -c:v libx264 -preset medium -crf 28 ^
  -c:a aac -b:a 128k -movflags +faststart ^
  -vf "scale=-2:720" output_720p.mp4
```
- `-movflags +faststart` 必加，把 moov atom 移到文件头，浏览器边下边播
- CRF 28 是画质和体积的平衡点
- 分辨率建议 720p 或 1080p

2. **R2 绑定自定义域名**（如 cdn.bfbrion.top），视频 URL 直接走 CDN 域名直连 R2，省代理跳 Pages Function 中转

3. **Cloudflare Cache Rules** 缓存规则：
   针对 `*.mp4`、`*.webm` 设置：
   - Cache Level: Cache Everything
   - Edge TTL: 7 天
   - Browser TTL: 1 天

### Q8：GitHub/Gitee 登录按钮不显示？

**原因**：对应 Client ID 未配置。

**解决**：环境变量中配置了 `GITHUB_CLIENT_ID` 才会显示 GitHub 登录按钮，Gitee 同理。

---

## 📁 项目目录结构

```
my-blog/
├── app/                          # Next.js App Router
│   ├── about/                   # 关于我
│   ├── api/                      # API Routes（Edge Runtime）
│   │   ├── admin/works/          # 作品管理 API（白名单保护）
│   │   ├── auth/                 # OAuth 登录（github + gitee）
│   │   ├── contact/              # 留言 + 回复
│   │   ├── upload/               # 文件上传
│   │   └── works/                # 公开作品 API（点赞/评论）
│   ├── contact/                  # 留言页
│   ├── home/                     # 首页
│   ├── login/                    # 登录页
│   ├── mgmt-7f3a-9b2c/works/     # 作品管理页（白名单）
│   ├── profile/                  # 个人资料
│   ├── publish/                  # 发布页
│   ├── r2/[key]/                # R2 文件代理（Range 支持）
│   ├── resources/                # 资源工具页
│   ├── videos/[slug]/            # 视频播放页
│   ├── works/                    # 作品列表页
│   ├── globals.css              # 全局样式
│   └── layout.tsx               # 根布局
├── components/                   # React 组件
│   ├── VideoPlayer.tsx          # 视频播放器（懒加载 + Range）
│   ├── Navbar.tsx               # 导航栏
│   ├── Footer.tsx               # 页脚
│   ├── PublishForm.tsx          # 发布表单
│   ├── ResourceCard.tsx         # 资源卡片（品牌 Logo）
│   └── ...
├── lib/                          # 业务逻辑库
│   ├── auth.ts                  # 认证 & 会话 & 白名单
│   ├── db.ts                    # D1 + JSON fallback
│   ├── storage.ts               # R2 + public/uploads fallback
│   ├── mail.ts                  # 邮件（Resend/MailChannels/SMTP）
│   ├── rate-limit.ts         # 速率限制
│   └── ...
├── migrations/                   # D1 数据库迁移
│   ├── 0001_init.sql
│   └── 0002_add_owner_status.sql
├── data/                         # 本地开发 JSON 数据（NEXT_PUBLIC_USE_CF_STORAGE=false）
├── public/                       # 静态资源
├── middleware.ts                 # Middleware 路由守卫
├── wrangler.jsonc             # Cloudflare 配置
├── next.config.mjs            # Next.js 配置（安全头 + 重定向）
└── package.json
```

---

## 🔒 安全设计

1. **白名单权限**：`ALLOWED_USERNAMES` 环境变量动态读取，不在业务逻辑里硬编码用户名
2. **三层防护**：Middleware → API 二次校验 → 前端入口隐藏，缺一不可
3. **Cookie 安全**：`httpOnly: true`, `secure: true`, `sameSite: lax`，7 天有效期，HMAC-SHA256 防篡改
4. **OAuth state**：防 CSRF，state 存 Cookie，5 分钟有效期
5. **文件上传校验**：
   - 白名单权限检查
   - 文件大小限制（视频 300MB / 图片 20MB
   - 魔术字节二次校验（防伪造
6. **CSP 安全头 + HSTS + X-Frame-Options + COOP/CORP 全套
7. **速率限制**：按 IP + 按端点

---

## 📜 License

MIT
