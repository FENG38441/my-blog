"use client";

import { useEffect, useRef } from "react";

/**
 * 后台闲置自动登出：
 * 15 分钟内无任何用户交互（点击/键盘/滚动/触摸）→ 调用 /api/logout
 * 清除登录 Cookie 并跳转登录页。
 */

const IDLE_MS = 15 * 60 * 1000;
const CHECK_INTERVAL_MS = 15 * 1000;
const ACTIVITY_THROTTLE_MS = 5 * 1000;

export default function IdleLogout() {
  const lastActivityRef = useRef<number>(Date.now());

  useEffect(() => {
    const markActivity = () => {
      const now = Date.now();
      // 节流：避免高频事件反复触发 setState/写 ref 抖动
      if (now - lastActivityRef.current < ACTIVITY_THROTTLE_MS) return;
      lastActivityRef.current = now;
    };

    const events: (keyof WindowEventMap)[] = [
      "pointerdown",
      "keydown",
      "wheel",
      "touchstart",
      "scroll",
    ];
    events.forEach((ev) => window.addEventListener(ev, markActivity, { passive: true }));

    const timer = window.setInterval(() => {
      if (Date.now() - lastActivityRef.current >= IDLE_MS) {
        // 主动登出：清除登录 Cookie 后跳转登录页（带 reason=idle 提示）
        fetch("/api/logout", { method: "POST" })
          .catch(() => {})
          .finally(() => {
            window.location.href = "/login?reason=idle";
          });
      }
    }, CHECK_INTERVAL_MS);

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, markActivity));
      window.clearInterval(timer);
    };
  }, []);

  return null;
}
