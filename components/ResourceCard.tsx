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
import { BrandIcon, getBrandIcon, isBrandIcon } from "./BrandIcon";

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
};

function resolveIconEntry(iconName?: string): IconEntry | null {
  if (!iconName) return null;

  if (isBrandIcon(iconName)) {
    const data = getBrandIcon(iconName)!;
    return { type: "brand", key: iconName, color: `#${data.hex}`, brandColor: `#${data.hex}` };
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
  linkedin: resolveIconEntry("SiLinkedin")!,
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
  tencent: resolveIconEntry("SiTencent")!,
  runwayml: resolveIconEntry("SiRunwayml")!,
  minimaxi: resolveIconEntry("SiMinimax")!,
  chatgpt: resolveIconEntry("SiChatgpt")!,
  openai: resolveIconEntry("SiChatgpt")!,
  gemini: resolveIconEntry("SiGooglegemini")!,
  yuanbao: resolveIconEntry("SiTencentcloud")!,
  "u lifestyle": resolveIconEntry("SiUlifestyle")!,
  xiaohongshu: resolveIconEntry("SiXiaohongshu")!,
  zhihu: resolveIconEntry("SiZhihu")!,
  douban: resolveIconEntry("SiDouban")!,
  reddit: resolveIconEntry("SiReddit")!,
  kuaishou: resolveIconEntry("SiKuaishou")!,
  douyin: resolveIconEntry("SiDouyin")!,
  senseschat: resolveIconEntry("SiSenseschat")!,
  adspower: resolveIconEntry("FaShieldHalved")!,
  easyboss: resolveIconEntry("FaBox")!,
  miaoshou: resolveIconEntry("FaCartShopping")!,
  chanxuan: resolveIconEntry("FaChartLine")!,
  cnb: resolveIconEntry("FaCode")!,
  cnblogs: resolveIconEntry("SiCnblogs")!,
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
  weibo: resolveIconEntry("SiWeibo")!,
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
  // favicon 类型优先匹配本地品牌图标，减少外部请求
  if (iconName === "favicon") {
    if (domain) {
      for (const [key, entry] of Object.entries(brandFallbackMap)) {
        if (domain.includes(key)) {
          return entry;
        }
      }
    }
    return null; // 无本地匹配，走远程 favicon 兜底
  }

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

function getFaviconUrl(domain: string, source: number): string {
  switch (source) {
    case 0:
      return `https://icons.duckduckgo.com/ip3/${domain}.ico`;
    case 1:
      return `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;
    default:
      return "";
  }
}

function handleFaviconError(
  e: React.SyntheticEvent<HTMLImageElement>,
  domain: string,
  name: string,
) {
  const img = e.target as HTMLImageElement;
  const currentSrc = img.dataset.faviconSource;
  const nextSource = currentSrc ? parseInt(currentSrc) + 1 : 1;

  if (nextSource <= 1) {
    img.src = getFaviconUrl(domain, nextSource);
    img.dataset.faviconSource = String(nextSource);
  } else {
    img.style.display = "none";
    const fallback = img.parentElement!.querySelector(".favicon-fallback");
    if (fallback) {
      (fallback as HTMLElement).style.display = "";
    }
  }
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
          ) : domain ? (
            <>
              <img
                src={getFaviconUrl(domain, 0)}
                alt=""
                className="w-5 h-5 rounded"
                data-favicon-source="0"
                onError={(e) => handleFaviconError(e, domain, name)}
              />
              <span className="favicon-fallback hidden text-sm font-bold uppercase text-gray-500">
                {name.slice(0, 1)}
              </span>
            </>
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
