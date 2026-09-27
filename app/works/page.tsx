import type { Metadata } from "next";
import { getCreatorWorksAsync } from "@/lib/data";
import WorksPageClient from "@/components/WorksPageClient";
import { getT } from "@/lib/i18n-server";
export const runtime = "edge";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("works.title"), description: t("works.desc") };
}

export default async function WorksPage() {
  const t = await getT();
  const works = await getCreatorWorksAsync();

  return (
    <div className="py-6 sm:py-10">
      <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-6 sm:mb-8">
        {t("works.title")}
      </h1>
      <WorksPageClient works={works} />
    </div>
  );
}
