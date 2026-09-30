"use client";

import { useState } from "react";
import Image from "next/image";
import { FaExternalLinkAlt } from "react-icons/fa";
import { BrandIcon } from "./BrandIcon";

interface ResourceCardProps {
  name: string;
  description: string;
  url: string;
  icon?: string;
}

const officialVectorIconMap: Record<string, string> = {
  "google.com": "SiGoogle",
  "gemini.google.com": "SiGooglegemini",
  "chatgpt.com": "SiChatgpt",
  "tiktok.com": "SiTiktok",
  "youtube.com": "SiYoutube",
  "instagram.com": "SiInstagram",
  "facebook.com": "SiFacebook",
  "x.com": "SiX",
  "pinterest.com": "SiPinterest",
  "threads.com": "SiThreads",
  "linkedin.com": "SiLinkedin",
  "telegram.org": "SiTelegram",
  "github.com": "SiGithub",
  "gitee.com": "SiGitee",
  "deepseek.com": "SiDeepseek",
  "qwen.ai": "SiQwen",
  "minimaxi.com": "SiMinimax",
  "cloudflare.com": "SiCloudflare",
  "resend.com": "SiResend",
  "bilibili.com": "SiBilibili",
  "baidu.com": "SiBaidu",
  "xiaohongshu.com": "SiXiaohongshu",
  "kuaishou.com": "SiKuaishou",
  "weixin.qq.com": "SiWechat",
};

// Brand assets supplied by the official sites and bundled locally.
const officialLocalLogoMap: Record<string, string> = {
  "chat.sensetime.hk": "/logos/official/chat_sensetime_hk.png",
  "chatgpt.com": "/logos/official/chatgpt_com.png",
  "openrouter.ai": "/logos/official/openrouter_ai.png",
  "paypal.com": "/logos/official/paypal_com.png",
  "pay.macaupass.com": "/logos/official/pay_macaupass_com.png",
  "whatsapp.com": "/logos/official/whatsapp_com.svg",
  "oracle.com": "/logos/official/oracle_com.png",
  "grok.com": "/logos/official/grok_com.png",
  "facebook.com": "/logos/official/facebook_com.png",
  "gemini.google.com": "/logos/official/gemini_google_com.png",
  "google.com": "/logos/official/google_com.png",
  "search.google.com": "/logos/official/google_search_console_com.svg",
  "adsense.google.com": "/logos/official/adsense_google_com.png",
  "mail.google.com": "/logos/official/gmail_google_com.png",
  "instagram.com": "/logos/official/instagram_com.png",
  "threads.com": "/logos/official/threads_net.png",
  "threads.net": "/logos/official/threads_net.png",
  "tiktok.com": "/logos/official/tiktok_com.jpg",
  "ulifestyle.com.hk": "/logos/official/ulifestyle_com_hk.png",
  "x.com": "/logos/official/x_com.png",
  "youtube.com": "/logos/official/youtube_com.png",
  "tapnow.ai": "/logos/official/tapnow_ai.png",
  "xiaohongshu.com": "/logos/official/xiaohongshu_com.png",
  "bilibili.com": "/logos/official/bilibili_com.jpg",
  "civitai.com": "/logos/official/civitai_com.png",
  "xinquyun.com": "/logos/official/xinquyun_com.ico",
  "dashboard.thordata.com": "/logos/official/thordata_com.ico",
  "thordata.com": "/logos/official/thordata_com.ico",
  "ipdodo.com": "/logos/official/ipdodo_com.ico",
  "jiaotuai.cn": "/logos/official/jiaotuai_cn.ico",
  "chanxuan.com": "/logos/official/chanxuan_com.png",
  "tvcbook.com": "/logos/official/tvcbook_com.ico",
  "xfdyorder.zzbtool.com": "/logos/official/xfdyorder_zzbtool_com.png",
  "lookae.com": "/logos/official/lookae_com.ico",
  "creators.dify.ai": "/logos/official/creators_dify_ai.png",
  "skillhub.cn": "/logos/official/skillhub_cn.png",
};

// Icons declared by each official site. Prefer the official site's own SVG
// when available; otherwise use its favicon asset directly.
const officialLogoUrlMap: Record<string, string> = {
  "chat.sensetime.hk":
    "https://sensechat-app-oss.aoss.cn-sh-01.sensecoreapi-oss.cn/chat/prod/wb/favicon_hk.png",
  "ulifestyle.com.hk": "https://www.ulifestyle.com.hk/favicon.ico",
  "adspower.com": "https://www.adspower.com/favicon.ico",
  "easyboss.com":
    "https://www.easyboss.com/api/app/views/static/img/home_new/favicon.ico",
  "91miaoshou.com": "https://www.91miaoshou.com/ms1.ico",
  "erp.91miaoshou.com":
    "https://res-erp-ssr-c1.91miaoshou.com/favicon.ico",
  "dztool.shuaishou.com": "https://dztool.shuaishou.com/favicon.ico",
  "sc.scm121.com":
    "https://assets.sursung.com/activity/20240529/51AA7ABCC0D64D6C8A4533B8F4EFDD941716966342698.ico",
  "5sim.net": "https://5sim.net/favicon-32x32.png",
  "tapnow.ai": "https://www.tapnow.ai/favicon.ico",
  "lovart.ai": "https://www.lovart.ai/favicon.ico",
  "runninghub.cn": "https://www.runninghub.cn/favicon.ico?v=1.4",
  "app.runwayml.com": "https://app.runwayml.com/favicon.ico",
  "civitai.com": "https://civitai.com/favicon.ico",
  "tongyi.aliyun.com":
    "https://img.alicdn.com/imgextra/i4/O1CN01Qd3F9s1ilWmLJo56P_!!6000000004453-55-tps-51-51.svg",
  "yuanbao.tencent.com":
    "https://static.yuanbao.tencent.com/m/yuanbao-web/favicon_new@32.png",
  "doubao.com":
    "https://lf-flow-web-cdn.doubao.com/obj/flow-doubao/doubao/chat/favicon-doubao.png",
  "xyq.jianying.com":
    "https://sf16-web-tos-buz.capcutstatic.com/obj/capcut-web-buz-sg/cc4b_web/logo-white-64.ico",
  "jimeng.jianying.com":
    "https://lf3-lv-buz.vlabstatic.com/obj/image-lvweb-buz/common/images/dreamina-v1.ico",
  "aic.oceanengine.com":
    "https://p3-aic-static.byteimg.com/tos-cn-i-bgswn1iqqi/aic-logo.svg~tplv-bgswn1iqqi-image.image",
  "soundviewai.com": "https://soundviewai.com/logo.svg",
  "vidu.cn": "https://www.vidu.cn/logo.svg",
  "klingai.com": "https://klingai.com/favicon.ico",
  "rhtv.runninghub.cn":
    "https://rhtv.runninghub.cn/project/favicon.ico?v=1.4",
  "cnblogs.com": "https://assets.cnblogs.com/favicon_v3_3.svg",
  "cnb.cool": "https://cnb.cool/images/favicon.svg",
  "finevoice.ai": "https://finevoice.ai/favicon.ico",
  "tunee.ai": "https://www.tunee.ai/favicon/favicon-32x32.png",
  "douyin.com":
    "https://lf1-cdn-tos.bytegoofy.com/goofy/ies/douyin_web/public/favicon.ico",
  "yixiaoer.cn": "https://www.yixiaoer.cn/web/favicon.png",
  "fxg.jinritemai.com": "https://fxg.jinritemai.com/favicon.ico",
  "seller.kuajingmaihuo.com":
    "https://seller.kuajingmaihuo.com/favicon",
  "weibo.com": "https://weibo.com/favicon.ico",
  "baijiahao.baidu.com": "https://bjhstatic.cdn.bcebos.com/favicon.ico",
  "community.adobe.com":
    "https://uploads-us-west-2.insided.com/adobedme-en/attachment/508512da-2279-4eac-bec7-67fe0e26566b.png",
  "cgzy.net":
    "https://www.cgzy.net/wp-content/uploads/2022/05/1655377302-0ae6d9c0f0aa7b3-32x32.png",
  "etax.chinatax.gov.cn":
    "https://www.chinatax.gov.cn/chinatax/xhtml/New_chinatax/static/2023/images/public/header_logo.png",
  "guangdong.chinatax.gov.cn":
    "https://guangdong.chinatax.gov.cn/gdsw/xhtml/images/public/header_logo.png?v=1",
  "chinatax.gov.cn":
    "https://www.chinatax.gov.cn/chinatax/xhtml/New_chinatax/static/2023/images/public/header_logo.png",
  "cloud.tencent.com":
    "https://cloudcache.tencent-cloud.com/qcloud/favicon.ico?t=201902181234",
  "pages.edgeone.ai": "https://pages.edgeone.ai/favicon.ico",
  "volcengine.com":
    "https://portal.volccdn.com/obj/volcfe/misc/favicon.png",
};
function getDomain(url: string): string {
  try {
    if (!url.startsWith("http")) return "";
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

function getOfficialIconSources(domain: string): string[] {
  return [officialLocalLogoMap[domain], officialLogoUrlMap[domain]].filter(
    Boolean,
  );
}

function OfficialResourceLogo({
  domain,
  name,
}: {
  domain: string;
  name: string;
}) {
  const [sourceIndex, setSourceIndex] = useState(0);
  const sources = getOfficialIconSources(domain);
  const source = sources[sourceIndex];

  const labels = domain.split(".").filter(Boolean);
  let vectorIconKey: string | undefined;
  for (let start = 0; start < labels.length; start += 1) {
    const candidate = labels.slice(start).join(".");
    if (officialVectorIconMap[candidate]) {
      vectorIconKey = officialVectorIconMap[candidate];
      break;
    }
  }

  if (source) {
    return (
      <Image
        key={source}
        src={source}
        alt=""
        width={24}
        height={24}
        unoptimized
        className="h-6 w-6 object-contain"
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setSourceIndex((index) => index + 1)}
      />
    );
  }

  if (vectorIconKey) {
    return <BrandIcon name={vectorIconKey} size={24} />;
  }

  return (
    <span className="text-sm font-bold uppercase text-gray-500">
      {name.slice(0, 1)}
    </span>
  );
}

export default function ResourceCard({ name, description, url }: ResourceCardProps) {
  const isExternal = url.startsWith("http");
  const domain = getDomain(url);

  return (
    <a
      href={url}
      target={isExternal ? "_blank" : undefined}
      rel={isExternal ? "noopener noreferrer" : undefined}
      className="block p-4 bg-white border border-gray-200 rounded-lg hover:border-primary hover:shadow-md transition-all duration-200 group"
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 flex-shrink-0 rounded-lg flex items-center justify-center bg-white border border-gray-100">
          {domain ? (
            <OfficialResourceLogo domain={domain} name={name} />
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
