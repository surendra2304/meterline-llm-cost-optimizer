import type { NextConfig } from "next";

// Two deploy targets from one codebase:
// - Vercel (default): full Next.js server, so /api/intake runs as a
//   route handler with GEMINI_API_KEY in environment variables.
// - GitHub Pages (DEPLOY_TARGET=gh-pages): static export only. There
//   is no server, so /api/intake does not exist there and the UI falls
//   back to the manual form — exactly the brief's required fallback.
const isPages = process.env.DEPLOY_TARGET === "gh-pages";

const nextConfig: NextConfig = {
  ...(isPages
    ? { output: "export" as const, basePath: "/meterline-llm-cost-optimizer" }
    : {}),
  images: { unoptimized: true },
};

export default nextConfig;
