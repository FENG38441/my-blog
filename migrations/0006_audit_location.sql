-- Migration 0006: 审计日志增加 location 字段（登录/操作时的 Cloudflare 地理位置 city + region）
-- Run with:  npx wrangler d1 execute my-blog-db --local --file=./migrations/0006_audit_location.sql
-- Prod:      npx wrangler d1 execute my-blog-db --remote --file=./migrations/0006_audit_location.sql

ALTER TABLE audit_logs ADD COLUMN location TEXT DEFAULT '';
