// next.config.ts
import type { NextConfig } from "next";
import withPWA from "@ducanh2912/next-pwa";

const nextConfig: NextConfig = {
  // Public, non-secret indicator used to disable production verification in Preview.
  env: { NEXT_PUBLIC_MANUAL_PREVIEW: process.env.VERCEL_ENV === 'preview' ? '1' : '0' },
  async headers() {
    return [
      { source: '/payment', headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }, { key: 'Cache-Control', value: 'no-store' }] },
      { source: '/thank-you', headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }, { key: 'Cache-Control', value: 'no-store' }] },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'cdn.sanity.io',
        port: '',
        pathname: '/images/**',
      },
    ],
  },
  // 🚀 PERBAIKAN: Objek turbopack diletakkan di root sesuai instruksi log eror Next.js 16
  turbopack: {},
};

export default withPWA({
  dest: "public",
  cacheOnFrontEndNav: false,
  aggressiveFrontEndNavCaching: false,
  extendDefaultRuntimeCaching: true,
  workboxOptions: { runtimeCaching: [{
    urlPattern: ({ sameOrigin, url }) => sameOrigin && (/^\/(payment|thank-you|pay-qris|studio)(\/|$)/.test(url.pathname) || url.pathname === '/api/payment-status'),
    handler: 'NetworkOnly',
    method: 'GET',
  }] },
  reloadOnOnline: true,
  disable: process.env.NODE_ENV === "development",
})(nextConfig);