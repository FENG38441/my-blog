-- 账号体系 + 私信
-- Run with:  npx wrangler d1 execute my-blog-db --local --file=./migrations/0005_accounts_dm.sql
-- Prod:      npx wrangler d1 execute my-blog-db --remote --file=./migrations/0005_accounts_dm.sql
--
-- 说明：lib/account.ts 在生产运行时也会自动执行等价的 CREATE TABLE IF NOT EXISTS（ensureAccountTables），
-- 因此即使未手动跑本迁移，线上首次调用账号/私信 API 时也会建表。本文件用于本地开发与 schema 留档。

-- -------------------- users: 密码注册账号 --------------------
CREATE TABLE IF NOT EXISTS users (
  username       TEXT PRIMARY KEY COLLATE NOCASE,  -- 登录名（与 OAuth login 共享命名空间）
  email          TEXT UNIQUE COLLATE NOCASE,       -- 邮箱账号（OAuth 账号为空）
  email_verified INTEGER DEFAULT 0,                -- 0=未验证，1=已验证，NULL=存量账号按已验证兼容
  display_name   TEXT NOT NULL,                    -- 昵称（默认同 username）
  password_hash  TEXT NOT NULL,                    -- pbkdf2$iterations$salt$hash / 'oauth'
  bio            TEXT DEFAULT '',
  avatar         TEXT DEFAULT '',
  gender         TEXT DEFAULT '',
  region         TEXT DEFAULT '',
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL
);

-- -------------------- dm_messages: 用户间私信 --------------------
CREATE TABLE IF NOT EXISTS dm_messages (
  id         TEXT PRIMARY KEY,
  sender     TEXT NOT NULL,             -- 发送者 login（OAuth login 或 users.username）
  recipient  TEXT NOT NULL,             -- 接收者 login
  content    TEXT NOT NULL,
  read_at    TEXT,                      -- NULL = 未读；接收者打开会话时写入
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_dm_sender    ON dm_messages(sender, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_dm_recipient ON dm_messages(recipient, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_dm_unread    ON dm_messages(recipient, read_at);
