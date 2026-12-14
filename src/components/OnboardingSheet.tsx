"use client";

import React, { useEffect, useState } from "react";
import { CalculationMethodKey, LocationCoords, MadhabKey } from "@/types";
import { WORLD_CITIES } from "@/data/cities";
import { MapPin, Navigation, Compass, ShieldCheck, Check, ChevronRight } from "lucide-react";

interface OnboardingSheetProps {
  location: LocationCoords;
  onSelectCity: (loc: LocationCoords) => void;
  onRefreshLocation: () => void;
  isLocating: boolean;
  method: CalculationMethodKey;
  onChangeMethod: (method: CalculationMethodKey) => void;
  madhab: MadhabKey;
  onChangeMadhab: (madhab: MadhabKey) => void;
}

function recommendAuthorityForCountry(country: string): CalculationMethodKey {
  const c = country.toLowerCase();
  if (c.includes("saudi")) return "UmmAlQura";
  if (c.includes("united states") || c.includes("usa") || c.includes("canada")) return "ISNA";
  if (c.includes("pakistan") || c.includes("india") || c.includes("bangladesh")) return "Karachi";
  if (c.includes("egypt") || c.includes("nigeria") || c.includes("morocco") || c.includes("kenya"))
    return "Egyptian";
  if (c.includes("emirates") || c.includes("uae")) return "Dubai";
  if (c.includes("qatar")) return "Qatar";
  if (c.includes("kuwait")) return "Kuwait";
  if (c.includes("singapore") || c.includes("malaysia") || c.includes("indonesia"))
    return "Singapore";
  return "MuslimWorldLeague";
}

export const OnboardingSheet: React.FC<OnboardingSheetProps> = ({
  location,
  onSelectCity,
  onRefreshLocation,
  isLocating,
  method,
  onChangeMethod,
  madhab,
  onChangeMadhab,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const completed = localStorage.getItem("noor_onboarding_v1_done");
    // Skip onboarding for existing users who already configured location or prayer logs
    const hasExistingData =
      Boolean(localStorage.getItem("noor_location")) ||
      Boolean(localStorage.getItem("noor_salah_tracker"));
    if (completed === "true" || hasExistingData) {
      localStorage.setItem("noor_onboarding_v1_done", "true");
      return;
    }
    setIsOpen(true);
  }, []);

  if (!isOpen) return null;

  const finishOnboarding = () => {
    if (typeof window !== "undefined") {
      localStorage.setItem("noor_onboarding_v1_done", "true");
    }
    setIsOpen(false);
  };

  const quickCities = WORLD_CITIES.slice(0, 8);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to Noor Setup"
      className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center sm:p-4"
    >
      <div className="w-full sm:max-w-md bg-slate-900 border-t sm:border border-emerald-500/30 rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 space-y-5 shadow-2xl safe-area-pb">
        <div className="w-10 h-1.5 rounded-full bg-slate-700/80 mx-auto sm:hidden" />

        {step === 1 ? (
          <>
            <div className="space-y-1.5">
              <h2 className="text-lg font-bold text-white">Welcome to Noor (نُور)</h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                Accurate offline prayer times, Qibla, Mushaf & Tajweed Quran, and daily Adhkar with
                zero ads or external tracking. Set your city first:
              </p>
            </div>

            <button
              onClick={() => {
                onRefreshLocation();
              }}
              disabled={isLocating}
              className="w-full py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-700/25 active:scale-[0.98] transition"
            >
              <Navigation className={`w-4 h-4 ${isLocating ? "animate-spin" : ""}`} />
              <span>
                {isLocating
                  ? "Detecting GPS Coordinates..."
                  : `Use Device GPS (Current: ${location.city})`}
              </span>
            </button>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-400">Or choose a major city:</p>
              <div className="grid grid-cols-2 gap-2 max-h-44 sheet-scroll pr-1">
                {quickCities.map((c) => {
                  const active = c.city === location.city;
                  return (
                    <button
                      key={`${c.city}-${c.country}`}
                      onClick={() => {
                        onSelectCity(c);
                        onChangeMethod(recommendAuthorityForCountry(c.country));
                      }}
                      className={`p-2.5 rounded-xl border text-left text-xs flex items-center justify-between transition ${
                        active
                          ? "bg-emerald-950/60 border-emerald-400 text-emerald-300 font-semibold"
                          : "bg-slate-950/60 border-slate-800 text-slate-300"
                      }`}
                    >
                      <span className="truncate flex items-center gap-1.5">
                        <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
                        {c.city}
                      </span>
                      {active && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                onClick={finishOnboarding}
                className="text-xs text-slate-400 hover:text-white px-2 py-2"
              >
                Skip for now
              </button>
              <button
                onClick={() => setStep(2)}
                className="px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-bold flex items-center gap-1.5 active:scale-95 transition"
              >
                <span>Next: Prayer Rules</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="space-y-1.5">
              <h2 className="text-lg font-bold text-white">Prayer Authority & Privacy</h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                Confirm your Asr jurisprudence and regional calculation standard for{" "}
                <strong className="text-emerald-300">{location.city}</strong>.
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-300">Asr Calculation (Madhab)</p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  onClick={() => onChangeMadhab("shafi")}
                  className={`p-3 rounded-xl border text-left transition ${
                    madhab === "shafi"
                      ? "bg-emerald-950/60 border-emerald-400 text-white"
                      : "bg-slate-950/60 border-slate-800 text-slate-400"
                  }`}
                >
                  <div className="font-bold">Standard (1x)</div>
                  <div className="text-[10px] opacity-80">Shafi, Maliki, Hanbali</div>
                </button>
                <button
                  onClick={() => onChangeMadhab("hanafi")}
                  className={`p-3 rounded-xl border text-left transition ${
                    madhab === "hanafi"
                      ? "bg-emerald-950/60 border-emerald-400 text-white"
                      : "bg-slate-950/60 border-slate-800 text-slate-400"
                  }`}
                >
                  <div className="font-bold">Hanafi (2x)</div>
                  <div className="text-[10px] opacity-80">Later Asr window</div>
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 block">
                Regional Authority
              </label>
              <select
                value={method}
                onChange={(e) => onChangeMethod(e.target.value as CalculationMethodKey)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white"
              >
                <option value="MuslimWorldLeague">Muslim World League (Global)</option>
                <option value="UmmAlQura">Umm Al-Qura (Makkah / Saudi Arabia)</option>
                <option value="Egyptian">Egyptian Authority (Africa / Middle East)</option>
                <option value="ISNA">ISNA (North America)</option>
                <option value="Karachi">Karachi (South Asia)</option>
                <option value="Dubai">Dubai / UAE</option>
                <option value="Singapore">MUIS (Singapore / SE Asia)</option>
              </select>
            </div>

            <div className="p-3 rounded-2xl bg-slate-950/75 border border-slate-800 flex items-start gap-2.5 text-xs text-slate-300">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                100% On-Device Privacy: Coordinates and worship streaks stay on your phone and can
                be backed up anytime in Settings.
              </span>
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                onClick={() => setStep(1)}
                className="text-xs text-slate-400 hover:text-white px-2 py-2"
              >
                Back
              </button>
              <button
                onClick={finishOnboarding}
                className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-emerald-600/20 active:scale-95 transition"
              >
                <Compass className="w-4 h-4" />
                <span>Start Using Noor</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
