"use client";

import Link from "next/link";
import Image from "next/image";
import { FaArrowRight } from "react-icons/fa";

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
  return (
    <section className="hero" aria-label="站点介绍">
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
            width={120}
            height={120}
            className="rounded-full object-cover"
            priority
          />
        </div>

        <h1 className="hero-title">{title}</h1>

        <p className="hero-desc">{desc}</p>

        <Link href={ctaHref} className="hero-cta">
          {cta}
          <FaArrowRight className="hero-cta-icon" />
        </Link>
      </div>
    </section>
  );
}
