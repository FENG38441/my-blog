import type { Metadata } from "next";
import ContactClient from "@/components/ContactClient";
import { getT } from "@/lib/i18n-server";
export const runtime = "edge";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("contact.title"), description: t("contact.desc") };
}

export default function ContactPage() {
  return (
    <div className="py-10">
      <ContactClient />
    </div>
  );
}
