"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/LanguageProvider";
import { useMotion } from "@/components/MotionProvider";
import { FaWandMagicSparkles, FaBan } from "react-icons/fa6";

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
}

export default function Navbar() {
  const { t, locale, setLocale } = useI18n();
  const { reduced, toggle } = useMotion();
  const [open, setOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [creator, setCreator] = useState(false);
  const [visitor, setVisitor] = useState<Visitor | null>(null);
  const [dark, setDark] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const isDark = document.documentElement.classList.contains("dark");
    setDark(isDark);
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

  const handleLogout = async () => {
    await fetch("/api/logout", { method: "POST" });
    setCreator(false);
    setVisitor(null);
    router.refresh();
  };

  const toggleDark = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try { localStorage.setItem("theme", next ? "dark" : "light"); } catch { /* noop */ }
  };  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white dark:bg-gray-900 shadow dark:shadow-gray-900/30 transition-colors">
      <nav className="w-[1200px] mx-auto h-16 flex items-center justify-between">
        <Link
          href="/"
          className="text-xl font-bold text-primary tracking-tight"
        >
          MyBlog
        </Link>
        <div className="flex gap-10 text-gray-700 dark:text-gray-300 items-center">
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
              <div className="absolute top-full left-0 pt-2">
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow border dark:border-gray-700 py-2 w-32">
                  {worksMenu.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="block px-4 py-2 text-sm hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-primary transition-colors"
                    >
                      {t(item.key)}
                    </Link>
                  ))}

                  {/* 创作者专属入口 —— 仅登录后可见 */}
                  {creator && (
                    <>
                      <div className="border-t dark:border-gray-700 my-1" />
                      <Link
                        href="/mgmt-7f3a-9b2c/works"
                        className="block px-4 py-2 text-sm text-primary font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                      >
                        作品管理
                      </Link>
                      <Link
                        href="/publish"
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

          <button
            onClick={toggle}
            aria-pressed={reduced}
            aria-label={reduced ? "开启动效" : "关闭动效"}
            className="inline-flex items-center gap-1 border border-gray-300 dark:border-gray-600 rounded-md px-2 py-1 text-xs text-gray-600 dark:text-gray-400 hover:border-primary hover:text-primary transition-colors"
          >
            {reduced ? <FaBan /> : <FaWandMagicSparkles />}
            <span className="hidden sm:inline">
              {reduced ? "动效关" : "动效开"}
            </span>
          </button>

          <button
            onClick={toggleDark}
            aria-label={dark ? "切换亮色" : "切换暗色"}
            className="inline-flex items-center gap-1 border border-gray-300 dark:border-gray-600 rounded-md px-2 py-1 text-xs text-gray-600 dark:text-gray-400 hover:border-primary hover:text-primary transition-colors"
          >
            {dark ? (
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            ) : (
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
              </svg>
            )}
          </button>

          <div className="relative" onMouseLeave={() => setLangOpen(false)}>
            <button
              onClick={() => setLangOpen((v) => !v)}
              className="border border-gray-300 dark:border-gray-600 rounded-md px-2 py-1 text-xs text-gray-600 dark:text-gray-400 hover:border-primary hover:text-primary transition-colors flex items-center gap-1"
              aria-label={t("lang.label")}
              aria-haspopup="true"
              aria-expanded={langOpen}
            >
              {t(`lang.${locale}`)}
              <span className="text-[10px] leading-none">▼</span>
            </button>
            {langOpen && (
              <div className="absolute top-full right-0 pt-2">
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow border dark:border-gray-700 py-1 w-24">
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

          {/* 仅登录后显示退出；未登录则显示登录入口 */}
          {creator ? (
            <button
              onClick={handleLogout}
              className="hover:text-primary transition-colors text-sm font-medium"
            >
              {t("nav.logout")}
            </button>
          ) : visitor ? (
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">
                {visitor.name}
              </span>
              <button
                onClick={handleLogout}
                className="hover:text-primary transition-colors text-sm shrink-0"
              >
                {t("nav.logout")}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <a
                href="/api/auth/github"
                className="bg-gray-900 text-white px-3 py-1.5 rounded-md text-xs hover:opacity-90 transition-opacity"
              >
                GitHub
              </a>
              <a
                href="/api/auth/gitee"
                className="bg-red-600 text-white px-3 py-1.5 rounded-md text-xs hover:opacity-90 transition-opacity"
              >
                Gitee
              </a>
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}
