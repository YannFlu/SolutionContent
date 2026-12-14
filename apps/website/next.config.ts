import path from "node:path";
import type { NextConfig } from "next";

const config: NextConfig = {
  output: process.env.SC_STANDALONE === "1" ? "standalone" : undefined,
  outputFileTracingRoot: path.join(import.meta.dirname, "../.."),
  transpilePackages: ["@solutioncontent/design"],
  poweredByHeader: false,
  // Adressen wie bei WordPress mit abschliessendem «/» (bestehende URLs bleiben gleich).
  trailingSlash: true,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
};

export default config;
