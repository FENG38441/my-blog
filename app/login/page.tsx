"use client";

import { Suspense } from "react";
import { useI18n } from "@/components/LanguageProvider";

function LoginForm() {
  const { t } = useI18n();

  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="w-[380px] bg-white rounded-lg shadow p-8">
        <h1 className="text-xl font-bold text-gray-900 mb-1 text-center">
          {t("login.title")}
        </h1>
        <p className="text-xs text-gray-400 text-center">
          {t("login.desc")}
        </p>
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
