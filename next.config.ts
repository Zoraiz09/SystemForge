import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Emit a self-contained server in .next/standalone so the app can be
  // packaged as a small Docker image (see Dockerfile). Vercel ignores this.
  output: "standalone",
};

export default nextConfig;
