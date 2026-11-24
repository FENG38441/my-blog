import type { MetadataRoute } from "next";
import { getCreatorArticlesAsync, getCreatorVideosAsync } from "@/lib/data";
import { SITE_URL } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // 未配置站点域名时不生成 sitemap（避免绝对 URL 无效）
  if (!SITE_URL) return [];

  const [articles, videos] = await Promise.all([
    getCreatorArticlesAsync(),
    getCreatorVideosAsync(),
  ]);

  const staticPages: MetadataRoute.Sitemap = [
    // 首页：根路径现在是真页面（不再是 307 跳 /about），列入 sitemap
    { url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1.0 },
    { url: `${SITE_URL}/works`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/works/articles`, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/resources`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${SITE_URL}/contact`, changeFrequency: "monthly", priority: 0.5 },
  ];
  // 注：/about 内容与首页一致且 canonical 指向 /，故不再列入 sitemap，避免重复收录

  const articlePages: MetadataRoute.Sitemap = articles.map((a) => ({
    url: `${SITE_URL}/works/articles/${a.slug}`,
    lastModified: a.date,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  const videoPages: MetadataRoute.Sitemap = videos.map((v) => ({
    url: `${SITE_URL}/videos/${v.id}`,
    lastModified: v.date,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  return [...staticPages, ...articlePages, ...videoPages];
}
