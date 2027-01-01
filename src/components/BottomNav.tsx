"use client";

import React, { useState, useEffect } from "react";
import { getTranslations, UiLanguage } from "@/i18n/translations";
import {
  Clock,
  Compass,
  BookOpen,
  Sparkles,
  Calculator,
  Calendar,
  Tv,
  Palette,
  Grid,
  ShieldCheck,
  X,
} from "lucide-react";

export type NavTab =
  | "prayer"
  | "quran"
  | "adhkar"
  | "qibla"
  | "media"
  | "cards"
  | "zakat"
  | "calendar"
  | "focus";

interface BottomNavProps {
  activeTab: NavTab;
  onChangeTab: (tab: NavTab) => void;
  uiLang?: UiLanguage;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onChangeTab,
  uiLang = "en",
}) => {
  const t = getTranslations(uiLang);
  const [isMoreSheetOpen, setIsMoreSheetOpen] = useState(false);

  const primaryMobileItems: { id: NavTab; label: string; icon: React.ElementType }[] = [
    { id: "prayer", label: t.navPrayer, icon: Clock },
    { id: "quran", label: t.navQuran, icon: BookOpen },
    { id: "adhkar", label: t.navAdhkar, icon: Sparkles },
    { id: "qibla", label: t.navQibla, icon: Compass },
  ];

  const secondaryItems: { id: NavTab; label: string; arabicLabel: string; desc: string; icon: React.ElementType }[] = [
    { id: "calendar", label: t.calendarLabel, arabicLabel: "التقويم الهجري", desc: t.calendarDesc, icon: Calendar },
    { id: "zakat", label: t.zakatLabel, arabicLabel: "حاسبة الزكاة", desc: t.zakatDesc, icon: Calculator },
    { id: "cards", label: t.cardsLabel, arabicLabel: "بطاقات الدعوة", desc: t.cardsDesc, icon: Palette },
    { id: "media", label: t.mediaLabel, arabicLabel: "المحتوى المرئي", desc: t.mediaDesc, icon: Tv },
    { id: "focus", label: t.focusLabel, arabicLabel: "وضع التركيز", desc: t.focusDesc, icon: ShieldCheck },
  ];

  const allDesktopItems: { id: NavTab; label: string; arabicLabel: string; icon: React.ElementType }[] = [
    { id: "prayer", label: t.navPrayer, arabicLabel: "الصلاة", icon: Clock },
    { id: "quran", label: t.navQuran, arabicLabel: "القرآن", icon: BookOpen },
    { id: "adhkar", label: t.navAdhkar, arabicLabel: "الأذكار", icon: Sparkles },
    { id: "qibla", label: t.navQibla, arabicLabel: "القبلة", icon: Compass },
    { id: "calendar", label: t.navCalendar, arabicLabel: "التقويم", icon: Calendar },
    { id: "zakat", label: t.navZakat, arabicLabel: "الزكاة", icon: Calculator },
    { id: "cards", label: t.navCards, arabicLabel: "البطاقات", icon: Palette },
    { id: "media", label: t.navMedia, arabicLabel: "المحتوى", icon: Tv },
    { id: "focus", label: t.navFocus, arabicLabel: "التركيز", icon: ShieldCheck },
  ];

  const isMoreActive = ["media", "cards", "zakat", "calendar", "focus"].includes(activeTab);

  useEffect(() => {
    if (!isMoreSheetOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsMoreSheetOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMoreSheetOpen]);

  return (
    <>
      {/* Mobile Ergonomic Bottom Bar (4 Core Daily Worship Tabs + More Sheet) */}
      <nav
        aria-label="Primary Mobile Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 bg-slate-950/95 backdrop-blur-xl border-t border-white/[0.08] px-2 pt-1 md:hidden safe-area-pb shadow-[0_-8px_24px_rgba(0,0,0,0.45)]"
      >
        <div className="grid grid-cols-5 items-center">
          {primaryMobileItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                data-tour-id={`tour-nav-${item.id}`}
                onClick={() => {
                  setIsMoreSheetOpen(false);
                  onChangeTab(item.id);
                }}
                className={`flex flex-col items-center justify-center py-1 min-h-[48px] transition-all active:scale-95 duration-150 ${
                  isActive ? "text-emerald-400 font-semibold" : "text-slate-300 hover:text-white"
                }`}
              >
                <div
                  className={`px-2.5 py-1 rounded-xl transition-all duration-200 ${
                    isActive ? "bg-emerald-500/20 shadow-sm shadow-emerald-500/30" : ""
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <span className="text-[11px] tracking-tight mt-0.5 truncate max-w-full">{item.label}</span>
              </button>
            );
          })}

          {/* 5th Mobile Anchor: More Button */}
          <button
            data-tour-id="tour-nav-more"
            onClick={() => setIsMoreSheetOpen(!isMoreSheetOpen)}
            aria-expanded={isMoreSheetOpen}
            className={`flex flex-col items-center justify-center py-1 min-h-[48px] transition-all active:scale-95 duration-150 ${
              isMoreActive || isMoreSheetOpen
                ? "text-emerald-400 font-semibold"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <div
              className={`px-2.5 py-1 rounded-xl transition-all duration-200 ${
                isMoreActive || isMoreSheetOpen
                  ? "bg-emerald-500/20 shadow-sm shadow-emerald-500/30"
                  : ""
              }`}
            >
              <Grid className="w-4 h-4" />
            </div>
            <span className="text-[11px] tracking-tight mt-0.5 truncate max-w-full">{t.navMore}</span>
          </button>
        </div>
      </nav>

      {/* Mobile Slide-Up "More" Bottom Sheet */}
      {isMoreSheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="More Islamic Tools and Utilities"
          onClick={() => setIsMoreSheetOpen(false)}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex flex-col justify-end md:hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-slate-900 border-t border-white/[0.1] rounded-t-3xl px-5 pt-3 pb-6 space-y-4 shadow-2xl safe-area-pb sheet-scroll max-h-[82dvh]"
          >
            <div className="w-10 h-1.5 rounded-full bg-slate-700/80 mx-auto" />

            <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
              <h4 className="text-sm font-bold text-white tracking-tight">{t.moreToolsTitle}</h4>
              <button
                onClick={() => setIsMoreSheetOpen(false)}
                aria-label="Close More Menu"
                className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white active:scale-95 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {secondaryItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                const isWide = item.id === "focus";
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      onChangeTab(item.id);
                      setIsMoreSheetOpen(false);
                    }}
                    className={`p-3.5 rounded-2xl text-left border transition-all active:scale-[0.97] ${
                      isWide
                        ? "col-span-2 flex items-center gap-3.5 h-20"
                        : "flex flex-col justify-between h-28"
                    } ${
                      isActive
                        ? "bg-gradient-to-br from-emerald-950/80 to-slate-900 border-emerald-500 shadow-lg shadow-emerald-950/40"
                        : "bg-slate-950/80 border-white/[0.06] hover:border-white/[0.15]"
                    }`}
                  >
                    <div className={`flex items-center ${isWide ? "shrink-0" : "justify-between"}`}>
                      <div className={`p-2.5 rounded-xl ${isActive ? "bg-emerald-500 text-slate-950" : "bg-slate-800 text-emerald-400"}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      {!isWide && uiLang !== "ar" && (
                        <span className="font-arabic text-xs text-emerald-300/80">{item.arabicLabel}</span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className={isWide ? "flex items-center justify-between gap-2" : ""}>
                        <h5 className="text-xs font-bold text-white tracking-tight truncate">{item.label}</h5>
                        {isWide && uiLang !== "ar" && (
                          <span className="font-arabic text-xs text-emerald-300/80 shrink-0">{item.arabicLabel}</span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 line-clamp-1">{item.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Desktop / Tablet Sub-Navbar */}
      <div className="hidden md:flex justify-center border-b border-white/[0.06] bg-slate-950/40 backdrop-blur-md px-4 py-2.5">
        <div className="flex items-center gap-1.5 p-1 bg-slate-900/90 rounded-2xl border border-white/[0.08] shadow-inner flex-wrap justify-center">
          {allDesktopItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                data-tour-id={`tour-nav-${item.id}`}
                onClick={() => onChangeTab(item.id)}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all duration-200 active:scale-95 ${
                  isActive
                    ? "bg-gradient-to-r from-emerald-700 to-teal-700 text-white shadow-md shadow-emerald-700/30 font-semibold"
                    : "text-slate-300 hover:text-white hover:bg-slate-800/60"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
                {uiLang !== "ar" && (
                  <span className="text-[11px] opacity-60 font-arabic">{item.arabicLabel}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
};
