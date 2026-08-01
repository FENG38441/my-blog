"use client";

import {
  siTiktok,
  siYoutube,
  siInstagram,
  siFacebook,
  siX,
  siPinterest,
  siThreads,
  siTelegram,
  siGithub,
  siDiscord,
  siSpotify,
  siApple,
  siDocker,
  siNotion,
  siFigma,
  siSketch,
  siWordpress,
  siShopify,
  siStripe,
  siPaypal,
  siVisa,
  siMastercard,
  siWechat,
  siSinaweibo,
  siBilibili,
  siXiaohongshu,
  siKuaishou,
  siDouban,
  siBaidu,
  siGitee,
  siDeepseek,
  siQwen,
  siAlibabacloud,
  siBytedance,
  siZhihu,
  siDify,
  siMinimax,
  siJuejin,
  siMihoyo,
  siNvidia,
  siHuawei,
  siXiaomi,
  siOppo,
  siVivo,
  siMeituan,
  siTaobao,
  siIntel,
  siQualcomm,
  siZoom,
  siCsdn,
  siInfoq,
  siNike,
  siCloudflare,
  siResend,
  siGoogle,
  siGooglescholar,
  siGooglegemini,
  siDuckduckgo,
  siBrave,
  siGmail,
  siReddit,
} from "simple-icons";
import type { IconType } from "react-icons";

export interface BrandIconData {
  path: string;
  hex: string;
  title: string;
}

const brandIconMap: Record<string, BrandIconData> = {
  SiTiktok: siTiktok,
  SiYoutube: siYoutube,
  SiInstagram: siInstagram,
  SiFacebook: siFacebook,
  SiX: siX,
  SiPinterest: siPinterest,
  SiThreads: siThreads,
  SiTelegram: siTelegram,
  SiGithub: siGithub,
  SiDiscord: siDiscord,
  SiSpotify: siSpotify,
  SiApple: siApple,
  SiDocker: siDocker,
  SiNotion: siNotion,
  SiFigma: siFigma,
  SiSketch: siSketch,
  SiWordpress: siWordpress,
  SiShopify: siShopify,
  SiStripe: siStripe,
  SiPaypal: siPaypal,
  SiVisa: siVisa,
  SiMastercard: siMastercard,
  SiWechat: siWechat,
  SiSinaweibo: siSinaweibo,
  SiBilibili: siBilibili,
  SiXiaohongshu: siXiaohongshu,
  SiKuaishou: siKuaishou,
  SiDouban: siDouban,
  SiBaidu: siBaidu,
  SiGitee: siGitee,
  SiDeepseek: siDeepseek,
  SiQwen: siQwen,
  SiAlibabacloud: siAlibabacloud,
  SiBytedance: siBytedance,
  SiZhihu: siZhihu,
  SiDify: siDify,
  SiMinimax: siMinimax,
  SiJuejin: siJuejin,
  SiMihoyo: siMihoyo,
  SiNvidia: siNvidia,
  SiHuawei: siHuawei,
  SiXiaomi: siXiaomi,
  SiOppo: siOppo,
  SiVivo: siVivo,
  SiMeituan: siMeituan,
  SiTaobao: siTaobao,
  SiIntel: siIntel,
  SiQualcomm: siQualcomm,
  SiZoom: siZoom,
  SiCsdn: siCsdn,
  SiInfoq: siInfoq,
  SiNike: siNike,
  SiCloudflare: siCloudflare,
  SiResend: siResend,
  SiGoogle: siGoogle,
  SiGooglescholar: siGooglescholar,
  SiGooglegemini: siGooglegemini,
  SiDuckduckgo: siDuckduckgo,
  SiBrave: siBrave,
  SiGmail: siGmail,
  SiReddit: siReddit,
};

export function getBrandIcon(key: string): BrandIconData | null {
  return brandIconMap[key] || null;
}

interface BrandIconProps {
  name: string;
  size?: number;
  color?: string;
}

export function BrandIcon({ name, size = 22, color }: BrandIconProps) {
  const data = brandIconMap[name];
  if (!data) return null;

  const fill = color || `#${data.hex}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill={fill}
      aria-label={data.title}
      role="img"
    >
      <path d={data.path} />
    </svg>
  );
}

export function isBrandIcon(name: string): boolean {
  return name in brandIconMap;
}

export type { IconType };
