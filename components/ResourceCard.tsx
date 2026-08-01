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
  FaAt,
  FaLinkedin,
  FaTelegram,
  FaFacebook,
  FaGithub,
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
  FaWeibo,
  FaStore,
  FaPinterest,
  FaNewspaper,
  FaEnvelope,
  FaGitAlt,
  FaMusic,
  FaServer,
  FaClipboardList,
} from "react-icons/fa";
import {
  FaGoogle,
  FaTiktok,
  FaYoutube,
  FaInstagram,
  FaXTwitter,
  FaWeixin,
  FaCartShopping,
  FaShieldHalved,
  FaUserGear,
  FaSliders,
  FaHouse,
} from "react-icons/fa6";
import { SiBilibili, SiCloudflare } from "react-icons/si";
import type { IconType } from "react-icons";

interface ResourceCardProps {
  name: string;
  description: string;
  url: string;
  icon?: string;
}

const iconMap: Record<string, { component: IconType; color: string }> = {
  // 通用功能图标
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
  FaHouse: { component: FaHouse, color: "#64748B" },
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
  FaPinterest: { component: FaPinterest, color: "#E60023" },
  FaNewspaper: { component: FaNewspaper, color: "#6B7280" },
  FaEnvelope: { component: FaEnvelope, color: "#3B82F6" },
  FaGitAlt: { component: FaGitAlt, color: "#F05032" },
  FaMusic: { component: FaMusic, color: "#8B5CF6" },
  FaServer: { component: FaServer, color: "#6B7280" },
  FaClipboardList: { component: FaClipboardList, color: "#059669" },
  FaKuaishou: { component: FaVideo, color: "#FF6600" },

  // 品牌图标（真实品牌组件）
  FaGoogle: { component: FaGoogle, color: "#4285F4" },
  FaTiktok: { component: FaTiktok, color: "#000000" },
  FaYoutube: { component: FaYoutube, color: "#FF0000" },
  FaXTwitter: { component: FaXTwitter, color: "#000000" },
  FaInstagram: { component: FaInstagram, color: "#E1306C" },
  FaFacebook: { component: FaFacebook, color: "#1877F2" },
  FaLinkedin: { component: FaLinkedin, color: "#0A66C2" },
  FaTelegram: { component: FaTelegram, color: "#229ED9" },
  FaGithub: { component: FaGithub, color: "#181717" },
  FaWeixin: { component: FaWeixin, color: "#07C160" },
  FaWeibo: { component: FaWeibo, color: "#E6162D" },
  SiBilibili: { component: SiBilibili, color: "#00A1D6" },
  SiCloudflare: { component: SiCloudflare, color: "#F38020" },
  FaAt: { component: FaAt, color: "#000000" },
};

const brandFallbackMap: Record<string, { component: IconType; color: string }> = {
  "google.com": { component: FaGoogle, color: "#4285F4" },
  "google": { component: FaGoogle, color: "#EA4335" },
  "youtube.com": { component: FaYoutube, color: "#FF0000" },
  "youtube": { component: FaYoutube, color: "#FF0000" },
  "tiktok.com": { component: FaTiktok, color: "#000000" },
  "tiktok": { component: FaTiktok, color: "#000000" },
  "x.com": { component: FaXTwitter, color: "#000000" },
  "twitter": { component: FaXTwitter, color: "#000000" },
  "instagram.com": { component: FaInstagram, color: "#E1306C" },
  "instagram": { component: FaInstagram, color: "#E1306C" },
  "facebook.com": { component: FaFacebook, color: "#1877F2" },
  "facebook": { component: FaFacebook, color: "#1877F2" },
  "linkedin.com": { component: FaLinkedin, color: "#0A66C2" },
  "linkedin": { component: FaLinkedin, color: "#0A66C2" },
  "telegram.org": { component: FaTelegram, color: "#229ED9" },
  "telegram": { component: FaTelegram, color: "#229ED9" },
  "threads.com": { component: FaAt, color: "#000000" },
  "threads": { component: FaAt, color: "#000000" },
  "pinterest.com": { component: FaPinterest, color: "#E60023" },
  "pinterest": { component: FaPinterest, color: "#E60023" },
  "ulifestyle": { component: FaNewspaper, color: "#E60012" },
  "u lifestyle": { component: FaNewspaper, color: "#E60012" },
  "news": { component: FaNewspaper, color: "#6B7280" },
  "music": { component: FaMusic, color: "#8B5CF6" },
  "server": { component: FaServer, color: "#6B7280" },
  "mail": { component: FaEnvelope, color: "#3B82F6" },
  "git": { component: FaGitAlt, color: "#F05032" },
  "github.com": { component: FaGithub, color: "#181717" },
  "github": { component: FaGithub, color: "#181717" },
  "weixin": { component: FaWeixin, color: "#07C160" },
  "weibo": { component: FaWeibo, color: "#E6162D" },
  "bilibili": { component: SiBilibili, color: "#00A1D6" },
  "cloudflare": { component: SiCloudflare, color: "#F38020" },
  "douyin": { component: FaVideo, color: "#000000" },
  "kuaishou": { component: FaVideo, color: "#FF6600" },
  "xiaohongshu": { component: FaBookOpen, color: "#FF2442" },
  "zhihu": { component: FaBookOpen, color: "#0084FF" },
  "douban": { component: FaBookOpen, color: "#2D963C" },
  "reddit": { component: FaCompass, color: "#FF4500" },
  "discord": { component: FaCloud, color: "#5865F2" },
  "spotify": { component: FaCloud, color: "#1DB954" },
  "apple": { component: FaBox, color: "#000000" },
  "microsoft": { component: FaBox, color: "#00A4EF" },
  "amazon": { component: FaBox, color: "#FF9900" },
  "docker": { component: FaCloud, color: "#2496ED" },
  "alibaba": { component: FaCloud, color: "#FF6A00" },
  "bytedance": { component: FaRobot, color: "#3C7EFF" },
  "baidu": { component: FaBookOpen, color: "#2932E1" },
  "runninghub": { component: FaCloud, color: "#0066FF" },
  "sensetime": { component: FaRobot, color: "#10B981" },
  "deepseek": { component: FaBrain, color: "#6366F1" },
  "tongyi": { component: FaBrain, color: "#FF6A00" },
  "yuanjia": { component: FaMagic, color: "#12B7F5" },
  "doubao": { component: FaRobot, color: "#3C7EFF" },
  "qwen": { component: FaBrain, color: "#6366F1" },
  "tencent": { component: FaCloud, color: "#006EFF" },
  "runwayml": { component: FaVideo, color: "#6359FF" },
  "minimaxi": { component: FaMicrophone, color: "#8B5CF6" },
  "civitai": { component: FaPalette, color: "#27C493" },
  "chatgpt": { component: FaRobot, color: "#10A37F" },
  "openai": { component: FaRobot, color: "#10A37F" },
  "gemini": { component: FaBrain, color: "#4285F4" },
  "yuanbao": { component: FaMagic, color: "#12B7F5" },
  "klingai": { component: FaFilm, color: "#EF4444" },
  "senseschat": { component: FaRobot, color: "#10B981" },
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
