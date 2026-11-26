import type { Metadata } from "next";
import { getCreatorWorksAsync } from "@/lib/data";
import WorksPageClient from "@/components/WorksPageClient";
import { getT } from "@/lib/i18n-server";
export const runtime = "edge";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("works.title"), description: t("works.desc") };
}

export default async function WorksPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string | string[]; type?: string | string[] }>;
}) {
  const works = await getCreatorWorksAsync();
  const params = searchParams ? await searchParams : undefined;
  const rawQ = params?.q;
  const initialQuery = Array.isArray(rawQ) ? rawQ[0] ?? "" : rawQ ?? "";
  const rawType = params?.type;
  const typeVal = (Array.isArray(rawType) ? rawType[0] : rawType) ?? "all";
  const initialType: "all" | "video" | "article" =
    typeVal === "video" || typeVal === "article" ? typeVal : "all";

  return (
    <div className="py-6 sm:py-10">
      <WorksPageClient works={works} initialQuery={initialQuery} initialType={initialType} />
    </div>
  );
}
