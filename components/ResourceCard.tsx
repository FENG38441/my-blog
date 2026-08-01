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
import type { IconType } from "react-icons";
import { BrandIcon } from "./BrandIcon";

interface ResourceCardProps {
  name: string;
  description: string;
  url: string;
  icon?: string;
}

type IconEntry =
  | { type: "generic"; component: IconType; color: string }
  | { type: "brand"; key: string; color: string; brandColor: string };

const genericIconMap: Record<string, { component: IconType; color: string }> = {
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
  FaLinkedin: { component: FaLinkedin, color: "#0A66C2" },
};

const brandIcons: Record<string, { color: string; brandColor: string }> = {
  SiGoogle: { color: "#4285F4", brandColor: "#4285F4" },
  SiGooglescholar: { color: "#4285F4", brandColor: "#4285F4" },
  SiGooglegemini: { color: "#8E75B2", brandColor: "#8E75B2" },
  SiDuckduckgo: { color: "#DE5833", brandColor: "#DE5833" },
  SiBrave: { color: "#FB542B", brandColor: "#FB542B" },
  SiGmail: { color: "#EA4335", brandColor: "#EA4335" },
  SiYoutube: { color: "#FF0000", brandColor: "#FF0000" },
  SiInstagram: { color: "#E1306C", brandColor: "#E1306C" },
  SiFacebook: { color: "#1877F2", brandColor: "#1877F2" },
  SiX: { color: "#000000", brandColor: "#000000" },
  SiTelegram: { color: "#229ED9", brandColor: "#229ED9" },
  SiGithub: { color: "#181717", brandColor: "#181717" },
  SiPinterest: { color: "#E60023", brandColor: "#E60023" },
  SiThreads: { color: "#000000", brandColor: "#000000" },
  SiDiscord: { color: "#5865F2", brandColor: "#5865F2" },
  SiSpotify: { color: "#1DB954", brandColor: "#1DB954" },
  SiReddit: { color: "#FF4500", brandColor: "#FF4500" },
  SiTiktok: { color: "#000000", brandColor: "#000000" },
  SiApple: { color: "#000000", brandColor: "#000000" },
  SiDocker: { color: "#2496ED", brandColor: "#2496ED" },
  SiNotion: { color: "#000000", brandColor: "#000000" },
  SiFigma: { color: "#F24E1E", brandColor: "#F24E1E" },
  SiSketch: { color: "#F7B500", brandColor: "#F7B500" },
  SiWordpress: { color: "#21759B", brandColor: "#21759B" },
  SiShopify: { color: "#96BF48", brandColor: "#96BF48" },
  SiStripe: { color: "#635BFF", brandColor: "#635BFF" },
  SiPaypal: { color: "#00457C", brandColor: "#00457C" },
  SiVisa: { color: "#1A1F71", brandColor: "#1A1F71" },
  SiMastercard: { color: "#EB001B", brandColor: "#EB001B" },
  SiWechat: { color: "#07C160", brandColor: "#07C160" },
  SiSinaweibo: { color: "#E6162D", brandColor: "#E6162D" },
  SiBilibili: { color: "#00A1D6", brandColor: "#00A1D6" },
  SiXiaohongshu: { color: "#FF2442", brandColor: "#FF2442" },
  SiKuaishou: { color: "#FF6600", brandColor: "#FF6600" },
  SiDouban: { color: "#2D963D", brandColor: "#2D963D" },
  SiBaidu: { color: "#2932E1", brandColor: "#2932E1" },
  SiGitee: { color: "#FF6600", brandColor: "#FF6600" },
  SiDeepseek: { color: "#2E5BFF", brandColor: "#2E5BFF" },
  SiQwen: { color: "#1E80FF", brandColor: "#1E80FF" },
  SiAlibabacloud: { color: "#FF6A00", brandColor: "#FF6A00" },
  SiBytedance: { color: "#3253DC", brandColor: "#3253DC" },
  SiZhihu: { color: "#0084FF", brandColor: "#0084FF" },
  SiDify: { color: "#6366F1", brandColor: "#6366F1" },
  SiMinimax: { color: "#8B5CF6", brandColor: "#8B5CF6" },
  SiJuejin: { color: "#1E80FF", brandColor: "#1E80FF" },
  SiMihoyo: { color: "#4A90E2", brandColor: "#4A90E2" },
  SiNvidia: { color: "#76B900", brandColor: "#76B900" },
  SiHuawei: { color: "#CF0A2C", brandColor: "#CF0A2C" },
  SiXiaomi: { color: "#FF6700", brandColor: "#FF6700" },
  SiOppo: { color: "#1C1C1E", brandColor: "#1C1C1E" },
  SiVivo: { color: "#415FFF", brandColor: "#415FFF" },
  SiMeituan: { color: "#FFD100", brandColor: "#FFD100" },
  SiTaobao: { color: "#FF6A00", brandColor: "#FF6A00" },
  SiIntel: { color: "#0071C5", brandColor: "#0071C5" },
  SiQualcomm: { color: "#3253DC", brandColor: "#3253DC" },
  SiZoom: { color: "#2D8CFF", brandColor: "#2D8CFF" },
  SiCsdn: { color: "#FC5531", brandColor: "#FC5531" },
  SiInfoq: { color: "#F59E0B", brandColor: "#F59E0B" },
  SiNike: { color: "#111111", brandColor: "#111111" },
  SiCloudflare: { color: "#F38020", brandColor: "#F38020" },
  SiResend: { color: "#000000", brandColor: "#000000" },
};

function resolveIconEntry(iconName?: string): IconEntry | null {
  if (!iconName) return null;

  if (brandIcons[iconName]) {
    const b = brandIcons[iconName];
    return { type: "brand", key: iconName, color: b.color, brandColor: b.brandColor };
  }

  const g = genericIconMap[iconName];
  if (g) {
    return { type: "generic", component: g.component, color: g.color };
  }

  return null;
}

const brandFallbackMap: Record<string, IconEntry> = {
  google: resolveIconEntry("SiGoogle")!,
  youtube: resolveIconEntry("SiYoutube")!,
  tiktok: resolveIconEntry("SiTiktok")!,
  "x.com": resolveIconEntry("SiX")!,
  twitter: resolveIconEntry("SiX")!,
  instagram: resolveIconEntry("SiInstagram")!,
  facebook: resolveIconEntry("SiFacebook")!,
  linkedin: resolveIconEntry("FaLinkedin")!,
  telegram: resolveIconEntry("SiTelegram")!,
  threads: resolveIconEntry("SiThreads")!,
  pinterest: resolveIconEntry("SiPinterest")!,
  github: resolveIconEntry("SiGithub")!,
  discord: resolveIconEntry("SiDiscord")!,
  spotify: resolveIconEntry("SiSpotify")!,
  apple: resolveIconEntry("SiApple")!,
  docker: resolveIconEntry("SiDocker")!,
  alibaba: resolveIconEntry("SiAlibabacloud")!,
  bytedance: resolveIconEntry("SiBytedance")!,
  baidu: resolveIconEntry("SiBaidu")!,
  deepseek: resolveIconEntry("SiDeepseek")!,
  tongyi: resolveIconEntry("SiAlibabacloud")!,
  doubao: resolveIconEntry("SiBytedance")!,
  qwen: resolveIconEntry("SiQwen")!,
  tencent: resolveIconEntry("FaCloud")!,
  runwayml: resolveIconEntry("FaFilm")!,
  minimaxi: resolveIconEntry("SiMinimax")!,
  chatgpt: resolveIconEntry("FaRobot")!,
  openai: resolveIconEntry("FaRobot")!,
  gemini: resolveIconEntry("SiGooglegemini")!,
  yuanbao: resolveIconEntry("FaCloud")!,
  "u lifestyle": resolveIconEntry("FaHeart")!,
  xiaohongshu: resolveIconEntry("SiXiaohongshu")!,
  zhihu: resolveIconEntry("SiZhihu")!,
  douban: resolveIconEntry("SiDouban")!,
  reddit: resolveIconEntry("SiReddit")!,
  kuaishou: resolveIconEntry("SiKuaishou")!,
  douyin: resolveIconEntry("SiTiktok")!,
  adspower: resolveIconEntry("FaShieldHalved")!,
  easyboss: resolveIconEntry("FaBox")!,
  miaoshou: resolveIconEntry("FaCartShopping")!,
  chanxuan: resolveIconEntry("FaChartLine")!,
  cnb: resolveIconEntry("FaCode")!,
  cnblogs: resolveIconEntry("FaFileCode")!,
  dify: resolveIconEntry("SiDify")!,
  juejin: resolveIconEntry("SiJuejin")!,
  gitee: resolveIconEntry("SiGitee")!,
  slack: resolveIconEntry("FaMessage")!,
  notion: resolveIconEntry("SiNotion")!,
  figma: resolveIconEntry("SiFigma")!,
  zoom: resolveIconEntry("SiZoom")!,
  meituan: resolveIconEntry("SiMeituan")!,
  taobao: resolveIconEntry("SiTaobao")!,
  huawei: resolveIconEntry("SiHuawei")!,
  xiaomi: resolveIconEntry("SiXiaomi")!,
  nvidia: resolveIconEntry("SiNvidia")!,
  intel: resolveIconEntry("SiIntel")!,
  qualcomm: resolveIconEntry("SiQualcomm")!,
  cloudflare: resolveIconEntry("SiCloudflare")!,
  wechat: resolveIconEntry("SiWechat")!,
  weibo: resolveIconEntry("SiSinaweibo")!,
  bilibili: resolveIconEntry("SiBilibili")!,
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

function resolveResourceIcon(iconName?: string, domain?: string): IconEntry | null {
  const direct = resolveIconEntry(iconName);
  if (direct) return direct;

  if (domain) {
    for (const [key, entry] of Object.entries(brandFallbackMap)) {
      if (domain.includes(key)) {
        return entry;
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
  const resolved = resolveResourceIcon(icon, domain);

  const bgColor = resolved?.color || "#F3F4F6";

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
          style={{ backgroundColor: `${bgColor}15` }}
        >
          {resolved?.type === "brand" ? (
            <BrandIcon name={resolved.key} size={22} color={resolved.brandColor} />
          ) : resolved?.type === "generic" ? (
            <resolved.component size={22} color={resolved.color} />
          ) : (
            <span className="text-sm font-bold uppercase text-gray-500">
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
