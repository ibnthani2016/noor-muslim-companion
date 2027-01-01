"use client";

import React, { useCallback, useEffect, useState } from "react";
import type { NavTab } from "@/components/BottomNav";
import {
  APP_WALKTHROUGH_DONE_KEY,
  computeSpotlightCardPosition,
  SpotlightRect,
  WALKTHROUGH_STEPS,
} from "@/data/walkthroughSteps";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Grid,
  Settings,
  Sparkles,
  X,
} from "lucide-react";

interface AppWalkthroughTourProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateTab: (tab: NavTab) => void;
  onOpenSettings: () => void;
  onOpenGuide: () => void;
}

const STEP_ICONS: Record<string, React.ElementType> = {
  prayer: Clock,
  quran: BookOpen,
  adhkar: Sparkles,
  qibla: Compass,
  more: Grid,
  settings: Settings,
};

function findVisibleTargetRect(
  targetId: string,
  fallbackTargetId?: string
): SpotlightRect | null {
  if (typeof document === "undefined") return null;

  const lookupIds = fallbackTargetId ? [targetId, fallbackTargetId] : [targetId];
  for (const id of lookupIds) {
    const nodes = document.querySelectorAll(`[data-tour-id="${id}"]`);
    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i] as HTMLElement;
      const r = el.getBoundingClientRect();
      if (r.width > 4 && r.height > 4) {
        return {
          top: Math.max(4, r.top - 5),
          left: Math.max(4, r.left - 5),
          width: r.width + 10,
          height: r.height + 10,
        };
      }
    }
  }
  return null;
}

export const AppWalkthroughTour: React.FC<AppWalkthroughTourProps> = ({
  isOpen,
  onClose,
  onNavigateTab,
  onOpenSettings,
  onOpenGuide,
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<SpotlightRect | null>(null);
  const [viewport, setViewport] = useState<{ w: number; h: number }>({
    w: typeof window !== "undefined" ? window.innerWidth : 1024,
    h: typeof window !== "undefined" ? window.innerHeight : 768,
  });

  const step = WALKTHROUGH_STEPS[stepIndex] || WALKTHROUGH_STEPS[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === WALKTHROUGH_STEPS.length - 1;
  const StepIcon = STEP_ICONS[step.id] || Sparkles;

  const finishTour = useCallback(() => {
    try {
      localStorage.setItem(APP_WALKTHROUGH_DONE_KEY, "true");
    } catch {
      // ignore storage errors
    }
    onClose();
  }, [onClose]);

  const goToStep = useCallback(
    (nextIndex: number) => {
      const bounded = Math.max(0, Math.min(WALKTHROUGH_STEPS.length - 1, nextIndex));
      setStepIndex(bounded);
      const nextStep = WALKTHROUGH_STEPS[bounded];
      if (nextStep?.switchToTab) {
        onNavigateTab(nextStep.switchToTab);
      }
    },
    [onNavigateTab]
  );

  // Switch active tab on initial open and track target button rect on resize/scroll
  useEffect(() => {
    if (!isOpen) return;

    if (step.switchToTab) {
      onNavigateTab(step.switchToTab);
    }

    const measure = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
      setTargetRect(findVisibleTargetRect(step.targetId, step.fallbackTargetId));
    };

    const timer = setTimeout(measure, 45);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [isOpen, step.id, step.targetId, step.fallbackTargetId, step.switchToTab, onNavigateTab]);

  // Keyboard navigation: Escape closes, Left/Right arrows step through
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        finishTour();
      } else if (e.key === "ArrowRight") {
        if (isLast) finishTour();
        else goToStep(stepIndex + 1);
      } else if (e.key === "ArrowLeft" && !isFirst) {
        goToStep(stepIndex - 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [finishTour, goToStep, isFirst, isLast, isOpen, stepIndex]);

  if (!isOpen) return null;

  const cardWidth = Math.min(390, Math.max(280, viewport.w - 24));
  const estimatedCardHeight = 290;
  const layout = computeSpotlightCardPosition({
    targetRect,
    viewportWidth: viewport.w,
    viewportHeight: viewport.h,
    cardWidth,
    cardHeight: estimatedCardHeight,
  });

  return (
    <div
      className="fixed inset-0 z-[70]"
      role="dialog"
      aria-modal="true"
      aria-label={`Noor Walkthrough Step ${stepIndex + 1} of ${WALKTHROUGH_STEPS.length}: ${step.title}`}
    >
      {/* Dimmed click-catcher backdrop when no spotlight target is visible */}
      {!targetRect && (
        <div
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-[2px]"
          onClick={finishTour}
        />
      )}

      {/* Glowing Cutout Ring around the real live UI button */}
      {targetRect && (
        <>
          <div
            className="fixed inset-0"
            onClick={finishTour}
            aria-hidden="true"
          />
          <div
            className="fixed rounded-2xl border-2 border-emerald-400 pointer-events-none transition-all duration-300 ease-out"
            style={{
              top: targetRect.top,
              left: targetRect.left,
              width: targetRect.width,
              height: targetRect.height,
              boxShadow:
                "0 0 0 9999px rgba(2, 6, 23, 0.78), 0 0 24px rgba(16, 185, 129, 0.55)",
            }}
            aria-hidden="true"
          />
        </>
      )}

      {/* Floating Walkthrough Card */}
      <div
        className="fixed rounded-3xl bg-slate-900 border-2 border-emerald-500/60 p-4 sm:p-5 shadow-2xl shadow-black/80 space-y-3.5 transition-all duration-300 ease-out"
        style={{
          top: layout.top,
          left: layout.left,
          width: cardWidth,
          maxHeight: Math.max(220, viewport.h - 24),
          overflowY: "auto",
        }}
      >
        {/* Top Row: Step Counter + Skip */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-300 shrink-0">
              <StepIcon className="w-4 h-4" />
            </span>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 block">
                Quick Tour · {stepIndex + 1} of {WALKTHROUGH_STEPS.length}
              </span>
              <h3 className="text-sm sm:text-base font-bold text-white leading-snug">
                {step.title}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={finishTour}
            className="min-h-9 min-w-9 p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center shrink-0"
            aria-label="Skip Walkthrough"
            title="Skip Walkthrough"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Arabic Subtitle */}
        <p dir="rtl" className="font-arabic text-sm text-emerald-300/90 text-right -mt-1">
          {step.arabicTitle}
        </p>

        {/* Description */}
        <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
          {step.description}
        </p>

        {/* Highlight Chips */}
        <div className="flex flex-wrap gap-1.5">
          {step.highlights.map((chip) => (
            <span
              key={chip}
              className="px-2.5 py-0.5 rounded-full bg-emerald-950/70 border border-emerald-500/35 text-[11px] font-semibold text-emerald-200"
            >
              {chip}
            </span>
          ))}
        </div>

        {/* Interactive Step Dots */}
        <div className="flex items-center justify-center gap-1.5 pt-0.5">
          {WALKTHROUGH_STEPS.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => goToStep(idx)}
              aria-label={`Jump to step ${idx + 1}: ${s.title}`}
              className={`h-2 rounded-full transition-all ${
                idx === stepIndex
                  ? "w-6 bg-emerald-400"
                  : idx < stepIndex
                  ? "w-2 bg-emerald-700 hover:bg-emerald-500"
                  : "w-2 bg-slate-700 hover:bg-slate-500"
              }`}
            />
          ))}
        </div>

        {/* Controls Footer */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
          <div className="flex items-center gap-1.5">
            {!isFirst ? (
              <button
                type="button"
                onClick={() => goToStep(stepIndex - 1)}
                className="min-h-10 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={finishTour}
                className="min-h-10 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-400 hover:text-white"
              >
                Skip
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {step.actionLabel && step.actionKind && (
              <button
                type="button"
                onClick={() => {
                  finishTour();
                  if (step.actionKind === "open_settings") onOpenSettings();
                  else if (step.actionKind === "open_guide") onOpenGuide();
                }}
                className="min-h-10 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-emerald-500/40 text-xs font-bold text-emerald-300"
              >
                {step.actionLabel}
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (isLast) finishTour();
                else goToStep(stepIndex + 1);
              }}
              className="min-h-10 px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1 shadow-md shadow-emerald-950/60 active:scale-95 transition"
            >
              <span>{isLast ? "Finish Tour" : "Next"}</span>
              {!isLast && <ChevronRight className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
