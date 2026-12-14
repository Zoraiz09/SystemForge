import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SystemForge — AI Cloud Architecture & Deployment Planner",
  description:
    "Describe the software you want to build. SystemForge designs its architecture, maps it to AWS, Azure and Google Cloud, compares costs and generates Terraform.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="bg-bg text-fg min-h-full">
        {children}
        {/* Vercel Web Analytics (visitors) + Speed Insights (real-user Core Web Vitals) */}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
