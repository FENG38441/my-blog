"use client";

import { Suspense, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useI18n } from "@/components/LanguageProvider";
import LegalContent from "@/components/LegalContent";
export const runtime = "edge";

function LoginForm() {
  const { t } = useI18n();
  const searchParams = useSearchParams();
  const error = searchParams.get("error");
  const reason = searchParams.get("reason");
  const errorKey = error ? `oauth.${error}` : "";
  const [agreed, setAgreed] = useState(false);
  const [legalKind, setLegalKind] = useState<"terms" | "privacy" | null>(null);

  const handleOAuthLogin = (provider: "github" | "gitee") => {
    if (!agreed) {
      alert(t("login.agreementRequired"));
      return;
    }
    window.location.assign(`/api/auth/${provider}`);
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-2 sm:px-4 py-4">
      <div className="w-full max-w-[400px] bg-white rounded-lg sm:rounded-xl shadow-lg p-5 sm:p-8">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900 text-center mb-2">
          {t("login.title")}
        </h1>
        <p className="text-sm text-gray-500 text-center mb-6 sm:mb-8">
          {t("login.desc")}
        </p>

        {/* OAuth 登录 */}
        <div className="space-y-3">
          <button
            onClick={() => handleOAuthLogin("github")}
            className="w-full flex items-center justify-center gap-3 py-2.5 sm:py-3 px-4 bg-[#24292e] text-white rounded-lg hover:bg-[#1b1f23] transition-colors text-sm font-medium min-h-[48px]"
          >
            <Image
              src="https://github.com/favicon.ico"
              alt="GitHub"
              width={20}
              height={20}
              unoptimized
              className="w-5 h-5"
            />
            {t("login.github")}
          </button>

          <button
            onClick={() => handleOAuthLogin("gitee")}
            className="w-full flex items-center justify-center gap-3 py-2.5 sm:py-3 px-4 bg-[#C71D23] text-white rounded-lg hover:bg-[#A9181D] transition-colors text-sm font-medium min-h-[48px]"
          >
            <Image
              src="https://gitee.com/favicon.ico"
              alt="Gitee"
              width={20}
              height={20}
              unoptimized
              className="w-5 h-5"
            />
            {t("login.gitee")}
          </button>
        </div>

        {/* 用户协议勾选 */}
        <label className="mt-4 flex items-start gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-0.5 w-4 h-4 shrink-0 accent-[#24292e] cursor-pointer"
          />
          <span className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
            {t("login.agreementPrefix")}
            <button
              type="button"
              onClick={() => setLegalKind("terms")}
              className="text-primary hover:underline"
            >
              《{t("login.agreementTerms")}》
            </button>
            {t("login.agreementAnd")}
            <button
              type="button"
              onClick={() => setLegalKind("privacy")}
              className="text-primary hover:underline"
            >
              《{t("login.agreementPrivacy")}》
            </button>
          </span>
        </label>

        {/* OAuth 错误提示 */}
        {errorKey && (
          <p className="mt-4 text-sm text-red-500 text-center">{t(errorKey)}</p>
        )}
        {/* 后台闲置 15 分钟自动登出提示 */}
        {reason === "idle" && (
          <p className="mt-4 text-sm text-amber-600 text-center">{t("login.idleLogout")}</p>
        )}
      </div>

      {/* 用户协议 / 隐私政策 展开弹窗 */}
      {legalKind && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={() => setLegalKind(null)}
        >
          <div className="absolute inset-0 bg-black/50" onClick={() => setLegalKind(null)} />
          <div
            className="relative w-full max-w-2xl max-h-[80vh] flex flex-col bg-white dark:bg-[#1F1F1F] rounded-xl shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-gray-200 dark:border-[#3B3B3B]">
              <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">
                {legalKind === "terms" ? t("legal.terms.title") : t("legal.privacy.title")}
              </h2>
              <button
                type="button"
                onClick={() => setLegalKind(null)}
                aria-label="Close"
                className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-[#383838] transition-colors"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="px-5 sm:px-6 py-4 overflow-y-auto">
              <LegalContent kind={legalKind} />
            </div>
          </div>
        </div>
      )}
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
