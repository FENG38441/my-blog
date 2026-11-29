-- Migration 0009: 用户资料扩展（性别/地区）+ 作品归属回填
-- Run with:  npx wrangler d1 execute my-blog-db --local --file=./migrations/0009_user_profile.sql
-- Prod:      npx wrangler d1 execute my-blog-db --remote --file=./migrations/0009_user_profile.sql
--
-- 说明：users.gender / users.region 两列在生产运行时也会由 lib/account.ts 的
-- ensureAccountTables 自动补列；本文件用于本地开发与 schema 留档。
-- 作品归属回填：历史作品 owner_id 曾固定为 'creator'，统一回填到主账号 dataspac，
-- 使 /u/dataspac 个人主页能列出历史已发布内容。

ALTER TABLE users ADD COLUMN gender TEXT DEFAULT '';
ALTER TABLE users ADD COLUMN region TEXT DEFAULT '';

UPDATE works SET owner_id = 'dataspac' WHERE owner_id = 'creator';
