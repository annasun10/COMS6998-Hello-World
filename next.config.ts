import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [new URL("https://images.unsplash.com/photo-1665399319700-90b454c69d1e?auto=format&fit=crop&w=1000&q=85")],
  },
};

export default nextConfig;
