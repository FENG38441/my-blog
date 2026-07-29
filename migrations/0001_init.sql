-- Cloudflare D1 schema for my-blog
-- Run with:  npx wrangler d1 execute my-blog-db --local --file=./migrations/0001_init.sql
-- Prod:      npx wrangler d1 execute my-blog-db --remote --file=./migrations/0001_init.sql

PRAGMA foreign_keys = ON;

-- -------------------- works: 创作者发布的视频 / 文章 --------------------
CREATE TABLE IF NOT EXISTS works (
  id          TEXT PRIMARY KEY,
  type        TEXT NOT NULL CHECK (type IN ('video','article')),
  title       TEXT NOT NULL,
  slug        TEXT,                 -- 文章专属的 slug；视频为 NULL
  description TEXT DEFAULT '',
  cover_image TEXT DEFAULT '',
  video_url   TEXT DEFAULT '',
  duration    TEXT DEFAULT '',
  content     TEXT DEFAULT '',
  category    TEXT DEFAULT '',
  sub_category TEXT DEFAULT '',
  tags_json   TEXT DEFAULT '[]',    -- JSON string array
  created_at  TEXT NOT NULL,        -- ISO date (yyyy-mm-dd 或 含时间)
  updated_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_works_type       ON works(type);
CREATE INDEX IF NOT EXISTS idx_works_created_at ON works(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_works_slug       ON works(slug) WHERE slug IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_works_slug ON works(slug) WHERE slug IS NOT NULL;

-- -------------------- messages: 访客留言 / 创作者回复 --------------------
CREATE TABLE IF NOT EXISTS messages (
  id            TEXT PRIMARY KEY,
  role          TEXT NOT NULL CHECK (role IN ('user','creator')),
  parent_id     TEXT,               -- 回复哪条用户留言（仅 creator 回复时填写）
  nick          TEXT NOT NULL,
  contact       TEXT DEFAULT '',
  email         TEXT DEFAULT '',
  content       TEXT NOT NULL,
  synced_email  INTEGER NOT NULL DEFAULT 0,  -- 0/1 是否同步发了邮件
  created_at    TEXT NOT NULL,
  FOREIGN KEY (parent_id) REFERENCES messages(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at ASC);
CREATE INDEX IF NOT EXISTS idx_messages_parent_id  ON messages(parent_id);

-- -------------------- likes: 按作品 + 登录身份（login/creator）的点赞记录 --------------------
CREATE TABLE IF NOT EXISTS likes (
  work_id   TEXT NOT NULL,
  login     TEXT NOT NULL,            -- github login 或固定字符串 'creator'
  created_at TEXT NOT NULL,
  PRIMARY KEY (work_id, login),
  FOREIGN KEY (work_id) REFERENCES works(id) ON DELETE CASCADE
);

-- -------------------- comments: 作品评论（目前仅访客 GitHub 登录可发） --------------------
CREATE TABLE IF NOT EXISTS comments (
  id         TEXT PRIMARY KEY,
  work_id    TEXT NOT NULL,
  login      TEXT NOT NULL,
  name       TEXT NOT NULL,
  avatar     TEXT NOT NULL,
  content    TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (work_id) REFERENCES works(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_comments_work_created ON comments(work_id, created_at DESC);
