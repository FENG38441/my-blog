"use client";

import { useEffect, useState } from "react";
import type { WorkStats } from "@/lib/engagement";

/* 模块级缓存：一次请求，全站卡片共用 */
let statsCache: Record<string, WorkStats> | null = null;
let statsInflight: Promise<Record<string, WorkStats>> | null = null;

function loadStats(): Promise<Record<string, WorkStats>> {
  if (statsCache) return Promise.resolve(statsCache);
  if (!statsInflight) {
    statsInflight = fetch("/api/engagement/summary")
      .then((res) => (res.ok ? res.json() : { stats: {} }))
      .then((d: { stats?: Record<string, WorkStats> }) => {
        statsCache = d.stats ?? {};
        return statsCache;
      })
      .catch(() => {
        statsCache = {};
        return statsCache;
      });
  }
  return statsInflight;
}

function EyeIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function HeartIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 1 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z" />
    </svg>
  );
}

function BubbleIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.3 8.9 8.9 0 0 1-3.9-.9L3 20l1.2-5.2A8 8 0 0 1 3.5 11.5 8.4 8.4 0 0 1 12 3.2a8.4 8.4 0 0 1 9 8.3z" />
    </svg>
  );
}

/** 卡片上的互动数据徽章：浏览 / 点赞 / 评论 */
export default function WorkStats({ workId }: { workId: string }) {
  const [stats, setStats] = useState<WorkStats | null>(
    statsCache?.[workId] ?? null
  );

  useEffect(() => {
    if (stats) return;
    let cancelled = false;
    loadStats().then((all) => {
      if (!cancelled) setStats(all[workId] ?? { views: 0, likes: 0, comments: 0 });
    });
    return () => {
      cancelled = true;
    };
  }, [workId, stats]);

  if (!stats) return null;

  return (
    <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400 tabular-nums">
      <span className="inline-flex items-center gap-1" title="views">
        <EyeIcon />
        {stats.views.toLocaleString()}
      </span>
      <span className="inline-flex items-center gap-1" title="likes">
        <HeartIcon />
        {stats.likes.toLocaleString()}
      </span>
      <span className="inline-flex items-center gap-1" title="comments">
        <BubbleIcon />
        {stats.comments.toLocaleString()}
      </span>
    </div>
  );
}
