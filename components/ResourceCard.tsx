"use client";

import {
  FaExternalLinkAlt,
  FaRobot,
  FaCloud,
  FaBrain,
  FaFilm,
  FaVideo,
  FaMicrophone,
  FaBox,
  FaChartLine,
  FaBookOpen,
  FaCode,
  FaCompass,
  FaPalette,
  FaMagic,
  FaShareAlt,
  FaDownload,
  FaCube,
  FaMobileAlt,
  FaGem,
  FaPen,
  FaImage,
  FaLanguage,
  FaPaintBrush,
  FaFileAlt,
  FaFileInvoiceDollar,
  FaBuilding,
  FaWarehouse,
  FaTable,
  FaWifi,
  FaNetworkWired,
  FaComments,
  FaStore,
  FaEnvelope,
  FaGitAlt,
  FaMusic,
  FaServer,
  FaClipboardList,
} from "react-icons/fa";
import {
  SiGoogle,
  SiGooglescholar,
  SiYoutube,
  SiInstagram,
  SiFacebook,
  SiX,
  SiTelegram,
  SiGithub,
  SiPinterest,
  SiThreads,
  SiWechat,
  SiSinaweibo,
  SiBilibili,
  SiCloudflare,
  SiDiscord,
  SiSpotify,
  SiApple,
  SiDocker,
  SiAlibabacloud,
  SiKuaishou,
  SiZhihu,
  SiDify,
  SiDeepseek,
  SiQwen,
  SiMinimax,
  SiJuejin,
  SiGitee,
  SiBytedance,
  SiNvidia,
  SiIntel,
  SiQualcomm,
  SiHuawei,
  SiXiaomi,
  SiOppo,
  SiVivo,
  SiMeituan,
  SiTaobao,
  SiZoom,
  SiCsdn,
  SiInfoq,
  SiDatadog,
  SiDigitalocean,
  SiNike,
  SiNotion,
  SiFigma,
  SiSketch,
  SiWordpress,
  SiShopify,
  SiStripe,
  SiPaypal,
  SiVisa,
  SiMastercard,
  SiTiktok,
  SiXiaohongshu,
} from "react-icons/si";
import {
  FaCartShopping,
  FaShieldHalved,
  FaUserGear,
  FaSliders,
} from "react-icons/fa6";
import type { IconType } from "react-icons";

// 自定义品牌图标（react-icons 库没有的中文品牌）
import SensetimeIcon from "@/components/icons/SensetimeIcon";
import ULifestyleIcon from "@/components/icons/ULifestyleIcon";
import TencentIcon from "@/components/icons/TencentIcon";
import CivitaiIcon from "@/components/icons/CivitaiIcon";
import RunwayIcon from "@/components/icons/RunwayIcon";
import CnblogsIcon from "@/components/icons/CnblogsIcon";
import XiaohongshuIcon from "@/components/icons/XiaohongshuIcon";
import LinkedinIcon from "@/components/icons/LinkedinIcon";
import AmazonIcon from "@/components/icons/AmazonIcon";
import MicrosoftIcon from "@/components/icons/MicrosoftIcon";
import FeishuIcon from "@/components/icons/FeishuIcon";
import DouyinIcon from "@/components/icons/DouyinIcon";
import KuaishouIcon from "@/components/icons/KuaishouIcon";
import VolcengineIcon from "@/components/icons/VolcengineIcon";
import TencentCloudIcon from "@/components/icons/TencentCloudIcon";
import RunningHubIcon from "@/components/icons/RunningHubIcon";

interface ResourceCardProps {
  name: string;
  description: string;
  url: string;
  icon?: string;
}

// 图标名 → 组件 映射
// 品牌图标使用 Simple Icons（真实品牌 Logo），功能图标使用 Font Awesome
const iconMap: Record<string, { component: IconType; color: string }> = {
  // ---- 通用功能图标（使用 FA） ----
  FaRobot: { component: FaRobot, color: "#10B981" },
  FaComments: { component: FaComments, color: "#10B981" },
  FaShieldHalved: { component: FaShieldHalved, color: "#3B82F6" },
  FaCartShopping: { component: FaCartShopping, color: "#14B8A6" },
  FaPaintBrush: { component: FaPaintBrush, color: "#F59E0B" },
  FaFilm: { component: FaFilm, color: "#EF4444" },
  FaPalette: { component: FaPalette, color: "#EC4899" },
  FaCloud: { component: FaCloud, color: "#0EA5E9" },
  FaBrain: { component: FaBrain, color: "#6366F1" },
  FaMagic: { component: FaMagic, color: "#A855F7" },
  FaMicrophone: { component: FaMicrophone, color: "#8B5CF6" },
  FaWandSparkles: { component: FaMagic, color: "#A855F7" },
  FaLanguage: { component: FaLanguage, color: "#06B6D4" },
  FaImage: { component: FaImage, color: "#F59E0B" },
  FaCode: { component: FaCode, color: "#3B82F6" },
  FaTable: { component: FaTable, color: "#0D9488" },
  FaBox: { component: FaBox, color: "#0D9488" },
  FaChartLine: { component: FaChartLine, color: "#059669" },
  FaStore: { component: FaStore, color: "#F97316" },
  FaUserGear: { component: FaUserGear, color: "#0EA5E9" },
  FaBook: { component: FaBookOpen, color: "#F59E0B" },
  FaBookOpen: { component: FaBookOpen, color: "#F59E0B" },
  FaFileInvoiceDollar: { component: FaChartLine, color: "#64748B" },
  FaBuilding: { component: FaBuilding, color: "#64748B" },
  FaCompass: { component: FaCompass, color: "#3B82F6" },
  FaFileAlt: { component: FaBookOpen, color: "#64748B" },
  FaWifi: { component: FaCloud, color: "#06B6D4" },
  FaNetworkWired: { component: FaCloud, color: "#6366F1" },
  FaGem: { component: FaGem, color: "#A855F7" },
  FaSliders: { component: FaSliders, color: "#64748B" },
  FaVideo: { component: FaVideo, color: "#F97316" },
  FaShareAlt: { component: FaShareAlt, color: "#8B5CF6" },
  FaDownload: { component: FaDownload, color: "#0EA5E9" },
  FaCube: { component: FaCube, color: "#F59E0B" },
  FaWarehouse: { component: FaWarehouse, color: "#14B8A6" },
  FaMobileScreen: { component: FaMobileAlt, color: "#10B981" },
  FaPen: { component: FaPen, color: "#2932E1" },
  FaEnvelope: { component: FaEnvelope, color: "#3B82F6" },
  FaGitAlt: { component: FaGitAlt, color: "#F05032" },
  FaMusic: { component: FaMusic, color: "#8B5CF6" },
  FaServer: { component: FaServer, color: "#6B7280" },
  FaClipboardList: { component: FaClipboardList, color: "#059669" },

  // ---- 海外品牌（使用 Simple Icons 真实 Logo） ----
  FaGoogle: { component: SiGoogle, color: "#4285F4" },
  FaYoutube: { component: SiYoutube, color: "#FF0000" },
  FaInstagram: { component: SiInstagram, color: "#E1306C" },
  FaFacebook: { component: SiFacebook, color: "#1877F2" },
  FaXTwitter: { component: SiX, color: "#000000" },
  FaTelegram: { component: SiTelegram, color: "#229ED9" },
  FaGithub: { component: SiGithub, color: "#181717" },
  FaPinterest: { component: SiPinterest, color: "#E60023" },
  FaWeixin: { component: SiWechat, color: "#07C160" },
  FaWeibo: { component: SiSinaweibo, color: "#E6162D" },
  SiBilibili: { component: SiBilibili, color: "#00A1D6" },
  SiCloudflare: { component: SiCloudflare, color: "#F38020" },
  FaAt: { component: SiThreads, color: "#000000" },
  FaTiktok: { component: SiTiktok, color: "#000000" },
  FaLinkedin: { component: LinkedinIcon, color: "#0A66C2" },

  // ---- 国内品牌（使用 Simple Icons 或自定义） ----
  FaKuaishou: { component: SiKuaishou, color: "#FF6600" },

  // ---- 中国品牌（Simple Icons / 自定义） ----
  SiGitee: { component: SiGitee, color: "#FF6600" },
  SiDeepseek: { component: SiDeepseek, color: "#2E5BFF" },
  SiQwen: { component: SiQwen, color: "#1E80FF" },
  SiAlibabacloud: { component: SiAlibabacloud, color: "#FF6A00" },
  SiBytedance: { component: SiBytedance, color: "#3253DC" },
  SiXiaohongshu: { component: SiXiaohongshu, color: "#FF2442" },
  SensetimeIcon: { component: SensetimeIcon, color: "#E60012" },
  ULifestyleIcon: { component: ULifestyleIcon, color: "#E60012" },
  CivitaiIcon: { component: CivitaiIcon, color: "#27C493" },
  TencentCloudIcon: { component: TencentCloudIcon, color: "#006EFF" },
  VolcengineIcon: { component: VolcengineIcon, color: "#165DFF" },
  DouyinIcon: { component: DouyinIcon, color: "#000000" },
  TencentIcon: { component: TencentIcon, color: "#006EFF" },
};

// 域名 → 图标回退（icon 字段缺失时使用）
const brandFallbackMap: Record<string, { component: IconType; color: string }> = {
  // Simple Icons 品牌
  "google.com": { component: SiGoogle, color: "#4285F4" },
  "google": { component: SiGoogle, color: "#4285F4" },
  "google scholar": { component: SiGooglescholar, color: "#4285F4" },
  "youtube.com": { component: SiYoutube, color: "#FF0000" },
  "youtube": { component: SiYoutube, color: "#FF0000" },
  "tiktok.com": { component: SiTiktok, color: "#000000" },
  "tiktok": { component: SiTiktok, color: "#000000" },
  "x.com": { component: SiX, color: "#000000" },
  "twitter": { component: SiX, color: "#000000" },
  "instagram.com": { component: SiInstagram, color: "#E1306C" },
  "instagram": { component: SiInstagram, color: "#E1306C" },
  "facebook.com": { component: SiFacebook, color: "#1877F2" },
  "facebook": { component: SiFacebook, color: "#1877F2" },
  "linkedin.com": { component: LinkedinIcon, color: "#0A66C2" },
  "linkedin": { component: LinkedinIcon, color: "#0A66C2" },
  "telegram.org": { component: SiTelegram, color: "#229ED9" },
  "telegram": { component: SiTelegram, color: "#229ED9" },
  "threads.com": { component: SiThreads, color: "#000000" },
  "threads": { component: SiThreads, color: "#000000" },
  "pinterest.com": { component: SiPinterest, color: "#E60023" },
  "pinterest": { component: SiPinterest, color: "#E60023" },
  "github.com": { component: SiGithub, color: "#181717" },
  "github": { component: SiGithub, color: "#181717" },
  "weixin": { component: SiWechat, color: "#07C160" },
  "weibo": { component: SiSinaweibo, color: "#E6162D" },
  "bilibili": { component: SiBilibili, color: "#00A1D6" },
  "cloudflare": { component: SiCloudflare, color: "#F38020" },
  "discord": { component: SiDiscord, color: "#5865F2" },
  "spotify": { component: SiSpotify, color: "#1DB954" },
  "apple": { component: SiApple, color: "#000000" },
  "microsoft": { component: MicrosoftIcon, color: "#00A4EF" },
  "amazon": { component: AmazonIcon, color: "#FF9900" },
  "docker": { component: SiDocker, color: "#2496ED" },
  "alibaba": { component: SiAlibabacloud, color: "#FF6A00" },
  "bytedance": { component: SiBytedance, color: "#3C7EFF" },
  "baidu": { component: FaBookOpen, color: "#2932E1" },
  "runninghub": { component: RunningHubIcon, color: "#0066FF" },
  "sensetime": { component: SensetimeIcon, color: "#E60012" },
  "senseschat": { component: SensetimeIcon, color: "#E60012" },
  "deepseek": { component: SiDeepseek, color: "#6366F1" },
  "tongyi": { component: SiAlibabacloud, color: "#FF6A00" },
  "yuanjia": { component: FaMagic, color: "#12B7F5" },
  "doubao": { component: SiBytedance, color: "#3C7EFF" },
  "qwen": { component: SiQwen, color: "#6366F1" },
  "tencent": { component: TencentIcon, color: "#006EFF" },
  "runwayml": { component: RunwayIcon, color: "#6359FF" },
  "minimaxi": { component: SiMinimax, color: "#8B5CF6" },
  "civitai": { component: CivitaiIcon, color: "#27C493" },
  "chatgpt": { component: SiGithub, color: "#10A37F" },
  "openai": { component: SiGithub, color: "#10A37F" },
  "gemini": { component: SiGoogle, color: "#4285F4" },
  "yuanbao": { component: FaMagic, color: "#12B7F5" },
  "klingai": { component: SiJuejin, color: "#EF4444" },
  "u lifestyle": { component: ULifestyleIcon, color: "#E60012" },
  "ulifestyle": { component: ULifestyleIcon, color: "#E60012" },
  "xiaohongshu": { component: XiaohongshuIcon, color: "#FF2442" },
  "zhihu": { component: SiZhihu, color: "#0084FF" },
  "douban": { component: FaBookOpen, color: "#2D963C" },
  "reddit": { component: FaCompass, color: "#FF4500" },
  "kuaishou": { component: SiKuaishou, color: "#FF6600" },
  "douyin": { component: DouyinIcon, color: "#000000" },
  "adspower": { component: FaCloud, color: "#3B82F6" },
  "easyboss": { component: FaBox, color: "#14B8A6" },
  "91miaoshou": { component: FaCartShopping, color: "#14B8A6" },
  "miaoshou": { component: FaCartShopping, color: "#14B8A6" },
  "paidashou": { component: FaBox, color: "#0D9488" },
  "chanxuan": { component: FaChartLine, color: "#059669" },
  "tvcbook": { component: SiCsdn, color: "#FC5531" },
  "cgzy": { component: FaCube, color: "#F59E0B" },
  "5sim": { component: FaMobileAlt, color: "#10B981" },
  "mojie": { component: FaMagic, color: "#A855F7" },
  "ttdahuo": { component: FaBookOpen, color: "#64748B" },
  "feishu": { component: FeishuIcon, color: "#3370FF" },
  "cnb": { component: SiInfoq, color: "#F59E0B" },
  "cnblogs": { component: CnblogsIcon, color: "#3B82F6" },
  "dify": { component: SiDify, color: "#6366F1" },
  "juejin": { component: SiJuejin, color: "#1E80FF" },
  "gitee": { component: SiGitee, color: "#FF6600" },
  "nsfw": { component: FaShieldHalved, color: "#3B82F6" },
  "slack": { component: FaComments, color: "#4A154B" },
  "notion": { component: SiNotion, color: "#000000" },
  "figma": { component: SiFigma, color: "#F24E1E" },
  "zoom": { component: SiZoom, color: "#2D8CFF" },
  "meituan": { component: SiMeituan, color: "#FFD100" },
  "taobao": { component: SiTaobao, color: "#FF6A00" },
  "huawei": { component: SiHuawei, color: "#CF0A2C" },
  "xiaomi": { component: SiXiaomi, color: "#FF6700" },
  "oppo": { component: SiOppo, color: "#1C1C1E" },
  "vivo": { component: SiVivo, color: "#415FFF" },
  "nvidia": { component: SiNvidia, color: "#76B900" },
  "intel": { component: SiIntel, color: "#0071C5" },
  "qualcomm": { component: SiQualcomm, color: "#3253DC" },
  "cisco": { component: FaCompass, color: "#1BA0D7" },
  "nike": { component: SiNike, color: "#111111" },
};

function getDomain(url: string): string {
  try {
    if (!url.startsWith("http")) return "";
    const u = new URL(url);
    return u.hostname.toLowerCase();
  } catch {
    return "";
  }
}

function resolveIcon(iconName?: string, domain?: string) {
  if (iconName && iconMap[iconName]) {
    return iconMap[iconName];
  }
  if (domain) {
    for (const [key, def] of Object.entries(brandFallbackMap)) {
      if (domain.includes(key)) {
        return def;
      }
    }
  }
  return null;
}

export default function ResourceCard({
  name,
  description,
  url,
  icon,
}: ResourceCardProps) {
  const isExternal = url.startsWith("http");
  const domain = getDomain(url);
  const resolved = resolveIcon(icon, domain);

  const Icon = resolved?.component;
  const color = resolved?.color;

  return (
    <a
      href={url}
      target={isExternal ? "_blank" : undefined}
      rel={isExternal ? "noopener noreferrer" : undefined}
      className="block p-4 bg-white border border-gray-200 rounded-lg hover:border-primary hover:shadow-md transition-all duration-200 group"
    >
      <div className="flex items-start gap-3">
        <div
          className="w-10 h-10 flex-shrink-0 rounded-lg flex items-center justify-center"
          style={{
            backgroundColor: color ? `${color}15` : "#F3F4F6",
          }}
        >
          {Icon ? (
            <Icon size={22} color={color} />
          ) : (
            <span
              className="text-sm font-bold uppercase"
              style={{ color: "#6B7280" }}
            >
              {name.slice(0, 1)}
            </span>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h4 className="font-semibold text-gray-900 text-sm group-hover:text-primary transition-colors line-clamp-1">
              {name}
            </h4>
            <FaExternalLinkAlt className="text-xs text-gray-400 mt-1 flex-shrink-0" />
          </div>
          <p className="text-xs text-gray-500 line-clamp-3 leading-relaxed mt-1">
            {description}
          </p>
        </div>
      </div>
    </a>
  );
}
