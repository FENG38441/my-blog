"use client";

import { useState } from "react";
import { useI18n } from "@/components/LanguageProvider";

export default function ContactClient() {
  const { t } = useI18n();

  // 表单状态
  const [nick, setNick] = useState("");
  const [contact, setContact] = useState("");
  const [content, setContent] = useState("");
  const [syncEmail, setSyncEmail] = useState(true);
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
        body: JSON.stringify({ nick, contact, content, syncEmail }),
      });
      if (!r.ok) throw new Error("提交失败");
      const data = await r.json().catch(() => ({})) as { mail?: { sent: boolean; reason?: string } };
      setNick("");
      setContact("");
      setContent("");
      setSyncEmail(true);
      setMailStatus(data.mail || { sent: false });
      setShowModal(true);
    } catch {
      alert("提交失败，请稍后重试");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900">{t("contact.title")}</h1>

      {/* 留言表单 */}
      <form
        onSubmit={handleSubmit}
        className="mt-8 bg-white rounded-xl shadow p-6 space-y-5"
      >
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            {t("contact.nickLabel")}
          </label>
          <input
            type="text"
            value={nick}
            onChange={(e) => setNick(e.target.value)}
            placeholder={t("contact.nickPh")}
            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            {t("contact.contactLabel")}
            <span className="text-gray-400 font-normal">（{t("contact.optional")}）</span>
          </label>
          <input
            type="email"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder={t("contact.contactPh")}
            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            {t("contact.contentLabel")}
          </label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={t("contact.contentPh")}
            rows={5}
            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary resize-y"
          />
        </div>

        <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
          <input
            type="checkbox"
            checked={syncEmail}
            onChange={(e) => setSyncEmail(e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
          />
          {t("contact.syncEmail")}
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="bg-primary text-white px-6 py-2.5 rounded-md text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-60"
        >
          {submitting ? t("contact.submitting") : t("contact.submit")}
        </button>
      </form>

      {/* 提交成功弹窗 */}
      {showModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-4">
          <div className="bg-white rounded-xl shadow-lg w-full max-w-sm p-6 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
              <svg
                className="h-6 w-6 text-green-600"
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
            <h3 className="text-lg font-bold text-gray-900">
              {t("contact.modalTitle")}
            </h3>
            <p className="text-sm text-gray-600 mt-3 leading-relaxed">
              {mailStatus?.sent
                ? t("contact.modalBody")
                : mailStatus
                ? t("contact.modalBodyNoMail")
                : t("contact.modalBody")}
            </p>
            {!mailStatus?.sent && mailStatus?.reason && (
              <p className="text-xs text-amber-600 mt-2 break-all">
                {mailStatus.reason}
              </p>
            )}
            <button
              onClick={() => setShowModal(false)}
              className="mt-6 bg-primary text-white px-8 py-2 rounded-md text-sm font-medium hover:opacity-90 transition-opacity"
            >
              {t("contact.modalOk")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
