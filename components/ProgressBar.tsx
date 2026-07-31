"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * 顶部加载进度条组件
 * - 首次加载：页面挂载后自动开始，window load 后自动结束
 * - 路由切换：点击内部链接自动开始，pathname 变化后自动结束
 */
export default function ProgressBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const prevPathRef = useRef<string>(pathname);
  const startedRef = useRef(false);

  /** 启动进度条：快速推进到 ~90%，之后缓慢增长 */
  const start = () => {
    if (timerRef.current) return;
    startedRef.current = true;
    setProgress(0);
    setVisible(true);

    let current = 0;
    timerRef.current = setInterval(() => {
      if (current < 90) {
        const step = current < 30 ? 8 : current < 60 ? 5 : 3;
        current = Math.min(current + step, 90);
        setProgress(current);
      } else {
        current = Math.min(current + 0.5, 92);
        setProgress(current);
      }
    }, 80);
  };

  /** 结束进度条：推进到 100% 后隐藏 */
  const finish = () => {
    if (!startedRef.current) return;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setProgress(100);
    startedRef.current = false;
    // 让 100% 的状态可见短暂时间，然后淡出
    window.setTimeout(() => {
      setVisible(false);
      window.setTimeout(() => {
        setProgress(0);
      }, 350);
    }, 120);
  };

  /** 首次页面加载：挂载即开始，window load 后结束 */
  useEffect(() => {
    start();
    const onLoad = () => {
      // 给内容渲染留一点时间，体验更自然
      window.setTimeout(finish, 200);
    };
    if (document.readyState === "complete") {
      window.setTimeout(finish, 200);
    } else {
      window.addEventListener("load", onLoad);
      return () => window.removeEventListener("load", onLoad);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /**
   * 监听全局点击事件：
   * 检测到点击内部链接 <a href="..."> 时启动进度条
   * 覆盖所有 next/link（最终渲染为 <a> 标签）
   */
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      // 修饰键点击（新标签页打开）不触发
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      const target = e.target as HTMLElement;
      const anchor = target.closest?.("a") as HTMLAnchorElement | null;
      if (!anchor) return;

      const href = anchor.getAttribute("href");
      if (!href) return;

      // 外链或锚点跳转不触发
      if (
        href.startsWith("http://") ||
        href.startsWith("https://") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        href.startsWith("#")
      ) {
        // http(s) 外链中，同源的内部路径仍需触发（例如 <Link href="https://same.domain/home">）
        try {
          const url = new URL(href, window.location.origin);
          if (url.origin !== window.location.origin) return;
        } catch {
          return;
        }
      }

      // target="_blank" 新标签页不触发
      if (anchor.target === "_blank") return;

      // 点击指向当前路径的链接不触发
      const currentPath =
        href.startsWith("http") || href.startsWith("/")
          ? (() => {
              try {
                const u = new URL(href, window.location.origin);
                return u.pathname + u.search;
              } catch {
                return null;
              }
            })()
          : null;
      if (currentPath && currentPath === pathname + searchParams.toString())
        return;

      start();
    };

    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, searchParams]);

  /**
   * 监听 pathname / searchParams 变化：
   * 路由切换完成后结束进度条
   */
  useEffect(() => {
    const cur = pathname + searchParams.toString();
    if (cur !== prevPathRef.current) {
      prevPathRef.current = cur;
      // 内容渲染一帧后再结束，视觉更流畅
      requestAnimationFrame(() => {
        window.setTimeout(finish, 150);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, searchParams]);

  return (
    <div
      className={
        "fixed top-0 left-0 right-0 z-[9999] h-1 pointer-events-none transition-opacity duration-300 " +
        (visible ? "opacity-100" : "opacity-0")
      }
      aria-hidden="true"
    >
      <div
        className="h-full bg-gradient-to-r from-blue-400 via-blue-600 to-indigo-600 shadow-[0_0_8px_rgba(37,99,235,0.6)] transition-[width] duration-100 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}
