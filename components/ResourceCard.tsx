"use client";

import NextImage from "next/image";
import { useState, useMemo, useEffect } from "react";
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
} from "react-icons/fa";
import type { IconType } from "react-icons";

interface ResourceCardProps {
  name: string;
  description: string;
  url: string;
  icon?: string;
}

interface IconDef {
  component: IconType;
  color: string;
}

const iconMap: Record<string, IconDef> = {
  FaRobot: { component: FaRobot, color: "#10B981" },
  FaComments: { component: FaRobot, color: "#10B981" },
  FaShieldHalved: { component: FaCloud, color: "#3B82F6" },
  FaCartShopping: { component: FaBox, color: "#14B8A6" },
  FaPaintBrush: { component: FaPalette, color: "#F59E0B" },
  FaFilm: { component: FaFilm, color: "#EF4444" },
  FaPalette: { component: FaPalette, color: "#EC4899" },
  FaCloud: { component: FaCloud, color: "#0EA5E9" },
  FaBrain: { component: FaBrain, color: "#6366F1" },
  FaMagic: { component: FaMagic, color: "#A855F7" },
  FaMicrophone: { component: FaMicrophone, color: "#8B5CF6" },
  FaWandSparkles: { component: FaMagic, color: "#A855F7" },
  FaLanguage: { component: FaCompass, color: "#06B6D4" },
  FaImage: { component: FaPalette, color: "#F59E0B" },
  FaCode: { component: FaCode, color: "#3B82F6" },
  FaTable: { component: FaBox, color: "#0D9488" },
  FaBox: { component: FaBox, color: "#0D9488" },
  FaChartLine: { component: FaChartLine, color: "#059669" },
  FaStore: { component: FaBox, color: "#F97316" },
  FaUserGear: { component: FaCloud, color: "#0EA5E9" },
  FaBook: { component: FaBookOpen, color: "#F59E0B" },
  FaBookOpen: { component: FaBookOpen, color: "#F59E0B" },
  FaFileInvoiceDollar: { component: FaChartLine, color: "#64748B" },
  FaBuilding: { component: FaBox, color: "#64748B" },
  FaCompass: { component: FaCompass, color: "#3B82F6" },
  FaFileAlt: { component: FaBookOpen, color: "#64748B" },
  FaWifi: { component: FaCloud, color: "#06B6D4" },
  FaHouse: { component: FaBox, color: "#64748B" },
  FaNetworkWired: { component: FaCloud, color: "#6366F1" },
  FaGem: { component: FaMagic, color: "#A855F7" },
  FaSliders: { component: FaCompass, color: "#64748B" },
  FaVideo: { component: FaVideo, color: "#F97316" },
  FaShareAlt: { component: FaShareAlt, color: "#8B5CF6" },
  FaDownload: { component: FaDownload, color: "#0EA5E9" },
  FaCube: { component: FaCube, color: "#F59E0B" },
  FaWarehouse: { component: FaBox, color: "#14B8A6" },
  FaMobileScreen: { component: FaMobileAlt, color: "#10B981" },
  // 新增：覆盖 resources.json 中所有使用的图标名称
  FaGoogle: { component: FaBrain, color: "#4285F4" },
  FaTiktok: { component: FaVideo, color: "#000000" },
  FaYoutube: { component: FaFilm, color: "#FF0000" },
  FaXTwitter: { component: FaCompass, color: "#000000" },
  FaInstagram: { component: FaPalette, color: "#E1306C" },
  FaFacebook: { component: FaBox, color: "#1877F2" },
  FaGithub: { component: FaCode, color: "#181717" },
  FaKuaishou: { component: FaVideo, color: "#FF6600" },
  FaWeixin: { component: FaCloud, color: "#07C160" },
  SiBilibili: { component: FaFilm, color: "#00A1D6" },
  FaWeibo: { component: FaCompass, color: "#E6162D" },
  FaPen: { component: FaBookOpen, color: "#2932E1" },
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

const brandFallbackMap: Record<string, IconDef> = {
  "google": { component: FaBrain, color: "#EA4335" },
  "youtube": { component: FaFilm, color: "#FF0000" },
  "tiktok": { component: FaVideo, color: "#000000" },
  "x.com": { component: FaCompass, color: "#000000" },
  "twitter": { component: FaCompass, color: "#000000" },
  "instagram": { component: FaPalette, color: "#E1306C" },
  "facebook": { component: FaBox, color: "#1877F2" },
  "github": { component: FaCode, color: "#181717" },
  "bilibili": { component: FaFilm, color: "#00A1D6" },
  "douyin": { component: FaVideo, color: "#000000" },
  "kuaishou": { component: FaVideo, color: "#FF6600" },
  "weixin": { component: FaCloud, color: "#07C160" },
  "weibo": { component: FaCompass, color: "#E6162D" },
  "xiaohongshu": { component: FaBookOpen, color: "#FF2442" },
  "zhihu": { component: FaBookOpen, color: "#0084FF" },
  "douban": { component: FaBookOpen, color: "#2D963C" },
  "reddit": { component: FaCompass, color: "#FF4500" },
  "linkedin": { component: FaBox, color: "#0A66C2" },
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
  "xiaoyunque": { component: FaMicrophone, color: "#8B5CF6" },
  "jimeng": { component: FaMagic, color: "#A855F7" },
  "jianying": { component: FaVideo, color: "#F97316" },
  "shengdongshijie": { component: FaMicrophone, color: "#06B6D4" },
  "vidu": { component: FaVideo, color: "#F97316" },
  "wujing": { component: FaPalette, color: "#0EA5E9" },
  "yingtu": { component: FaPalette, color: "#F59E0B" },
  "cnblogs": { component: FaCode, color: "#3B82F6" },
  "miaoshou": { component: FaBox, color: "#14B8A6" },
  "paidashou": { component: FaBox, color: "#0D9488" },
  "yixiaoer": { component: FaShareAlt, color: "#8B5CF6" },
  "chanxuan": { component: FaChartLine, color: "#059669" },
  "tvcbook": { component: FaBookOpen, color: "#F59E0B" },
  "adspower": { component: FaCloud, color: "#3B82F6" },
  "easyboss": { component: FaBox, color: "#14B8A6" },
  "comfyui": { component: FaPalette, color: "#F59E0B" },
  "tapnow": { component: FaFilm, color: "#EF4444" },
  "lexart": { component: FaPalette, color: "#EC4899" },
  "lovart": { component: FaPalette, color: "#EC4899" },
  "cecil": { component: FaCloud, color: "#6366F1" },
  "temu": { component: FaBox, color: "#FB7701" },
  "kuajingmaihuo": { component: FaBox, color: "#FB7701" },
  "lookae": { component: FaDownload, color: "#0EA5E9" },
  "cgzy": { component: FaCube, color: "#F59E0B" },
  "scm121": { component: FaBox, color: "#14B8A6" },
  "5sim": { component: FaMobileAlt, color: "#10B981" },
  "mojie": { component: FaMagic, color: "#A855F7" },
  "ttdahuo": { component: FaBookOpen, color: "#64748B" },
  "qwen": { component: FaBrain, color: "#6366F1" },
  "tencent": { component: FaCloud, color: "#006EFF" },
  "runwayml": { component: FaVideo, color: "#6359FF" },
  "minimaxi": { component: FaMicrophone, color: "#8B5CF6" },
  "cloudflare": { component: FaCloud, color: "#F38020" },
  "civitai": { component: FaPalette, color: "#27C493" },
  "aisounds": { component: FaMicrophone, color: "#06B6D4" },
  "cnb": { component: FaCompass, color: "#F59E0B" },
  // 新增：补充缺失的域名映射
  "chatgpt": { component: FaRobot, color: "#10A37F" },
  "openai": { component: FaRobot, color: "#10A37F" },
  "gemini": { component: FaBrain, color: "#4285F4" },
  "yuanbao": { component: FaMagic, color: "#12B7F5" },
  "jiaotuai": { component: FaPalette, color: "#F59E0B" },
  "oceanengine": { component: FaVideo, color: "#F97316" },
  "soundviewai": { component: FaMicrophone, color: "#06B6D4" },
  "klingai": { component: FaFilm, color: "#EF4444" },
  "91miaoshou": { component: FaBox, color: "#14B8A6" },
  "shuaishou": { component: FaBox, color: "#0D9488" },
  "jinritemai": { component: FaBox, color: "#F97316" },
  "channels": { component: FaCloud, color: "#07C160" },
  "baijiahao": { component: FaBookOpen, color: "#2932E1" },
  "chinatax": { component: FaChartLine, color: "#64748B" },
};

function resolveFallbackIcon(iconName?: string, domain?: string): IconDef | null {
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

// 构建 favicon CDN 源列表，优先使用高速、国内可用的 CDN
function buildFaviconSources(domain: string): string[] {
  if (!domain) return [];
  const sources: string[] = [];
  // 1. Favicon.im 服务（国内访问较快、稳定性好）
  sources.push(`https://favicon.im/${domain}`);
  // 2. Besticon 服务（多尺寸支持，缓存好）
  sources.push(`https://besticon-demo.herokuapp.com/icon?url=${domain}&size=64..64..64`);
  // 3. DuckDuckGo favicon 服务（全球可用）
  sources.push(`https://icons.duckduckgo.com/ip3/${domain}.ico`);
  // 4. Google s2 favicon 服务（备用）
  sources.push(`https://www.google.com/s2/favicons?domain=${domain}&sz=64`);
  // 5. 站点直接 favicon（最后尝试）
  sources.push(`https://${domain}/favicon.ico`);
  return sources;
}

export default function ResourceCard({
  name,
  description,
  url,
  icon,
}: ResourceCardProps) {
  const isExternal = url.startsWith("http");
  const domain = useMemo(() => getDomain(url), [url]);
  const fallbackIcon = useMemo(
    () => resolveFallbackIcon(icon, domain),
    [icon, domain]
  );
  const faviconSources = useMemo(
    () => buildFaviconSources(domain),
    [domain]
  );

  // 渐进式显示：先用 fallback，favicon 加载成功后替换
  const [faviconLoaded, setFaviconLoaded] = useState(false);
  const [currentFaviconIdx, setCurrentFaviconIdx] = useState(0);
  const [forceFallback, setForceFallback] = useState(false);

  // domain 变化时重置状态并预加载 favicon
  useEffect(() => {
    setFaviconLoaded(false);
    setCurrentFaviconIdx(0);
    setForceFallback(false);

    // 预加载第一个 favicon 源，触发提前请求
    if (faviconSources.length > 0 && domain) {
      const img = new Image();
      let currentIdx = 0;
      const tryLoad = (idx: number) => {
        if (idx >= faviconSources.length) return;
        img.src = faviconSources[idx];
      };
      img.onload = () => {
        setCurrentFaviconIdx(currentIdx);
        setFaviconLoaded(true);
      };
      img.onerror = () => {
        currentIdx++;
        if (currentIdx < faviconSources.length) {
          tryLoad(currentIdx);
        } else {
          setForceFallback(true);
        }
      };
      tryLoad(0);
    }
  }, [domain, faviconSources]);

  const handleFaviconError = () => {
    if (currentFaviconIdx < faviconSources.length - 1) {
      setCurrentFaviconIdx((prev) => prev + 1);
    } else {
      // 所有源都失败，显示 fallback
      setForceFallback(true);
    }
  };

  const FallbackComponent = fallbackIcon?.component;
  const fallbackColor = fallbackIcon?.color;
  const showRealFavicon = faviconLoaded && !forceFallback;

  return (
    <a
      href={url}
      target={isExternal ? "_blank" : undefined}
      rel={isExternal ? "noopener noreferrer" : undefined}
      className="block p-4 bg-white border border-gray-200 rounded-lg hover:border-primary hover:shadow-md transition-all duration-200 group"
    >
      <div className="flex items-start gap-3">
        <div
          className="w-10 h-10 flex-shrink-0 rounded-lg flex items-center justify-center overflow-hidden"
          style={{
            backgroundColor: showRealFavicon
              ? "#ffffff"
              : fallbackColor
              ? `${fallbackColor}15`
              : "#F3F4F6",
          }}
        >
          {/* 真实 favicon（加载成功时显示，使用绝对定位叠加，避免切换闪烁） */}
          {!forceFallback && faviconSources[currentFaviconIdx] && (
            <NextImage
              key={`${domain}-${currentFaviconIdx}`}
              src={faviconSources[currentFaviconIdx]}
              alt={name}
              width={28}
              height={28}
              className={`w-7 h-7 object-contain transition-opacity duration-300 ${
                faviconLoaded ? "opacity-100" : "opacity-0 absolute"
              }`}
              onLoad={() => setFaviconLoaded(true)}
              onError={handleFaviconError}
              unoptimized
            />
          )}
          {/* fallback 图标（先显示，favicon 成功后隐藏） */}
          {(!faviconLoaded || forceFallback) &&
            (FallbackComponent ? (
              <FallbackComponent size={22} color={fallbackColor} />
            ) : (
              <span className="text-sm font-bold uppercase text-gray-400">
                {name.slice(0, 1)}
              </span>
            ))}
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