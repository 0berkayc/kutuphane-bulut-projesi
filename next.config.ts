import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// İçerik Güvenliği Politikası (CSP). Next.js sayfa verisini satır içi betiklerle taşıdığı için
// script-src 'unsafe-inline' gerekiyor (nonce'lu katı CSP ayrı bir kurulum ister); geri kalan kısıtlar geçerli.
// upgrade-insecure-requests bilerek yok: bulutta site önce HTTP üzerinden açılacak.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https:", // kapak resimleri harici https adreslerinden gelebilir
  "font-src 'self' data:",
  `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'", // site başka bir sayfanın içine gömülemez (tıklama hırsızlığı)
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  // Docker için: çalışmak için gereken dosyaları .next/standalone altında tek klasörde toplar
  output: "standalone",
  // Proje kökü açıkça verilir (üst klasördeki başka bir package-lock.json'ı kök sanmasın)
  outputFileTracingRoot: process.cwd(),
  poweredByHeader: false, // "X-Powered-By: Next.js" bilgisini gizle
  devIndicators: false, // geliştirme modunda sol alttaki Next.js simgesini gizle (production'da zaten yok)
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
  turbopack: {
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
