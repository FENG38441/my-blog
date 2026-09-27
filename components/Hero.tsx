"use client";

import Link from "next/link";
import Image from "next/image";
import { FaArrowRight } from "react-icons/fa";
import { useI18n } from "@/components/LanguageProvider";
import GlobeScene from "@/components/GlobeScene";

interface HeroProps {
  title: string;
  desc: string;
  cta: string;
  ctaHref: string;
  avatar: string;
}

export default function Hero({
  title,
  desc,
  cta,
  ctaHref,
  avatar,
}: HeroProps) {
  const { t } = useI18n();
  return (
    <section className="hero-globe" aria-label={t("hero.siteIntro")}>
      {/* 3D 地球：全屏背景，装饰性元素对辅助技术隐藏 */}
      <div className="globe-stage" aria-hidden="true">
        <GlobeScene />
      </div>

      {/* 边缘渐隐遮罩，让地球与深色背景融为一体 */}
      <div className="globe-veil" aria-hidden="true" />

      {/* 毛玻璃信息卡片 */}
      <div className="hero-globe-inner">
        <div className="hero-glass">
          <Link
            href={ctaHref}
            className="hero-avatar"
            aria-label={cta}
            title={cta}
          >
            <Image
              src={avatar}
              alt=""
              width={64}
              height={64}
              className="rounded-full object-cover w-14 h-14 sm:w-[72px] sm:h-[72px] md:w-[88px] md:h-[88px]"
              priority
            />
          </Link>

          <h1 className="hero-title">{title}</h1>

          <p className="hero-desc">{desc}</p>

          <Link href={ctaHref} className="hero-cta">
            {cta}
            <FaArrowRight className="hero-cta-icon w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </Link>

          <p className="globe-hint" aria-hidden="true">
            {t("home.globeHint")}
          </p>
        </div>
      </div>
    </section>
  );
}
