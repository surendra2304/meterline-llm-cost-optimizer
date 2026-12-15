import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Meterline Cost Optimizer — Stop overpaying for LLM APIs",
  description:
    "Free tool: describe your LLM workload, see what you spend today, which cheaper models meet your quality bar, and how much prompt caching, batch pricing, routing and Meterline committed capacity would save you.",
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
