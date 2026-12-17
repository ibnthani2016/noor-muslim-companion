import type { Metadata, Viewport } from "next";
import { outfitSans, amiriFont } from "./fonts";
import "./globals.css";

const basePath = process.env.GITHUB_ACTIONS === "true" ? "/noor-muslim-companion" : "";

export const metadata: Metadata = {
  title: "Noor - Muslim Daily Companion",
  description:
    "Offline-first Prayer Times, Qibla Compass, Holy Quran with Mushaf & Tajweed, Daily Adhkar, and Zakat Calculator.",
  manifest: `${basePath}/manifest.json`,
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Noor",
  },
  icons: {
    icon: [
      { url: `${basePath}/icons/icon-192.png`, sizes: "192x192", type: "image/png" },
      { url: `${basePath}/icons/icon-512.png`, sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: `${basePath}/icons/apple-touch-icon.png`, sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8fafc" },
    { media: "(prefers-color-scheme: dark)", color: "#020617" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const coreFontVariables = `${outfitSans.variable} ${amiriFont.variable}`;

  return (
    <html
      lang="en"
      className={`${coreFontVariables} h-full antialiased dark`}
      suppressHydrationWarning
    >
      <body
        className="min-h-dvh bg-slate-950 text-white flex flex-col font-sans overflow-x-hidden select-text"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
