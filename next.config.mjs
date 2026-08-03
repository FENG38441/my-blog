/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      // 仅保留实际会用到的外部图片源：
      // YouTube 视频缩略图、GitHub 头像、Google Fonts、自建 R2/CDN
      { protocol: "https", hostname: "i.ytimg.com" },
      { protocol: "https", hostname: "img.youtube.com" },
      { protocol: "https", hostname: "*.googleapis.com" },
      { protocol: "https", hostname: "avatars.githubusercontent.com" },
      { protocol: "https", hostname: "pub-xxxxxxxx.r2.dev" },
    ],
  },
  experimental: {
    // next-on-pages runtime instrumentation
    instrumentationHook: true,
  },
  transpilePackages: [],
  webpack: (config, { nextRuntime }) => {
    // Edge Runtime 中 fs/path 不可用，提供空 fallback
    // lib/db.ts / lib/engagement.ts 有运行时检测，优雅降级
    if (nextRuntime === "edge") {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
      };
    }
    return config;
  },
  async redirects() {
    return [
      { source: '/', destination: '/home', permanent: true },
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'bfbrion.top' }],
        destination: 'https://www.bfbrion.top/:path*',
        permanent: true,
      },
    ];
  },
  async headers() {
    // CSP：采用更"合规"的写法，避免手机浏览器风险评级
    // 说明：
    // - Next.js 生产构建默认不会使用 eval，因此移除 'unsafe-eval'
    // - 'unsafe-inline' 仍需保留，因为 Next 会注入少量内联脚本（react-refresh / preload）
    //   生产环境若后续完全不依赖内联，可进一步使用 nonce/hash 替代
    const cspHeader = [
      "default-src 'self' https: data: blob:",
      "script-src 'self' 'unsafe-inline' 'strict-dynamic' https://www.youtube.com https://player.vimeo.com https://www.googletagmanager.com https://www.google-analytics.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "img-src 'self' https: data: blob:",
      "font-src 'self' https://fonts.gstatic.com data:",
      "connect-src 'self' https: wss:",
      "frame-src 'self' https://www.youtube.com https://player.vimeo.com",
      "frame-ancestors 'none'",
      "media-src 'self' https: blob:",
      "worker-src 'self' blob:",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "manifest-src 'self'",
      "prefetch-src 'self' https:",
      "upgrade-insecure-requests",
      "block-all-mixed-content",
      "report-uri https://csp-report.bfbrion.top/report",
    ].join('; ');

    const securityHeaders = [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), interest-cohort=(), browsing-topics=()' },
      // HSTS：max-age=2 年 + includeSubDomains（preload 需手动提交 hstspreload.org）
      { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
      { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
      { key: 'Cross-Origin-Resource-Policy', value: 'cross-origin' },
      { key: 'Cross-Origin-Embedder-Policy', value: 'unsafe-none' },
      { key: 'X-Permitted-Cross-Domain-Policies', value: 'master-only' },
      { key: 'X-DNS-Prefetch-Control', value: 'on' },
      { key: 'X-WebKit-CSP', value: cspHeader },
      { key: 'Content-Security-Policy', value: cspHeader },
    ];

    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
      {
        // 静态资源额外的强缓存头（防止手机浏览器加载异常）
        source: '/_next/static/(.*)',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      {
        source: '/(.*).(png|jpg|jpeg|webp|gif|svg|ico|woff2|woff|ttf)',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=86400' },
        ],
      },
    ];
  },
};

export default nextConfig;
