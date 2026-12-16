import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(
    "https://surendra2304.github.io/meterline-llm-cost-optimizer/",
  ),
  title: "Meterline Cost Optimizer — Stop overpaying for LLM APIs",
  description:
    "Free tool: describe your LLM workload, see what you spend today, which cheaper models meet your quality bar, and how much prompt caching, batch pricing, routing and Meterline committed capacity would save you.",
  openGraph: {
    title: "Meterline Cost Optimizer — Stop overpaying for LLM APIs",
    description:
      "See what you spend on LLM APIs today, which cheaper models meet your quality bar, and what caching, batch pricing and routing would save you. Free, no login.",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Meterline Cost Optimizer — Stop overpaying for LLM APIs",
    description:
      "Free LLM API cost audit: current spend, cheaper qualifying models, and the savings from caching, batch pricing and routing.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#175cd3",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
