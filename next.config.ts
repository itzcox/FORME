import type { NextConfig } from "next";
const config: NextConfig = {
  distDir: process.env.FORME_PAYPAL_TEST === "true" ? ".next-paypal-test" : ".next",
  poweredByHeader: false,
  outputFileTracingIncludes:{'/orders/*/invoice':['./public/fonts/NotoSans-Regular.ttf'],'/api/admin/paypal-me/*/confirm':['./public/fonts/NotoSans-Regular.ttf'],'/api/jobs/*':['./public/fonts/NotoSans-Regular.ttf']},
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "base-uri 'self'; object-src 'none'; frame-ancestors 'none'" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          ...(process.env.NODE_ENV==='production'&&process.env.APP_URL?.startsWith('https://')?[{key:'Strict-Transport-Security',value:'max-age=31536000'}]:[]),
        ],
      },
    ];
  },
};
export default config;
