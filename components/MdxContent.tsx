/* eslint-disable @next/next/no-img-element -- markdown 动态图片，next/image 不适用 */

"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import type { ImgDim } from "@/lib/imageMeta";

/**
 * 文章正文渲染（Server Component）。
 *
 * 说明：原先使用 next-mdx-remote/rsc 在请求时编译 MDX，其底层 @mdx-js/mdx
 * 通过 `new Function(...)` 执行编译产物，而 Cloudflare Workers 禁用
 * 运行时代码生成（EvalError），导致文章详情页 500。
 * 改用 react-markdown 在渲染阶段直接把 Markdown 转成 React 组件：
 *   - 不依赖 eval / new Function，完全兼容 Workers 运行时
 *   - 不经过 HTML 字符串拼接，天然免疫 XSS
 */
export default function MdxContent({
  source,
  dims,
}: {
  source: string;
  /** SSR 预探测的图片尺寸（URL → 宽高），命中时给 <img> 注入 width/height */
  dims?: Record<string, ImgDim>;
}) {
  if (!source || !source.trim()) {
    return null;
  }

  return (
    <div className="prose-mdx text-gray-700">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={{
          img: ({ src, alt }) => {
            const dim = typeof src === "string" ? dims?.[src] : undefined;
            return (
              <img
                src={src}
                alt={alt || ""}
                {...(dim ? { width: dim.w, height: dim.h } : {})}
                className="max-w-full h-auto rounded-md my-2"
                loading="lazy"
                referrerPolicy="no-referrer"
              />
            );
          },
          a: ({ href, children }) => {
            const url = href || "";
            // 仅允许 http / https / 相对路径 / mailto，屏蔽 javascript: / data: 等危险协议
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
