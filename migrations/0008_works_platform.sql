-- Migration 0008: works 表扩展视频平台字段（支持 B 站 / YouTube 双平台 + 视频比例）
-- Run with:  npx wrangler d1 execute my-blog-db --local --file=./migrations/0008_works_platform.sql
-- Prod:      npx wrangler d1 execute my-blog-db --remote --file=./migrations/0008_works_platform.sql
-- 回滚：     ALTER TABLE works DROP COLUMN bilibili_url; （按需逐条）

ALTER TABLE works ADD COLUMN bilibili_url TEXT DEFAULT '';
ALTER TABLE works ADD COLUMN youtube_url TEXT DEFAULT '';
ALTER TABLE works ADD COLUMN aspect_ratio TEXT DEFAULT '';
