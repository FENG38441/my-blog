import type { MetadataRoute } from "next";

/**
 * 生成 sitemap.xml —— 让搜索引擎和手机浏览器识别这是一个"正规"站点
 * （夸克/UC/QQ 浏览器等手机端风险判断会参考站点收录量）
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://www.bfbrion.top";
  const now = new Date();
  const lastmod = now.toISOString().split("T")[0] + "T00:00:00.000Z";

  // 主站静态路由
  const staticRoutes = [
    "",
    "/home",
    "/works",
    "/resources",
    "/contact",
    "/profile",
    "/login",
  ];

  return [
    ...staticRoutes.map((p) => ({
      url: `${base}${p}`,
      lastModified: lastmod,
      changeFrequency: "weekly" as const,
      priority: p === "" || p === "/home" ? 1.0 : 0.8,
    })),
    // 多语言版本（实际按你的 i18n 路由决定，占位保证 sitemap 合规）
    { url: `${base}/en/`, lastModified: lastmod, changeFrequency: "weekly", priority: 0.6 },
    { url: `${base}/hk/`, lastModified: lastmod, changeFrequency: "weekly", priority: 0.6 },
  ];
}
