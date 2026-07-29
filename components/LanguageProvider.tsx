"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { useRouter } from "next/navigation";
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

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [locale, setLocaleState] = useState<Locale>("zh");

  useEffect(() => {
    setLocaleState(readCookieLocale());
  }, []);

  const setLocale = useCallback(
    (l: Locale) => {
      document.cookie = `locale=${l}; path=/; max-age=31536000`;
      setLocaleState(l);
      router.refresh();
    },
    [router]
  );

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
