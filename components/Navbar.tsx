"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/LanguageProvider";
import { SITE_NAME } from "@/lib/site";
import { BrandIcon } from "@/components/BrandIcon";

const GITEE_REPO_URL = "https://gitee.com/dataspac/touliu-canmou";

const links = [
  // 留言联系入口暂时隐藏，需要时恢复此行
  // { href: "/contact", key: "nav.contact" },
  { href: "/about", key: "nav.about" },
] as const;

interface Visitor {
  login: string;
  name: string;
  avatar: string;
  email: string;
  provider: string;
}

export default function Navbar() {
  const { t, locale, setLocale } = useI18n();
  const [langOpen, setLangOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [langMobileOpen, setLangMobileOpen] = useState(false);
  const [creator, setCreator] = useState(false);
  const [visitor, setVisitor] = useState<Visitor | null>(null);
  const router = useRouter();
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  // 移动端菜单开合按钮：mousedown 外部关闭监听需豁免它，否则按下的 mousedown 先关菜单、随后的 click 又把菜单展开，表现为 X 关不上
  const mobileToggleRef = useRef<HTMLButtonElement>(null);

  // 暗色模式
  const [dark, setDark] = useState(false);
  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  // 登录态客户端拉取：根布局不读 cookies（保证 /_not-found 可静态化），
  // 由导航栏自行请求 /api/me 同步 creator/visitor 状态
  useEffect(() => {
    let cancelled = false;
    fetch("/api/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { creator?: boolean; visitor?: Visitor | null } | null) => {
        if (cancelled || !data) return;
        setCreator(!!data.creator);
        setVisitor(data.visitor ?? null);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // 未读私信红点：登录后每 30s 轮询一次
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    if (!visitor) {
      setUnread(0);
      return;
    }
    let cancelled = false;
    const load = () => {
      fetch("/api/dm/unread")
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { unread?: number } | null) => {
          if (!cancelled && d) setUnread(d.unread ?? 0);
        })
        .catch(() => {});
    };
    load();
    const timer = setInterval(load, 30000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [visitor]);

  const toggleDark = useCallback(() => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
  }, [dark]);

  // 点击外部关闭移动端菜单
  useEffect(() => {
    if (!mobileOpen) return;
    const handler = (e: MouseEvent) => {
      const target = e.target as Node;
      // 点在开合按钮上时跳过：让按钮自身的 onClick 完成切换
      if (mobileToggleRef.current && mobileToggleRef.current.contains(target)) return;
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(target)) {
        setMobileOpen(false);
        setLangMobileOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [mobileOpen]);

  // 锁滚动
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const handleLogout = async () => {
    await fetch("/api/logout", { method: "POST" });
    setCreator(false);
    setVisitor(null);
    setMobileOpen(false);
    router.refresh();
  };

  // 判断目标链接是否指向当前页面（/ 与 /home 均为首页，视为同页）
  const isSamePage = (href: string) => {
    const target = new URL(href, window.location.origin);
    const current = window.location.pathname;
    if (target.pathname === current) return true;
    const isHome = (p: string) => p === "/" || p === "/home";
    return isHome(target.pathname) && isHome(current);
  };

  // ② 相同路由：assign 相同 URL 即整页重载
  // 真实导航会让浏览器标签页显示原生加载圈（favicon 处旋转动画，与跨页跳转体验一致），
  // 页面内容随文档重载完全重新渲染。重载前先把 URL 对齐目标（含锚点）：
  // 带锚点 → Chrome 在加载完成后按 hash 重新定位（reload() 则会被滚动恢复覆盖，故用 assign）；
  // 无锚点（视为回顶部）→ 禁用滚动位置恢复，重载后从顶部开始
  const reloadCurrentPage = (href: string) => {
    const target = new URL(href, window.location.origin);
    const aligned = target.pathname + target.search + target.hash;
    if (aligned !== window.location.pathname + window.location.search + window.location.hash) {
      history.replaceState(null, "", aligned);
    }
    if (!target.hash) {
      history.scrollRestoration = "manual";
    }
    window.location.assign(window.location.origin + aligned);
  };

  // 桌面端导航点击：跨页保留原有路由加载；同页整页重载当前页面
  const handleNavClick = (e: React.MouseEvent<HTMLElement>, href: string) => {
    if (!isSamePage(href)) {
      // ③ 不同路由：保持原有切换逻辑不变
      // （ProgressBar 全局拦截同源链接走整页跳转，由浏览器原生标签页加载圈展示加载进度）
      return;
    }
    // ② 相同路由：整页重载 → 浏览器标签页原生加载圈（favicon 处旋转动画）+ 页面完全重新渲染
    e.preventDefault();
    reloadCurrentPage(href);
  };

  // 移动端导航跳转：关闭菜单后跨页走整页跳转；同页整页重载当前页面
  const go = (href: string) => {
    setMobileOpen(false);
    setLangMobileOpen(false);
    if (!isSamePage(href)) {
      window.location.assign(href);
      return;
    }
    reloadCurrentPage(href);
  };

  return (
    <header
      className="fixed top-0 left-0 right-0 z-50 bg-white dark:bg-gray-900 shadow-sm"
    >
      <nav className="page-container h-14 sm:h-16 grid grid-cols-[auto_1fr] md:grid-cols-[auto_1fr_auto] items-center gap-2 md:gap-6">
        {/* Logo + 菜单（同一左列，紧贴一起） */}
        <div className="col-start-1 row-start-1 flex items-center gap-6 lg:gap-10 shrink-0">
          <Link
            href="/about"
            onClick={(e) => handleNavClick(e, "/about")}
            className="text-lg sm:text-xl font-bold text-primary tracking-tight shrink-0"
          >
            <Image
              src="/logo-32.png"
              alt={SITE_NAME}
              width={28}
              height={28}
              priority
              className="mr-2 inline-block h-7 w-7 rounded-lg align-middle"
            />
            {SITE_NAME}
          </Link>

          {/* 桌面端菜单 */}
          <div className="hidden md:flex gap-6 lg:gap-10 text-gray-700 items-center">
            {/* 产品入口暂时隐藏，需要时恢复此段
            <Link href="/#product" onClick={(e) => handleNavClick(e, "/#product")} className="hover:text-primary transition-colors">
              {t("nav.product")}
            </Link>
            */}

            <Link href="/works" onClick={(e) => handleNavClick(e, "/works")} className="hover:text-primary transition-colors">
              {t("nav.works")}
            </Link>

            <Link href="/resources" onClick={(e) => handleNavClick(e, "/resources")} className="hover:text-primary transition-colors">
              {t("nav.resources")}
            </Link>

            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={(e) => handleNavClick(e, l.href)}
                className="hover:text-primary transition-colors"
              >
                {t(l.key)}
              </Link>
            ))}
          </div>
        </div>

        {/* 桌面端右侧操作区（独立第三列） */}
        <div className="col-start-3 row-start-1 hidden md:flex justify-self-end items-center gap-2 text-gray-700">
          {/* 登录状态按钮 */}
          {creator ? (
            <>
              <Link
                href="/mgmt-7f3a-9b2c"
                onClick={(e) => handleNavClick(e, "/mgmt-7f3a-9b2c")}
                className="hover:text-primary transition-colors text-sm font-medium"
              >
                {t("nav.creatorCenter")}
              </Link>
              <Link
                href="/profile"
                onClick={(e) => handleNavClick(e, "/profile")}
                className="hover:text-primary transition-colors text-sm font-medium"
              >
                {t("nav.profile")}
              </Link>
            </>
          ) : visitor ? (
            <div className="relative" onMouseLeave={() => setUserMenuOpen(false)}>
              <Link
                href="/profile"
                onClick={(e) => {
                  setUserMenuOpen(false);
                  handleNavClick(e, "/profile");
                }}
                onMouseEnter={() => setUserMenuOpen(true)}
                className="flex items-center gap-2 text-gray-700 hover:text-primary transition-colors cursor-pointer"
              >
                {visitor.avatar ? (
                  <Image
                    src={visitor.avatar}
                    alt=""
                    width={28}
                    height={28}
                    unoptimized
                    className="w-7 h-7 rounded-full border border-gray-300"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="w-7 h-7 rounded-full bg-gray-300 flex items-center justify-center text-xs font-bold text-white">
                    {visitor.login.slice(0, 1).toUpperCase()}
                  </span>
                )}
                <span className="text-sm whitespace-nowrap">{visitor.name || visitor.login}</span>
              </Link>
              {userMenuOpen && (
                <div className="absolute top-full right-0 pt-2 z-50">
                  <div className="bg-white rounded-lg shadow-md border py-3 w-60">
                    <Link
                      href="/profile"
                      onClick={(e) => {
                        setUserMenuOpen(false);
                        handleNavClick(e, "/profile");
                      }}
                      className="flex items-center gap-3 px-4 pb-3 border-b cursor-pointer hover:bg-gray-50 transition-colors"
                    >
                      {visitor.avatar ? (
                        <Image
                          src={visitor.avatar}
                          alt=""
                          width={40}
                          height={40}
                          unoptimized
                          className="w-10 h-10 rounded-full"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <span className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center text-sm font-bold text-white">
                          {visitor.login.slice(0, 1).toUpperCase()}
                        </span>
                      )}
                      <div>
                        <div className="text-sm font-semibold text-gray-900">
                          {visitor.login}
                        </div>
                      </div>
                    </Link>
                    {visitor.email && (
                      <div className="px-4 py-2 text-xs text-gray-500 border-b">
                        {visitor.email}
                      </div>
                    )}
                    <Link
                      href="/profile"
                      onClick={(e) => handleNavClick(e, "/profile")}
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                    >
                      查看资料
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                    >
                      {t("nav.logout")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/login"
              onClick={(e) => handleNavClick(e, "/login")}
              className="hover:text-primary transition-colors text-sm font-medium"
            >
              {t("nav.login")}
            </Link>
          )}

          {/* 私信入口（始终显示，未登录点击会跳登录） */}
          <Link
            href="/messages"
            onClick={(e) => handleNavClick(e, "/messages")}
            className="relative p-1.5 rounded-md text-gray-500 dark:text-gray-400 hover:text-primary dark:hover:text-primary hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            aria-label={t("nav.messages")}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
            {visitor && unread > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white text-[10px] leading-4 text-center font-medium">
                {unread > 99 ? "99+" : unread}
              </span>
            )}
          </Link>

          {/* Gitee 开源仓库 */}
          <a
            href={GITEE_REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="p-1.5 rounded-md text-gray-500 dark:text-gray-400 hover:text-primary dark:hover:text-primary hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            aria-label="Gitee"
          >
            <BrandIcon name="SiGitee" size={18} />
          </a>

          {/* 暗色模式切换 */}
          <button
            onClick={toggleDark}
            className="p-1.5 rounded-md text-gray-500 dark:text-gray-400 hover:text-primary dark:hover:text-primary hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            aria-label={dark ? t("theme.light") : t("theme.dark")}
          >
            {dark ? (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="4" />
                <path strokeLinecap="round" d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 12.79A9 9 0 1111.21 3a7 7 0 009.79 9.79z" />
              </svg>
            )}
          </button>

          {/* 语言切换 */}
          <div className="relative" onMouseLeave={() => setLangOpen(false)}>
            <button
              onClick={() => setLangOpen((v) => !v)}
              className="border border-gray-300 rounded-md px-2 py-1 text-xs text-gray-600 hover:border-primary hover:text-primary transition-colors flex items-center gap-1"
              aria-label={t("lang.label")}
              aria-haspopup="true"
              aria-expanded={langOpen}
            >
              {t(`lang.${locale}`)}
              <span className="text-[10px] leading-none">▼</span>
            </button>
            {langOpen && (
              <div className="absolute top-full right-0 pt-2 z-50">
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700 py-1 w-24">
                  {(["zh", "hk", "en"] as const).map((l) => (
                    <button
                      key={l}
                      onClick={() => {
                        setLocale(l);
                        setLangOpen(false);
                      }}
                      className={`block w-full text-left px-4 py-2 text-sm transition-colors hover:bg-gray-50 dark:hover:bg-gray-700 ${
                        l === locale
                          ? "text-primary font-medium"
                          : "text-gray-700 dark:text-gray-300"
                      }`}
                    >
                      {t(`lang.${l}`)}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 移动端汉堡按钮 */}
        <button
          ref={mobileToggleRef}
          type="button"
          className="col-start-3 row-start-1 justify-self-end md:hidden inline-flex items-center justify-center p-2 rounded-md text-gray-700 hover:bg-gray-100 active:bg-gray-200 transition-colors"
          aria-label={t("nav.openMenu")}
          aria-expanded={mobileOpen}
          onClick={() => {
            setMobileOpen((v) => !v);
            setLangMobileOpen(false);
          }}
        >
          <svg
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            {mobileOpen ? (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            ) : (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6h16M4 12h16M4 18h16"
              />
            )}
          </svg>
        </button>
      </nav>

      {/* 移动端下拉菜单 */}
      {mobileOpen && (
        <>
          {/* 遮罩 */}
          <div
            className="fixed inset-0 top-14 sm:top-16 bg-black/30 md:hidden z-40"
            onClick={() => {
              setMobileOpen(false);
              setLangMobileOpen(false);
            }}
          />
          <div
            ref={mobileMenuRef}
            className="fixed top-14 sm:top-16 left-0 right-0 bottom-0 bg-white dark:bg-gray-900 md:hidden z-40 overflow-y-auto overflow-x-hidden shadow-lg"
            style={{ WebkitOverflowScrolling: "touch" }}
          >
            <div className="flex flex-col py-2 px-2">
              {/* 基础链接 */}
              {/* 产品入口暂时隐藏，需要时恢复此段
              <NavBtn
                label={t("nav.product")}
                onClick={() => go("/#product")}
              />
              */}

              <NavBtn
                label={t("nav.works")}
                onClick={() => go("/works")}
              />

              <NavBtn
                label={t("nav.resources")}
                onClick={() => go("/resources")}
              />
              {/* 留言联系入口暂时隐藏，需要时恢复此段
              <NavBtn
                label={t("nav.contact")}
                onClick={() => go("/contact")}
              />
              */}
              <NavBtn
                label={t("nav.about")}
                onClick={() => go("/about")}
              />

              {/* Gitee 开源仓库（移动端） */}
              <a
                href={GITEE_REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="border-t mt-2 pt-3 px-4 flex items-center gap-3 text-gray-700 dark:text-gray-300 hover:text-primary transition-colors"
              >
                <BrandIcon name="SiGitee" size={20} />
                <span className="text-sm font-medium">Gitee</span>
              </a>

              {/* 暗色模式切换 */}
              <div className="border-t mt-2 pt-3 px-4 flex items-center justify-between">
                <div className="flex bg-gray-100 dark:bg-gray-800 rounded-lg p-0.5">
                  <button
                    onClick={() => { if (dark) toggleDark(); }}
                    className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
                      !dark
                        ? "bg-white dark:bg-gray-600 text-gray-900 dark:text-gray-100 shadow-sm"
                        : "text-gray-500 dark:text-gray-400"
                    }`}
                  >
                    {t("theme.light")}
                  </button>
                  <button
                    onClick={() => { if (!dark) toggleDark(); }}
                    className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
                      dark
                        ? "bg-white dark:bg-gray-600 text-gray-900 dark:text-gray-100 shadow-sm"
                        : "text-gray-500 dark:text-gray-400"
                    }`}
                  >
                    {t("theme.dark")}
                  </button>
                </div>
              </div>

              {/* 语言切换 */}
              <button
                onClick={() => setLangMobileOpen((v) => !v)}
                className="flex items-center justify-between px-4 py-3.5 text-left text-base text-gray-800 font-medium hover:bg-gray-50 active:bg-gray-100 rounded-lg transition-colors border-t mt-2 pt-3"
              >
                <span className="text-sm text-gray-600">
                  {t("lang.label")}: <span className="font-semibold text-gray-900">{t(`lang.${locale}`)}</span>
                </span>
                <svg
                  className={`w-4 h-4 text-gray-500 transition-transform ${
                    langMobileOpen ? "rotate-180" : ""
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              {langMobileOpen && (
                <div className="pl-4 pb-2 grid grid-cols-3 gap-2">
                  {(["zh", "hk", "en"] as const).map((l) => (
                    <button
                      key={l}
                      onClick={() => {
                        setLocale(l);
                        setMobileOpen(false);
                        setLangMobileOpen(false);
                      }}
                      className={`px-3 py-2 rounded-lg text-sm transition-colors ${
                        l === locale
                          ? "bg-primary text-white font-medium"
                          : "bg-gray-100 text-gray-700 hover:bg-gray-200 active:bg-gray-300"
                      }`}
                    >
                      {t(`lang.${l}`)}
                    </button>
                  ))}
                </div>
              )}

              {/* 用户区 */}
              <div className="border-t mt-4 pt-4 mb-4">
                {creator ? (
                  <div className="space-y-2">
                    <button
                      onClick={() => go("/mgmt-7f3a-9b2c")}
                      className="w-full px-4 py-3 text-left text-base font-semibold text-primary bg-gray-50 hover:bg-gray-100 active:bg-gray-200 rounded-lg transition-colors"
                    >
                      {t("nav.creatorCenter")}
                    </button>
                    <button
                      onClick={() => go("/profile")}
                      className="w-full px-4 py-3 text-left text-base font-medium text-gray-800 hover:bg-gray-50 active:bg-gray-100 rounded-lg transition-colors"
                    >
                      {t("nav.profile")}
                    </button>
                  </div>
                ) : visitor ? (
                  <div className="space-y-2">
                    <Link
                      href="/profile"
                      onClick={(e) => {
                        setMobileOpen(false);
                        setLangMobileOpen(false);
                        handleNavClick(e, "/profile");
                      }}
                      className="flex items-center gap-3 px-4 py-3 bg-gray-50 hover:bg-gray-100 active:bg-gray-200 rounded-lg transition-colors cursor-pointer"
                    >
                      {visitor.avatar ? (
                        <Image
                          src={visitor.avatar}
                          alt=""
                          width={40}
                          height={40}
                          unoptimized
                          className="w-10 h-10 rounded-full border border-gray-300"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <span className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center text-sm font-bold text-white">
                          {visitor.login.slice(0, 1).toUpperCase()}
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold text-gray-900 truncate">
                          {visitor.name || visitor.login}
                        </div>
                        {visitor.email && (
                          <div className="text-xs text-gray-500 truncate">
                            {visitor.email}
                          </div>
                        )}
                      </div>
                    </Link>
                    <button
                      onClick={() => go("/messages")}
                      className="w-full px-4 py-3 text-left text-base text-gray-800 dark:text-gray-200 font-medium hover:bg-gray-50 dark:hover:bg-gray-800 active:bg-gray-100 rounded-lg transition-colors flex items-center justify-between"
                    >
                      <span>{t("nav.messages")}</span>
                      {unread > 0 && (
                        <span className="shrink-0 min-w-[20px] h-5 px-1.5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center">
                          {unread > 99 ? "99+" : unread}
                        </span>
                      )}
                    </button>
                    <button
                      onClick={() => go("/profile")}
                      className="w-full px-4 py-3 text-left text-base text-gray-800 font-medium hover:bg-gray-50 active:bg-gray-100 rounded-lg transition-colors"
                    >
                      查看资料
                    </button>
                    <button
                      onClick={handleLogout}
                      className="w-full px-4 py-3 text-left text-base font-medium text-red-600 hover:bg-red-50 active:bg-red-100 rounded-lg transition-colors"
                    >
                      {t("nav.logout")}
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => go("/login")}
                    className="w-full px-4 py-3 text-center text-base font-semibold bg-primary text-white rounded-lg hover:opacity-90 active:opacity-80 transition-opacity min-h-[48px]"
                  >
                    {t("nav.login")}
                  </button>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </header>
  );
}

function NavBtn({
  label,
  onClick,
  first,
}: {
  label: string;
  onClick: () => void;
  first?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full px-4 py-3.5 text-left text-base text-gray-800 font-medium hover:bg-gray-50 active:bg-gray-100 rounded-lg transition-colors ${
        "dark:text-gray-200 dark:hover:bg-gray-800 dark:active:bg-gray-700 " +
        first ? "" : ""
      }`}
    >
      {label}
    </button>
  );
}
