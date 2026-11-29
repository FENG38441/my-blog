"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/LanguageProvider";
export const runtime = "edge";

interface AuditRecord {
  id: number;
  action: string;
  actor: string;
  ip: string;
  country: string;
  location?: string;
  device: string;
  target: string;
  detail: string;
  /** 异常登录特征（逗号分隔机器键 device/region/ip，空串=常规登录） */
  anomaly?: string;
  created_at: number;
}

const LOGIN_ACTIONS = new Set([
  "oauth_login",
  "oauth_login_failed",
  "admin_login",
  "admin_login_failed",
  "logout",
]);

/** HKT（UTC+8）时间展示 */
function formatHkt(ts: number): string {
  try {
    return new Date(ts).toLocaleString("zh-CN", {
      timeZone: "Asia/Hong_Kong",
      hour12: false,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return new Date(ts).toISOString().slice(0, 16).replace("T", " ");
  }
}

export default function SecurityCenterPage() {
  const { t } = useI18n();
  const [records, setRecords] = useState<AuditRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRecords = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/audit?limit=200");
      if (res.status === 401 || res.status === 403) {
        setError("forbidden");
        return;
      }
      if (!res.ok) throw new Error(t("security.loadFail"));
      const data = await res.json();
      setRecords(data.records || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("adminWorks.unknownError"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (error === "forbidden") {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center max-w-md p-5 sm:p-8 bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-600">
          <div className="text-5xl mb-4">🔒</div>
          <h1 className="text-xl sm:text-2xl font-bold mb-2">{t("adminWorks.accessDenied")}</h1>
          <p className="text-gray-500 dark:text-gray-400 mb-4 text-sm">{t("adminWorks.accessDeniedDesc")}</p>
        </div>
      </div>
    );
  }

  const loginRecords = records.filter((r) => LOGIN_ACTIONS.has(r.action));
  const opRecords = records.filter((r) => !LOGIN_ACTIONS.has(r.action));

  const anomalyLabels: Record<string, string> = {
    device: t("security.anomaly_device"),
    region: t("security.anomaly_region"),
    ip: t("security.anomaly_ip"),
  };
  const formatAnomaly = (raw?: string): string =>
    (raw || "")
      .split(",")
      .filter(Boolean)
      .map((k) => anomalyLabels[k] || k)
      .join(" / ");

  const renderTable = (list: AuditRecord[], emptyText: string) => {
    if (list.length === 0) {
      return <div className="text-center py-8 text-gray-500 dark:text-gray-400 text-sm">{emptyText}</div>;
    }
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-600 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-600">
              <th className="px-3 sm:px-4 py-2.5 font-medium whitespace-nowrap">{t("security.colTime")}</th>
              <th className="px-3 sm:px-4 py-2.5 font-medium whitespace-nowrap">{t("security.colAction")}</th>
              <th className="px-3 sm:px-4 py-2.5 font-medium whitespace-nowrap">{t("security.colAccount")}</th>
              <th className="px-3 sm:px-4 py-2.5 font-medium whitespace-nowrap">{t("security.colIp")}</th>
              <th className="px-3 sm:px-4 py-2.5 font-medium whitespace-nowrap hidden sm:table-cell">{t("security.colDevice")}</th>
              <th className="px-3 sm:px-4 py-2.5 font-medium whitespace-nowrap hidden md:table-cell">{t("security.colTarget")}</th>
            </tr>
          </thead>
          <tbody>
            {list.map((r) => {
              const failed = r.action.endsWith("_failed");
              return (
                <tr key={r.id} className="border-b border-gray-200/60 dark:border-gray-600/60 last:border-0">
                  <td className="px-3 sm:px-4 py-2.5 whitespace-nowrap tabular-nums text-gray-500 dark:text-gray-400">
                    {formatHkt(r.created_at)}
                  </td>
                  <td className="px-3 sm:px-4 py-2.5 whitespace-nowrap">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-xs ${
                        failed
                          ? "bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400"
                          : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
                      }`}
                    >
                      {t(`security.action_${r.action}`)}
                    </span>
                    {r.anomaly ? (
                      <span
                        title={r.detail}
                        className="ml-1.5 inline-block px-2 py-0.5 rounded text-xs bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400"
                      >
                        ⚠ {formatAnomaly(r.anomaly)}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-3 sm:px-4 py-2.5 whitespace-nowrap max-w-[140px] truncate">
                    {r.actor ? `@${r.actor}` : "—"}
                  </td>
                  <td className="px-3 sm:px-4 py-2.5 whitespace-nowrap tabular-nums">
                    {r.ip || "—"}
                    {r.country ? (
                      <span className="ml-1.5 text-xs text-gray-500 dark:text-gray-400">{r.country}</span>
                    ) : null}
                    {r.location ? (
                      <div className="text-xs text-gray-500 dark:text-gray-400 normal-case">{r.location}</div>
                    ) : null}
                  </td>
                  <td className="px-3 sm:px-4 py-2.5 whitespace-nowrap hidden sm:table-cell text-gray-500 dark:text-gray-400">
                    {r.device || "—"}
                  </td>
                  <td className="px-3 sm:px-4 py-2.5 hidden md:table-cell max-w-[220px] truncate text-gray-500 dark:text-gray-400">
                    {r.target || r.detail || "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-5 sm:mb-6 gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold">{t("security.title")}</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{t("security.desc")}</p>
        </div>
        <button
          onClick={fetchRecords}
          className="px-3 py-2 text-sm border rounded hover:bg-gray-100 dark:hover:bg-gray-700 min-h-[40px]"
        >
          {t("adminWorks.refresh")}
        </button>
      </div>

      {loading && <div className="text-center py-12 text-gray-500 dark:text-gray-400">{t("adminWorks.loading")}</div>}
      {error && !loading && <div className="text-center py-12 text-red-500">{error}</div>}

      {!loading && !error && (
        <div className="space-y-6 sm:space-y-8">
          <section>
            <h2 className="text-base sm:text-lg font-semibold mb-3 flex items-center gap-2">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
              </svg>
              {t("security.loginRecords")}
            </h2>
            {renderTable(loginRecords, t("security.emptyLogin"))}
          </section>

          <section>
            <h2 className="text-base sm:text-lg font-semibold mb-3 flex items-center gap-2">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              {t("security.auditLogs")}
            </h2>
            {renderTable(opRecords, t("security.emptyOps"))}
          </section>
        </div>
      )}
    </div>
  );
}
