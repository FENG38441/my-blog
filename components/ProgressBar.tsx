"use client";

import { useEffect } from "react";

/**
 * 🚀 浏览器原生标签页加载圈触发器（无视觉 UI）
 *
 * 为什么要做这件事：
 * 用户要求"点击菜单/内部链接时，浏览器标签页标题左侧那个原生加载圆圈必须转起来"。
 * 该圆圈属于浏览器进程外 UI，前端 JS 无法直接控制。只有当浏览器发起真正的 HTTP
 * 整页文档请求（而非 Next.js <Link>/router.push 的 SPA 客户端路由）时才会显示。
 *
 * 做法：全局 click capture 阶段拦截所有同源内部 <a> 点击，
 * preventDefault + stopImmediatePropagation 抢在 Next.js Router 之前接管，
 * 然后 window.location.assign 发起真正的 HTTP 整页请求 → 浏览器必然显示加载圆圈。
 *
 * 放行规则（避免不必要的整页刷新）：
 * - 修饰键点击（Ctrl/⌘/Shift/Alt 新标签页打开）
 * - target="_blank" / download 属性
 * - mailto: / tel: / javascript: / sms: / geo: / 纯锚点 #id
 * - 跨域外链
 * - 指向当前路径的重复点击
 *
 * 注意：本组件不再渲染任何 UI，纯副作用组件，return null。
 */
export default function ProgressBar() {
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (e.button !== 0) return; // 只处理左键
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      const target = e.target as HTMLElement;
      const anchor = target.closest?.("a") as HTMLAnchorElement | null;
      if (!anchor) return;

      const href = anchor.getAttribute("href");
      if (!href) return;

      // target=_blank / download / 特殊协议 / 纯锚点 直接放行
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

      // 跨域链接：放行走浏览器默认行为
      if (dest.origin !== window.location.origin) return;

      // OAuth 登录链接：放行走浏览器原生跳转，保证重定向链路正常工作
      if (dest.pathname.startsWith("/api/auth")) return;

      // 指向当前路径 & 相同 search 的链接不触发，避免原地刷新
      const samePath =
        dest.pathname === window.location.pathname &&
        dest.search === window.location.search;
      if (samePath) {
        // 纯 hash 差异交给浏览器默认处理
        if (dest.hash !== window.location.hash) return;
        if (dest.pathname === window.location.pathname) return;
      }

      // ================================================================
      // 至此是"同源的内部路由跳转" → 强制整页导航
      // stopImmediatePropagation + preventDefault 双重阻止 Next.js Router 捕获
      // ================================================================
      e.preventDefault();
      e.stopImmediatePropagation();

      // 使用 location.assign 而不是 replace，保留后退栈体验
      window.location.assign(dest.toString());
    };

    // capture=true 确保我们比 Next.js Router 的冒泡阶段监听器更早拿到事件
    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, []);

  return null;
}
