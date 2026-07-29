"use client";

import { useState } from "react";
import { useI18n } from "@/components/LanguageProvider";

export default function CopyButton({ text }: { text: string }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      onClick={handleCopy}
      className="text-sm font-medium px-3 py-1.5 rounded-lg border border-gray-300 text-gray-700 hover:border-primary hover:text-primary transition-colors"
    >
      {copied ? t("copy.copied") : t("copy.copy")}
    </button>
  );
}
