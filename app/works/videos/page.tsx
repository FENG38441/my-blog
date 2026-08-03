export const runtime = "edge";

import type { Metadata } from "next";
import { getCreatorVideosAsync } from "@/lib/data";
import WorksPageClient from "@/components/WorksPageClient";
import { getT } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = getT();
  return { title: t("workvideos.title"), description: t("works.desc") };
}

export default async function WorksVideosPage() {
  const t = getT();
  const videos = (await getCreatorVideosAsync()).map((v) => ({ ...v, type: "video" as const }));

  return (
    <div className="py-6 sm:py-10">
      <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-6 sm:mb-8">
        {t("workvideos.title")}
      </h1>
      <WorksPageClient works={videos} />
    </div>
  );
}
