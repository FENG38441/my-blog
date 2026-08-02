"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useI18n } from "@/components/LanguageProvider";

function LoginForm() {
  const { t } = useI18n();
  const searchParams = useSearchParams();
  const error = searchParams.get("error");
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const errorKey = error ? `oauth.${error}` : "";
  const displayError = errorKey ? t(errorKey) : errorMsg;

  const handleOAuthLogin = (provider: "github" | "gitee") => {
    window.location.assign(`/api/auth/${provider}`);
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) return;
    setSubmitting(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        window.location.assign("/");
      } else {
        const data = await res.json();
        setErrorMsg(data.error || t("login.fail"));
      }
    } catch {
      setErrorMsg(t("login.networkError"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4">
      <div className="w-full max-w-[400px] bg-white rounded-xl shadow-lg p-8">
        <h1 className="text-2xl font-bold text-gray-900 text-center mb-2">
          {t("login.title")}
        </h1>
        <p className="text-sm text-gray-500 text-center mb-8">
          {t("login.desc")}
        </p>

        {/* OAuth 按钮 */}
        <div className="space-y-3 mb-6">
          <button
            onClick={() => handleOAuthLogin("github")}
            className="w-full flex items-center justify-center gap-3 py-3 px-4 bg-[#24292e] text-white rounded-lg hover:bg-[#1b1f23] transition-colors text-sm font-medium"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"/>
            </svg>
            {t("login.github")}
          </button>

          <button
            onClick={() => handleOAuthLogin("gitee")}
            className="w-full flex items-center justify-center gap-3 py-3 px-4 bg-[#C71D23] text-white rounded-lg hover:bg-[#A9181D] transition-colors text-sm font-medium"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M11.984 0A12 12 0 000 12a12 12 0 0012 12 12 12 0 0012-12A12 12 0 0012 0a12 12 0 00-.016 0zm6.09 5.333c.328 0 .593.266.592.593v1.482h-2.964V5.927c0-.328.264-.593.592-.593zM8.888 8.593v1.482H5.926v2.964h2.962v1.482H5.926v2.964h2.962v1.482H4.444V8.593h4.444zm6.222 0v8.889h-2.963V8.593h2.963z"/>
            </svg>
            {t("login.gitee")}
          </button>
        </div>

        {/* 分割线 */}
        <div className="flex items-center gap-4 mb-6">
          <div className="flex-1 border-t border-gray-200" />
          <span className="text-xs text-gray-400">{t("login.or")}</span>
          <div className="flex-1 border-t border-gray-200" />
        </div>

        {/* 创作者密码登录 */}
        {!showPassword ? (
          <button
            onClick={() => setShowPassword(true)}
            className="w-full py-2.5 px-4 border border-gray-300 text-gray-600 rounded-lg hover:border-gray-400 hover:text-gray-800 transition-colors text-sm"
          >
            {t("login.creator")}
          </button>
        ) : (
          <form onSubmit={handlePasswordLogin} className="space-y-3">
            <label className="block text-xs font-medium text-gray-600">
              {t("login.passwordLabel")}
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t("login.passwordPh")}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-colors"
              autoFocus
            />
            <button
              type="submit"
              disabled={submitting || !password.trim()}
              className="w-full py-2.5 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors text-sm font-medium"
            >
              {submitting ? t("login.submitting") : t("login.submit")}
            </button>
          </form>
        )}

        {/* 错误提示 */}
        {displayError && (
          <p className="mt-4 text-sm text-red-500 text-center">{displayError}</p>
        )}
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
