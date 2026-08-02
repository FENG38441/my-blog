"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useI18n } from "@/components/LanguageProvider";

function LoginForm() {
  const { t } = useI18n();
  const params = useSearchParams();
  const from = params.get("from") || "/";
  const oauthError = params.get("error");
  const [loading, setLoading] = useState<string | null>(null);

  const handleOAuthLogin = async (provider: "github" | "gitee") => {
    setLoading(provider);
    try {
      const res = await fetch(`/api/auth/${provider}?from=${encodeURIComponent(from)}`);
      const data = await res.json();
      if (data.url) {
        window.location.assign(data.url);
      } else {
        console.error("OAuth login: no url in response", data);
        setLoading(null);
      }
    } catch (err) {
      console.error("OAuth login failed:", err);
      setLoading(null);
    }
  };

  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="w-[380px] bg-white rounded-lg shadow p-8">
        <h1 className="text-xl font-bold text-gray-900 mb-1 text-center">
          {t("login.title")}
        </h1>
        <p className="text-xs text-gray-400 mb-6 text-center">
          {t("login.desc")}
        </p>

        {oauthError && t(`oauth.${oauthError}`) && (
          <p className="text-sm text-red-600 mb-4 text-center">
            {t(`oauth.${oauthError}`)}
          </p>
        )}

        <div className="space-y-3">
          {/* GitHub OAuth */}
          <button
            onClick={() => handleOAuthLogin("github")}
            disabled={!!loading}
            className="flex items-center justify-center gap-2 w-full bg-gray-900 text-white py-2.5 rounded-md text-sm font-medium hover:opacity-90 disabled:opacity-50"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M12 .5C5.73.5.5 5.73.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2c-3.2.7-3.88-1.54-3.88-1.54-.53-1.34-1.3-1.7-1.3-1.7-1.06-.72.08-.71.08-.71 1.17.08 1.78 1.2 1.78 1.2 1.04 1.78 2.73 1.27 3.4.97.1-.75.4-1.27.73-1.56-2.56-.29-5.26-1.28-5.26-5.7 0-1.26.45-2.29 1.2-3.1-.12-.29-.52-1.46.11-3.05 0 0 .98-.31 3.2 1.18a11.1 11.1 0 0 1 5.82 0c2.22-1.49 3.2-1.18 3.2-1.18.63 1.59.23 2.76.11 3.05.75.81 1.2 1.84 1.2 3.1 0 4.43-2.7 5.41-5.27 5.69.41.36.78 1.06.78 2.14v3.17c0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.73 18.27.5 12 .5z" />
            </svg>
            {loading === "github" ? t("login.loading") : t("login.github")}
          </button>

          {/* Gitee OAuth */}
          <button
            onClick={() => handleOAuthLogin("gitee")}
            disabled={!!loading}
            className="flex items-center justify-center gap-2 w-full bg-red-600 text-white py-2.5 rounded-md text-sm font-medium hover:opacity-90 disabled:opacity-50"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M11.984 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm6.09 5.333c.328 0 .593.266.593.594v4.14c0 2.297-1.862 4.16-4.16 4.16H9.727c-.328 0-.593-.265-.593-.594v-4.14c0-.328.265-.594.593-.594h4.793c.328 0 .593.266.593.594v.594H9.727v3.546h4.793a2.97 2.97 0 0 0 2.97-2.97V5.927a.595.595 0 0 0-.594-.594z"/>
            </svg>
            {loading === "gitee" ? t("login.loading") : t("login.gitee")}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
