"use client";

import { Suspense, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useI18n } from "@/components/LanguageProvider";
export const runtime = "edge";

function LoginForm() {
  const { t } = useI18n();
  const searchParams = useSearchParams();
  const error = searchParams.get("error");
  const reason = searchParams.get("reason");
  const errorKey = error ? `oauth.${error}` : "";

  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [accountError, setAccountError] = useState("");

  const handleOAuthLogin = (provider: "github" | "gitee") => {
    window.location.assign(`/api/auth/${provider}`);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setAccountError("");
    try {
      const res = await fetch(
        mode === "login" ? "/api/account/login" : "/api/account/register",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            mode === "login"
              ? { username: username.trim(), password }
              : { username: username.trim(), password, displayName: displayName.trim() }
          ),
        }
      );
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (res.ok && data.ok) {
        // 整页跳转，确保导航栏等所有客户端状态刷新
        window.location.assign("/");
        return;
      }
      setAccountError(t(`account.${data.error || "SERVER_ERROR"}`));
    } catch {
      setAccountError(t("login.networkError"));
    } finally {
      setSubmitting(false);
    }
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

        {/* OAuth 快捷登录 */}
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

        {/* 分隔线 */}
        <div className="flex items-center gap-3 my-6">
          <span className="flex-1 h-px bg-gray-200" />
          <span className="text-xs text-gray-400">{t("login.or")}</span>
          <span className="flex-1 h-px bg-gray-200" />
        </div>

        {/* 账号登录 / 注册 切换 */}
        <div className="flex bg-gray-100 rounded-lg p-0.5 mb-4">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setAccountError("");
            }}
            className={`flex-1 py-1.5 rounded-md text-sm font-medium transition-colors ${
              mode === "login"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500"
            }`}
          >
            {t("login.tabLogin")}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setAccountError("");
            }}
            className={`flex-1 py-1.5 rounded-md text-sm font-medium transition-colors ${
              mode === "register"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500"
            }`}
          >
            {t("login.tabRegister")}
          </button>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder={t("login.username")}
            autoComplete="username"
            required
            className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary min-h-[44px]"
          />
          {mode === "register" && (
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={t("login.displayName")}
              maxLength={40}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary min-h-[44px]"
            />
          )}
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t("login.password")}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            required
            minLength={8}
            className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary min-h-[44px]"
          />
          {mode === "register" && (
            <p className="text-xs text-gray-400 leading-relaxed">
              {t("login.usernameHint")}
              <br />
              {t("login.passwordHint")}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 sm:py-3 bg-primary text-white rounded-lg hover:opacity-90 active:opacity-80 transition-opacity text-sm font-medium min-h-[48px] disabled:opacity-60"
          >
            {submitting
              ? t("login.submitting")
              : mode === "login"
                ? t("login.submit")
                : t("login.registerSubmit")}
          </button>
        </form>

        {accountError && (
          <p className="mt-4 text-sm text-red-500 text-center">{accountError}</p>
        )}

        {/* OAuth 错误提示 */}
        {errorKey && (
          <p className="mt-4 text-sm text-red-500 text-center">{t(errorKey)}</p>
        )}
        {/* 后台闲置 15 分钟自动登出提示 */}
        {reason === "idle" && (
          <p className="mt-4 text-sm text-amber-600 text-center">{t("login.idleLogout")}</p>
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
