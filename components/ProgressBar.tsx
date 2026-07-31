"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * 顶部加载进度条组件 + 浏览器原生标签页加载圈触发器
 *
 * 🔴 关键设计说明：
 * 用户要求"菜单切换时浏览器标签页标题左侧那个加载圆圈（浏览器原生 Chrome UI）必须转圈"。
 * 该圆圈属于浏览器进程外 UI，前端 JS 无法直接控制其动画。只有当浏览器发起真正的
 * HTTP 整页文档请求（非 Next.js SPA <Link>/router.push 客户端路由）时，浏览器才会
 * 自动开启该加载圈，直到文档 onload 后自动停止。
 *
 * 因此本组件实现了两个能力：
 *
 * 1) 页面内视觉进度条（1px 高、顶部、蓝紫渐变发光）
 *    - 首次加载：挂载即 start，window load 后 finish
 *    - 整页跳转场景：因为一旦 location 赋值浏览器就卸载了页面，进度条只展示极短时间，
 *      下一页挂载后会再次 start → finish（两段式视觉衔接）
 *
 * 2) 🚀 全局捕获所有内部路由 <a> 点击，改为 location.assign 整页导航
 *    - 用 capture 阶段、stopImmediatePropagation + preventDefault，抢在 Next.js Router
 *      之前拦截点击，确保 Next.js 不会做 SPA 客户端 pushState 切换
 *    - 效果：只要是同源内部链接（<Link href="/..."> 或普通 <a href="/...">）点击，
 *      浏览器一定会发起真正的 HTTP GET，标签页左侧那个原生圆圈就一定会转圈。
 *    - 例外：修饰键、target=_blank、外链、锚点、#id、mailto/tel、当前路径重复点击
 *      都放行，避免不必要的整页刷新。
 */
export default function ProgressBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const prevPathRef = useRef<string>(pathname);
  const startedRef = useRef(false);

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

  const finish = () => {
    if (!startedRef.current) return;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setProgress(100);
    startedRef.current = false;
    window.setTimeout(() => {
      setVisible(false);
      window.setTimeout(() => {
        setProgress(0);
      }, 350);
    }, 120);
  };

  // ---------- 首次加载进度条 ----------
  useEffect(() => {
    start();
    const onLoad = () => {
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

  // ---------- SPA 路由变化时收束进度条（兜底：语言切换等 location.reload 之外的场景） ----------
  useEffect(() => {
    const cur = pathname + searchParams.toString();
    if (cur !== prevPathRef.current) {
      prevPathRef.current = cur;
      requestAnimationFrame(() => {
        window.setTimeout(finish, 150);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, searchParams]);

  // =================================================================
  // 🚀  核心：全局 click 捕获 —— 将所有 Next.js <Link> 客户端导航
  //     强制改写为浏览器原生整页导航，触发标签页原生加载圆圈
  // =================================================================
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (e.button !== 0) return; // 只处理左键
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      const target = e.target as HTMLElement;
      const anchor = target.closest?.("a") as HTMLAnchorElement | null;
      if (!anchor) return;

      const href = anchor.getAttribute("href");
      if (!href) return;

      // target=_blank / download / 协议外链 直接放行
      if (anchor.target === "_blank") return;
      if (anchor.hasAttribute("download")) return;
      if (
        /^(mailto:|tel:|javascript:|sms:|geo:)/i.test(href) ||
        href.startsWith("#")
      )
        return;

      // 解析最终 URL
      let dest: URL;
      try {
        dest = new URL(href, window.location.origin);
      } catch {
        return;
      }

      // 跨域链接：放行走浏览器默认行为（浏览器自己会处理标签页加载圈）
      if (dest.origin !== window.location.origin) return;

      // 指向当前路径 & 相同 hash 不触发，避免原地刷新
      const samePath =
        dest.pathname === window.location.pathname &&
        dest.search === window.location.search;
      if (samePath) {
        // 纯 hash 跳转交给浏览器默认处理
        if (dest.hash !== window.location.hash) return;
        if (dest.pathname === window.location.pathname) return;
      }

      // ================================================================
      // 至此是"同源的内部路由跳转" → 强制整页导航
      // stopImmediatePropagation + preventDefault 双重阻止 Next.js Router 捕获
      // ================================================================
      e.preventDefault();
      e.stopImmediatePropagation();

      // 先把页面内进度条启动（虽然即将卸载，但如果用户网络慢、浏览器开始请求前有短暂空窗，
      // 依然能看到进度条 → 然后浏览器标签圆圈接管 → 下一页进度条再次启动，视觉连贯）
      start();

      // 使用 location.assign 而不是 replace，保留后退栈体验
      window.location.assign(dest.toString());
    };

    // 使用 capture=true 确保我们比 Next.js Router 的冒泡阶段监听器更早拿到事件
    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
