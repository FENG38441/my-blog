import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getSession, isOwner } from "@/lib/auth";
import PublishForm from "@/components/PublishForm";
import { getT } from "@/lib/i18n-server";
export const runtime = "edge";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("publish.title"), robots: { index: false } };
}

export default async function PublishPage() {
  const t = await getT();
  const reqHeaders = await headers();
  const session = await getSession({ headers: reqHeaders } as Request);
  
  if (!isOwner(session)) redirect("/?from=/publish");

  return (
    <div className="py-6 sm:py-10">
      <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-6 sm:mb-8">
        {t("publish.title")}
      </h1>
      <div className="max-w-2xl">
        <PublishForm />
      </div>
    </div>
  );
}
