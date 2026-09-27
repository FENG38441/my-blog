-- Migration 0003: 博客本站互动功能
-- 1) work_views: 每个作品的浏览次数（匿名计数，按 cookie 去重）
-- 2) follows: 博客本站关注者（GitHub/Gitee 登录用户）
-- Run with:  npx wrangler d1 execute my-blog-db --local --file=./migrations/0003_engagement_features.sql
-- Prod:      npx wrangler d1 execute my-blog-db --remote --file=./migrations/0003_engagement_features.sql

-- -------------------- work_views: 作品浏览次数 --------------------
CREATE TABLE IF NOT EXISTS work_views (
  work_id TEXT PRIMARY KEY,
  count   INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

-- -------------------- follows: 本站关注者 --------------------
CREATE TABLE IF NOT EXISTS follows (
  login      TEXT PRIMARY KEY,     -- GitHub/Gitee login，唯一
  name       TEXT DEFAULT '',
  avatar     TEXT DEFAULT '',
  created_at TEXT NOT NULL
);
