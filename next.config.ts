import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@react-pdf/renderer", "unpdf", "mammoth"],
  outputFileTracingIncludes: {
    "/api/**": ["./src/lib/pdf/fonts/**"],
  },
};

export default nextConfig;
