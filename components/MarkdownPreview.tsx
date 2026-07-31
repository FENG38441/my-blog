"use client";

/* eslint-disable @next/next/no-img-element -- react-markdown 动态图片，next/image 不适用 */

import { useI18n } from "@/components/LanguageProvider";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * 安全的 Markdown 预览 —— 使用 react-markdown 渲染为 React 组件，
 * 从根本上杜绝 XSS（不经过 HTML 字符串拼接，不涉及 dangerouslySetInnerHTML）。
 */
export default function MarkdownPreview({ source }: { source: string }) {
  const { t } = useI18n();

  if (!source.trim()) {
    return <p className="text-sm text-gray-400 px-3 py-2">{t("preview.placeholder")}</p>;
  }

  return (
    <div className="prose-mdx text-gray-700 px-3 py-2 text-sm overflow-auto">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          img: ({ src, alt }) => (
            <img
              src={src}
              alt={alt || ""}
              className="max-w-full h-auto rounded-md my-2"
              loading="lazy"
              referrerPolicy="no-referrer"
            />
          ),
          a: ({ href, children }) => {
            const url = href || "";
            // 仅允许 http / https / 相对路径，屏蔽 javascript: / data: 等危险协议
            const safe =
              /^(https?:)?\/\//.test(url) ||
              /^[#/]/.test(url) ||
              /^mailto:/i.test(url);
            if (!safe) return <span>{children}</span>;
            return (
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline"
              >
                {children}
              </a>
            );
          },
        }}
      >
        {source}
      </ReactMarkdown>
    </div>
  );
}
