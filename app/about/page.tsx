export const runtime = "edge";

import type { Metadata } from "next";
import AboutContent from "@/components/AboutContent";
import { getT } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const t = getT();
  return {
    title: t("nav.about"),
    description: t("about.desc"),
  };
}

export default function AboutPage() {
  return <AboutContent />;
}
