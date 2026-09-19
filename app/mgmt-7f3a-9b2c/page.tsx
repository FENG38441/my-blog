import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession, isOwner } from "@/lib/auth";
import { getT } from "@/lib/i18n-server";
export const runtime = "edge";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("mgmt.dashboardTitle") };
}

export default async function CreatorDashboard() {
  const t = await getT();
  const reqHeaders = await headers();
  const session = await getSession({ headers: reqHeaders } as Request);
  if (!isOwner(session)) {
    redirect("/login?from=/mgmt-7f3a-9b2c");
  }

  const stats = [
    {
      label: t("mgmt.worksManage"),
      desc: t("mgmt.worksDesc"),
      href: "/mgmt-7f3a-9b2c/works",
      icon: "M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z",
      accent: "from-blue-500 to-indigo-600",
    },
    {
      label: t("mgmt.publishNew"),
      desc: t("mgmt.publishDesc"),
      href: "/publish",
      icon: "M12 4v16m8-8H4",
      accent: "from-emerald-500 to-teal-600",
    },
  ];

  return (
    <div className="min-h-[calc(100vh-200px)] flex flex-col items-center justify-center px-4 py-16">
      <div className="w-full max-w-5xl">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-medium mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            {t("mgmt.whitelisted")}
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-4">
            {t("mgmt.dashboardTitle")}
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            {t("mgmt.welcome", { login: session.visitor?.login || t("mgmt.creator") })}
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-6">
          {stats.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group relative overflow-hidden rounded-2xl border border-border bg-card p-8 transition-all hover:shadow-xl hover:-translate-y-1 hover:border-transparent"
            >
              <div
                className={`absolute -right-20 -top-20 w-56 h-56 rounded-full bg-gradient-to-br ${item.accent} opacity-0 group-hover:opacity-10 transition-opacity`}
              />
              <div className="relative">
                <div
                  className={`inline-flex p-3 rounded-xl bg-gradient-to-br ${item.accent} text-white shadow-lg mb-5`}
                >
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d={item.icon} />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold mb-1.5 group-hover:text-foreground transition-colors">
                  {item.label}
                </h3>
                <p className="text-sm text-muted-foreground mb-5">
                  {item.desc}
                </p>
                <div className="inline-flex items-center gap-1.5 text-sm font-medium text-primary group-hover:gap-2.5 transition-all">
                  {t("mgmt.enter")}
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M5 12h14M13 5l7 7-7 7" />
                  </svg>
                </div>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-10 text-center text-sm text-muted-foreground">
          {t("mgmt.currentAccount")}
          <span className="font-mono font-medium text-foreground ml-1 px-2 py-0.5 rounded bg-muted">
            @{session.visitor?.login || "unknown"}
          </span>
          <span className="mx-2">·</span>
          {t("mgmt.channel")}
          <span className="font-medium text-foreground ml-1">
            {session.visitor?.provider === "github"
              ? "GitHub"
              : session.visitor?.provider === "gitee"
                ? "Gitee"
                : "-"}
          </span>
        </div>
      </div>
    </div>
  );
}
