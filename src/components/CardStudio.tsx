"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { CardTemplate, CardPalette } from "@/types";
import { ALL_OPTIONAL_ARABIC_VARIABLES } from "@/app/fonts";
import {
  DEFAULT_CARD_TEMPLATES,
  getRandomDialogueSuggestion,
  getRandomMemeSuggestion,
  MEME_FONT_OPTIONS,
  MEME_LAYOUT_FORMATS,
  MEME_STICKER_OPTIONS,
  MEME_TEXT_SUGGESTIONS,
  MemeLayoutFormat,
  MemeStickerId,
  StickerPlacement,
} from "@/data/cardTemplates";
import { fetchSurahDetail, SURAH_LIST } from "@/data/quranData";
import { stripTajweedTags } from "@/utils/tajweedRules";
import { showToast } from "@/components/ToastHost";
import {
  BookOpen,
  Download,
  Share2,
  Copy,
  Check,
  Sparkles,
  Smartphone,
  Square,
  Monitor,
  CheckCircle2,
  Image as ImageIcon,
  Loader2,
  Shuffle,
  X,
} from "lucide-react";

type CardAspectRatio = "square" | "story" | "wallpaper";
type GeometricPattern = "stars" | "arch" | "minimal";

const CANVAS_ARABIC_FONT_VARS: Record<string, string> = {
  amiri: "--font-amiri",
  uthmani: "--font-scheherazade",
  naskh: "--font-noto-naskh",
  nastaliq: "--font-nastaliq",
  cairo: "--font-cairo",
};

interface CardStudioProps {
  initialAyah?: {
    arabic: string;
    english: string;
    reference: string;
  };
}

const PALETTES: Record<CardPalette, { name: string; bgGradient: [string, string, string]; textColor: string; accentColor: string; border: string }> = {
  emerald: {
    name: "Emerald Oasis",
    bgGradient: ["#022c22", "#064e3b", "#021c15"],
    textColor: "#ecfdf5",
    accentColor: "#34d399",
    border: "rgba(52, 211, 153, 0.4)",
  },
  gold: {
    name: "Royal Makkah Gold",
    bgGradient: ["#1c1917", "#292524", "#0c0a09"],
    textColor: "#fef08a",
    accentColor: "#facc15",
    border: "rgba(250, 204, 21, 0.4)",
  },
  indigo: {
    name: "Midnight Laylatul Qadr",
    bgGradient: ["#090d16", "#1e1b4b", "#030712"],
    textColor: "#e0e7ff",
    accentColor: "#818cf8",
    border: "rgba(129, 140, 248, 0.4)",
  },
  crimson: {
    name: "Sunset Twilight",
    bgGradient: ["#2d060e", "#4c0519", "#1a0409"],
    textColor: "#ffe4e6",
    accentColor: "#fb7185",
    border: "rgba(251, 113, 133, 0.4)",
  },
  sand: {
    name: "Desert Medina Sand",
    bgGradient: ["#18181b", "#27272a", "#09090b"],
    textColor: "#f4f4f5",
    accentColor: "#d4d4d8",
    border: "rgba(212, 212, 216, 0.3)",
  },
};

export const CardStudio: React.FC<CardStudioProps> = ({ initialAyah }) => {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedTemplate, setSelectedTemplate] = useState<CardTemplate>(DEFAULT_CARD_TEMPLATES[0]);
  const [arabicText, setArabicText] = useState(initialAyah?.arabic || DEFAULT_CARD_TEMPLATES[0].arabicText);
  const [englishText, setEnglishText] = useState(initialAyah?.english || DEFAULT_CARD_TEMPLATES[0].englishText);
  const [attribution, setAttribution] = useState(initialAyah?.reference || DEFAULT_CARD_TEMPLATES[0].attribution);
  const [palette, setPalette] = useState<CardPalette>(DEFAULT_CARD_TEMPLATES[0].palette);
  const [aspectRatio, setAspectRatio] = useState<CardAspectRatio>("square");
  const [geometricPattern, setGeometricPattern] = useState<GeometricPattern>("stars");
  const [arabicScale, setArabicScale] = useState<number>(100);
  const [englishScale, setEnglishScale] = useState<number>(100);
  const [arabicCanvasFont, setArabicCanvasFont] = useState<string>("amiri");
  const [includeWatermark, setIncludeWatermark] = useState(true);
  const [copiedStatus, setCopiedStatus] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [fontRevision, setFontRevision] = useState(0);

  // Built-in Surah & Ayah picker state
  const [pickerSurah, setPickerSurah] = useState<number>(112);
  const [pickerAyah, setPickerAyah] = useState<number>(1);
  const [isLoadingAyah, setIsLoadingAyah] = useState<boolean>(false);

  // Optional local photo background (stays 100% on device, never uploaded)
  const [bgPhotoName, setBgPhotoName] = useState<string>("");
  const bgPhotoImgRef = useRef<HTMLImageElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  // Classic Meme Layouts, Random Suggestions & Decorative Vector Stickers
  const [layoutFormat, setLayoutFormat] = useState<MemeLayoutFormat>("card");
  const [memeTopText, setMemeTopText] = useState<string>(MEME_TEXT_SUGGESTIONS.top[1]);
  const [memeBottomText, setMemeBottomText] = useState<string>(MEME_TEXT_SUGGESTIONS.bottom[0]);
  const [dialogueLines, setDialogueLines] = useState<string[]>(() => [
    ...MEME_TEXT_SUGGESTIONS.dialogue[0],
  ]);
  const [memeFontId, setMemeFontId] = useState<"impact" | "sans" | "serif">("impact");
  const [memeTextColor, setMemeTextColor] = useState<string>("#FFFFFF");
  const [memeOutlineColor, setMemeOutlineColor] = useState<string>("#000000");
  const [activeStickers, setActiveStickers] = useState<MemeStickerId[]>([]);
  const [stickerPlacement, setStickerPlacement] = useState<StickerPlacement>("corners");

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const studioContainerRef = useRef<HTMLDivElement | null>(null);

  const selectedSurahMeta = SURAH_LIST.find((s) => s.number === pickerSurah) || SURAH_LIST[0];

  const handleLoadPickedAyah = async () => {
    if (isLoadingAyah) return;
    setIsLoadingAyah(true);
    try {
      const detail = await fetchSurahDetail(pickerSurah, "en.sahih", "alafasy", "quran-uthmani");
      const clampedAyah = Math.max(1, Math.min(detail.totalAyahs, pickerAyah));
      const found = detail.ayahs.find((a) => a.numberInSurah === clampedAyah) || detail.ayahs[0];
      if (found) {
        setArabicText(stripTajweedTags(found.textArabic));
        setEnglishText(found.textEnglish);
        setAttribution(`Surah ${detail.transliteration} (${detail.number}:${found.numberInSurah})`);
        showToast(`Loaded Surah ${detail.transliteration} ${detail.number}:${found.numberInSurah}`, "success");
      }
    } catch {
      showToast("Unable to load verse right now. Connect once or pick an offline Surah.", "error");
    } finally {
      setIsLoadingAyah(false);
    }
  };

  const handleSelectLocalPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        bgPhotoImgRef.current = img;
        setBgPhotoName(file.name);
        setFontRevision((r) => r + 1);
        showToast("Local photo applied with automatic readability scrim.", "success");
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleClearLocalPhoto = () => {
    bgPhotoImgRef.current = null;
    setBgPhotoName("");
    setFontRevision((r) => r + 1);
  };

  // If initialAyah is provided, load it
  useEffect(() => {
    if (!initialAyah) return;
    const timerId = setTimeout(() => {
      setArabicText(initialAyah.arabic);
      setEnglishText(initialAyah.english);
      setAttribution(initialAyah.reference);
      setPalette("gold");
    }, 0);
    return () => clearTimeout(timerId);
  }, [initialAyah]);

  const handleSelectTemplate = (template: CardTemplate) => {
    setSelectedTemplate(template);
    setArabicText(template.arabicText);
    setEnglishText(template.englishText);
    setAttribution(template.attribution);
    setPalette(template.palette);
    if (template.category === "meme") {
      setMemeTopText(template.title);
      setMemeBottomText(template.englishText);
      if (layoutFormat === "card") {
        setLayoutFormat("classic");
      }
    }
  };

  const handleApplyRandomMeme = () => {
    if (layoutFormat === "dialogue") {
      setDialogueLines(getRandomDialogueSuggestion(dialogueLines[0]));
      showToast("Loaded a random Ramadan dialogue.", "success");
      return;
    }
    const suggestion = getRandomMemeSuggestion(memeTopText);
    setMemeTopText(suggestion.top);
    setMemeBottomText(suggestion.bottom);
    if (layoutFormat === "card") {
      setLayoutFormat("classic");
    }
    showToast("Applied a random Ramadan caption.", "success");
  };

  const toggleSticker = (id: MemeStickerId) => {
    setActiveStickers((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Resolve actual Next.js self-hosted font family names from CSS variables for Canvas 2D
  const resolveFontFamily = useCallback((cssVarName: string, fallback: string) => {
    if (typeof window === "undefined") return fallback;
    const el = studioContainerRef.current || document.documentElement;
    const val = getComputedStyle(el).getPropertyValue(cssVarName).trim();
    return val || fallback;
  }, []);

  // Load selected self-hosted Arabic font into document.fonts so Canvas 2D renders true calligraphy
  useEffect(() => {
    if (typeof document === "undefined" || !("fonts" in document)) return;
    let cancelled = false;
    const cssVar = CANVAS_ARABIC_FONT_VARS[arabicCanvasFont] || "--font-amiri";
    const resolvedArabic = resolveFontFamily(cssVar, "serif");
    const resolvedSans = resolveFontFamily("--font-geist-sans", "sans-serif");
    Promise.allSettled([
      document.fonts.load(`700 48px ${resolvedArabic}`, "بِسْمِ اللَّهِ"),
      document.fonts.load(`400 32px ${resolvedArabic}`, "بِسْمِ اللَّهِ"),
      document.fonts.load(`400 28px ${resolvedSans}`, "Noor Companion"),
      document.fonts.ready,
    ]).then(() => {
      if (!cancelled) setFontRevision((r) => r + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [arabicCanvasFont, resolveFontFamily]);

  // Render high-res card to HTML5 canvas
  const renderCardToCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const cssVar = CANVAS_ARABIC_FONT_VARS[arabicCanvasFont] || "--font-amiri";
    const resolvedArabicFont = resolveFontFamily(cssVar, "serif");
    const resolvedSansFont = resolveFontFamily("--font-geist-sans", "system-ui, sans-serif");

    // Dimensions: 1080x1080 (Square), 1080x1920 (Story 9:16), or 1920x1080 (Wallpaper 16:9)
    const width = aspectRatio === "wallpaper" ? 1920 : 1080;
    const height = aspectRatio === "story" ? 1920 : 1080;
    canvas.width = width;
    canvas.height = height;

    const currentPal = PALETTES[palette];

    // Background Gradient
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, currentPal.bgGradient[0]);
    gradient.addColorStop(0.5, currentPal.bgGradient[1]);
    gradient.addColorStop(1, currentPal.bgGradient[2]);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // Optional Local Device Photo Background with automatic dark readability scrim
    const bgPhoto = bgPhotoImgRef.current;
    if (bgPhoto && bgPhoto.naturalWidth > 0 && bgPhoto.naturalHeight > 0) {
      const coverScale = Math.max(width / bgPhoto.naturalWidth, height / bgPhoto.naturalHeight);
      const drawW = bgPhoto.naturalWidth * coverScale;
      const drawH = bgPhoto.naturalHeight * coverScale;
      const drawX = (width - drawW) / 2;
      const drawY = (height - drawH) / 2;
      ctx.drawImage(bgPhoto, drawX, drawY, drawW, drawH);

      const scrim = ctx.createLinearGradient(0, 0, 0, height);
      scrim.addColorStop(0, "rgba(2, 12, 10, 0.72)");
      scrim.addColorStop(0.5, "rgba(2, 12, 10, 0.58)");
      scrim.addColorStop(1, "rgba(2, 12, 10, 0.78)");
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, width, height);
    }

    // Procedural Offline Vector Islamic Geometric Pattern Overlay
    const padding = aspectRatio === "wallpaper" ? 56 : 60;
    if (geometricPattern === "stars") {
      ctx.save();
      ctx.strokeStyle = currentPal.accentColor;
      ctx.globalAlpha = 0.09;
      ctx.lineWidth = 1.5;
      const step = 120;
      const r = 34;
      for (let gx = step / 2; gx < width; gx += step) {
        for (let gy = step / 2; gy < height; gy += step) {
          // Two rotated squares forming an 8-point Rub el Hizb star
          ctx.strokeRect(gx - r, gy - r, r * 2, r * 2);
          ctx.save();
          ctx.translate(gx, gy);
          ctx.rotate(Math.PI / 4);
          ctx.strokeRect(-r, -r, r * 2, r * 2);
          ctx.restore();
        }
      }
      ctx.restore();
    } else if (geometricPattern === "arch") {
      ctx.save();
      ctx.strokeStyle = currentPal.accentColor;
      ctx.globalAlpha = 0.24;
      ctx.lineWidth = 3;
      const archLeft = padding + 42;
      const archRight = width - padding - 42;
      const archBottom = height - padding - 42;
      const archSpringY = padding + Math.min(280, height * 0.26);
      const archTopY = padding + 32;
      ctx.beginPath();
      ctx.moveTo(archLeft, archBottom);
      ctx.lineTo(archLeft, archSpringY);
      ctx.quadraticCurveTo(archLeft, archTopY + 30, width / 2, archTopY);
      ctx.quadraticCurveTo(archRight, archTopY + 30, archRight, archSpringY);
      ctx.lineTo(archRight, archBottom);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    // Decorative Islamic Border Frame
    ctx.lineWidth = 4;
    ctx.strokeStyle = currentPal.border;
    ctx.strokeRect(padding, padding, width - padding * 2, height - padding * 2);

    // Inner subtle border
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
    ctx.strokeRect(
      padding + 16,
      padding + 16,
      width - (padding + 16) * 2,
      height - (padding + 16) * 2
    );

    // Corner decorative flourishes
    const cornerSize = 40;
    ctx.lineWidth = 3;
    ctx.strokeStyle = currentPal.accentColor;

    // Top-left
    ctx.beginPath();
    ctx.moveTo(padding, padding + cornerSize);
    ctx.lineTo(padding, padding);
    ctx.lineTo(padding + cornerSize, padding);
    ctx.stroke();

    // Top-right
    ctx.beginPath();
    ctx.moveTo(width - padding - cornerSize, padding);
    ctx.lineTo(width - padding, padding);
    ctx.lineTo(width - padding, padding + cornerSize);
    ctx.stroke();

    // Bottom-left
    ctx.beginPath();
    ctx.moveTo(padding, height - padding - cornerSize);
    ctx.lineTo(padding, height - padding);
    ctx.lineTo(padding + cornerSize, height - padding);
    ctx.stroke();

    // Bottom-right
    ctx.beginPath();
    ctx.moveTo(width - padding - cornerSize, height - padding);
    ctx.lineTo(width - padding, height - padding);
    ctx.lineTo(width - padding, height - padding - cornerSize);
    ctx.stroke();

    // Helper: Draw crisp offline Islamic vector stickers on Canvas 2D
    const drawVectorSticker = (
      id: MemeStickerId,
      cx: number,
      cy: number,
      size: number,
      accent: string
    ) => {
      ctx.save();
      ctx.translate(cx, cy);
      const r = size / 2;
      // Soft medallion backing for legibility over photos & patterns
      ctx.fillStyle = "rgba(15, 23, 42, 0.52)";
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = accent;
      ctx.strokeStyle = accent;

      if (id === "crescent") {
        ctx.beginPath();
        ctx.arc(-r * 0.08, 0, r * 0.56, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
        ctx.beginPath();
        ctx.arc(r * 0.16, -r * 0.1, r * 0.45, 0, Math.PI * 2);
        ctx.fill();
      } else if (id === "star") {
        ctx.lineWidth = 2.5;
        ctx.strokeRect(-r * 0.36, -r * 0.36, r * 0.72, r * 0.72);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-r * 0.36, -r * 0.36, r * 0.72, r * 0.72);
      } else if (id === "lantern") {
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.65);
        ctx.lineTo(0, -r * 0.38);
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-r * 0.25, -r * 0.38);
        ctx.lineTo(r * 0.25, -r * 0.38);
        ctx.lineTo(r * 0.36, r * 0.18);
        ctx.lineTo(0, r * 0.56);
        ctx.lineTo(-r * 0.36, r * 0.18);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.arc(0, r * 0.02, r * 0.16, 0, Math.PI * 2);
        ctx.fill();
      } else if (id === "mosque") {
        // Dome
        ctx.beginPath();
        ctx.arc(0, r * 0.02, r * 0.38, Math.PI, 0);
        ctx.lineTo(r * 0.46, r * 0.46);
        ctx.lineTo(-r * 0.46, r * 0.46);
        ctx.closePath();
        ctx.fill();
        // Side minarets
        ctx.fillRect(-r * 0.56, -r * 0.32, r * 0.12, r * 0.78);
        ctx.fillRect(r * 0.44, -r * 0.32, r * 0.12, r * 0.78);
        // Arch doorway
        ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
        ctx.beginPath();
        ctx.arc(0, r * 0.46, r * 0.14, Math.PI, 0);
        ctx.fill();
      } else if (id === "dates") {
        ctx.fillStyle = "#b45309";
        for (const [ox, oy, rot] of [
          [-r * 0.2, r * 0.08, -0.35],
          [r * 0.2, r * 0.06, 0.4],
          [0, -r * 0.18, 0.1],
        ] as const) {
          ctx.save();
          ctx.translate(ox, oy);
          ctx.rotate(rot);
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 0.3, r * 0.17, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#fde68a";
          ctx.beginPath();
          ctx.ellipse(-r * 0.06, -r * 0.05, r * 0.12, r * 0.04, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#b45309";
          ctx.restore();
        }
      } else if (id === "water") {
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.56);
        ctx.bezierCurveTo(r * 0.52, r * 0.02, r * 0.46, r * 0.56, 0, r * 0.56);
        ctx.bezierCurveTo(-r * 0.46, r * 0.56, -r * 0.52, r * 0.02, 0, -r * 0.56);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.65)";
        ctx.beginPath();
        ctx.ellipse(-r * 0.14, r * 0.12, r * 0.08, r * 0.18, -0.35, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    const drawActiveStickers = () => {
      if (activeStickers.length === 0) return;
      const stickerSize = Math.min(width, height) * 0.082;
      const margin = padding + stickerSize * 0.85;
      const positions: Array<[number, number]> =
        stickerPlacement === "corners"
          ? [
              [margin, margin],
              [width - margin, margin],
              [margin, height - margin - 26],
              [width - margin, height - margin - 26],
              [width / 2 - stickerSize * 1.4, height - margin - 26],
              [width / 2 + stickerSize * 1.4, height - margin - 26],
            ]
          : stickerPlacement === "sides"
          ? [
              [margin, height * 0.34],
              [width - margin, height * 0.34],
              [margin, height * 0.66],
              [width - margin, height * 0.66],
              [margin, height * 0.5],
              [width - margin, height * 0.5],
            ]
          : activeStickers.map((_, i) => {
              const span = Math.min(width - padding * 4, activeStickers.length * stickerSize * 1.55);
              const startX = width / 2 - span / 2 + stickerSize * 0.77;
              const step = activeStickers.length === 1 ? 0 : span / (activeStickers.length - 1);
              return [
                activeStickers.length === 1 ? width / 2 : startX + i * step - stickerSize * 0.77,
                height - padding - stickerSize * 1.15,
              ];
            });

      activeStickers.forEach((stickerId, idx) => {
        const [sx, sy] = positions[idx % positions.length];
        drawVectorSticker(stickerId, sx, sy, stickerSize, currentPal.accentColor);
      });
    };

    // Helper: Draw stroked bold meme caption lines
    const drawStrokedMemeBlock = (
      lines: string[],
      centerY: number,
      fontSize: number,
      fontStack: string,
      alignTop: boolean
    ) => {
      if (lines.length === 0) return;
      ctx.save();
      ctx.direction = "ltr";
      ctx.textAlign = "center";
      ctx.textBaseline = alignTop ? "top" : "bottom";
      ctx.font = `900 ${fontSize}px ${fontStack}`;
      ctx.lineJoin = "round";
      ctx.miterLimit = 2;
      ctx.lineWidth = Math.max(6, Math.round(fontSize * 0.14));
      ctx.strokeStyle = memeOutlineColor;
      ctx.fillStyle = memeTextColor;
      const lineHeight = fontSize * 1.18;
      if (alignTop) {
        lines.forEach((line, i) => {
          const y = centerY + i * lineHeight;
          ctx.strokeText(line, width / 2, y);
          ctx.fillText(line, width / 2, y);
        });
      } else {
        const reversed = [...lines].reverse();
        reversed.forEach((line, i) => {
          const y = centerY - i * lineHeight;
          ctx.strokeText(line, width / 2, y);
          ctx.fillText(line, width / 2, y);
        });
      }
      ctx.restore();
    };

    // Helper: Wrap text while preserving explicit user line breaks (\n)
    const wrapText = (text: string, font: string, maxWidth: number): string[] => {
      const trimmed = text.trim();
      if (!trimmed) return [];
      ctx.font = font;
      const paragraphs = trimmed.split(/\r?\n/);
      const lines: string[] = [];

      for (const para of paragraphs) {
        const words = para.trim().split(/\s+/).filter(Boolean);
        if (words.length === 0) continue;
        let currentLine = words[0];
        for (let i = 1; i < words.length; i++) {
          const word = words[i];
          const testLine = currentLine + " " + word;
          if (ctx.measureText(testLine).width < maxWidth) {
            currentLine = testLine;
          } else {
            lines.push(currentLine);
            currentLine = word;
          }
        }
        if (currentLine) lines.push(currentLine);
      }
      return lines;
    };

    // Branch: Classic Meme & Dialogue Layouts
    if (layoutFormat !== "card") {
      const selectedMemeFont =
        MEME_FONT_OPTIONS.find((f) => f.id === memeFontId)?.stack || MEME_FONT_OPTIONS[0].stack;
      const memeMaxW = width - padding * 2 - 48;
      const baseMemeSize = Math.round(
        (aspectRatio === "wallpaper" ? 64 : 74) * (englishScale / 100)
      );

      if (layoutFormat === "classic" || layoutFormat === "single-top") {
        const rawTop = memeTopText.trim().toUpperCase();
        const topFontSize = rawTop.length > 52 ? Math.max(38, baseMemeSize - 18) : baseMemeSize;
        const topLines = wrapText(rawTop, `900 ${topFontSize}px ${selectedMemeFont}`, memeMaxW);
        drawStrokedMemeBlock(topLines, padding + 54, topFontSize, selectedMemeFont, true);
      }

      if (layoutFormat === "classic" || layoutFormat === "single-bottom") {
        const rawBottom = memeBottomText.trim().toUpperCase();
        const botFontSize = rawBottom.length > 52 ? Math.max(38, baseMemeSize - 18) : baseMemeSize;
        const botLines = wrapText(rawBottom, `900 ${botFontSize}px ${selectedMemeFont}`, memeMaxW);
        drawStrokedMemeBlock(
          botLines,
          height - padding - (includeWatermark ? 78 : 48),
          botFontSize,
          selectedMemeFont,
          false
        );
      }

      if (layoutFormat === "dialogue") {
        const validLines = dialogueLines.slice(0, 4);
        const boxW = width - padding * 2 - 90;
        const startY = padding + Math.round(height * 0.14);
        const slotGap = Math.round((height * 0.66) / 4);
        const dialogFontSize = Math.max(24, Math.round(32 * (englishScale / 100)));
        ctx.direction = "ltr";

        validLines.forEach((rawLine, idx) => {
          const text = rawLine.trim();
          if (!text) return;
          const isEven = idx % 2 === 0;
          const boxH = Math.max(106, slotGap - 26);
          const bx = isEven ? padding + 32 : width - padding - 32 - boxW;
          const by = startY + idx * slotGap;

          ctx.save();
          ctx.fillStyle = isEven ? "rgba(15, 23, 42, 0.78)" : "rgba(6, 78, 59, 0.82)";
          ctx.strokeStyle = isEven ? currentPal.accentColor : "rgba(255,255,255,0.28)";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(bx, by, boxW, boxH, 26);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = currentPal.accentColor;
          ctx.font = `700 22px ${resolvedSansFont}, system-ui, sans-serif`;
          ctx.textAlign = "left";
          ctx.fillText(`0${idx + 1}`, bx + 24, by + 34);

          const wrapped = wrapText(text, `700 ${dialogFontSize}px ${selectedMemeFont}`, boxW - 96);
          ctx.fillStyle = memeTextColor;
          ctx.font = `700 ${dialogFontSize}px ${selectedMemeFont}`;
          wrapped.slice(0, 2).forEach((ln, li) => {
            ctx.fillText(ln, bx + 72, by + 48 + li * (dialogFontSize * 1.25));
          });
          ctx.restore();
        });
      }

      drawActiveStickers();

      if (includeWatermark) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.52)";
        ctx.font = `600 20px ${resolvedSansFont}, system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText("Created with Noor Companion (نُور)", width / 2, height - padding - 26);
      }
      return;
    }

    // Crisp Vector Crescent Moon Emblem (cross-OS consistent, no raw emoji)
    ctx.save();
    const moonCx = width / 2;
    const moonCy = padding + 76;
    ctx.fillStyle = currentPal.accentColor;
    ctx.beginPath();
    ctx.arc(moonCx, moonCy, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = currentPal.bgGradient[0];
    ctx.beginPath();
    ctx.arc(moonCx + 10, moonCy - 5, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Bismillah (RTL)
    ctx.direction = "rtl";
    ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
    ctx.font = `400 32px ${resolvedArabicFont}, serif`;
    ctx.textAlign = "center";
    ctx.fillText("بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ", width / 2, padding + 155);

    // Center Content Layout calculation with auto-fit scaling against contentMaxHeight
    const contentStartY = padding + 230;
    const contentMaxHeight = height - padding * 2 - 340;
    const maxTextWidth = width - padding * 2 - 120;

    // Dynamically scale down font sizes until total block fits inside contentMaxHeight (respecting user sliders)
    const baseArabic = arabicText.length > 140 ? 38 : arabicText.length > 70 ? 46 : 56;
    const baseEnglish = englishText.length > 200 ? 24 : englishText.length > 100 ? 28 : 32;
    let arabicFontSize = Math.round(baseArabic * (arabicScale / 100));
    let englishFontSize = Math.round(baseEnglish * (englishScale / 100));
    let arabicLines: string[] = [];
    let englishLines: string[] = [];
    const englishDisplay = englishText.trim() ? `"${englishText.trim()}"` : "";

    for (let attempt = 0; attempt < 6; attempt++) {
      const aFont = `700 ${arabicFontSize}px ${resolvedArabicFont}, serif`;
      const eFont = `400 ${englishFontSize}px ${resolvedSansFont}, system-ui, sans-serif`;
      arabicLines = wrapText(arabicText, aFont, maxTextWidth);
      englishLines = wrapText(englishDisplay, eFont, maxTextWidth);

      const totalBlockHeight =
        arabicLines.length * (arabicFontSize * 1.55) +
        80 +
        englishLines.length * (englishFontSize * 1.45) +
        60;

      if (totalBlockHeight <= contentMaxHeight || arabicFontSize <= 24) {
        break;
      }
      arabicFontSize = Math.max(24, arabicFontSize - 4);
      englishFontSize = Math.max(18, englishFontSize - 2);
    }

    const arabicFont = `700 ${arabicFontSize}px ${resolvedArabicFont}, serif`;
    ctx.direction = "rtl";
    ctx.fillStyle = currentPal.textColor;
    ctx.font = arabicFont;
    ctx.textAlign = "center";
    let currentY = contentStartY;

    for (const line of arabicLines) {
      ctx.fillText(line, width / 2, currentY);
      currentY += arabicFontSize * 1.55;
    }

    // Divider Line
    currentY += 25;
    ctx.beginPath();
    ctx.moveTo(width / 2 - 100, currentY);
    ctx.lineTo(width / 2 + 100, currentY);
    ctx.strokeStyle = currentPal.accentColor;
    ctx.lineWidth = 2;
    ctx.stroke();

    // English Translation Text (LTR)
    ctx.direction = "ltr";
    currentY += 45;
    const englishFont = `400 ${englishFontSize}px ${resolvedSansFont}, system-ui, sans-serif`;
    ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
    ctx.font = englishFont;
    ctx.textAlign = "center";

    for (const line of englishLines) {
      ctx.fillText(line, width / 2, currentY);
      currentY += englishFontSize * 1.45;
    }

    // Attribution Reference
    if (attribution.trim()) {
      currentY += 36;
      ctx.fillStyle = currentPal.accentColor;
      ctx.font = `600 24px ${resolvedSansFont}, system-ui, sans-serif`;
      ctx.fillText(`— ${attribution.trim()}`, width / 2, currentY);
    }

    // Decorative Islamic Vector Stickers (optional on Greeting Card mode too)
    drawActiveStickers();

    // Footer Watermark
    if (includeWatermark) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.42)";
      ctx.font = `500 20px ${resolvedSansFont}, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("Designed with Noor Companion (نُور)", width / 2, height - padding - 30);
    }
  }, [
    arabicText,
    englishText,
    attribution,
    palette,
    aspectRatio,
    geometricPattern,
    arabicScale,
    englishScale,
    arabicCanvasFont,
    includeWatermark,
    layoutFormat,
    memeTopText,
    memeBottomText,
    dialogueLines,
    memeFontId,
    memeTextColor,
    memeOutlineColor,
    activeStickers,
    stickerPlacement,
    resolveFontFamily,
  ]);

  useEffect(() => {
    renderCardToCanvas();
  }, [renderCardToCanvas, fontRevision]);

  // Download Image
  const handleDownloadImage = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.download = `noor-card-${Date.now()}.png`;
    link.href = dataUrl;
    link.click();
    showToast("Card PNG saved.", "success");
  };

  const getActiveShareText = () => {
    if (layoutFormat === "dialogue") {
      return dialogueLines.filter((l) => l.trim()).join("\n");
    }
    if (layoutFormat === "classic") {
      return [memeTopText.trim(), memeBottomText.trim()].filter(Boolean).join("\n\n");
    }
    if (layoutFormat === "single-top") return memeTopText.trim();
    if (layoutFormat === "single-bottom") return memeBottomText.trim();
    return `${arabicText}\n\n"${englishText}"\n— ${attribution}`;
  };

  // Share to WhatsApp / Web Share API
  const handleShareCard = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setIsExporting(true);

    try {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) return;
      const file = new File(
        [blob],
        layoutFormat === "card" ? "noor-ramadan-card.png" : "noor-ramadan-meme.png",
        { type: "image/png" }
      );
      const bodyText = getActiveShareText();

      // Native Web Share with file
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: layoutFormat === "card" ? attribution || "Noor Companion Card" : "Noor Ramadan Meme",
          text: bodyText,
          files: [file],
        });
      } else {
        // Fallback to WhatsApp URL
        const shareText = encodeURIComponent(`${bodyText}\n\nCreated with Noor Companion`);
        window.open(
          `https://api.whatsapp.com/send?text=${shareText}`,
          "_blank",
          "noopener,noreferrer"
        );
      }
    } catch (e) {
      console.warn("Share failed, opened fallback:", e);
    } finally {
      setIsExporting(false);
    }
  };

  // Copy card text to clipboard
  const handleCopyText = async () => {
    const text = getActiveShareText();
    try {
      await navigator.clipboard.writeText(text);
      setCopiedStatus(true);
      showToast("Card text copied to clipboard.", "success");
      setTimeout(() => setCopiedStatus(false), 2000);
    } catch {
      showToast("Clipboard copy unavailable in this browser.", "error");
    }
  };

  const filteredTemplates = selectedCategory === "all"
    ? DEFAULT_CARD_TEMPLATES
    : DEFAULT_CARD_TEMPLATES.filter((t) => t.category === selectedCategory);

  return (
    <div
      ref={studioContainerRef}
      className={`space-y-6 max-w-6xl mx-auto ${ALL_OPTIONAL_ARABIC_VARIABLES}`}
    >
      {/* Studio Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-br from-emerald-950 via-slate-900 to-teal-950 border border-emerald-800/40 shadow-xl">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span>Islamic Card & Greeting Studio</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
            Design & Share Ramadan Cards
          </h2>
          <p className="text-xs text-slate-300 max-w-xl">
            Create beautiful, high-resolution greeting posters, Quranic Ayah cards, and halal reflections formatted for WhatsApp and Instagram.
          </p>
        </div>

        {/* Quick Action Buttons */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={handleDownloadImage}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-700 to-teal-700 hover:from-emerald-600 hover:to-teal-600 text-white font-semibold text-xs shadow-lg shadow-emerald-700/25 transition-all"
          >
            <Download className="w-4 h-4" />
            <span>Download PNG</span>
          </button>
          <button
            onClick={handleShareCard}
            disabled={isExporting}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-xs transition-all"
          >
            <Share2 className="w-4 h-4 text-emerald-400" />
            <span>Share to WhatsApp</span>
          </button>
        </div>
      </div>

      {/* Main Studio Grid: Controls & Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Customization Controls (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Preset Category Pills */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">Choose a Template</label>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {["all", "ramadan", "ayah", "dhikr", "jummah", "meme"].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium capitalize whitespace-nowrap transition-all ${
                    selectedCategory === cat
                      ? "bg-emerald-500 text-white font-semibold"
                      : "bg-slate-900 border border-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  {cat === "all" ? "All Designs" : cat}
                </button>
              ))}
            </div>

            {/* Template Thumbnails Carousel */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              {filteredTemplates.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleSelectTemplate(item)}
                  className={`p-3 rounded-2xl text-left border transition-all flex flex-col justify-between h-24 ${
                    selectedTemplate.id === item.id
                      ? "bg-emerald-950/60 border-emerald-500 shadow-sm shadow-emerald-500/20"
                      : "bg-slate-900/80 border-slate-800 hover:border-slate-700"
                  }`}
                >
                  <span className="text-xs font-semibold text-white truncate block">{item.title}</span>
                  <span className="font-arabic text-sm text-emerald-300 truncate block text-right">
                    {item.arabicText.slice(0, 18)}...
                  </span>
                  <span className="text-[10px] text-slate-400 capitalize">{item.palette} palette</span>
                </button>
              ))}
            </div>
          </div>

          {/* Built-in Quran Surah & Ayah Picker */}
          <div className="bg-slate-900/80 p-4 rounded-3xl border border-emerald-500/30 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                <BookOpen className="w-4 h-4 text-emerald-400" />
                <span>Load Any Quran Verse Directly</span>
              </div>
              <span className="text-[11px] text-slate-400">Offline cache + Online</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <select
                value={pickerSurah}
                onChange={(e) => {
                  const s = parseInt(e.target.value, 10);
                  setPickerSurah(s);
                  setPickerAyah(1);
                }}
                aria-label="Select Surah for Card"
                className="sm:col-span-6 min-h-10 rounded-xl bg-slate-950 border border-slate-700 px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
              >
                {SURAH_LIST.map((s) => (
                  <option key={s.number} value={s.number}>
                    {s.number}. {s.transliteration} ({s.totalAyahs})
                  </option>
                ))}
              </select>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={selectedSurahMeta.totalAyahs}
                value={pickerAyah}
                onChange={(e) =>
                  setPickerAyah(
                    Math.max(1, Math.min(selectedSurahMeta.totalAyahs, parseInt(e.target.value, 10) || 1))
                  )
                }
                aria-label="Ayah number for Card"
                className="sm:col-span-3 min-h-10 rounded-xl bg-slate-950 border border-slate-700 px-3 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
              />
              <button
                type="button"
                onClick={handleLoadPickedAyah}
                disabled={isLoadingAyah}
                className={`sm:col-span-3 min-h-10 px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                  isLoadingAyah
                    ? "bg-slate-800 text-slate-400 cursor-wait"
                    : "bg-emerald-700 hover:bg-emerald-600 text-white"
                }`}
              >
                {isLoadingAyah ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <BookOpen className="w-3.5 h-3.5" />}
                <span>Load Ayah</span>
              </button>
            </div>
          </div>

          {/* Text Editor Form */}
          <div className="space-y-4 bg-slate-900/80 p-5 rounded-3xl border border-slate-800">
            {/* Layout Format Selector: Greeting Card vs Classic Meme Modes */}
            <div className="space-y-2 pb-3 border-b border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Layout Format
                </label>
                <button
                  type="button"
                  onClick={handleApplyRandomMeme}
                  className="inline-flex items-center gap-1.5 min-h-8 px-3 py-1 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-200 text-[11px] font-semibold transition active:scale-95"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>Random Ramadan Suggestion</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {MEME_LAYOUT_FORMATS.map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setLayoutFormat(fmt.id)}
                    title={fmt.desc}
                    className={`min-h-9 px-3 py-1 rounded-xl text-xs font-semibold border transition active:scale-95 ${
                      layoutFormat === fmt.id
                        ? "bg-emerald-600 border-emerald-400 text-white"
                        : "bg-slate-950 border-slate-800 text-slate-300 hover:text-white"
                    }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>
            </div>

            {layoutFormat === "card" ? (
              <>
                {/* Arabic Text Area */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300 flex items-center justify-between">
                    <span>Arabic Text / Ayah</span>
                    <span className="text-[10px] text-slate-400 font-arabic">النص العربي</span>
                  </label>
                  <textarea
                    value={arabicText}
                    onChange={(e) => setArabicText(e.target.value)}
                    rows={3}
                    dir="rtl"
                    className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-3 text-emerald-200 font-arabic text-lg focus:outline-none focus:border-emerald-500 transition-colors"
                    placeholder="أدخل النص العربي..."
                  />
                </div>

                {/* English Text Area */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300">English Translation / Caption</label>
                  <textarea
                    value={englishText}
                    onChange={(e) => setEnglishText(e.target.value)}
                    rows={3}
                    className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-3 text-slate-200 text-sm focus:outline-none focus:border-emerald-500 transition-colors"
                    placeholder="Enter English caption or translation..."
                  />
                </div>
              </>
            ) : (
              <div className="space-y-3">
                {(layoutFormat === "classic" || layoutFormat === "single-top") && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300">Top Meme Caption</label>
                    <input
                      type="text"
                      value={memeTopText}
                      onChange={(e) => setMemeTopText(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                      placeholder="When someone offers you food during fasting..."
                    />
                  </div>
                )}

                {(layoutFormat === "classic" || layoutFormat === "single-bottom") && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300">Bottom Meme Caption</label>
                    <input
                      type="text"
                      value={memeBottomText}
                      onChange={(e) => setMemeBottomText(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                      placeholder="Alhamdulillah for another Ramadan!"
                    />
                  </div>
                )}

                {layoutFormat === "dialogue" && (
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-300">
                      4-Line Dialogue Captions
                    </label>
                    {[0, 1, 2, 3].map((idx) => (
                      <input
                        key={idx}
                        type="text"
                        value={dialogueLines[idx] || ""}
                        onChange={(e) =>
                          setDialogueLines((prev) => {
                            const next = [...prev];
                            next[idx] = e.target.value;
                            return next;
                          })
                        }
                        placeholder={`Dialogue line ${idx + 1}...`}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                      />
                    ))}
                  </div>
                )}

                {/* Meme Typography & Stroke Controls */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold text-slate-400 block">Meme Font</span>
                    <select
                      value={memeFontId}
                      onChange={(e) =>
                        setMemeFontId(e.target.value as "impact" | "sans" | "serif")
                      }
                      aria-label="Meme font style"
                      className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-emerald-300 font-semibold focus:outline-none focus:border-emerald-500"
                    >
                      {MEME_FONT_OPTIONS.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold text-slate-400 block">Text Color</span>
                    <div className="flex items-center gap-1.5">
                      {["#FFFFFF", "#FEF08A", "#34D399", "#000000"].map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setMemeTextColor(hex)}
                          aria-label={`Set text color ${hex}`}
                          className={`w-6 h-6 rounded-full border-2 ${
                            memeTextColor === hex ? "border-emerald-400 scale-110" : "border-slate-600"
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold text-slate-400 block">Outline</span>
                    <div className="flex items-center gap-1.5">
                      {["#000000", "#FFFFFF", "#064E3B"].map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setMemeOutlineColor(hex)}
                          aria-label={`Set outline color ${hex}`}
                          className={`w-6 h-6 rounded-full border-2 ${
                            memeOutlineColor === hex
                              ? "border-emerald-400 scale-110"
                              : "border-slate-600"
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Attribution / Signature */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300">Reference / Signature</label>
                <input
                  type="text"
                  value={attribution}
                  onChange={(e) => setAttribution(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  placeholder="e.g. Surah Al-Baqarah (2:185)"
                />
              </div>

              {/* Watermark toggle */}
              <div className="space-y-1.5 flex flex-col justify-end">
                <button
                  type="button"
                  onClick={() => setIncludeWatermark(!includeWatermark)}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-medium transition-all ${
                    includeWatermark
                      ? "bg-emerald-950/40 border-emerald-500/50 text-emerald-300"
                      : "bg-slate-950 border-slate-800 text-slate-400"
                  }`}
                >
                  <span>Watermark (Noor Companion)</span>
                  <CheckCircle2 className={`w-4 h-4 ${includeWatermark ? "text-emerald-400" : "text-slate-600"}`} />
                </button>
              </div>
            </div>

            {/* Palette & Aspect Ratio Row */}
            <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-4">
              {/* Palette Selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300 block">Color Theme</label>
                <div className="flex items-center gap-2">
                  {(Object.keys(PALETTES) as CardPalette[]).map((key) => {
                    const isSelected = palette === key;
                    const p = PALETTES[key];
                    return (
                      <button
                        key={key}
                        onClick={() => setPalette(key)}
                        title={p.name}
                        className={`w-8 h-8 rounded-full border-2 transition-all flex items-center justify-center ${
                          isSelected ? "border-white scale-110 shadow-md shadow-white/20" : "border-transparent opacity-80 hover:opacity-100"
                        }`}
                        style={{ background: `linear-gradient(135deg, ${p.bgGradient[0]}, ${p.bgGradient[1]})` }}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5 text-white" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Arabic Calligraphy Selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300 block">Arabic Calligraphy</label>
                <select
                  value={arabicCanvasFont}
                  onChange={(e) => setArabicCanvasFont(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-emerald-300 font-semibold focus:outline-none focus:border-emerald-500"
                  aria-label="Select Card Arabic Calligraphy"
                >
                  <option value="amiri">Classical Amiri</option>
                  <option value="uthmani">Madani Uthmani</option>
                  <option value="naskh">Modern Naskh</option>
                  <option value="nastaliq">Indo-Pak Nastaliq</option>
                  <option value="cairo">Contemporary Cairo</option>
                </select>
              </div>

              {/* Format / Aspect Ratio Selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300 block">Card Aspect Ratio</label>
                <div className="flex flex-wrap items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setAspectRatio("square")}
                    className={`flex items-center gap-1.5 min-h-9 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      aspectRatio === "square" ? "bg-emerald-600 text-white" : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <Square className="w-3.5 h-3.5" />
                    <span>Square (1:1)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAspectRatio("story")}
                    className={`flex items-center gap-1.5 min-h-9 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      aspectRatio === "story" ? "bg-emerald-600 text-white" : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>Story (9:16)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAspectRatio("wallpaper")}
                    className={`flex items-center gap-1.5 min-h-9 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      aspectRatio === "wallpaper" ? "bg-emerald-600 text-white" : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5" />
                    <span>Wallpaper (16:9)</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Geometric Vector Pattern Overlay, Local Photo Background & Font Size Sliders */}
            <div className="pt-3 border-t border-slate-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300 block">Islamic Pattern Overlay</label>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: "stars", label: "8-Point Stars" },
                        { id: "arch", label: "Mihrab Arch" },
                        { id: "minimal", label: "Minimal Clean" },
                      ] as const
                    ).map((pat) => (
                      <button
                        key={pat.id}
                        type="button"
                        onClick={() => setGeometricPattern(pat.id)}
                        className={`min-h-9 px-3 py-1 rounded-xl text-xs font-semibold border transition ${
                          geometricPattern === pat.id
                            ? "bg-emerald-500/20 border-emerald-400 text-emerald-200"
                            : "bg-slate-950 border-slate-800 text-slate-300 hover:text-white"
                        }`}
                      >
                        {pat.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Local Photo Background Picker */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300 block">Local Photo Background</label>
                  <div className="flex items-center gap-2">
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleSelectLocalPhoto}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      className="min-h-9 px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition"
                    >
                      <ImageIcon className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="truncate max-w-[140px]">
                        {bgPhotoName || "Choose Photo"}
                      </span>
                    </button>
                    {bgPhotoName && (
                      <button
                        type="button"
                        onClick={handleClearLocalPhoto}
                        aria-label="Remove local background photo"
                        className="min-h-9 min-w-9 p-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-rose-300 flex items-center justify-center transition"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Arabic & English Font Size Sliders */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-1">
                  <div className="flex items-center justify-between">
                    <label htmlFor="card-arabic-scale" className="text-slate-300 font-semibold">
                      Arabic Font Scale
                    </label>
                    <span className="font-mono text-emerald-300">{arabicScale}%</span>
                  </div>
                  <input
                    id="card-arabic-scale"
                    type="range"
                    min={70}
                    max={135}
                    step={5}
                    value={arabicScale}
                    onChange={(e) => setArabicScale(parseInt(e.target.value, 10) || 100)}
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                </div>
                <div className="p-3 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-1">
                  <div className="flex items-center justify-between">
                    <label htmlFor="card-english-scale" className="text-slate-300 font-semibold">
                      {layoutFormat === "card" ? "English Font Scale" : "Caption Font Scale"}
                    </label>
                    <span className="font-mono text-emerald-300">{englishScale}%</span>
                  </div>
                  <input
                    id="card-english-scale"
                    type="range"
                    min={70}
                    max={135}
                    step={5}
                    value={englishScale}
                    onChange={(e) => setEnglishScale(parseInt(e.target.value, 10) || 100)}
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                </div>
              </div>

              {/* Islamic Vector Stickers */}
              <div className="space-y-2 pt-2 border-t border-slate-800/80">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-300">
                    Decorative Vector Stickers (Offline)
                  </label>
                  <div className="flex items-center gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-800">
                    {(
                      [
                        { id: "corners", label: "Corners" },
                        { id: "sides", label: "Sides" },
                        { id: "bottom", label: "Bottom Row" },
                      ] as const
                    ).map((pos) => (
                      <button
                        key={pos.id}
                        type="button"
                        onClick={() => setStickerPlacement(pos.id)}
                        className={`px-2 py-1 rounded-md text-[11px] font-semibold transition ${
                          stickerPlacement === pos.id
                            ? "bg-emerald-600 text-white"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        {pos.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {MEME_STICKER_OPTIONS.map((st) => {
                    const active = activeStickers.includes(st.id);
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => toggleSticker(st.id)}
                        className={`min-h-8 px-3 py-1 rounded-xl text-xs font-semibold border transition active:scale-95 ${
                          active
                            ? "bg-emerald-500/20 border-emerald-400 text-emerald-200"
                            : "bg-slate-950 border-slate-800 text-slate-300 hover:text-white"
                        }`}
                      >
                        {active ? `✓ ${st.label}` : `+ ${st.label}`}
                      </button>
                    );
                  })}
                  {activeStickers.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveStickers([])}
                      className="min-h-8 px-2.5 py-1 rounded-xl text-xs text-rose-300 hover:bg-rose-500/15 transition"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Quick Ayah Presets Chips */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Quick Ayah &amp; Reflection Chips</label>
            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                {
                  title: "Ayat al-Kursi",
                  arabic: "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ",
                  english: "Allah! There is no deity except Him, the Ever-Living, the Sustainer of all existence.",
                  reference: "Surah Al-Baqarah (2:255)",
                  palette: "gold" as CardPalette,
                },
                {
                  title: "Hardship & Ease",
                  arabic: "فَإِنَّ مَعَ الْعُسْرِ يُسْرًا • إِنَّ مَعَ الْعُسْرِ يُسْرًا",
                  english: "For indeed, with hardship [will be] ease. Indeed, with hardship [will be] ease.",
                  reference: "Surah Ash-Sharh (94:5-6)",
                  palette: "emerald" as CardPalette,
                },
                {
                  title: "Surah Al-Ikhlas",
                  arabic: "قُلْ هُوَ اللَّهُ أَحَدٌ • اللَّهُ الصَّمَدُ",
                  english: "Say, He is Allah, [who is] One. Allah, the Eternal Refuge.",
                  reference: "Surah Al-Ikhlas (112:1-2)",
                  palette: "indigo" as CardPalette,
                },
                {
                  title: "Night of Decree",
                  arabic: "لَيْلَةُ الْقَدْرِ خَيْرٌ مِّنْ أَلْفِ شَهْرٍ",
                  english: "The Night of Decree is better than a thousand months.",
                  reference: "Surah Al-Qadr (97:3)",
                  palette: "indigo" as CardPalette,
                },
              ].map((chip) => (
                <button
                  key={chip.title}
                  type="button"
                  onClick={() => {
                    setArabicText(chip.arabic);
                    setEnglishText(chip.english);
                    setAttribution(chip.reference);
                    setPalette(chip.palette);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-950 border border-white/[0.08] hover:border-emerald-500/60 text-[11px] text-slate-300 hover:text-emerald-300 font-medium transition active:scale-95"
                >
                  <Sparkles className="w-3 h-3 text-emerald-400" />
                  <span>{chip.title}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Interactive Live Preview (5 cols) */}
        <div className="lg:col-span-5 space-y-4 flex flex-col items-center">
          <div className="w-full flex items-center justify-between text-xs text-slate-400 px-1">
            <span className="font-bold uppercase tracking-wider text-slate-300">Live Framed Preview</span>
            <span className="font-mono">
              {aspectRatio === "square"
                ? "1080 × 1080"
                : aspectRatio === "story"
                ? "1080 × 1920"
                : "1920 × 1080"}
            </span>
          </div>

          {/* Elevated Device Mockup Frame */}
          <div className="w-full max-w-sm rounded-[32px] p-3.5 bg-gradient-to-b from-slate-800/90 to-slate-950 border border-white/[0.12] shadow-[0_25px_60px_-15px_rgba(0,0,0,0.8)] relative flex flex-col items-center">
            <div className="w-16 h-1 bg-white/20 rounded-full mb-3" />
            <canvas
              ref={canvasRef}
              className={`rounded-2xl shadow-2xl border border-white/[0.08] max-w-full max-h-[500px] ${
                aspectRatio === "square"
                  ? "w-full aspect-square"
                  : aspectRatio === "story"
                  ? "h-[480px] w-auto aspect-[9/16]"
                  : "w-full aspect-video"
              }`}
            />
          </div>

          {/* Quick Share Buttons under Canvas */}
          <div className="w-full max-w-sm grid grid-cols-2 gap-2 pt-1">
            <button
              onClick={handleDownloadImage}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold text-xs transition-all active:scale-95 shadow-md shadow-emerald-600/25"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Save Image</span>
            </button>

            <button
              onClick={handleCopyText}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs transition-all active:scale-95 border border-white/[0.08]"
            >
              {copiedStatus ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedStatus ? "Copied Text!" : "Copy Text"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
