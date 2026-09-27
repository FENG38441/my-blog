"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState, useRef, useCallback } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useI18n } from "@/components/LanguageProvider";

const links = [
  { href: "/contact", key: "nav.contact" },
  { href: "/about", key: "nav.about" },
] as const;

const worksMenu = [
  { href: "/works", key: "nav.worksAll" },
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
  const [open, setOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [worksMobileOpen, setWorksMobileOpen] = useState(false);
  const [langMobileOpen, setLangMobileOpen] = useState(false);
  const [creator, setCreator] = useState(false);
  const [visitor, setVisitor] = useState<Visitor | null>(null);
  const router = useRouter();
  // 首页 3D 地球为浅色全屏背景：未滚过首屏时导航用白色半透明玻璃样式，
  // 滚入内容区后恢复实底，保证可读性。
  // 初始值直接取 isHome，避免 SSR 首帧先渲染白色实底再闪烁
  const pathname = usePathname();
  const isHome = pathname === "/" || pathname === "/home";
  const [overlayNav, setOverlayNav] = useState(isHome);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  // 移动端菜单开合按钮：mousedown 外部关闭监听需豁免它，否则按下的 mousedown 先关菜单、随后的 click 又把菜单展开，表现为 X 关不上
  const mobileToggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isHome) {
      setOverlayNav(false);
      return;
    }
    let threshold = 0;
    const measure = () => {
      const hero = document.querySelector<HTMLElement>(".hero-globe");
      threshold = hero ? hero.offsetTop + hero.offsetHeight - 72 : 0;
    };
    const onScroll = () => setOverlayNav(window.scrollY <= threshold);
    measure();
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
    };
  }, [isHome]);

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
        setWorksMobileOpen(false);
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
  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    console.log("[Navbar] 点击导航:", href, "| 当前路径:", window.location.pathname);
    if (!isSamePage(href)) {
      // ③ 不同路由：保持原有切换逻辑不变
      // （ProgressBar 全局拦截同源链接走整页跳转，由浏览器原生标签页加载圈展示加载进度）
      console.log("[Navbar] 跨页导航，保留原有路由加载:", href);
      return;
    }
    // ② 相同路由：整页重载 → 浏览器标签页原生加载圈（favicon 处旋转动画）+ 页面完全重新渲染
    console.log("[Navbar] 当前页导航，整页重载当前页面:", href);
    e.preventDefault();
    reloadCurrentPage(href);
  };

  // 移动端导航跳转：关闭菜单后跨页走整页跳转；同页整页重载当前页面
  const go = (href: string) => {
    setMobileOpen(false);
    setWorksMobileOpen(false);
    setLangMobileOpen(false);
    console.log("[Navbar] 点击导航:", href, "| 当前路径:", window.location.pathname);
    if (!isSamePage(href)) {
      console.log("[Navbar] 移动端跨页导航:", href);
      window.location.assign(href);
      return;
    }
    console.log("[Navbar] 移动端当前页导航，整页重载当前页面:", href);
    reloadCurrentPage(href);
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-colors ${
        overlayNav ? "hero-nav" : "bg-white dark:bg-gray-900 shadow-sm"
      }`}
    >
      <nav className="page-container h-14 sm:h-16 grid grid-cols-[1fr_auto_1fr] items-center">
        {/* Logo */}
        <Link
          href="/"
          onClick={(e) => handleNavClick(e, "/")}
          className="col-start-1 row-start-1 justify-self-start text-lg sm:text-xl font-bold text-primary tracking-tight shrink-0"
        >
          <Image
            src="/logo.png"
            alt="MyBlog"
            width={28}
            height={28}
            priority
            className="mr-2 inline-block h-7 w-7 rounded-lg align-middle"
          />
          MyBlog
        </Link>

        {/* 桌面端导航（居中列） */}
        <div className="col-start-2 row-start-1 hidden md:flex gap-6 lg:gap-10 text-gray-700 items-center">
          <Link href="/" onClick={(e) => handleNavClick(e, "/")} className="hover:text-primary transition-colors">
            {t("nav.home")}
          </Link>

          <Link href="/#product" onClick={(e) => handleNavClick(e, "/#product")} className="hover:text-primary transition-colors">
            {t("nav.product")}
          </Link>

          <div
            className="relative"
            onMouseEnter={() => setOpen(true)}
            onMouseLeave={() => setOpen(false)}
          >
            <Link
              href="/works"
              onClick={(e) => handleNavClick(e, "/works")}
              className="hover:text-primary transition-colors"
            >
              {t("nav.works")}
            </Link>
            {open && (
              <div className="absolute top-full left-0 pt-2 z-50">
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700 py-2 w-32">
                  {worksMenu.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={(e) => handleNavClick(e, item.href)}
                      className="block px-4 py-2 text-sm hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-primary transition-colors"
                    >
                      {t(item.key)}
                    </Link>
                  ))}

                  {creator && (
                    <>
                      <div className="border-t my-1" />
                        <Link
                          href="/mgmt-7f3a-9b2c/works"
                          onClick={(e) => handleNavClick(e, "/mgmt-7f3a-9b2c/works")}
                          className="block px-4 py-2 text-sm text-primary font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                      >
                        作品管理
                      </Link>
                        <Link
                          href="/publish"
                          onClick={(e) => handleNavClick(e, "/publish")}
                          className="block px-4 py-2 text-sm text-primary font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                      >
                        {t("nav.publish")}
                      </Link>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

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

          {/* 登录状态按钮 */}
          {creator ? (
            <button
              onClick={handleLogout}
              className="hover:text-primary transition-colors text-sm font-medium"
            >
              {t("nav.logout")}
            </button>
          ) : visitor ? (
            <div className="relative" onMouseLeave={() => setUserMenuOpen(false)}>
              <button
                onMouseEnter={() => setUserMenuOpen(true)}
                className="flex items-center gap-2 text-gray-700 hover:text-primary transition-colors"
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
                <span className="text-sm whitespace-nowrap">{visitor.login}</span>
              </button>
              {userMenuOpen && (
                <div className="absolute top-full right-0 pt-2 z-50">
                  <div className="bg-white rounded-lg shadow-md border py-3 w-60">
                    <div className="flex items-center gap-3 px-4 pb-3 border-b">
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
                    </div>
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
            setWorksMobileOpen(false);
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
              setWorksMobileOpen(false);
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
              <NavBtn
                label={t("nav.home")}
                onClick={() => go("/")}
                first
              />

              <NavBtn
                label={t("nav.product")}
                onClick={() => go("/#product")}
              />

              {/* 作品 - 可展开 */}
              <button
                onClick={() => setWorksMobileOpen((v) => !v)}
                className="flex items-center justify-between px-4 py-3.5 text-left text-base text-gray-800 font-medium hover:bg-gray-50 active:bg-gray-100 rounded-lg transition-colors"
              >
                <span>{t("nav.works")}</span>
                <svg
                  className={`w-4 h-4 text-gray-500 transition-transform ${
                    worksMobileOpen ? "rotate-180" : ""
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              {worksMobileOpen && (
                <div className="pl-4 pb-2">
                  {worksMenu.map((item) => (
                    <button
                      key={item.href}
                      onClick={() => go(item.href)}
                      className="w-full block px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 active:bg-gray-100 rounded-lg transition-colors text-left"
                    >
                      {t(item.key)}
                    </button>
                  ))}
                  {creator && (
                    <>
                      <div className="border-t mx-4 my-2" />
                      <button
                        onClick={() => go("/mgmt-7f3a-9b2c/works")}
                        className="w-full block px-4 py-3 text-sm text-primary font-semibold hover:bg-gray-50 active:bg-gray-100 rounded-lg transition-colors text-left"
                      >
                        作品管理
                      </button>
                      <button
                        onClick={() => go("/publish")}
                        className="w-full block px-4 py-3 text-sm text-primary font-semibold hover:bg-gray-50 active:bg-gray-100 rounded-lg transition-colors text-left"
                      >
                        {t("nav.publish")}
                      </button>
                    </>
                  )}
                </div>
              )}

              <NavBtn
                label={t("nav.resources")}
                onClick={() => go("/resources")}
              />
              <NavBtn
                label={t("nav.contact")}
                onClick={() => go("/contact")}
              />
              <NavBtn
                label={t("nav.about")}
                onClick={() => go("/about")}
              />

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
                  <button
                    onClick={handleLogout}
                    className="w-full px-4 py-3 text-left text-base font-medium text-gray-800 hover:bg-gray-50 active:bg-gray-100 rounded-lg transition-colors"
                  >
                    {t("nav.logout")}
                  </button>
                ) : visitor ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-3 px-4 py-3 bg-gray-50 rounded-lg">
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
                          {visitor.login}
                        </div>
                        {visitor.email && (
                          <div className="text-xs text-gray-500 truncate">
                            {visitor.email}
                          </div>
                        )}
                      </div>
                    </div>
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
