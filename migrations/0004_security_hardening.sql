-- Migration 0004: 安全加固（二次验证 / 登录限流 / 审计日志）
-- 1) admin_sessions: 后台服务端会话（支持闲置 15 分钟自动登出、新设备登录注销旧会话）
-- 2) login_attempts: 后台门禁登录失败计数与锁定（IP / 用户名，5 次锁定到次日 HKT 零点）
-- 3) audit_logs: 后台操作审计日志（登录、增删改作品、删除评论等）
-- Run with:  npx wrangler d1 execute my-blog-db --local --file=./migrations/0004_security_hardening.sql
-- Prod:      npx wrangler d1 execute my-blog-db --remote --file=./migrations/0004_security_hardening.sql

-- -------------------- admin_sessions: 后台会话 --------------------
CREATE TABLE IF NOT EXISTS admin_sessions (
  id         TEXT PRIMARY KEY,      -- 随机会话 ID（存于 myblog_admin Cookie）
  login      TEXT NOT NULL,         -- 创作者 OAuth login
  ip         TEXT DEFAULT '',
  country    TEXT DEFAULT '',       -- cf-ipcountry 国家码
  user_agent TEXT DEFAULT '',
  device     TEXT DEFAULT '',       -- 由 UA 派生的设备标签
  created_at INTEGER NOT NULL,      -- 毫秒时间戳
  last_seen  INTEGER NOT NULL       -- 毫秒时间戳（滑动续期，闲置 > 15 分钟销毁）
);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_login ON admin_sessions(login);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_last_seen ON admin_sessions(last_seen);

-- -------------------- login_attempts: 登录失败锁定 --------------------
CREATE TABLE IF NOT EXISTS login_attempts (
  key_type    TEXT NOT NULL,        -- 'ip' | 'user'
  key_value   TEXT NOT NULL,
  fail_count  INTEGER NOT NULL DEFAULT 0,
  locked_until INTEGER NOT NULL DEFAULT 0,  -- 毫秒时间戳，0 = 未锁定
  updated_at  INTEGER NOT NULL,
  PRIMARY KEY (key_type, key_value)
);

-- -------------------- audit_logs: 审计日志 --------------------
CREATE TABLE IF NOT EXISTS audit_logs (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  action     TEXT NOT NULL,         -- admin_login / admin_login_failed / oauth_login / logout / work_create / work_update / work_delete / comment_delete / asset_upload / contact_reply
  actor      TEXT DEFAULT '',       -- 操作者 login
  ip         TEXT DEFAULT '',
  country    TEXT DEFAULT '',
  user_agent TEXT DEFAULT '',
  device     TEXT DEFAULT '',
  target     TEXT DEFAULT '',       -- 操作对象（如作品 id）
  detail     TEXT DEFAULT '',       -- 补充信息（如失败原因、变更字段）
  created_at INTEGER NOT NULL       -- 毫秒时间戳
);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);
