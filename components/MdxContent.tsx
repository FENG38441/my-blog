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

  // 首张正文图：与 page.tsx 移除封面后正文的第一张图，通常部分落在首屏。
  // 服务端与客户端用同一确定性推导，保证 hydration 一致。
  const firstImgUrl = source.match(/!\[[^\]]*\]\(([^)\s]+)\)/)?.[1];

  return (
    <div className="prose-mdx text-gray-700">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={{
          img: ({ src, alt }) => {
            const dim = typeof src === "string" ? dims?.[src] : undefined;
            // 首张正文图 eager + 低优先级：HTML 解析即开始与封面并行下载，
            // 避免等 lazy 触发再串行下载拖慢首屏视觉完成度（Speed Index）
            const isFirstImg = typeof src === "string" && src === firstImgUrl;
            return (
              <img
                src={src}
                alt={alt || ""}
                {...(dim ? { width: dim.w, height: dim.h } : {})}
                {...(isFirstImg
                  ? { loading: "eager", fetchPriority: "low" }
                  : { loading: "lazy" })}
                className="mx-auto max-w-full h-auto rounded-md my-5"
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
