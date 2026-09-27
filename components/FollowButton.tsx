"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/components/LanguageProvider";

/**
 * 三态关注按钮：載入中 → 已登录 toggle → 未登录跳 /login。
 * toggle 成功后广播 "follow-changed"，头像墙与其他关注入口监听同步。
 */
export default function FollowButton({ className = "" }: { className?: string }) {
  const { t } = useI18n();
  const [following, setFollowing] = useState<boolean | null>(null);
  const [authed, setAuthed] = useState<null | boolean>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/me")
      .then((r) => r.json() as Promise<{ visitor?: unknown; creator?: unknown }>)
      .then((d) => setAuthed(!!d.visitor || !!d.creator))
      .catch(() => setAuthed(false));
    const refresh = () => {
      fetch("/api/followers")
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { following: boolean } | null) => {
          if (d) setFollowing(d.following);
        })
        .catch(() => {});
    };
    refresh();
    /* 其他关注入口 toggle 后广播，按钮状态同步 */
    window.addEventListener("follow-changed", refresh);
    return () => window.removeEventListener("follow-changed", refresh);
  }, []);

  const toggleFollow = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/follow", { method: "POST" });
      if (res.ok) {
        // toggle 后重拉，以服务端状态为准
        const x = (await fetch("/api/followers").then((r) =>
          r.ok ? r.json() : null
        )) as { following: boolean } | null;
        if (x) setFollowing(x.following);
        window.dispatchEvent(new Event("follow-changed"));
      } else if (res.status === 401) {
        window.location.href = "/login";
      }
    } finally {
      setBusy(false);
    }
  };

  if (authed === null) {
    return (
      <button
        disabled
        className={`inline-flex items-center justify-center rounded-full bg-primary px-4 py-2.5 text-sm font-medium text-white opacity-60 ${className}`}
      >
        {t("follow.loading")}
      </button>
    );
  }

  if (!authed) {
    return (
      <Link
        href="/login"
        className={`inline-flex items-center justify-center rounded-full bg-primary px-4 py-2.5 text-sm font-medium text-white hover:opacity-90 transition-opacity ${className}`}
      >
        {t("follow.followLogin")}
      </Link>
    );
  }

  return (
    <button
      onClick={toggleFollow}
      disabled={busy || following === null}
      className={`inline-flex items-center justify-center rounded-full px-4 py-2.5 text-sm font-medium text-white transition-colors ${className} ${
        following ? "bg-gray-500 hover:bg-gray-600" : "bg-primary hover:opacity-90"
      } disabled:opacity-60`}
    >
      {following ? t("follow.followed") : t("follow.followSite")}
    </button>
  );
}
