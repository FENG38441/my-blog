-- Migration 0007: 审计日志增加 anomaly 字段（异常登录标记：device=新设备, region=新地区, ip=新IP，逗号分隔；空串=常规登录）
-- Run with:  npx wrangler d1 execute my-blog-db --local --file=./migrations/0007_audit_anomaly.sql
-- Prod:      npx wrangler d1 execute my-blog-db --remote --file=./migrations/0007_audit_anomaly.sql

ALTER TABLE audit_logs ADD COLUMN anomaly TEXT DEFAULT '';
