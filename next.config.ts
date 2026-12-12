import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Images are only rendered from sources whose display rights are recorded
    // in the database. Remote hosts must be allow-listed here.
    remotePatterns: [
      { protocol: "https", hostname: "upload.wikimedia.org" },
      { protocol: "https", hostname: "*.supabase.co" },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
