# MyBlog - 个人博客

基于 **Next.js 14 (App Router) + TypeScript + Tailwind CSS**，部署在 **Cloudflare Pages**，使用 **D1 数据库** + **R2 对象存储** 的全栈个人博客。

> 内容区固定宽度 **1200px** 居中，未做移动端 / 平板响应式适配。

---

## 功能特性

- 首页（Hero + 最新作品）、作品列表、视频播放、文章详情
- 创作者后台：发布作品（视频 / Markdown 文章）、管理作品、留言回复
- 访客交互：留言对话、GitHub OAuth 登录、点赞、评论
- 三语支持：简体中文 / 粤语 / English
- 邮件通知：访客留言同步推送至创作者邮箱（Resend）
- SEO：每页 `Metadata`，静态 + 动态渲染
- 安全：后台路由随机化、敏感变量加密存储

---

## 技术栈

| 层级 | 技术 |
|------|------|
| 框架 | Next.js 14 (App Router, Edge Runtime) |
| 语言 | TypeScript |
| 样式 | Tailwind CSS |
| 部署 | Cloudflare Pages |
| 数据库 | Cloudflare D1（SQLite） |
| 存储 | Cloudflare R2（文件上传） |
| 认证 | 账号密码 + GitHub OAuth |
| 邮件 | Resend API |
| 视频 | react-player |
| 图标 | react-icons |

---

## 前置准备

1. **Node.js** >= 18.0.0
2. **npm** >= 9
3. **Cloudflare 账号**（注册 [dash.cloudflare.com](https://dash.cloudflare.com)）
4. **GitHub 账号**（用于代码托管 + OAuth 登录）
5. **Wrangler CLI**（`npm install -g wrangler`，或使用项目内的 `npx wrangler`）

---

## 一、本地开发

```bash
# 1. 克隆项目
git clone git@github.com:Vvv1940905115/my-blog.git
cd my-blog

# 2. 安装依赖
npm install

# 3. 创建本地环境变量
copy .env.example .env.local
# 编辑 .env.local，填入你的密码和密钥（详见下方"环境变量"一节）

# 4. 启动本地开发服务器
npm run dev
# 打开 http://localhost:3000/home

# 5. (可选) 使用 Wrangler 本地模拟 Cloudflare 环境（包含 D1 + R2）
npm run cf:dev
```

### 本地数据说明

`NEXT_PUBLIC_USE_CF_STORAGE=false` 时，数据读写本地 JSON 文件（`data/*.json`），文件上传到 `public/uploads/`。切换为 `true` 则走 D1 + R2。

---

## 二、Cloudflare 资源创建

以下操作在命令行执行，需先登录 Wrangler：

```bash
npx wrangler login
```

### 2.1 创建 D1 数据库

```bash
npx wrangler d1 create my-blog-db
```

记录输出中的 `database_id`，稍后填入配置。

### 2.2 初始化数据库表

```bash
# 本地预览
npx wrangler d1 execute my-blog-db --local --file=./migrations/0001_init.sql

# 生产环境执行
npx wrangler d1 execute my-blog-db --remote --file=./migrations/0001_init.sql
```

### 2.3 创建 R2 存储桶

```bash
npx wrangler r2 bucket create my-blog-uploads
```

### 2.4 创建 Cloudflare Pages 项目

```bash
npx wrangler pages project create my-blog --production-branch main
```

记录输出中的项目名称和默认域名（如 `my-blog-xxx.pages.dev`）。

---

## 三、GitHub OAuth 配置

1. 打开 [GitHub Developer Settings](https://github.com/settings/developers)
2. 点 **New OAuth App**
3. 填写：
   | 字段 | 值 |
   |------|-----|
   | Application name | `MyBlog` |
   | Homepage URL | `https://my-blog-xxx.pages.dev` |
   | Authorization callback URL | `https://my-blog-xxx.pages.dev/api/auth/github/callback` |

4. 创建后获取 `Client ID` 和 `Client Secret`（`Client Secret` 需点 **Generate a new client secret**）

---

## 四、Resend 邮件配置（可选）

1. 注册 [Resend](https://resend.com)
2. 进入 **API Keys** → 创建 API Key
3. 本地调试可直接使用 `onboarding@resend.dev` 作为发件人；**生产环境需在 Resend 中验证你的域名**

---

## 五、环境变量

### 5.1 本地 `.env.local`

```env
# 创作者后台登录（必填）
AUTH_PASSWORD=你设置的管理员密码
AUTH_SECRET=node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# GitHub OAuth（可选，不填则访客无法点赞/评论）
GITHUB_CLIENT_ID=你的Client ID
GITHUB_CLIENT_SECRET=你的Client Secret

# 邮件通知（可选，不填则留言不发邮件）
MAIL_API_URL=https://api.resend.com/emails
MAIL_API_KEY=你的Resend API Key
MAIL_TO=你的邮箱@qq.com
MAIL_FROM=onboarding@resend.dev

# Cloudflare 开关（本地建议 false）
NEXT_PUBLIC_USE_CF_STORAGE=false
```

### 5.2 Cloudflare Pages 环境变量

在 Cloudflare Dashboard → Workers & Pages → `my-blog` → **Settings → Environment variables** 中添加：

**纯文本变量：**

| 变量名 | 值 |
|--------|-----|
| `NEXT_PUBLIC_USE_CF_STORAGE` | `true` |
| `GITHUB_CLIENT_ID` | 你的 Client ID |
| `MAIL_API_URL` | `https://api.resend.com/emails` |
| `MAIL_TO` | 你的邮箱 |
| `MAIL_FROM` | `onboarding@resend.dev` |

**加密密钥（Secret）：**

| 变量名 | 值 |
|--------|-----|
| `AUTH_PASSWORD` | 管理员密码 |
| `AUTH_SECRET` | 随机 32 字节 hex |
| `GITHUB_CLIENT_SECRET` | GitHub Client Secret |
| `MAIL_API_KEY` | Resend API Key |

> **重要**：`AUTH_PASSWORD`、`AUTH_SECRET`、`GITHUB_CLIENT_SECRET`、`MAIL_API_KEY` 必须设为 **Secret（加密密钥）** 类型，不要使用 Plain text。

---

## 六、Cloudflare Pages 绑定

在 Cloudflare Dashboard → Workers & Pages → `my-blog` → **Settings → Functions → Bindings**：

### D1 数据库绑定

| 变量名 | D1 数据库 |
|--------|----------|
| `DB` | `my-blog-db` |

### R2 存储桶绑定

| 变量名 | R2 存储桶 |
|--------|----------|
| `UPLOADS` | `my-blog-uploads` |

---

## 七、部署

### 方式一：Git 推送自动部署（推荐）

1. 将代码推送到 GitHub
2. Cloudflare Pages 检测到 `main` 分支变更后自动构建部署

```bash
git add .
git commit -m "你的提交信息"
git push
```

### 方式二：Wrangler 手动部署

```bash
npm run cf:deploy
```

### 构建设置（Cloudflare Pages 已自动配置）

| 配置项 | 值 |
|--------|-----|
| Framework preset | Next.js |
| Build command | `npx @cloudflare/next-on-pages@1` |
| Build output directory | `.vercel/output/static` |
| Root directory | `/` |

---

## 八、绑定自定义域名（可选）

1. 将域名添加到 Cloudflare（Dashboard 首页 → Add a site）
2. 进入 `my-blog` 项目 → **Custom domains**
3. 点 **Set up a custom domain** → 输入域名即可，DNS 自动配置

---

## 九、项目结构

```
.
├── app/
│   ├── layout.tsx                    # 全局布局（Navbar + Footer）
│   ├── page.tsx                      # 根路径重定向到 /home
│   ├── globals.css
│   ├── not-found.tsx
│   ├── home/page.tsx                 # 首页
│   ├── about/page.tsx                # 关于
│   ├── contact/page.tsx              # 留言联系
│   ├── login/page.tsx                # 登录
│   ├── resources/page.tsx            # 资源工具
│   ├── publish/page.tsx              # 发布作品
│   ├── mgmt-7f3a-9b2c/page.tsx       # 后台管理（随机路径）
│   ├── works/                        # 作品列表
│   │   ├── page.tsx
│   │   ├── videos/page.tsx
│   │   └── articles/
│   │       ├── page.tsx
│   │       └── [slug]/page.tsx
│   ├── videos/[slug]/page.tsx        # 视频播放页
│   ├── r2/[key]/route.ts             # R2 文件代理
│   └── api/                          # API 路由
│       ├── auth/github/              # GitHub OAuth
│       ├── contact/                  # 留言 CRUD
│       ├── login/route.ts            # 密码登录
│       ├── logout/route.ts           # 登出
│       ├── me/route.ts               # 当前会话
│       ├── upload/route.ts           # 文件上传
│       └── works/                    # 作品 CRUD + 点赞评论
├── components/                       # React 组件
├── data/                             # 本地 JSON 数据（开发用）
├── lib/                              # 工具库
│   ├── auth.ts                       # 认证逻辑
│   ├── data.ts                       # 数据读写（D1 + 本地 fallback）
│   ├── db.ts                         # D1 抽象层
│   ├── engagement.ts                 # 点赞评论
│   ├── i18n.ts                       # 三语翻译
│   ├── mail.ts                       # 邮件发送
│   ├── messages.ts                   # 留言管理
│   ├── slug.ts                       # URL slug 生成
│   └── storage.ts                    # R2 对象存储抽象
├── migrations/
│   └── 0001_init.sql                 # D1 建表迁移
├── public/
│   └── robots.txt                    # 爬虫规则
├── types/                            # TypeScript 类型声明
├── .env.example                      # 环境变量模板
├── wrangler.jsonc                    # Wrangler 配置
├── next.config.mjs
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```

---

## 十、数据管理

### 作品数据

作品通过后台 `/publish` 发布，存储在 D1 `works` 表中。本地开发时写入 `data/user-works.json`。

### 留言数据

访客在 `/contact` 提交留言，创作者在后台管理中回复。数据存储在 D1 `messages` 表中。

### 文件上传

通过 `/publish` 页面上传，生产环境存入 R2，本地开发存入 `public/uploads/`。

### 资源工具

`data/resources.json` 中的网站导航链接，直接编辑 JSON 即可更新。

---

## 十一、安全加固说明

- 后台路由已随机化（`/mgmt-7f3a-9b2c`），仅创作者登录后可见
- 敏感环境变量在 Cloudflare 中设为 **Secret（加密密钥）**，API 和仪表盘均不可见
- `robots.txt` 禁止爬虫访问后台路径
- 所有 API 路由均有权限校验（创作者 / GitHub 登录）
- 密码通过 HMAC-SHA256 签名 + 常量时间比较验证

---

## 常见问题

**Q: 本地开发时登录后台用什么？**

A: 用 `.env.local` 中 `AUTH_PASSWORD` 设置的值。默认建议改掉。

**Q: 为什么后台页面 404？**

A: 后台路径已随机化，地址为 `/mgmt-7f3a-9b2c`。创作者登录后从导航菜单「管理作品」进入。

**Q: 访客点赞/评论提示需要登录？**

A: 需要先配置 GitHub OAuth（见第三章），然后在登录弹窗点击「GitHub 登录」。

**Q: 留言没收到邮件？**

A: 检查 `MAIL_API_KEY` 是否正确配置，生产环境需在 Resend 验证域名。

**Q: 如何重置数据库？**

```bash
npx wrangler d1 execute my-blog-db --remote --command="DROP TABLE IF EXISTS works, messages, likes, comments"
npx wrangler d1 execute my-blog-db --remote --file=./migrations/0001_init.sql
```
