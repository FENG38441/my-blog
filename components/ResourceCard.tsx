"use client";

import {
  FaExternalLinkAlt,
  FaRobot,
  FaEye,
  FaHeart,
  FaBox,
  FaWarehouse,
  FaPalette,
  FaFilm,
  FaVideo,
  FaPenFancy,
  FaServer,
  FaCloud,
  FaMicrophone,
  FaMusic,
  FaChartLine,
  FaStore,
  FaTag,
  FaFeather,
  FaClipboardList,
  FaDownload,
  FaCube,
  FaFileInvoice,
  FaGlobe,
  FaShareAlt,
  FaSearch,
  FaGem,
  FaTools,
  FaBriefcase,
  FaGraduationCap,
  FaBook,
  FaGamepad,
  FaNewspaper,
  FaPodcast,
  FaBroadcastTower,
  FaHashtag,
  FaCode,
  FaFileCode,
  FaCameraRetro,
  FaMagic,
  FaLinkedin,
} from "react-icons/fa";
import {
  FaShieldHalved,
  FaCartShopping,
  FaTruckFast,
  FaMobileScreenButton,
  FaEarListen,
  FaShareNodes,
  FaWandSparkles,
  FaWandMagicSparkles,
  FaPaintbrush,
  FaMessage,
} from "react-icons/fa6";
import {
  SiGoogle,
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
  SiTiktok,
  SiXiaohongshu,
  SiGitee,
  SiDeepseek,
  SiQwen,
  SiAlibabacloud,
  SiBytedance,
  SiKuaishou,
  SiZhihu,
  SiDify,
  SiMinimax,
  SiJuejin,
  SiNvidia,
  SiHuawei,
  SiXiaomi,
  SiMeituan,
  SiTaobao,
  SiZoom,
  SiCsdn,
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
  SiResend,
  SiDiscord,
  SiSpotify,
  SiApple,
  SiDocker,
  SiDuckduckgo,
  SiBrave,
  SiGmail,
  SiOppo,
  SiVivo,
  SiIntel,
  SiQualcomm,
  SiInfoq,
  SiGooglescholar,
  SiMihoyo,
  SiBaidu,
  SiDouban,
  SiGooglegemini,
  SiReddit,
} from "react-icons/si";
import type { IconType } from "react-icons";

interface ResourceCardProps {
  name: string;
  description: string;
  url: string;
  icon?: string;
}

// 图标名 → 组件 映射
// 使用 react-icons/si 真实品牌图标 + react-icons/fa 通用功能图标
const iconMap: Record<string, { component: IconType; color: string }> = {
  // ========== 通用功能图标（FA） ==========
  FaRobot: { component: FaRobot, color: "#6366F1" },
  FaEye: { component: FaEye, color: "#E60012" },
  FaHeart: { component: FaHeart, color: "#E60012" },
  FaShieldHalved: { component: FaShieldHalved, color: "#3B82F6" },
  FaBox: { component: FaBox, color: "#14B8A6" },
  FaCartShopping: { component: FaCartShopping, color: "#14B8A6" },
  FaTruckFast: { component: FaTruckFast, color: "#10B981" },
  FaWarehouse: { component: FaWarehouse, color: "#64748B" },
  FaMobileScreenButton: { component: FaMobileScreenButton, color: "#10B981" },
  FaPalette: { component: FaPalette, color: "#7C3AED" },
  FaFilm: { component: FaFilm, color: "#F59E0B" },
  FaVideo: { component: FaVideo, color: "#EF4444" },
  FaPenFancy: { component: FaPenFancy, color: "#7C3AED" },
  FaServer: { component: FaServer, color: "#0EA5E9" },
  FaCloud: { component: FaCloud, color: "#0EA5E9" },
  FaMicrophone: { component: FaMicrophone, color: "#F43F5E" },
  FaEarListen: { component: FaEarListen, color: "#14B8A6" },
  FaMagic: { component: FaMagic, color: "#A855F7" },
  FaWandSparkles: { component: FaWandSparkles, color: "#F59E0B" },
  FaWandMagicSparkles: { component: FaWandMagicSparkles, color: "#8B5CF6" },
  FaPaintbrush: { component: FaPaintbrush, color: "#EC4899" },
  FaCameraRetro: { component: FaCameraRetro, color: "#EC4899" },
  FaFileCode: { component: FaFileCode, color: "#3B82F6" },
  FaCode: { component: FaCode, color: "#3B82F6" },
  FaMusic: { component: FaMusic, color: "#EC4899" },
  FaShareNodes: { component: FaShareNodes, color: "#10B981" },
  FaChartLine: { component: FaChartLine, color: "#059669" },
  FaStore: { component: FaStore, color: "#F97316" },
  FaTag: { component: FaTag, color: "#F59E0B" },
  FaFeather: { component: FaFeather, color: "#6366F1" },
  FaClipboardList: { component: FaClipboardList, color: "#6366F1" },
  FaDownload: { component: FaDownload, color: "#3B82F6" },
  FaCube: { component: FaCube, color: "#F59E0B" },
  FaFileInvoice: { component: FaFileInvoice, color: "#14B8A6" },
  FaGlobe: { component: FaGlobe, color: "#0EA5E9" },
  FaShareAlt: { component: FaShareAlt, color: "#10B981" },
  FaSearch: { component: FaSearch, color: "#3B82F6" },
  FaMessage: { component: FaMessage, color: "#0EA5E9" },
  FaGem: { component: FaGem, color: "#E60012" },
  FaTools: { component: FaTools, color: "#64748B" },
  FaBriefcase: { component: FaBriefcase, color: "#0369A1" },
  FaGraduationCap: { component: FaGraduationCap, color: "#1E80FF" },
  FaBook: { component: FaBook, color: "#2563EB" },
  FaGamepad: { component: FaGamepad, color: "#7C3AED" },
  FaNewspaper: { component: FaNewspaper, color: "#64748B" },
  FaPodcast: { component: FaPodcast, color: "#EC4899" },
  FaBroadcastTower: { component: FaBroadcastTower, color: "#F97316" },
  FaHashtag: { component: FaHashtag, color: "#1D9BF0" },

  // FA LinkedIn (brand icon)
  FaLinkedin: { component: FaLinkedin, color: "#0A66C2" },

  // ========== Simple Icons 真实品牌图标 ==========
  // 海外搜索 / AI
  SiGoogle: { component: SiGoogle, color: "#4285F4" },
  SiGooglescholar: { component: SiGooglescholar, color: "#4285F4" },
  SiGooglegemini: { component: SiGooglegemini, color: "#8E75B2" },
  SiDuckduckgo: { component: SiDuckduckgo, color: "#DE5833" },
  SiBrave: { component: SiBrave, color: "#FB542B" },
  SiGmail: { component: SiGmail, color: "#EA4335" },

  // 海外社交
  SiYoutube: { component: SiYoutube, color: "#FF0000" },
  SiInstagram: { component: SiInstagram, color: "#E1306C" },
  SiFacebook: { component: SiFacebook, color: "#1877F2" },
  SiX: { component: SiX, color: "#000000" },
  SiTelegram: { component: SiTelegram, color: "#229ED9" },
  SiGithub: { component: SiGithub, color: "#181717" },
  SiPinterest: { component: SiPinterest, color: "#E60023" },
  SiThreads: { component: SiThreads, color: "#000000" },
  SiDiscord: { component: SiDiscord, color: "#5865F2" },
  SiSpotify: { component: SiSpotify, color: "#1DB954" },
  SiReddit: { component: SiReddit, color: "#FF4500" },

  // 海外平台/工具
  SiTiktok: { component: SiTiktok, color: "#000000" },
  SiApple: { component: SiApple, color: "#000000" },
  SiDocker: { component: SiDocker, color: "#2496ED" },
  SiNotion: { component: SiNotion, color: "#000000" },
  SiFigma: { component: SiFigma, color: "#F24E1E" },
  SiSketch: { component: SiSketch, color: "#F7B500" },
  SiWordpress: { component: SiWordpress, color: "#21759B" },
  SiShopify: { component: SiShopify, color: "#96BF48" },
  SiStripe: { component: SiStripe, color: "#635BFF" },
  SiPaypal: { component: SiPaypal, color: "#00457C" },
  SiVisa: { component: SiVisa, color: "#1A1F71" },
  SiMastercard: { component: SiMastercard, color: "#EB001B" },

  // 国内社交/视频
  SiWechat: { component: SiWechat, color: "#07C160" },
  SiSinaweibo: { component: SiSinaweibo, color: "#E6162D" },
  SiBilibili: { component: SiBilibili, color: "#00A1D6" },
  SiXiaohongshu: { component: SiXiaohongshu, color: "#FF2442" },
  SiKuaishou: { component: SiKuaishou, color: "#FF6600" },
  SiDouban: { component: SiDouban, color: "#2D963D" },

  // 国内科技/AI
  SiBaidu: { component: SiBaidu, color: "#2932E1" },
  SiGitee: { component: SiGitee, color: "#FF6600" },
  SiDeepseek: { component: SiDeepseek, color: "#2E5BFF" },
  SiQwen: { component: SiQwen, color: "#1E80FF" },
  SiAlibabacloud: { component: SiAlibabacloud, color: "#FF6A00" },
  SiBytedance: { component: SiBytedance, color: "#3253DC" },
  SiZhihu: { component: SiZhihu, color: "#0084FF" },
  SiDify: { component: SiDify, color: "#6366F1" },
  SiMinimax: { component: SiMinimax, color: "#8B5CF6" },
  SiJuejin: { component: SiJuejin, color: "#1E80FF" },
  SiMihoyo: { component: SiMihoyo, color: "#4A90E2" },

  // 国内硬件/电商
  SiNvidia: { component: SiNvidia, color: "#76B900" },
  SiHuawei: { component: SiHuawei, color: "#CF0A2C" },
  SiXiaomi: { component: SiXiaomi, color: "#FF6700" },
  SiOppo: { component: SiOppo, color: "#1C1C1E" },
  SiVivo: { component: SiVivo, color: "#415FFF" },
  SiMeituan: { component: SiMeituan, color: "#FFD100" },
  SiTaobao: { component: SiTaobao, color: "#FF6A00" },
  SiIntel: { component: SiIntel, color: "#0071C5" },
  SiQualcomm: { component: SiQualcomm, color: "#3253DC" },

  // 其他品牌
  SiZoom: { component: SiZoom, color: "#2D8CFF" },
  SiCsdn: { component: SiCsdn, color: "#FC5531" },
  SiInfoq: { component: SiInfoq, color: "#F59E0B" },
  SiNike: { component: SiNike, color: "#111111" },
  SiCloudflare: { component: SiCloudflare, color: "#F38020" },
  SiResend: { component: SiResend, color: "#000000" },
};

// 域名 → 图标回退
const brandFallbackMap: Record<string, { component: IconType; color: string }> = {
  "google": { component: SiGoogle, color: "#4285F4" },
  "youtube": { component: SiYoutube, color: "#FF0000" },
  "tiktok": { component: SiTiktok, color: "#000000" },
  "x.com": { component: SiX, color: "#000000" },
  "twitter": { component: SiX, color: "#000000" },
  "instagram": { component: SiInstagram, color: "#E1306C" },
  "facebook": { component: SiFacebook, color: "#1877F2" },
  "linkedin": { component: FaLinkedin, color: "#0A66C2" },
  "telegram": { component: SiTelegram, color: "#229ED9" },
  "threads": { component: SiThreads, color: "#000000" },
  "pinterest": { component: SiPinterest, color: "#E60023" },
  "github": { component: SiGithub, color: "#181717" },
  "discord": { component: SiDiscord, color: "#5865F2" },
  "spotify": { component: SiSpotify, color: "#1DB954" },
  "apple": { component: SiApple, color: "#000000" },
  "docker": { component: SiDocker, color: "#2496ED" },
  "alibaba": { component: SiAlibabacloud, color: "#FF6A00" },
  "bytedance": { component: SiBytedance, color: "#3C7EFF" },
  "baidu": { component: SiBaidu, color: "#2932E1" },
  "deepseek": { component: SiDeepseek, color: "#6366F1" },
  "tongyi": { component: SiAlibabacloud, color: "#FF6A00" },
  "doubao": { component: SiBytedance, color: "#3C7EFF" },
  "qwen": { component: SiQwen, color: "#6366F1" },
  "tencent": { component: FaCloud, color: "#006EFF" },
  "runwayml": { component: FaFilm, color: "#6359FF" },
  "minimaxi": { component: SiMinimax, color: "#8B5CF6" },
  "chatgpt": { component: FaRobot, color: "#10A37F" },
  "openai": { component: FaRobot, color: "#10A37F" },
  "gemini": { component: SiGooglegemini, color: "#8E75B2" },
  "yuanbao": { component: FaCloud, color: "#006EFF" },
  "u lifestyle": { component: FaHeart, color: "#E60012" },
  "xiaohongshu": { component: SiXiaohongshu, color: "#FF2442" },
  "zhihu": { component: SiZhihu, color: "#0084FF" },
  "douban": { component: SiDouban, color: "#2D963D" },
  "reddit": { component: SiReddit, color: "#FF4500" },
  "kuaishou": { component: SiKuaishou, color: "#FF6600" },
  "douyin": { component: FaVideo, color: "#000000" },
  "adspower": { component: FaShieldHalved, color: "#3B82F6" },
  "easyboss": { component: FaBox, color: "#14B8A6" },
  "miaoshou": { component: FaCartShopping, color: "#14B8A6" },
  "chanxuan": { component: FaChartLine, color: "#059669" },
  "cnb": { component: FaCode, color: "#3B82F6" },
  "cnblogs": { component: FaFileCode, color: "#3B82F6" },
  "dify": { component: SiDify, color: "#6366F1" },
  "juejin": { component: SiJuejin, color: "#1E80FF" },
  "gitee": { component: SiGitee, color: "#FF6600" },
  "slack": { component: FaMessage, color: "#4A154B" },
  "notion": { component: SiNotion, color: "#000000" },
  "figma": { component: SiFigma, color: "#F24E1E" },
  "zoom": { component: SiZoom, color: "#2D8CFF" },
  "meituan": { component: SiMeituan, color: "#FFD100" },
  "taobao": { component: SiTaobao, color: "#FF6A00" },
  "huawei": { component: SiHuawei, color: "#CF0A2C" },
  "xiaomi": { component: SiXiaomi, color: "#FF6700" },
  "nvidia": { component: SiNvidia, color: "#76B900" },
  "intel": { component: SiIntel, color: "#0071C5" },
  "qualcomm": { component: SiQualcomm, color: "#3253DC" },
  "cloudflare": { component: SiCloudflare, color: "#F38020" },
  "wechat": { component: SiWechat, color: "#07C160" },
  "weibo": { component: SiSinaweibo, color: "#E6162D" },
  "bilibili": { component: SiBilibili, color: "#00A1D6" },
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
