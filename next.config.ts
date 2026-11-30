import type { NextConfig } from "next";

const defaultBackend =
  process.env.VERCEL === "1" || process.env.NODE_ENV === "production"
    ? "https://absee-be.vercel.app"
    : "http://localhost:3001";

const rawBackend = (process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || defaultBackend)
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
