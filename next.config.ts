import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The Docker image asks for a small server with only the files it needs. See Dockerfile.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Unsplash resizes and converts its own photos, so requests go straight to its CDN.
    loader: "custom",
    loaderFile: "./src/lib/unsplash-loader.ts",
    // A short list, so that more requests hit sizes the CDN has already made.
    imageSizes: [128, 256, 400],
    deviceSizes: [640, 960, 1440, 2048],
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
