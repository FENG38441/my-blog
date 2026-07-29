# MyBlog - 个人博客

基于 **Next.js 14 (App Router) + TypeScript + Tailwind CSS** 构建的纯静态个人博客。
展示视频教程与作品集，视频支持站内直接播放（YouTube / B站 / 本地 mp4）。

> 设计说明：内容区固定宽度 **1200px** 居中，**未做任何移动端 / 平板响应式适配**（无媒体查询、无汉堡菜单、无弹性缩放）。

---

## 功能特性

- 顶部固定导航栏（Logo + 首页 / 作品 / 视频方案 / 关于）
- 首页：英雄区 + 最新作品
- 作品页：视频与文章作品展示
- 视频页：2 列卡片网格，播放页使用 `react-player` 16:9 站内播放，含相关视频推荐
- 关于页：头像、介绍、联系方式
- 每页 `Metadata` SEO、图片使用 `next/image`、全部静态生成（SSG）

---

## 环境要求

- Node.js >= 18.0.0
- npm >= 9

---

## 安装与运行

```bash
# 安装依赖
npm install

# 本地开发
npm run dev
# 打开 http://localhost:3000

# 生产构建
npm run build

# 启动生产服务
npm run start
```

---

## 项目结构

```
.
├── app/
│   ├── layout.tsx              # 全局布局（导航栏 + 页脚）
│   ├── globals.css             # 全局样式 + highlight.js 主题
│   ├── page.tsx                # 首页
│   ├── videos/
│   │   ├── page.tsx            # 视频列表
│   │   └── [slug]/page.tsx     # 视频播放页（generateStaticParams）
│   └── about/page.tsx          # 关于
├── components/
│   ├── Navbar.tsx
│   ├── Footer.tsx
│   ├── VideoCard.tsx
│   ├── VideoPlayer.tsx         # 'use client'，react-player 16:9
│   └── MdxContent.tsx          # 服务端 MDX 渲染 + 高亮
├── data/
│   └── videos.json             # 视频数据
├── lib/
│   └── data.ts                 # 数据读取与类型
├── tailwind.config.ts
├── next.config.mjs             # 配置 picsum / youtube / googleapis 远程图片
├── postcss.config.js
├── tsconfig.json
└── package.json
```

---

## 如何修改数据

所有内容均来自 `data/` 下的 JSON 文件，**无需改动代码**即可更新网站内容。

### 修改视频（`data/videos.json`）

数组元素字段：

| 字段 | 说明 |
| --- | --- |
| `id` | 唯一标识，同时作为播放页路由 `/videos/[id]` |
| `title` | 标题 |
| `description` | 简介（建议 60 字内） |
| `coverImage` | 封面图 URL |
| `videoUrl` | 视频地址，自动识别：<br>YouTube `https://www.youtube.com/watch?v=...`<br>B站 `https://www.bilibili.com/video/BV...`<br>本地 mp4 `/videos/xxx.mp4` 或远程 mp4 URL |
| `duration` | 时长，如 `32:10` |
| `date` | 日期 `YYYY-MM-DD` |
| `tags` | 标签数组 |

> **本地视频**：将 `.mp4` 文件放入 `public/videos/`，`videoUrl` 填写 `/videos/文件名.mp4` 即可。
> 示例数据中本地视频使用了公开示例 mp4 以便直接预览。

---

## 占位图片

示例数据使用 `https://picsum.photos` 占位图，已在 `next.config.mjs` 中配置为允许的远程图片域名。

---

## 部署到 Vercel

1. 将代码推送到 GitHub / GitLab。
2. 在 [Vercel](https://vercel.com) 导入该仓库。
3. Framework 选择 **Next.js**，无需额外配置（构建命令 `npm run build`、输出目录 `.next` 自动识别）。
4. 点击 **Deploy**，部署完成后即获得全球 CDN 站点。

---

## 技术栈

- Next.js 14（App Router, SSG）
- React 18 + TypeScript
- Tailwind CSS
- react-player（站内视频播放）
- next-mdx-remote + rehype-highlight + highlight.js（Markdown 渲染与代码高亮）
- react-icons（图标）
- gray-matter（Markdown 解析工具）
