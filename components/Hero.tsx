"use client";

import Link from "next/link";
import Image from "next/image";
import { FaArrowRight } from "react-icons/fa";
import { useI18n } from "@/components/LanguageProvider";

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
    <section className="hero" aria-label={t("hero.siteIntro")}>
      {/* 装饰性背景：纯视觉，对辅助技术隐藏 */}
      <div className="hero-bg" aria-hidden="true">
        <span className="hero-aura" />
        <span className="orb orb-1" />
        <span className="orb orb-2" />
        <span className="orb orb-3" />
        <div className="hero-grid" />
        <div className="hero-sheen" />
      </div>

      <div className="hero-content">
        <div className="hero-avatar">
          <Image
            src={avatar}
            alt=""
            width={64}
            height={64}
            className="rounded-full object-cover w-14 h-14 sm:w-[72px] sm:h-[72px] md:w-[88px] md:h-[88px]"
            priority
          />
        </div>

        <h1 className="hero-title">{title}</h1>

        <p className="hero-desc">{desc}</p>

        <Link href={ctaHref} className="hero-cta">
          {cta}
          <FaArrowRight className="hero-cta-icon w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </Link>
      </div>
    </section>
  );
}
