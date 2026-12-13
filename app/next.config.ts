import type { NextConfig } from "next";

// The mock CamDX gateway runs on port 4000. The app forwards /gw/... to it, so a
// phone or a shared link only needs to reach the app (port 3000).
const GATEWAY_INTERNAL = process.env.CAMDX_GATEWAY_INTERNAL ?? "http://localhost:4000";

const nextConfig: NextConfig = {
  async rewrites() {
    return [{ source: "/gw/:path((?!admin/).*)", destination: `${GATEWAY_INTERNAL}/:path` }];
  },
};

export default nextConfig;
