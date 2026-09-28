/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "picsum.photos" },
      { protocol: "https", hostname: "fastly.picsum.photos" },
      { protocol: "https", hostname: "i.ytimg.com" },
      { protocol: "https", hostname: "img.youtube.com" },
      { protocol: "https", hostname: "*.googleapis.com" },
      { protocol: "https", hostname: "avatars.githubusercontent.com" },
      { protocol: "https", hostname: "gitee.com" },
      { protocol: "https", hostname: "pub-xxxxxxxx.r2.dev" },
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
    const allowDevEval = process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "";
    const cspHeader = [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${allowDevEval} https://www.youtube.com https://player.vimeo.com`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' https: data: blob:",
      "font-src 'self' data:",
      "connect-src 'self' https: wss: wss:",
      "frame-src 'self' https://www.youtube.com https://player.vimeo.com",
      "frame-ancestors 'none'",
      "media-src 'self' https: blob:",
      "worker-src 'self' blob:",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "upgrade-insecure-requests",
      "block-all-mixed-content",
    ].join('; ');

    const securityHeaders = [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
      { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
      { key: 'Cross-Origin-Opener-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Cross-Origin-Resource-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Cross-Origin-Embedder-Policy', value: 'credentialless' },
      { key: 'X-Permitted-Cross-Domain-Policies', value: 'none' },
      { key: 'X-DNS-Prefetch-Control', value: 'off' },
      { key: 'X-WebKit-CSP', value: cspHeader },
      { key: 'Content-Security-Policy', value: cspHeader },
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
