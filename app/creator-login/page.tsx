"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/**
 * 隐藏创作者登录页 —— 仅通过直接访问 /creator-login 进入，
 * 公开页面无任何链接指向此处。仅提供密码输入，无 GitHub OAuth。
 */
export default function CreatorLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        setError(data.error || "密码错误");
        setLoading(false);
        return;
      }
      router.push("/mgmt-7f3a-9b2c");
      router.refresh();
    } catch {
      setError("网络错误");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center">
      <form
        onSubmit={handleSubmit}
        className="w-[360px] bg-white rounded-lg shadow p-8 space-y-5"
      >
        <h1 className="text-lg font-bold text-gray-900 text-center">
          创作者密码
        </h1>

        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full border border-gray-300 rounded-md px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          placeholder="输入密码"
          autoFocus
        />

        {error && (
          <p className="text-sm text-red-600 text-center">{error}</p>
        )}

        <button
          type="submit"
          disabled={loading || !password}
          className="w-full bg-gray-900 text-white py-2.5 rounded-md text-sm font-medium hover:opacity-90 disabled:opacity-40 transition-opacity"
        >
          {loading ? "验证中…" : "登入"}
        </button>
      </form>
    </div>
  );
}
