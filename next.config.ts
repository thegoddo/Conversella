import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Builds plain files into `out`. The app needs no server, because browsers talk
  // to Gemini directly. Response headers are in `public/_headers`.
  output: "export",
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
