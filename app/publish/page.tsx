export const runtime = "edge";

import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, verifyCreator } from "@/lib/auth";
import PublishForm from "@/components/PublishForm";
import { getT } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const t = getT();
  return { title: t("publish.title"), robots: { index: false } };
}

export default function PublishPage() {
  const t = getT();
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (!verifyCreator(token)) redirect("/login?from=/publish");

  return (
    <div className="py-10">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">{t("publish.title")}</h1>
      <div className="max-w-2xl">
        <PublishForm />
      </div>
    </div>
  );
}
