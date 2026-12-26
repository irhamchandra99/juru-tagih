import path from "node:path";
import type { NextConfig } from "next";

const root = path.join(import.meta.dirname, "..");

const nextConfig: NextConfig = {
  // Package workspace dikirim sebagai TypeScript mentah, jadi Next.js yang mengompilasi.
  transpilePackages: [
    "@juru-tagih/backend-agent",
    "@juru-tagih/backend-data",
    "@juru-tagih/shared",
  ],
  // Root monorepo, supaya file di luar folder frontend ikut terbaca.
  turbopack: { root },
  outputFileTracingRoot: root,
};

export default nextConfig;
