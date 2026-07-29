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
    ],
  },
  experimental: {
    // next-on-pages runtime instrumentation
    instrumentationHook: true,
  },
  transpilePackages: [],
  async redirects() {
    return [
      { source: '/', destination: '/home', permanent: true },
    ];
  },
};

export default nextConfig;
