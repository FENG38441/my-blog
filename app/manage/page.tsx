export const runtime = "edge";

import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, verifyCreator } from "@/lib/auth";
import { getCreatorWorks } from "@/lib/data";
import ManageClient from "@/components/ManageClient";
import ManageMessages from "@/components/ManageMessages";
import { getT } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = getT();
  return { title: t("manage.title"), robots: { index: false } };
}

export default function ManagePage() {
  const t = getT();
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (!verifyCreator(token)) redirect("/login?from=/manage");

  const works = getCreatorWorks();
  return (
    <div className="py-10">
      <h1 className="text-3xl font-bold text-gray-900 mb-2">{t("manage.title")}</h1>
      <p className="text-sm text-gray-500 mb-8">
        {t("manage.desc")}
      </p>
      <ManageClient works={works} />
      <ManageMessages />
    </div>
  );
}
