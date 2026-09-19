"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Message } from "@/lib/messages";
import { useI18n } from "@/components/LanguageProvider";

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export default function ManageMessages() {
  const { t } = useI18n();
  const [messages, setMessages] = useState<Message[]>([]);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const [filter, setFilter] = useState<"all" | "replied" | "pending">("all");
  const replyRef = useRef<HTMLTextAreaElement>(null);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/contact", { cache: "no-store" });
      const d = await r.json();
      if (Array.isArray(d.messages)) setMessages(d.messages);
    } catch {
      /* 忽略 */
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, [load]);

  const startReply = (msg: Message) => {
    setReplyingTo(msg);
    setReplyText("");
    setTimeout(() => replyRef.current?.focus(), 50);
  };

  const cancelReply = () => {
    setReplyingTo(null);
    setReplyText("");
  };

  const sendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !replyingTo || sending) return;
    setSending(true);
    try {
      const r = await fetch("/api/contact/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: replyText,
          parentId: replyingTo.id,
        }),
      });
      if (!r.ok) throw new Error(t("manage.messagesReplyFail"));
      setReplyText("");
      setReplyingTo(null);
      load();
    } catch {
      alert(t("manage.messagesReplyFail"));
    } finally {
      setSending(false);
    }
  };

  // 留言按时间倒序，每条访客留言 + 它的回复
  const userMsgs = messages.filter((m) => m.role === "user");
  const replies = messages.filter((m) => m.role === "creator");

  const filtered = userMsgs.filter((m) => {
    if (filter === "replied")
      return replies.some((r) => r.parentId === m.id);
    if (filter === "pending")
      return !replies.some((r) => r.parentId === m.id);
    return true;
  });

  const pendingCount = userMsgs.filter(
    (m) => !replies.some((r) => r.parentId === m.id)
  ).length;

  return (
    <div className="mt-12">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-xl font-bold text-gray-900">
          {t("manage.messagesTitle")}
          {pendingCount > 0 && (
            <span className="ml-2 text-xs font-normal text-white bg-red-500 px-2 py-0.5 rounded-full">
              {pendingCount}
            </span>
          )}
        </h2>
        <div className="flex gap-1 text-sm">
          {(
            [
              { key: "all", label: t("manage.messagesFilterAll") },
              { key: "pending", label: t("manage.messagesFilterPending") },
              { key: "replied", label: t("manage.messagesFilterReplied") },
            ] as const
          ).map((it) => (
            <button
              key={it.key}
              onClick={() => setFilter(it.key)}
              className={`px-3 py-1.5 rounded-md ${
                filter === it.key
                  ? "bg-primary text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {it.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl shadow p-10 text-center text-gray-400">
          {t("manage.messagesEmpty")}
        </div>
      ) : (
        <div className="space-y-5">
          {filtered.map((m) => {
            const subReplies = replies
              .filter((r) => r.parentId === m.id)
              .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
            const isReplied = subReplies.length > 0;
            return (
              <div
                key={m.id}
                className={`bg-white rounded-xl shadow p-5 border-l-4 ${
                  isReplied ? "border-gray-300" : "border-red-400"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-block text-xs font-semibold text-white bg-primary px-2 py-0.5 rounded">
                      {t("contact.userLabel")}
                    </span>
                    <span className="font-semibold text-gray-900 text-sm">
                      {m.nick}
                    </span>
                    {!isReplied && (
                      <span className="text-xs text-red-500">
                        {t("manage.messagesPending")}
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-gray-400">
                    {formatDate(m.createdAt)}
                  </span>
                </div>

                {m.contact && (
                  <p className="text-xs text-gray-500 mb-1">
                    {t("contact.contactLabel")}：{m.contact}
                  </p>
                )}
                <p className="text-gray-800 whitespace-pre-wrap leading-relaxed mt-2">
                  {m.content}
                </p>

                {/* 我的回复 */}
                {subReplies.length > 0 && (
                  <div className="mt-4 space-y-2 border-t border-gray-100 pt-3">
                    {subReplies.map((r) => (
                      <div
                        key={r.id}
                        className="bg-gray-50 rounded-md p-3 text-sm"
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="inline-block text-xs font-semibold text-white bg-gray-700 px-2 py-0.5 rounded">
                            {t("contact.creatorLabel")}
                          </span>
                          <span className="text-xs text-gray-400">
                            {formatDate(r.createdAt)}
                          </span>
                        </div>
                        <p className="text-gray-800 whitespace-pre-wrap">
                          {r.content}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-3 flex items-center gap-3">
                  <button
                    onClick={() => startReply(m)}
                    className="text-xs text-primary hover:underline"
                  >
                    {isReplied
                      ? t("manage.messagesReplyAgain")
                      : t("manage.messagesReply")}
                  </button>
                  <button
                    onClick={async () => {
                      if (!confirm(t("manage.messagesDeleteConfirm"))) return;
                      const r = await fetch(
                        `/api/contact/${m.id}?withReplies=true`,
                        { method: "DELETE" }
                      );
                      if (r.ok) load();
                      else alert(t("manage.messagesDeleteFail"));
                    }}
                    className="text-xs text-red-500 hover:underline"
                  >
                    {t("manage.messagesDelete")}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 回复输入弹窗 */}
      {replyingTo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <form
            onSubmit={sendReply}
            className="bg-white rounded-xl shadow-lg w-full max-w-md p-6"
          >
            <h3 className="text-lg font-bold text-gray-900 mb-1">
              {t("manage.messagesReplyTitle")}
            </h3>
            <p className="text-xs text-gray-500 mb-3">
              {t("manage.messagesReplyingTo")} <b>{replyingTo.nick}</b>
              <span className="text-gray-400 ml-2">
                · {formatDate(replyingTo.createdAt)}
              </span>
            </p>
            <div className="bg-gray-50 rounded-md p-3 text-sm text-gray-700 mb-3 max-h-32 overflow-y-auto whitespace-pre-wrap">
              {replyingTo.content}
            </div>
            <textarea
              ref={replyRef}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder={t("contact.replyPh")}
              rows={4}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-y"
            />
            <div className="flex justify-end gap-2 mt-4">
              <button
                type="button"
                onClick={cancelReply}
                className="px-4 py-2 text-sm rounded-md bg-gray-100 text-gray-700 hover:bg-gray-200"
              >
                {t("manage.cancel")}
              </button>
              <button
                type="submit"
                disabled={!replyText.trim() || sending}
                className="px-5 py-2 text-sm rounded-md bg-primary text-white hover:opacity-90 disabled:opacity-50"
              >
                {sending ? t("manage.messagesSending") : t("manage.messagesSend")}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
