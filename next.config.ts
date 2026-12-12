import type { NextConfig } from "next";

/**
 * RTÜ ÖBS — Next.js yapılandırması
 *
 * Not: Bu proje oturum (cookie) ve canlı PostgreSQL verisi ile çalışan,
 * tamamen istek-zamanlı (dynamic) bir uygulamadır. Bu nedenle
 * `cacheComponents` / `partialPrefetching` kapalı tutulur; sayfalar ve API
 * route'ları her istekte veritabanından güncel veriyi okur.
 */
const nextConfig: NextConfig = {
  transpilePackages: ["pg"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
