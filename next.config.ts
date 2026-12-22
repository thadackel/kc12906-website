import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/api/gallery": ["./node_modules/@img/sharp-libvips-linux-x64/lib/**/*"],
  },
  turbopack: {
    root: process.cwd(),
  },
};

export default nextConfig;
