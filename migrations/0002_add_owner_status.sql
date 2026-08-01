-- Migration 0002: 添加作品归属和状态字段
-- 用于严格权限控制的作品管理模块

ALTER TABLE works ADD COLUMN owner_id TEXT DEFAULT 'creator';
ALTER TABLE works ADD COLUMN status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published','draft','unpublished'));
CREATE INDEX IF NOT EXISTS idx_works_owner ON works(owner_id);
CREATE INDEX IF NOT EXISTS idx_works_status ON works(status);
