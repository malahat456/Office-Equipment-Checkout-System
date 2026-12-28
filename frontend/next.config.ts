
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    webpackBuildWorker: false,
  },

  allowedDevOrigins: ["192.168.171.1"],
};

export default nextConfig;
