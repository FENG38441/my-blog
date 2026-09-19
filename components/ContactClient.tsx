"use client";

import { useState } from "react";
import { useI18n } from "@/components/LanguageProvider";

export default function ContactClient() {
  const { t } = useI18n();

  // 表单状态
  const [nick, setNick] = useState("");
  const [contact, setContact] = useState("");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // 弹窗
  const [showModal, setShowModal] = useState(false);
  const [mailStatus, setMailStatus] = useState<{
    sent: boolean;
    reason?: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!content.trim()) return;
    setSubmitting(true);
    try {
      const r = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nick, contact, content, syncEmail: true }),
      });
      if (!r.ok) throw new Error(t("contact.submitFail"));
      const data = await r.json().catch(() => ({})) as { mail?: { sent: boolean; reason?: string } };
      setNick("");
      setContact("");
      setContent("");
      setMailStatus(data.mail || { sent: false });
      setShowModal(true);
    } catch {
      alert(t("contact.submitFailRetry"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-gray-100">{t("contact.title")}</h1>

      {/* 留言表单 */}
      <form
        onSubmit={handleSubmit}
        className="mt-6 sm:mt-8 bg-white dark:bg-gray-800 rounded-lg sm:rounded-xl shadow p-4 sm:p-6 space-y-4 sm:space-y-5"
      >
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            {t("contact.nickLabel")}
          </label>
          <input
            type="text"
            value={nick}
            onChange={(e) => setNick(e.target.value)}
            placeholder={t("contact.nickPh")}
            className="w-full border border-gray-300 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100 dark:placeholder-gray-500 rounded-md px-3 py-2 text-sm sm:text-base focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            {t("contact.contactLabel")}
            <span className="text-gray-400 dark:text-gray-500 font-normal">{t("contact.optional")}</span>
          </label>
          <input
            type="email"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder={t("contact.contactPh")}
            className="w-full border border-gray-300 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100 dark:placeholder-gray-500 rounded-md px-3 py-2 text-sm sm:text-base focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            {t("contact.contentLabel")}
          </label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={t("contact.contentPh")}
            rows={5}
            className="w-full border border-gray-300 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100 dark:placeholder-gray-500 rounded-md px-3 py-2 text-sm sm:text-base focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary resize-y"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full sm:w-auto bg-primary text-white px-6 py-2.5 rounded-md text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-60 min-h-[44px]"
        >
          {submitting ? t("contact.submitting") : t("contact.submit")}
        </button>
      </form>

      {/* 提交成功弹窗 */}
      {showModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg w-full max-w-sm p-5 sm:p-6 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
              <svg
                className="h-6 w-6 text-green-600 dark:text-green-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">
              {t("contact.modalTitle")}
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-3 leading-relaxed">
              {mailStatus?.sent
                ? t("contact.modalBody")
                : mailStatus
                ? t("contact.modalBodyNoMail")
                : t("contact.modalBody")}
            </p>
            {!mailStatus?.sent && mailStatus?.reason && (
              <p className="text-xs text-amber-600 dark:text-amber-400 mt-2 break-all">
                {mailStatus.reason}
              </p>
            )}
            <button
              onClick={() => setShowModal(false)}
              className="mt-6 bg-primary text-white px-8 py-2.5 rounded-md text-sm font-medium hover:opacity-90 transition-opacity min-h-[44px] w-full sm:w-auto"
            >
              {t("contact.modalOk")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
