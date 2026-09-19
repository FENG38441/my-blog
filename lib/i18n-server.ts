import { cookies } from "next/headers";
import { createT, type Locale } from "@/lib/i18n";

export type { Locale };

export async function getLocale(): Promise<Locale> {
  const c = (await cookies()).get("locale")?.value;
  return c === "en" || c === "hk" ? c : "zh";
}

export async function getT() {
  return createT(await getLocale());
}
