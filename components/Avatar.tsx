"use client";

import { useState, useMemo } from "react";

interface AvatarProps {
  src?: string;
  alt?: string;
  /** 像素尺寸（宽高相等） */
  size?: number;
  /** 兜底首字母（src 为空或加载失败时显示） */
  fallback?: string;
  /** 给 fallback 用的配色 key（默认用 alt/fallback 文本） */
  paletteKey?: string;
  className?: string;
  /** 点击头像时触发；传了就自动加 cursor-pointer */
  onClick?: () => void;
  /** 悬浮 title（鼠标悬停提示） */
  title?: string;
}

/** 从字符串生成稳定的 0-360 hue 值 */
function hashHue(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h * 31 + s.charCodeAt(i)) | 0;
  }
  return Math.abs(h) % 360;
}

/** 12 组柔和渐变，从 hue 衍生出两种颜色 */
function gradientFromKey(key: string): string {
  const hue = hashHue(key || "?");
  // 主色 hue ± 30 度取两色，保证相邻用户差异大
  const h1 = hue;
  const h2 = (hue + 60) % 360;
  return `linear-gradient(135deg, hsl(${h1} 65% 55%), hsl(${h2} 70% 45%))`;
}

/**
 * 头像渲染组件 —— 绕开 Next.js Image 的 remotePatterns 限制。
 * 头像来源多样（R2 / GitHub / Gitee / 自定义 CDN），Next.js Image 无法覆盖全部动态域名，
 * 用原生 <img> 更稳 + onError 兜底切到彩色渐变首字母。
 */
export default function Avatar({
  src,
  alt = "",
  size = 40,
  fallback = "?",
  paletteKey,
  className = "",
  onClick,
  title,
}: AvatarProps) {
  const [broken, setBroken] = useState(false);
  const initial = (fallback || "?").slice(0, 1).toUpperCase();
  const key = paletteKey || alt || fallback || "?";
  const gradient = useMemo(() => gradientFromKey(key), [key]);
  // 只要有 src（真实图片）就自动支持点看原图；fallback 渐变无图可看
  const autoClickable = !!(src && !broken);
  const clickable = !!onClick || autoClickable;
  const handleClick = () => {
    if (onClick) {
      onClick();
    } else if (src && !broken) {
      window.open(src, "_blank", "noopener,noreferrer");
    }
  };
  const autoTitle = autoClickable ? "查看原图" : undefined;

  if (!src || broken) {
    return (
      <span
        className={`rounded-full text-white font-semibold flex items-center justify-center shrink-0 select-none shadow-sm ${clickable ? "cursor-pointer" : ""} ${className}`}
        style={{
          width: size,
          height: size,
          fontSize: size * 0.4,
          background: gradient,
        }}
        aria-label={alt || initial}
        onClick={clickable ? handleClick : undefined}
        title={title || autoTitle}
        role={clickable ? "button" : undefined}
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
      className={`rounded-full shrink-0 object-cover bg-gray-200 dark:bg-gray-700 ${clickable ? "cursor-pointer hover:opacity-80 transition-opacity" : ""} ${className}`}
      style={{ width: size, height: size }}
      onError={() => setBroken(true)}
      referrerPolicy="no-referrer"
      onClick={clickable ? handleClick : undefined}
      title={title || autoTitle}
    />
  );
}
