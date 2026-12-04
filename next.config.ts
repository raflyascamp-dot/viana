import type { NextConfig } from "next";

// GitHub Pages serves this project under /viana. The deploy workflow sets
// NEXT_PUBLIC_BASE_PATH; local dev leaves it empty so the app runs at /.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  // Static HTML export for GitHub Pages (output goes to ./out).
  // cacheComponents and partialPrefetching are not supported with static exports.
  output: "export",
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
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
