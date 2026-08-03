"use client";

import Link from "next/link";
import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/LanguageProvider";

const links = [
  { href: "/home", key: "nav.home" },
  { href: "/contact", key: "nav.contact" },
  { href: "/about", key: "nav.about" },
] as const;

const worksMenu = [
  { href: "/works", key: "nav.worksAll" },
  { href: "/works/videos", key: "nav.worksVideo" },
  { href: "/works/articles", key: "nav.worksArticle" },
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
  const mobileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/me")
      .then((r) => r.json())
      .then((d) => {
        setCreator(!!d.creator);
        setVisitor(d.visitor || null);
      })
      .catch(() => {
        setCreator(false);
        setVisitor(null);
      });
  }, []);

  // 点击外部关闭移动端菜单
  useEffect(() => {
    if (!mobileOpen) return;
    const handler = (e: MouseEvent) => {
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target as Node)) {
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

  const go = (href: string) => {
    setMobileOpen(false);
    setWorksMobileOpen(false);
    setLangMobileOpen(false);
    window.location.assign(href);
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white shadow-sm transition-colors">
      <nav className="w-full max-w-container mx-auto h-14 sm:h-16 flex items-center justify-between px-4 sm:px-6 lg:px-0">
        {/* Logo */}
        <Link
          href="/"
          className="text-lg sm:text-xl font-bold text-primary tracking-tight shrink-0"
        >
          MyBlog
        </Link>

        {/* 桌面端导航 */}
        <div className="hidden md:flex gap-6 lg:gap-10 text-gray-700 items-center">
          <Link href="/" className="hover:text-primary transition-colors">
            {t("nav.home")}
          </Link>

          <div
            className="relative"
            onMouseEnter={() => setOpen(true)}
            onMouseLeave={() => setOpen(false)}
          >
            <Link
              href="/works"
              className="hover:text-primary transition-colors"
            >
              {t("nav.works")}
            </Link>
            {open && (
              <div className="absolute top-full left-0 pt-2 z-50">
                <div className="bg-white rounded-lg shadow border py-2 w-32">
                  {worksMenu.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="block px-4 py-2 text-sm hover:bg-gray-50 hover:text-primary transition-colors"
                    >
                      {t(item.key)}
                    </Link>
                  ))}

                  {creator && (
                    <>
                      <div className="border-t my-1" />
                      <Link
                        href="/mgmt-7f3a-9b2c/works"
                        className="block px-4 py-2 text-sm text-primary font-medium hover:bg-gray-50 transition-colors"
                      >
                        作品管理
                      </Link>
                      <Link
                        href="/publish"
                        className="block px-4 py-2 text-sm text-primary font-medium hover:bg-gray-50 transition-colors"
                      >
                        {t("nav.publish")}
                      </Link>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          <Link href="/resources" className="hover:text-primary transition-colors">
            {t("nav.resources")}
          </Link>

          {links.slice(1).map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="hover:text-primary transition-colors"
            >
              {t(l.key)}
            </Link>
          ))}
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
                <div className="bg-white rounded-lg shadow border py-1 w-24">
                  {(["zh", "hk", "en"] as const).map((l) => (
                    <button
                      key={l}
                      onClick={() => {
                        setLocale(l);
                        setLangOpen(false);
                      }}
                      className={`block w-full text-left px-4 py-2 text-sm transition-colors hover:bg-gray-50 ${
                        l === locale
                          ? "text-primary font-medium"
                          : "text-gray-700"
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
                  <img
                    src={visitor.avatar}
                    alt=""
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
                        <img
                          src={visitor.avatar}
                          alt=""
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
              className="hover:text-primary transition-colors text-sm font-medium"
            >
              {t("nav.login")}
            </Link>
          )}
        </div>

        {/* 移动端汉堡按钮 */}
        <button
          type="button"
          className="md:hidden inline-flex items-center justify-center p-2 rounded-md text-gray-700 hover:bg-gray-100 active:bg-gray-200 transition-colors"
          aria-label="打开菜单"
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
            className="fixed top-14 sm:top-16 left-0 right-0 bottom-0 bg-white md:hidden z-40 overflow-y-auto overflow-x-hidden shadow-lg"
            style={{ WebkitOverflowScrolling: "touch" }}
          >
            <div className="flex flex-col py-2 px-2">
              {/* 基础链接 */}
              <NavBtn
                label={t("nav.home")}
                onClick={() => go("/")}
                first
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
                        <img
                          src={visitor.avatar}
                          alt=""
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
        first ? "" : ""
      }`}
    >
      {label}
    </button>
  );
}
