"use client";

import { useState } from "react";

interface AvatarProps {
  src?: string;
  alt?: string;
  /** 像素尺寸（宽高相等） */
  size?: number;
  /** 兜底首字母（src 为空或加载失败时显示） */
  fallback?: string;
  className?: string;
}

/**
 * 头像渲染组件 —— 绕开 Next.js Image 的 remotePatterns 限制。
 * 头像来源多样（R2 / GitHub / Gitee / 自定义 CDN），Next.js Image 无法覆盖全部动态域名，
 * 用原生 <img> 更稳 + onError 兜底切到首字母。
 */
export default function Avatar({
  src,
  alt = "",
  size = 40,
  fallback = "?",
  className = "",
}: AvatarProps) {
  const [broken, setBroken] = useState(false);
  const initial = (fallback || "?").slice(0, 1).toUpperCase();

  if (!src || broken) {
    return (
      <span
        className={`rounded-full bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-300 font-medium flex items-center justify-center shrink-0 select-none ${className}`}
        style={{ width: size, height: size, fontSize: size * 0.4 }}
        aria-label={alt || initial}
      >
        {initial}
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- 头像来源多样，绕过 Next.js Image 的 remotePatterns 限制
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      className={`rounded-full shrink-0 object-cover bg-gray-200 dark:bg-gray-700 ${className}`}
      style={{ width: size, height: size }}
      onError={() => setBroken(true)}
      referrerPolicy="no-referrer"
    />
  );
}
