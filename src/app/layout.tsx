import type { Metadata, Viewport } from "next";
import {
  Outfit,
  Geist_Mono,
  Amiri,
  Scheherazade_New,
  Noto_Naskh_Arabic,
  Noto_Nastaliq_Urdu,
  Cairo,
} from "next/font/google";
import "./globals.css";

const outfitSans = Outfit({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const amiriFont = Amiri({
  variable: "--font-amiri",
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  display: "swap",
});

const scheherazadeFont = Scheherazade_New({
  variable: "--font-scheherazade",
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  display: "swap",
});

const notoNaskhFont = Noto_Naskh_Arabic({
  variable: "--font-noto-naskh",
  subsets: ["arabic"],
  weight: ["400", "600", "700"],
  display: "swap",
});

const nastaliqFont = Noto_Nastaliq_Urdu({
  variable: "--font-nastaliq",
  subsets: ["arabic"],
  weight: ["400", "700"],
  display: "swap",
});

const cairoFont = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  weight: ["400", "600", "700"],
  display: "swap",
});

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
  const fontVariables = [
    outfitSans.variable,
    geistMono.variable,
    amiriFont.variable,
    scheherazadeFont.variable,
    notoNaskhFont.variable,
    nastaliqFont.variable,
    cairoFont.variable,
  ].join(" ");

  return (
    <html
      lang="en"
      className={`${fontVariables} h-full antialiased dark`}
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
