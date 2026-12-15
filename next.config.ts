import type { NextConfig } from "next";

// Static export so Day 1 can ship on GitHub Pages with no server.
// Server routes (/api/intake, /api/leads) land with the Vercel deploy
// (see ARCHITECTURE.md); until then the intake falls back to the manual
// form, exactly as the brief requires.
const isPages = process.env.DEPLOY_TARGET === "gh-pages";

const nextConfig: NextConfig = {
  output: "export",
  basePath: isPages ? "/meterline-llm-cost-optimizer" : "",
  images: { unoptimized: true },
};

export default nextConfig;
