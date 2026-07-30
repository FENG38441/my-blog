# MyBlog - 个人博客
安全优化：后台路由修改为随机路径 /mgmt-7f3a-9b2c，新增 robots.txt 文件，禁止爬虫抓取站点资源
资源调整：更新资源工具列表，移除 AI Sounds，新增10个实用工具链接
文档更新：更新 README 文件，补充完整部署步骤与相关配置教程
文档重构：重构 README 内容，完善 GitHub 对接 Cloudflare Pages 的整套部署流程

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

- **GitHub 账号**（代码托管 + OAuth 登录）
- **Cloudflare 账号**（注册 [dash.cloudflare.com](https://dash.cloudflare.com)）
- **Wrangler CLI**：`npm install -g wrangler`

---

## 一、Fork 项目到自己的 GitHub

1. 打开 [Vvv1940905115/my-blog](https://github.com/Vvv1940905115/my-blog)
2. 点击右上角 **Fork** → 复制到你的 GitHub 账户下

---

## 二、创建 Cloudflare 资源

在命令行执行，先登录 Wrangler：

```bash
wrangler login
```

### 2.1 创建 D1 数据库

```bash
wrangler d1 create my-blog-db
```

记录输出中的 `database_id`，稍后填入 `wrangler.jsonc`。

### 2.2 初始化数据库表

```bash
# 生产环境执行建表
wrangler d1 execute my-blog-db --remote --file=./migrations/0001_init.sql
```

### 2.3 创建 R2 存储桶

```bash
wrangler r2 bucket create my-blog-uploads
```

### 2.4 创建 Cloudflare Pages 项目

```bash
wrangler pages project create my-blog --production-branch main
```

记录输出中的默认域名（如 `my-blog-xxx.pages.dev`）。

---

## 三、连接 GitHub 到 Cloudflare Pages

1. 打开 [Cloudflare Dashboard](https://dash.cloudflare.com) → **Workers & Pages**
2. 点击 `my-blog` 项目 → **Settings → Build & deployments**
3. 点击 **Connect Git repository** → 授权 GitHub → 选择你 Fork 的仓库
4. 构建设置：

| 配置项 | 值 |
|--------|-----|
| Framework preset | Next.js |
| Build command | `npx @cloudflare/next-on-pages@1` |
| Build output directory | `.vercel/output/static` |
| Root directory | `/` |
| Production branch | `main` |

---

## 四、GitHub OAuth 配置（可选）

> 不配置则访客无法点赞/评论，其余功能不受影响。

1. 打开 [GitHub Developer Settings](https://github.com/settings/developers) → **OAuth Apps** → **New OAuth App**
2. 填写：

| 字段 | 值 |
|------|-----|
| Application name | `MyBlog` |
| Homepage URL | `https://my-blog-xxx.pages.dev`（换成你的 Pages 域名） |
| Authorization callback URL | `https://my-blog-xxx.pages.dev/api/auth/github/callback` |

3. 创建后复制 `Client ID`，点击 **Generate a new client secret** 复制 `Client Secret`

---

## 五、Resend 邮件配置（可选）

> 不配置则访客留言不发邮件，仅存入数据库。

1. 注册 [Resend](https://resend.com)
2. 进入 **API Keys** → 创建 API Key

---

## 六、Cloudflare Pages 环境变量

进入 Cloudflare Dashboard → Workers & Pages → `my-blog` → **Settings → Environment variables**：

### 纯文本变量（Plain text）

| 变量名 | 值 |
|--------|-----|
| `NEXT_PUBLIC_USE_CF_STORAGE` | `true` |
| `GITHUB_CLIENT_ID` | 你的 GitHub Client ID |
| `MAIL_API_URL` | `https://api.resend.com/emails` |
| `MAIL_TO` | 你的收件邮箱 |
| `MAIL_FROM` | `onboarding@resend.dev` |

### 加密密钥（Secret）

> **重要**：以下四项必须设为 **Secret** 类型，防止仪表盘和 API 泄露。

| 变量名 | 值 | 说明 |
|--------|-----|------|
| `AUTH_PASSWORD` | 你设置的管理员密码 | 后台登录用，建议 8 位以上 |
| `AUTH_SECRET` | 随机 32 字节 hex 串 | 会话签名密钥 |
| `GITHUB_CLIENT_SECRET` | GitHub Client Secret | OAuth 认证 |
| `MAIL_API_KEY` | Resend API Key | 邮件发送 |

**生成 `AUTH_SECRET`：**

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## 七、Cloudflare Pages 绑定

进入 Cloudflare Dashboard → Workers & Pages → `my-blog` → **Settings → Functions → Bindings**：

### D1 数据库

| 变量名 | D1 数据库 |
|--------|----------|
| `DB` | `my-blog-db` |

### R2 存储桶

| 变量名 | R2 存储桶 |
|--------|----------|
| `UPLOADS` | `my-blog-uploads` |

---

## 八、更新 wrangler.jsonc 中的 D1 数据库 ID

打开项目中的 `wrangler.jsonc`，将 `d1_databases` 中的 `database_id` 替换为第二步创建 D1 时输出的 ID：

```jsonc
"d1_databases": [
  {
    "binding": "DB",
    "database_name": "my-blog-db",
    "database_id": "替换为你的database_id"
  }
]
```

---

## 九、部署

### 自动部署（推荐）

完成以上配置后，每次 `git push` 到 `main` 分支，Cloudflare Pages 自动构建部署：

```bash
git add .
git commit -m "初始化部署"
git push
```

### 手动触发

Cloudflare Dashboard → `my-blog` → **Deployments** → 点击 **Deploy** 即可手动触发。

### 部署后访问

- 默认域名：`https://my-blog-xxx.pages.dev`
- 首次访问会跳转到 `/home` 首页

---

## 十、绑定自定义域名（可选）

1. 在 Cloudflare 首页 **Add a site** 添加你的域名
2. 进入 `my-blog` → **Custom domains** → **Set up a custom domain**
3. 输入域名，DNS 自动配置，等待 SSL 生效即可

---

## 十一、开始使用

### 创作者登录

1. 访问 `https://你的域名/login`
2. 点击「创作者」，输入 `AUTH_PASSWORD` 设置的密码
3. 登录后导航栏出现「发布作品」和「管理作品」

### 访客登录

1. 访问登录页，点击「GitHub 登录」
2. 授权后可点赞和评论

---

## 十二、项目结构

```
.
├── app/
│   ├── home/page.tsx                 # 首页
│   ├── about/page.tsx                # 关于
│   ├── contact/page.tsx              # 留言联系
│   ├── login/page.tsx                # 登录
│   ├── resources/page.tsx            # 资源工具
│   ├── publish/page.tsx              # 发布作品（需登录）
│   ├── mgmt-7f3a-9b2c/page.tsx       # 后台管理（随机路径）
│   ├── works/                        # 作品列表 + 分类
│   ├── videos/[slug]/page.tsx        # 视频播放页
│   ├── r2/[key]/route.ts             # R2 文件代理
│   └── api/                          # 所有 API 路由
│       ├── auth/github/              # GitHub OAuth
│       ├── contact/                  # 留言 CRUD
│       ├── login/route.ts            # 密码登录
│       ├── logout/route.ts           # 登出
│       ├── me/route.ts               # 当前会话
│       ├── upload/route.ts           # 文件上传
│       └── works/                    # 作品 CRUD + 点赞/评论
├── components/                       # React 组件
├── lib/                              # 服务端工具库
│   ├── auth.ts                       # HMAC 认证 + Cookie 会话
│   ├── data.ts                       # D1 / JSON 双模数据读写
│   ├── db.ts                         # D1 抽象层
│   ├── engagement.ts                 # 点赞 + 评论
│   ├── i18n.ts                       # 三语翻译（zh/hk/en）
│   ├── mail.ts                       # Resend / MailChannels / SMTP
│   ├── messages.ts                   # 留言管理
│   ├── slug.ts                       # URL slug 生成
│   └── storage.ts                    # R2 / 本地文件存储
├── migrations/0001_init.sql          # D1 建表 SQL
├── data/                             # 本地 JSON 数据（开发 fallback）
├── public/robots.txt                 # 爬虫规则
├── wrangler.jsonc                    # Cloudflare 配置
├── .env.example                      # 环境变量模板
└── package.json
```

---

## 十三、数据管理

| 功能 | 存储位置 | 操作方式 |
|------|---------|---------|
| 发布作品 | D1 `works` 表 | 后台 `/publish` |
| 访客留言 | D1 `messages` 表 | `/contact` 提交 + 后台回复 |
| 文件上传 | R2 `my-blog-uploads` | `/publish` 页面上传 |
| 点赞/评论 | D1 `likes` + `comments` 表 | 作品详情页操作 |
| 资源工具 | `data/resources.json` | 直接编辑 JSON 文件 |

---

## 十四、安全加固

- 后台路由已随机化（`/mgmt-7f3a-9b2c`），仅登录后导航栏可见
- `AUTH_PASSWORD`、`AUTH_SECRET`、`GITHUB_CLIENT_SECRET`、`MAIL_API_KEY` 在 Cloudflare 中为加密密钥
- `robots.txt` 禁止爬虫访问后台路径
- 所有 API 路由均有创作者/GitHub 登录权限校验
- 密码验证使用 HMAC-SHA256 + 常量时间比较，防时序攻击

---

## 常见问题

**Q: 如何登录后台？**

A: 访问 `https://你的域名/login`，点「创作者」，输入 `AUTH_PASSWORD` 密码。

**Q: 后台页面 404？**

A: 后台路径为 `/mgmt-7f3a-9b2c`，创作者登录后从导航栏「管理作品」进入。

**Q: 访客点赞/评论提示登录？**

A: 需先配置 GitHub OAuth（见第四章），完成后访客可用 GitHub 登录参与互动。

**Q: 留言没收到邮件？**

A: 确认 `MAIL_API_KEY` 已设为 Secret，且 Resend 中已完成域名验证。

**Q: 如何重置数据库？**

```bash
wrangler d1 execute my-blog-db --remote --command="DROP TABLE IF EXISTS works, messages, likes, comments"
wrangler d1 execute my-blog-db --remote --file=./migrations/0001_init.sql
```
