import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static HTML export for Netlify (all routes are already SSG).
  output: "export",
  // So /groups serves out/groups/index.html (Netlify-friendly).
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  // Allow live preview hosts (tunnel / 127.0.0.1) to load client JS in dev.
  // Without this, React never hydrates and toggles appear dead.
  allowedDevOrigins: [
    "127.0.0.1",
    "localhost",
    "*.trycloudflare.com",
  ],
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
