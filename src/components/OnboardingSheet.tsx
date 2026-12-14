"use client";

import React, { useEffect, useState } from "react";
import { CalculationMethodKey, LocationCoords, MadhabKey } from "@/types";
import { COUNTRY_DIRECTORY, WORLD_REGIONS } from "@/data/cities";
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
  const [selectedCountry, setSelectedCountry] = useState<string>(
    location.country && COUNTRY_DIRECTORY.some((c) => c.country === location.country)
      ? location.country
      : "Nigeria"
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const completed = localStorage.getItem("noor_onboarding_v1_done");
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

  const activeCountryObj =
    COUNTRY_DIRECTORY.find((c) => c.country === selectedCountry) || COUNTRY_DIRECTORY[0];

  const handleCountryPick = (countryName: string) => {
    setSelectedCountry(countryName);
    const meta = COUNTRY_DIRECTORY.find((c) => c.country === countryName);
    if (meta && meta.cities.length > 0) {
      const firstCity = meta.cities[0];
      onSelectCity({
        city: firstCity.city,
        country: meta.country,
        latitude: firstCity.latitude,
        longitude: firstCity.longitude,
      });
      onChangeMethod(meta.recommendedMethod);
      if (meta.recommendedMadhab) {
        onChangeMadhab(meta.recommendedMadhab);
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to Noor Setup"
      className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center sm:p-4"
    >
      <div className="w-full sm:max-w-md bg-slate-900 border-t sm:border border-emerald-500/30 rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 space-y-4 shadow-2xl safe-area-pb max-h-[88dvh] flex flex-col">
        <div className="w-10 h-1.5 rounded-full bg-slate-700/80 mx-auto sm:hidden shrink-0" />

        {step === 1 ? (
          <>
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-white">Welcome to Noor (نُور)</h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                Accurate offline prayer times, Qibla, Mushaf & Tajweed Quran, and daily Adhkar.
                Choose your country and city:
              </p>
            </div>

            <button
              onClick={onRefreshLocation}
              disabled={isLocating}
              className="w-full py-2.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-700/25 active:scale-[0.98] transition shrink-0"
            >
              <Navigation className={`w-4 h-4 ${isLocating ? "animate-spin" : ""}`} />
              <span>
                {isLocating
                  ? "Detecting GPS Coordinates..."
                  : `Use Device GPS (Current: ${location.city})`}
              </span>
            </button>

            {/* Country Selector Grouped by World Region */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 block">
                1. Select Country ({COUNTRY_DIRECTORY.length} Countries)
              </label>
              <select
                value={activeCountryObj.country}
                onChange={(e) => handleCountryPick(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
              >
                {WORLD_REGIONS.map((region) => (
                  <optgroup key={region} label={region}>
                    {COUNTRY_DIRECTORY.filter((c) => c.region === region).map((c) => (
                      <option key={c.country} value={c.country}>
                        {c.country} ({c.cities.length}{" "}
                        {c.cities.length === 1 ? "city" : "cities"})
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            {/* Cities in Selected Country */}
            <div className="space-y-1.5 flex-1 min-h-0 flex flex-col">
              <label className="text-xs font-semibold text-slate-300 block">
                2. Select City in {activeCountryObj.country}
              </label>
              <div className="grid grid-cols-2 gap-2 max-h-44 sheet-scroll pr-1">
                {activeCountryObj.cities.map((c) => {
                  const active =
                    c.city === location.city && activeCountryObj.country === location.country;
                  return (
                    <button
                      key={`${c.city}-${activeCountryObj.country}`}
                      onClick={() => {
                        onSelectCity({
                          city: c.city,
                          country: activeCountryObj.country,
                          latitude: c.latitude,
                          longitude: c.longitude,
                        });
                        onChangeMethod(activeCountryObj.recommendedMethod);
                        if (activeCountryObj.recommendedMadhab) {
                          onChangeMadhab(activeCountryObj.recommendedMadhab);
                        }
                      }}
                      className={`p-2.5 rounded-xl border text-left text-xs flex items-center justify-between transition active:scale-95 ${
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

            <div className="flex items-center justify-between pt-1 shrink-0">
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
                <strong className="text-emerald-300">
                  {location.city}, {location.country}
                </strong>
                .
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
                <option value="Qatar">Qatar Ministry of Awqaf</option>
                <option value="Kuwait">Kuwait Ministry of Awqaf</option>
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
