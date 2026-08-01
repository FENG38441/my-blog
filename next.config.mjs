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
      { protocol: "https", hostname: "pub-xxxxxxxx.r2.dev" },
      // ResourceCard favicon CDN sources
      { protocol: "https", hostname: "favicon.im" },
      { protocol: "https", hostname: "besticon-demo.herokuapp.com" },
      { protocol: "https", hostname: "icons.duckduckgo.com" },
      { protocol: "https", hostname: "www.google.com" },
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
    const cspHeader = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://www.youtube.com https://player.vimeo.com",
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

    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
