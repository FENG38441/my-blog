import { cookies } from "next/headers";
import { createT, type Locale } from "@/lib/i18n";

export type { Locale };

export function getLocale(): Locale {
  const c = cookies().get("locale")?.value;
  return c === "en" || c === "hk" ? c : "zh";
}

export function getT() {
  return createT(getLocale());
}
