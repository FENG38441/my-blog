export type Locale = "zh" | "hk" | "en";

export type Dict = Record<string, string>;

import zh from "./i18n/zh";
import hk from "./i18n/hk";
import en from "./i18n/en";

export const localeDict: Record<Locale, Dict> = { zh, hk, en };

// 纯函数翻译（客户端 / 服务端通用，不依赖 next/headers）
export function translate(
  locale: Locale,
  key: string,
  vars?: Record<string, string | number>
): string {
  let s = localeDict[locale][key] ?? localeDict.zh[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      s = s.split(`{${k}}`).join(String(v));
    }
  }
  return s;
}

export function createT(locale: Locale) {
  return (key: string, vars?: Record<string, string | number>) =>
    translate(locale, key, vars);
}
