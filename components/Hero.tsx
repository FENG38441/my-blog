"use client";

import type { ReactNode } from "react";
import { useI18n } from "@/components/LanguageProvider";
import GlobeScene from "@/components/GlobeScene";

interface HeroProps {
  children?: ReactNode;
}

export default function Hero({ children }: HeroProps) {
  const { t } = useI18n();
  return (
    <section className="hero-globe" aria-label={t("hero.siteIntro")}>
      {/* 3D 地球：全屏背景，装饰性元素对辅助技术隐藏 */}
      <div className="globe-stage" aria-hidden="true">
        <GlobeScene />
      </div>

      {/* 边缘渐隐遮罩，让地球与深色背景融为一体 */}
      <div className="globe-veil" aria-hidden="true" />

      {/* 左侧栏：关注本站卡，位于地球左手边 */}
      <div className="hero-globe-inner">
        <div className="hero-side">{children}</div>
      </div>
    </section>
  );
}
