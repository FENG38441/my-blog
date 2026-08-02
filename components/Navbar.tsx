"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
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
  email: string;
  provider: string;
}

export default function Navbar() {
  const { t, locale, setLocale } = useI18n();
  const { reduced, toggle } = useMotion();
  const [open, setOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [creator, setCreator] = useState(false);
  const [visitor, setVisitor] = useState<Visitor | null>(null);
  const [loginLoading, setLoginLoading] = useState<string | null>(null);
  const router = useRouter();
  const pathname = usePathname();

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

  const handleLogout = async () => {
    await fetch("/api/logout", { method: "POST" });
    setCreator(false);
    setVisitor(null);
    router.refresh();
  };

  const handleOAuthLogin = async (provider: "github" | "gitee") => {
    setLoginLoading(provider);
    try {
      const res = await fetch(`/api/auth/${provider}?from=${encodeURIComponent(pathname)}`);
      const data = await res.json();
      if (data.url) {
        window.location.assign(data.url);
      } else {
        console.error("OAuth login: no url in response", data);
        setLoginLoading(null);
      }
    } catch (err) {
      console.error("OAuth login failed:", err);
      setLoginLoading(null);
    }
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white shadow transition-colors">
      <nav className="w-[1200px] mx-auto h-16 flex items-center justify-between">
        <Link
          href="/"
          className="text-xl font-bold text-primary tracking-tight"
        >
          MyBlog
        </Link>
        <div className="flex gap-10 text-gray-700 items-center">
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

                  {/* 创作者专属入口 —— 仅登录后可见 */}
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

          <button
            onClick={toggle}
            aria-pressed={reduced}
            aria-label={reduced ? "开启动效" : "关闭动效"}
            className="inline-flex items-center gap-1 border border-gray-300 rounded-md px-2 py-1 text-xs text-gray-600 hover:border-primary hover:text-primary transition-colors"
          >
            {reduced ? <FaBan /> : <FaWandMagicSparkles />}
            <span className="hidden sm:inline">
              {reduced ? "动效关" : "动效开"}
            </span>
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
              <div className="absolute top-full right-0 pt-2">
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

          {/* 仅登录后显示退出；未登录则显示登录入口 */}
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
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleOAuthLogin("github")}
                disabled={!!loginLoading}
                className="bg-gray-900 text-white px-3 py-1.5 rounded-md text-xs hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {loginLoading === "github" ? "..." : "GitHub"}
              </button>
              <button
                onClick={() => handleOAuthLogin("gitee")}
                disabled={!!loginLoading}
                className="bg-red-600 text-white px-3 py-1.5 rounded-md text-xs hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {loginLoading === "gitee" ? "..." : "Gitee"}
              </button>
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}
