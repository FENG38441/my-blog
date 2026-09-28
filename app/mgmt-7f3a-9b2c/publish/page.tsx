import type { Metadata } from "next";
import { getT } from "@/lib/i18n-server";
import PublishForm from "@/components/PublishForm";
export const runtime = "edge";


export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("publish.title"), robots: { index: false } };
}

/** 發佈作品（创作者中心板块）：OAuth + MFA 门禁由创作者中心 layout 统一处理 */
export default async function PublishPage() {
  const t = await getT();

  return (
    <div>
      <h1 className="text-xl sm:text-2xl font-bold mb-4 sm:mb-6">{t("publish.title")}</h1>
      <div className="max-w-2xl">
        <PublishForm />
      </div>
    </div>
  );
}
