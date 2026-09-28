"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useI18n } from "@/components/LanguageProvider";
export const runtime = "edge";

/**
 * 后台二次验证（MFA）门禁页：
 * 创作者 OAuth 登录后，进入后台前需再通过「独立密码 + TOTP 动态码」。
 * 每次退出登录后再次进入后台，都要重新完成本页验证。
 */

function VerifyForm() {
  const { t } = useI18n();
  const router = useRouter();
  const searchParams = useSearchParams();

  const rawFrom = searchParams.get("from") || "/mgmt-7f3a-9b2c";
  // 开放重定向防护：仅接受站内路径
  const from =
    rawFrom.startsWith("/") && !rawFrom.startsWith("//") ? rawFrom : "/mgmt-7f3a-9b2c";

  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null); // i18n 键
  const [attemptsLeft, setAttemptsLeft] = useState<number | null>(null);
  const [lockLabel, setLockLabel] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    setAttemptsLeft(null);
    setLockLabel(null);

    try {
      const res = await fetch("/api/admin/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, code: code.replace(/\s/g, "") }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        code?: string;
        attemptsLeft?: number;
        lockedUntilLabel?: string;
      };

      if (res.ok) {
        router.replace(from);
        return;
      }

      if (data.code === "locked") {
        setLockLabel(data.lockedUntilLabel || "");
        setError("adminVerify.locked");
      } else if (data.code === "not_configured") {
        setError("adminVerify.notConfigured");
      } else if (data.code === "forbidden") {
        setError("adminVerify.forbidden");
      } else {
        setError("adminVerify.invalid");
        if (typeof data.attemptsLeft === "number") {
          setAttemptsLeft(data.attemptsLeft);
        }
      }
      setCode("");
    } catch {
      setError("adminVerify.networkError");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-2 sm:px-4 py-4">
      <div className="w-full max-w-[420px] bg-white rounded-lg sm:rounded-xl shadow-lg p-5 sm:p-8">
        <div className="flex justify-center mb-4">
          <span className="inline-flex p-3 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg">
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
              <path d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </span>
        </div>

        <h1 className="text-xl sm:text-2xl font-bold text-gray-900 text-center mb-2">
          {t("adminVerify.title")}
        </h1>
        <p className="text-sm text-gray-500 text-center mb-6">{t("adminVerify.desc")}</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="av-password" className="block text-sm font-medium text-gray-700 mb-1.5">
              {t("adminVerify.passwordLabel")}
            </label>
            <input
              id="av-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent min-h-[46px]"
              placeholder={t("adminVerify.passwordPlaceholder")}
            />
          </div>

          <div>
            <label htmlFor="av-code" className="block text-sm font-medium text-gray-700 mb-1.5">
              {t("adminVerify.codeLabel")}
            </label>
            <input
              id="av-code"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              autoComplete="one-time-code"
              required
              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-center text-xl tracking-[0.5em] min-h-[46px]"
              placeholder="000000"
            />
            <p className="mt-1.5 text-xs text-gray-400">{t("adminVerify.codeHint")}</p>
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 border border-red-100 px-3 py-2.5 text-sm text-red-600">
              {t(error)}
              {attemptsLeft !== null && (
                <span className="block mt-0.5 text-xs">
                  {t("adminVerify.attemptsLeft", { n: attemptsLeft })}
                </span>
              )}
              {lockLabel && (
                <span className="block mt-0.5 text-xs">{t("adminVerify.lockedUntil", { time: lockLabel })}</span>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || password.length === 0 || code.length !== 6}
            className="w-full py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm font-medium min-h-[48px]"
          >
            {submitting ? t("adminVerify.verifying") : t("adminVerify.submit")}
          </button>
        </form>

        <p className="mt-5 text-xs text-gray-400 text-center">{t("adminVerify.privacyNote")}</p>
      </div>
    </div>
  );
}

export default function AdminVerifyPage() {
  return (
    <Suspense fallback={null}>
      <VerifyForm />
    </Suspense>
  );
}
