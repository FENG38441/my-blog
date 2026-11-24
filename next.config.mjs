/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // VideoCard width=600, 详情页 og:image width=1200
    imageSizes: [600, 1200],
    remotePatterns: [
      { protocol: "https", hostname: "picsum.photos" },
      { protocol: "https", hostname: "fastly.picsum.photos" },
      { protocol: "https", hostname: "i.ytimg.com" },
      { protocol: "https", hostname: "img.youtube.com" },
      { protocol: "https", hostname: "*.googleapis.com" },
      { protocol: "https", hostname: "avatars.githubusercontent.com" },
      { protocol: "https", hostname: "gitee.com" },
      { protocol: "https", hostname: "pub-xxxxxxxx.r2.dev" },
      // B站 CDN（封面图、视频截图）- 精确域名（通配符可能不生效）
      { protocol: "https", hostname: "i1.hdslb.com" },
      { protocol: "https", hostname: "i0.hdslb.com" },
      { protocol: "https", hostname: "i2.hdslb.com" },
      { protocol: "https", hostname: "i3.hdslb.com" },
      { protocol: "https", hostname: "i4.hdslb.com" },
      { protocol: "https", hostname: "http://i1.hdslb.com" },
      // YouTube 缩略图 CDN
      { protocol: "https", hostname: "img.youtube.com" },
      { protocol: "https", hostname: "i.ytimg.com" },
    ],
  },
  transpilePackages: [],
  async redirects() {
    return [
      { source: '/home', destination: '/', permanent: true },
      // 裸域 → www。host 必须锚定（OpenNext 用 RegExp.test 匹配，
      // 不锚定会误伤 www.bfbrion.top 造成重定向死循环）
      {
        source: '/',
        has: [{ type: 'host', value: '^bfbrion\\.top$' }],
        destination: 'https://www.bfbrion.top/',
        permanent: true,
      },
      {
        source: '/:path*',
        has: [{ type: 'host', value: '^bfbrion\\.top$' }],
        destination: 'https://www.bfbrion.top/:path*',
        permanent: true,
      },
    ];
  },
  async headers() {
    // CSP（含每请求 nonce）已迁移至 middleware（SEC-001），此处仅保留静态安全头
    const securityHeaders = [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      // ⚠️ 故意不设 X-Frame-Options！
      // 我们用 CSP frame-src 控制「我能嵌入谁」+ frame-ancestors 控制「谁能嵌入我」
      // X-Frame-Options DENY 是 CSP 之前的古董头，会和 CSP frame-src 冲突
      // （浏览器遇到两者时会优先用 X-Frame-Options DENY，导致所有 iframe 全被拒）
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
      { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
      // ⚠️ COOP/COEP/CORP 设为最宽松
      // 跨域视频 iframe（B站/YouTube）内部需要加载各自 CDN 的视频流、JS、字体
      // strict-origin-when-cross-origin / credentialless 会把这些子资源拦掉 → 黑屏
      // 我们不是需要 SharedArrayBuffer 的站点，这些头可以放最宽松
      { key: 'Cross-Origin-Opener-Policy', value: 'unsafe-none' },
      { key: 'Cross-Origin-Resource-Policy', value: 'cross-origin' },
      { key: 'Cross-Origin-Embedder-Policy', value: 'unsafe-none' },
      { key: 'X-Permitted-Cross-Domain-Policies', value: 'none' },
      { key: 'X-DNS-Prefetch-Control', value: 'off' },
    ];

    const htmlCacheControl = 'public, s-maxage=60, stale-while-revalidate=300';

    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
      {
        source: '/:path*',
        has: [{ type: 'header', key: 'accept', value: '.*text/html.*' }],
        headers: [
          { key: 'Cache-Control', value: htmlCacheControl },
        ],
      },
      {
        source: '/',
        has: [{ type: 'header', key: 'accept', value: '.*text/html.*' }],
        headers: [
          { key: 'Cache-Control', value: htmlCacheControl },
        ],
      },
    ];
  },
};

export default nextConfig;
