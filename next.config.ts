import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  outputFileTracingIncludes: { "/api/diagram/*": ["./assets/process-illustrations/*.png"], "/api/illustration/*": ["./assets/process-illustrations/*.png"] },
  async redirects() { return [{ source: "/process-library", destination: "/processes", permanent: true }]; },
};

export default nextConfig;
