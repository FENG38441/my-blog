/**
 * URL 解析工具 —— 纯 TS，无 React 依赖，客户端/服务端都能用
 */

const BILIBILI_BV_RE = /BV[0-9A-Za-z]{10}/;

export function parseBilibili(input: string): { bvid: string } | null {
  const url = input.trim();
  if (!url) return null;

  const bvMatch = url.match(BILIBILI_BV_RE);
  if (bvMatch) return { bvid: bvMatch[0] };

  try {
    const u = new URL(url, "https://www.bilibili.com");
    const bvid = u.searchParams.get("bvid");
    if (bvid && BILIBILI_BV_RE.test(bvid)) return { bvid };
  } catch { /* 非法 URL 忽略 */ }

  return null;
}

const YT_ID_RE = /^[a-zA-Z0-9_-]{11}$/;
const YT_HOSTS = new Set([
  "www.youtube.com", "youtube.com", "m.youtube.com",
  "music.youtube.com", "youtu.be",
  "www.youtube-nocookie.com", "youtube-nocookie.com",
]);

export function parseYouTube(input: string): { id: string } | null {
  const url = input.trim();
  if (!url) return null;
  if (YT_ID_RE.test(url)) return { id: url };

  try {
    const u = new URL(url, "https://www.youtube.com");
    if (!YT_HOSTS.has(u.hostname)) return null;

    if (u.hostname === "youtu.be") {
      const id = u.pathname.replace(/^\/+/, "").split("/")[0];
      if (YT_ID_RE.test(id)) return { id };
    }

    const v = u.searchParams.get("v");
    if (v && YT_ID_RE.test(v)) return { id: v };

    const pathParts = u.pathname.split("/").filter(Boolean);
    const embedIdx = pathParts.findIndex(
      (p) => p === "embed" || p === "shorts" || p === "live"
    );
    if (embedIdx >= 0 && pathParts[embedIdx + 1] && YT_ID_RE.test(pathParts[embedIdx + 1])) {
      return { id: pathParts[embedIdx + 1] };
    }
  } catch { /* 非法 URL 忽略 */ }
  return null;
}

export function isPlatformLink(url: string): "bilibili" | "youtube" | null {
  if (!url) return null;
  if (parseBilibili(url)) return "bilibili";
  if (parseYouTube(url)) return "youtube";
  return null;
}
