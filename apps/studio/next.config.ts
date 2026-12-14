import path from "node:path";
import type { NextConfig } from "next";

const config: NextConfig = {
  output: process.env.SC_STANDALONE === "1" ? "standalone" : undefined,
  outputFileTracingRoot: path.join(import.meta.dirname, "../.."),
  // Workspace-Pakete werden als TypeScript-Quellen eingebunden.
  transpilePackages: ["@solutioncontent/ai", "@solutioncontent/core", "@solutioncontent/database", "@solutioncontent/design"],
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default config;
