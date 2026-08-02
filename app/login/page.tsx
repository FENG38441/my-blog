"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useI18n } from "@/components/LanguageProvider";

function LoginForm() {
  const { t } = useI18n();
  const searchParams = useSearchParams();
  const error = searchParams.get("error");
  const errorKey = error ? `oauth.${error}` : "";

  const handleOAuthLogin = (provider: "github" | "gitee") => {
    window.location.assign(`/api/auth/${provider}`);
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
        <div className="space-y-3">
          <button
            onClick={() => handleOAuthLogin("github")}
            className="w-full flex items-center justify-center gap-3 py-3 px-4 bg-[#24292e] text-white rounded-lg hover:bg-[#1b1f23] transition-colors text-sm font-medium"
          >
            <img
              src="https://github.com/favicon.ico"
              alt="GitHub"
              className="w-5 h-5"
            />
            {t("login.github")}
          </button>

          <button
            onClick={() => handleOAuthLogin("gitee")}
            className="w-full flex items-center justify-center gap-3 py-3 px-4 bg-[#C71D23] text-white rounded-lg hover:bg-[#A9181D] transition-colors text-sm font-medium"
          >
            <img
              src="https://gitee.com/favicon.ico"
              alt="Gitee"
              className="w-5 h-5"
            />
            {t("login.gitee")}
          </button>
        </div>

        {/* 错误提示 */}
        {errorKey && (
          <p className="mt-6 text-sm text-red-500 text-center">{t(errorKey)}</p>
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
