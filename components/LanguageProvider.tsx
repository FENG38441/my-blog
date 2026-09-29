"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import type { Locale } from "@/lib/i18n";
import zhDict from "@/lib/i18n/zh";

type Dict = Record<string, string>;

type TFn = (key: string, vars?: Record<string, string | number>) => string;

interface LangCtx {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: TFn;
}

const Ctx = createContext<LangCtx | null>(null);

// hk/en 字典按需加载：不进首屏 bundle（切换语言走整页刷新，刷新后在此处加载）
const dictLoaders: Partial<Record<Locale, () => Promise<{ default: Dict }>>> = {
  hk: () => import("@/lib/i18n/hk"),
  en: () => import("@/lib/i18n/en"),
};

function readCookieLocale(): Locale {
  if (typeof document === "undefined") return "zh";
  const m = document.cookie.match(/(?:^|; )locale=([^;]+)/);
  return m && (m[1] === "en" || m[1] === "hk") ? (m[1] as Locale) : "zh";
}

function translate(
  dicts: Partial<Record<Locale, Dict>>,
  locale: Locale,
  key: string,
  vars?: Record<string, string | number>
) {
  let s = dicts[locale]?.[key] ?? zhDict[key] ?? key;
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
  // 可选：外部可指定初始语言；不传则先以 zh 渲染，useEffect 读取 cookie 后同步
  initialLocale?: Locale;
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale ?? "zh");
  const [dicts, setDicts] = useState<Partial<Record<Locale, Dict>>>({
    zh: zhDict,
  });

  useEffect(() => {
    const l = readCookieLocale();
    setLocaleState(l);
    if (l !== "zh") {
      dictLoaders[l]?.()
        .then((m) => setDicts((d) => (d[l] ? d : { ...d, [l]: m.default })))
        .catch(() => {});
    }
    // 根布局已静态化（不读 cookie），由客户端同步 <html lang>
    document.documentElement.lang =
      l === "en" ? "en" : l === "hk" ? "zh-HK" : "zh-CN";
  }, []);

  const setLocale = useCallback((l: Locale) => {
    document.cookie = `locale=${l}; path=/; max-age=31536000`;
    setLocaleState(l);
    // 使用 location.reload() 而不是 router.refresh()，触发浏览器真正的整页刷新
    // 这样标签页标题左侧原生加载圆圈会转起来，与用户预期的"网页加载"一致
    window.location.reload();
  }, []);

  const t = useCallback<TFn>(
    (key, vars) => translate(dicts, locale, key, vars),
    [dicts, locale]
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
      t: (key, vars) => translate({ zh: zhDict }, "zh", key, vars),
    };
  }
  return ctx;
}
