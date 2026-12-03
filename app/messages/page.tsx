"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Avatar from "@/components/Avatar";
import { useI18n } from "@/components/LanguageProvider";
export const runtime = "edge";

interface Conversation {
  user: string;
  name: string;
  avatar: string;
  lastMessage: string;
  lastAt: string;
  unread: number;
  outgoing: boolean;
}

interface DmMessage {
  id: string;
  sender: string;
  recipient: string;
  content: string;
  readAt: string | null;
  createdAt: string;
}

interface Contact {
  login: string;
  displayName: string;
  bio: string;
  avatar: string;
}

export default function MessagesPage() {
  const { t, locale } = useI18n();
  const [me, setMe] = useState<{ login: string } | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [activeName, setActiveName] = useState("");
  const [activeAvatar, setActiveAvatar] = useState("");
  const [thread, setThread] = useState<DmMessage[]>([]);
  const [threadLoading, setThreadLoading] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [contactsOpen, setContactsOpen] = useState(false);
  const [contacts, setContacts] = useState<Contact[] | null>(null);
  const [isOwner, setIsOwner] = useState(false);
  const [contactQuery, setContactQuery] = useState("");
  // 移动端双视图切换：list = 会话列表，chat = 对话窗（桌面端始终双栏）
  const [mobileView, setMobileView] = useState<"list" | "chat">("list");
  const bottomRef = useRef<HTMLDivElement>(null);

  // 登录态
  useEffect(() => {
    fetch("/api/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { visitor?: { login: string } | null; creator?: boolean } | null) => {
        if (d?.visitor) {
          setMe({ login: d.visitor.login });
          setIsOwner(!!d.creator);
        }
      })
      .catch(() => {})
      .finally(() => setAuthLoading(false));
  }, []);

  // 规则 4 入口：从 /u/[username] 带 ?to= 直达与站长的会话
  useEffect(() => {
    if (!me) return;
    const params = new URLSearchParams(window.location.search);
    const to = params.get("to")?.trim();
    if (to && to.toLowerCase() !== me.login.toLowerCase()) {
      setActive(to);
      setActiveName(to);
      setActiveAvatar("");
      setMobileView("chat");
    }
  }, [me]);

  const loadConversations = useCallback(() => {
    fetch("/api/dm/conversations")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { conversations?: Conversation[] } | null) => {
        if (d?.conversations) setConversations(d.conversations);
      })
      .catch(() => {});
  }, []);

  // 会话列表轮询 20s
  useEffect(() => {
    if (!me) return;
    loadConversations();
    const timer = setInterval(loadConversations, 20000);
    return () => clearInterval(timer);
  }, [me, loadConversations]);

  const loadThread = useCallback((peer: string) => {
    fetch(`/api/dm/thread?user=${encodeURIComponent(peer)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { messages?: DmMessage[] } | null) => {
        if (d?.messages) setThread(d.messages);
      })
      .catch(() => {})
      .finally(() => setThreadLoading(false));
  }, []);

  // 对话轮询 8s
  useEffect(() => {
    if (!me || !active) return;
    setThreadLoading(true);
    setThread([]);
    loadThread(active);
    const timer = setInterval(() => loadThread(active), 8000);
    return () => clearInterval(timer);
  }, [me, active, loadThread]);

  // 新消息自动滚动到底部
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [thread.length, active]);

  const openConversation = (c: Conversation) => {
    setActive(c.user);
    setActiveName(c.name);
    setActiveAvatar(c.avatar || "");
    setMobileView("chat");
  };

  const send = async () => {
    const content = input.trim();
    if (!content || !active || !me || sending) return;
    setSending(true);
    setSendError("");

    // Optimistic UI：先把自己发的消息塞进去，避免 D1 同步延迟导致的不稳定
    const optimisticMsg: DmMessage = {
      id: `local-${Date.now()}`,
      sender: me.login,
      recipient: active,
      content,
      readAt: null,
      createdAt: new Date().toISOString(),
    };
    setThread((prev) => [...prev, optimisticMsg]);
    setInput("");

    try {
      const res = await fetch("/api/dm/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: active, content }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        message?: string;
      };
      if (res.ok && data.ok) {
        // 用服务端返回的真实消息替换 optimistic 的（有真实 id）
        loadThread(active);
        loadConversations();
      } else {
        // 发送失败，把 optimistic 那条回退掉
        setThread((prev) => prev.filter((m) => m.id !== optimisticMsg.id));
        setSendError(data.message || t(`account.${data.error || "SERVER_ERROR"}`));
      }
    } catch {
      setThread((prev) => prev.filter((m) => m.id !== optimisticMsg.id));
      setSendError(t("dm.sendFail"));
    } finally {
      setSending(false);
    }
  };

  const deleteMsg = async (msgId: string) => {
    if (!active) return;
    if (!confirm("确认删除这条消息？")) return;
    // 乐观删除
    setThread((prev) => prev.filter((m) => m.id !== msgId));
    try {
      const res = await fetch(`/api/dm/messages/${msgId}`, { method: "DELETE" });
      if (!res.ok) {
        // 失败回滚
        loadThread(active);
        setSendError("删除失败，请重试");
      } else {
        loadConversations();
      }
    } catch {
      loadThread(active);
      setSendError("删除失败，请重试");
    }
  };

  const clearConv = async () => {
    if (!active) return;
    if (!confirm(`确认清空与 ${activeName || active} 的全部对话？此操作不可恢复。`))
      return;
    try {
      const res = await fetch(`/api/dm/conversation?user=${encodeURIComponent(active)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setThread([]);
        loadConversations();
      } else {
        setSendError("清空失败");
      }
    } catch {
      setSendError("清空失败");
    }
  };

  const openContacts = () => {
    setContactsOpen(true);
    setContactQuery("");
    if (contacts === null) {
      fetch("/api/dm/contacts")
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { contacts?: Contact[] } | null) => {
          setContacts(d?.contacts ?? []);
        })
        .catch(() => setContacts([]));
    }
  };

  const startWith = (login: string, displayName: string, avatar: string) => {
    setActive(login);
    setActiveName(displayName);
    setActiveAvatar(avatar || "");
    setContactsOpen(false);
    setMobileView("chat");
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-gray-500">{t("profile.loading")}</div>
      </div>
    );
  }

  if (!me) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <div className="text-gray-500">{t("dm.notLoggedIn")}</div>
        <Link href="/login" className="text-primary hover:underline text-sm">
          {t("profile.goLogin")}
        </Link>
      </div>
    );
  }

  const filteredContacts = (contacts ?? []).filter((c) => {
    const q = contactQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      c.login.toLowerCase().includes(q) ||
      c.displayName.toLowerCase().includes(q)
    );
  });

  return (
    <div className="page-container py-4 sm:py-6">
      <h1 className="text-lg sm:text-xl font-bold text-gray-900 mb-3 sm:mb-4">
        {t("dm.title")}
      </h1>

      <div className="flex border border-gray-200 rounded-xl overflow-hidden bg-white h-[calc(100vh-12rem)] min-h-[440px]">
        {/* 会话列表 */}
        <aside
          className={`${mobileView === "chat" ? "hidden" : "flex"} md:flex flex-col w-full md:w-72 lg:w-80 border-r border-gray-200 shrink-0`}
        >
          <div className="p-3 border-b border-gray-200">
            <button
              onClick={openContacts}
              className="w-full py-2 bg-primary text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
            >
              {t("dm.newChat")}
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            {conversations.length === 0 ? (
              <div className="p-6 text-sm text-gray-400 text-center space-y-1">
                <p>{t("dm.empty")}</p>
                <p className="text-xs">{t("dm.emptyHint")}</p>
              </div>
            ) : (
              conversations.map((c) => (
                <button
                  key={c.user}
                  onClick={() => openConversation(c)}
                  className={`w-full flex items-start gap-3 px-4 py-3 text-left border-b border-gray-100 hover:bg-gray-50 transition-colors ${
                    active?.toLowerCase() === c.user.toLowerCase() ? "bg-gray-100" : ""
                  }`}
                >
                  <PeerAvatar avatar={c.avatar} name={c.name || c.user} className="w-10 h-10 rounded-full text-sm" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-gray-900 truncate">
                        {c.name}
                      </span>
                      {c.unread > 0 && (
                        <span className="shrink-0 min-w-[20px] h-5 px-1.5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center">
                          {c.unread > 99 ? "99+" : c.unread}
                        </span>
                      )}
                    </span>
                    <span className="block text-xs text-gray-500 truncate mt-0.5">
                      {c.outgoing ? `${t("dm.you")}: ` : ""}
                      {c.lastMessage}
                    </span>
                  </span>
                </button>
              ))
            )}
          </div>
        </aside>

        {/* 对话窗 */}
        <section
          className={`${mobileView === "chat" ? "flex" : "hidden"} md:flex flex-1 flex-col min-w-0`}
        >
          {!active ? (
            <div className="flex-1 flex items-center justify-center text-sm text-gray-400 px-4 text-center">
              {t("dm.pickOne")}
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-200">
                <button
                  onClick={() => setMobileView("list")}
                  className="md:hidden p-1 -ml-1 text-gray-500 hover:text-gray-800"
                  aria-label={t("dm.back")}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <PeerAvatar avatar={activeAvatar} name={activeName || active} className="w-8 h-8 rounded-full text-xs" />
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/u/${encodeURIComponent(active || "")}`}
                    className="text-sm font-semibold text-gray-900 truncate hover:underline"
                  >
                    {activeName || active}
                  </Link>
                  <div className="text-xs text-gray-400 truncate">@{active}</div>
                </div>
                <button
                  onClick={clearConv}
                  className="shrink-0 text-xs text-gray-500 hover:text-red-500 px-2 py-1 rounded hover:bg-red-50 transition-colors"
                  title="清空会话"
                >
                  🗑 清空
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
                {threadLoading && thread.length === 0 ? (
                  <div className="text-center text-sm text-gray-400 pt-8">
                    {t("profile.loading")}
                  </div>
                ) : thread.length === 0 ? (
                  <div className="text-center text-sm text-gray-400 pt-8">
                    {t("dm.emptyHint")}
                  </div>
                ) : (
                  thread.map((m) => {
                    const mine = m.sender.toLowerCase() === me.login.toLowerCase();
                    const isLocal = m.id.startsWith("local-");
                    return (
                      <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"} items-center gap-1`}>
                        {!mine && !isLocal && (
                          <button
                            onClick={() => deleteMsg(m.id)}
                            className="shrink-0 w-6 h-6 flex items-center justify-center text-gray-300 hover:text-red-500 hover:bg-red-50 rounded transition-colors"
                            title="删除这条消息"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        )}
                        <div
                          className={`max-w-[75%] sm:max-w-[65%] rounded-2xl px-3.5 py-2 text-sm ${
                            mine
                              ? "bg-primary text-white rounded-br-sm"
                              : "bg-gray-100 text-gray-800 rounded-bl-sm"
                          } ${isLocal ? "opacity-70" : ""}`}
                        >
                          <p className="whitespace-pre-wrap break-words">{m.content}</p>
                          <p className={`text-[10px] mt-1 ${mine ? "text-white/70" : "text-gray-400"}`}>
                            {isLocal ? "发送中..." : fmtTime(m.createdAt, locale)}
                          </p>
                        </div>
                        {mine && !isLocal && (
                          <button
                            onClick={() => deleteMsg(m.id)}
                            className="shrink-0 w-6 h-6 flex items-center justify-center text-gray-300 hover:text-red-500 hover:bg-red-50 rounded transition-colors"
                            title="删除这条消息"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
                <div ref={bottomRef} />
              </div>

              {sendError && (
                <p className="px-4 pb-1 text-xs text-red-500">{sendError}</p>
              )}

              <div className="border-t border-gray-200 p-3 flex gap-2 items-end">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      send();
                    }
                  }}
                  rows={1}
                  placeholder={t("dm.inputPh")}
                  className="flex-1 resize-none border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary max-h-32"
                />
                <button
                  onClick={send}
                  disabled={sending || !input.trim()}
                  className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-opacity shrink-0"
                >
                  {t("dm.send")}
                </button>
              </div>
            </>
          )}
        </section>
      </div>

      {/* 新私信 · 联系人弹层 */}
      {contactsOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/40" onClick={() => setContactsOpen(false)} />
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-sm max-h-[70vh] flex flex-col">
            <div className="px-4 py-3 border-b border-gray-200 space-y-2">
              <h2 className="text-sm font-semibold text-gray-900">{t("dm.newChat")}</h2>
              <input
                type="text"
                value={contactQuery}
                onChange={(e) => setContactQuery(e.target.value)}
                placeholder={t("dm.searchContact")}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              />
            </div>
            <div className="flex-1 overflow-y-auto">
              {contacts === null ? (
                <div className="p-6 text-sm text-gray-400 text-center">
                  {t("profile.loading")}
                </div>
              ) : filteredContacts.length === 0 ? (
                <div className="p-6 text-sm text-gray-400 text-center">
                  {t("dm.noContacts")}
                </div>
              ) : (
                filteredContacts.map((c) => (
                  <button
                    key={c.login}
                    onClick={() => startWith(c.login, c.displayName, c.avatar)}
                    className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-gray-50 transition-colors"
                  >
                    <PeerAvatar avatar={c.avatar} name={c.displayName} className="w-9 h-9 rounded-full text-xs" />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-gray-900 truncate">
                        {c.displayName}
                      </span>
                      <span className="block text-xs text-gray-400 truncate">@{c.login}</span>
                    </span>
                  </button>
                ))
              )}
            </div>
            {!isOwner && (
              <div className="px-4 py-2 text-xs text-gray-400 border-t border-gray-100">
                {t("dm.onlyOwnerTip")}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** 对方头像：users 表有头像则显示真实头像（unoptimized 绕过优化器白名单），无则回退首字母圆形 */
function PeerAvatar({ avatar, name, className }: { avatar: string; name: string; className: string }) {
  return (
    <Avatar
      src={avatar}
      size={40}
      fallback={name}
      className={`${className} object-cover shrink-0 rounded-full`}
    />
  );
}

function fmtTime(iso: string, locale: string): string {
  try {
    return new Date(iso).toLocaleString(
      locale === "en" ? "en-US" : locale === "hk" ? "zh-HK" : "zh-CN",
      { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }
    );
  } catch {
    return iso;
  }
}
