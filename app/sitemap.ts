import type { MetadataRoute } from "next";
import { getCreatorArticlesAsync, getCreatorVideosAsync } from "@/lib/data";
import { SITE_URL } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [articles, videos] = await Promise.all([
    getCreatorArticlesAsync(),
    getCreatorVideosAsync(),
  ]);

  const staticPages: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/works`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/works/articles`, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/works/videos`, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/resources`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${SITE_URL}/about`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/contact`, changeFrequency: "monthly", priority: 0.5 },
  ];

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
