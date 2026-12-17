import {
  Outfit,
  Amiri,
  Scheherazade_New,
  Noto_Naskh_Arabic,
  Noto_Nastaliq_Urdu,
  Cairo,
} from "next/font/google";
import type { ArabicFontId } from "@/types";

export const outfitSans = Outfit({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  display: "swap",
  preload: true,
});

export const amiriFont = Amiri({
  variable: "--font-amiri",
  subsets: ["arabic"],
  weight: ["400", "700"],
  display: "swap",
  preload: false,
});

export const scheherazadeFont = Scheherazade_New({
  variable: "--font-scheherazade",
  subsets: ["arabic"],
  weight: ["400", "700"],
  display: "swap",
  preload: false,
});

export const notoNaskhFont = Noto_Naskh_Arabic({
  variable: "--font-noto-naskh",
  subsets: ["arabic"],
  weight: ["400", "700"],
  display: "swap",
  preload: false,
});

export const nastaliqFont = Noto_Nastaliq_Urdu({
  variable: "--font-nastaliq",
  subsets: ["arabic"],
  weight: ["400", "700"],
  display: "swap",
  preload: false,
});

export const cairoFont = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic"],
  weight: ["400", "600", "700"],
  display: "swap",
  preload: false,
});

export const ARABIC_FONT_VARIABLES: Record<ArabicFontId, string> = {
  amiri: amiriFont.variable,
  uthmani: scheherazadeFont.variable,
  naskh: notoNaskhFont.variable,
  nastaliq: nastaliqFont.variable,
  cairo: cairoFont.variable,
};

export const ALL_OPTIONAL_ARABIC_VARIABLES = [
  scheherazadeFont.variable,
  notoNaskhFont.variable,
  nastaliqFont.variable,
  cairoFont.variable,
].join(" ");
