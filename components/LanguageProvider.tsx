"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { localeDict, type Locale } from "@/lib/i18n";

type TFn = (key: string, vars?: Record<string, string | number>) => string;

interface LangCtx {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: TFn;
}

const Ctx = createContext<LangCtx | null>(null);

function readCookieLocale(): Locale {
  if (typeof document === "undefined") return "zh";
  const m = document.cookie.match(/(?:^|; )locale=([^;]+)/);
  return m && (m[1] === "en" || m[1] === "hk") ? (m[1] as Locale) : "zh";
}

function translate(locale: Locale, key: string, vars?: Record<string, string | number>) {
  let s = localeDict[locale][key] ?? localeDict.zh[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      s = s.split(`{${k}}`).join(String(v));
    }
  }
  return s;
}

export function LanguageProvider({
  children,
  initialLocale,
}: {
  children: React.ReactNode;
  // 服务端（layout）从 cookie 读取后传入，保证 SSR 首帧与客户端一致，
  // 避免客户端组件在 useEffect 读取 cookie 前先用 zh 渲染/发请求造成闪烁
  initialLocale?: Locale;
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale ?? "zh");

  useEffect(() => {
    setLocaleState(readCookieLocale());
  }, []);

  const setLocale = useCallback((l: Locale) => {
    document.cookie = `locale=${l}; path=/; max-age=31536000`;
    setLocaleState(l);
    // 使用 location.reload() 而不是 router.refresh()，触发浏览器真正的整页刷新
    // 这样标签页标题左侧原生加载圆圈会转起来，与用户预期的"网页加载"一致
    window.location.reload();
  }, []);

  const t = useCallback<TFn>(
    (key, vars) => translate(locale, key, vars),
    [locale]
  );

  return (
    <Ctx.Provider value={{ locale, setLocale, t }}>{children}</Ctx.Provider>
  );
}

export function useI18n(): LangCtx {
  const ctx = useContext(Ctx);
  if (!ctx) {
    return {
      locale: "zh",
      setLocale: () => {},
      t: (key, vars) => translate("zh", key, vars),
    };
  }
  return ctx;
}
