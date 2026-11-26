import type { NextConfig } from "next";

const rawBackend = (process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001")
  .trim()
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${rawBackend}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
