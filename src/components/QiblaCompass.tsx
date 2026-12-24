"use client";

import React, { useState, useEffect, useCallback } from "react";
import type { LocationCoords } from "@/types";
import {
  calculateQiblaBearing,
  calculateDistanceToKaaba,
  getDirectionName,
  getSolarQiblaGuidance,
} from "@/utils/qibla";
import {
  Compass,
  RotateCw,
  CheckCircle2,
  Sliders,
  Smartphone,
  X,
  MapPin,
  Navigation,
  Sun,
  ExternalLink,
} from "lucide-react";
import { NearbyMasjidsSheet } from "@/components/NearbyMasjidsSheet";

interface QiblaCompassProps {
  location: LocationCoords;
}

export const QiblaCompass: React.FC<QiblaCompassProps> = ({ location }) => {
  const [deviceHeading, setDeviceHeading] = useState<number>(0);
  const [hasSensor, setHasSensor] = useState<boolean>(false);
  const [isCalibrating, setIsCalibrating] = useState<boolean>(false);
  const [isMasjidsOpen, setIsMasjidsOpen] = useState<boolean>(false);
  const [permissionState, setPermissionState] = useState<"prompt" | "granted" | "denied">("prompt");
  const [needsOrientationPermission] = useState<boolean>(() => {
    if (typeof window === "undefined" || typeof DeviceOrientationEvent === "undefined") {
      return false;
    }
    const devEvent = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<string>;
    };
    return typeof devEvent?.requestPermission === "function";
  });
  const [manualOffset, setManualOffset] = useState<number>(0);
  const [useManualMode, setUseManualMode] = useState<boolean>(false);
  const [solarNow, setSolarNow] = useState<Date>(() => new Date());

  // Refresh solar azimuth every 60s
  useEffect(() => {
    const id = setInterval(() => setSolarNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);

  // Exact target angle to Kaaba & live solar verification guidance
  const qiblaAngle = calculateQiblaBearing(location.latitude, location.longitude);
  const distanceKm = calculateDistanceToKaaba(location.latitude, location.longitude);
  const directionName = getDirectionName(qiblaAngle);
  const solar = getSolarQiblaGuidance(location.latitude, location.longitude, solarNow);

  // Effective device heading (sensor or manual simulator)
  const currentHeading = useManualMode ? manualOffset : deviceHeading;

  // Shortest-path continuous dial angle so crossing 0°/359° never spins backwards 359°
  const [continuousHeading, setContinuousHeading] = useState<number>(currentHeading);
  const delta = ((currentHeading - continuousHeading + 540) % 360) - 180;
  const nextContinuousHeading = continuousHeading + delta;
  if (Math.abs(delta) > 0.001) setContinuousHeading(nextContinuousHeading);
  const smoothDialAngle = -nextContinuousHeading;

  // The needle rotation relative to user phone's top
  const relativeAngle = (qiblaAngle - currentHeading + 360) % 360;

  // Is phone aligned within ±3 degrees of Kaaba
  const isAligned = relativeAngle <= 3 || relativeAngle >= 357;

  // Haptic feedback when aligned
  useEffect(() => {
    if (isAligned && typeof window !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(40);
      } catch {
        // Ignored on non-supporting devices
      }
    }
  }, [isAligned]);

  // Handle device orientation
  const handleOrientation = useCallback((event: DeviceOrientationEvent) => {
    let heading = 0;

    // iOS WebKit compass heading
    if (
      "webkitCompassHeading" in event &&
      typeof (event as unknown as { webkitCompassHeading: number }).webkitCompassHeading ===
        "number"
    ) {
      heading = (event as unknown as { webkitCompassHeading: number }).webkitCompassHeading;
      setHasSensor(true);
    }
    // Android Chrome absolute orientation
    else if (event.alpha !== null && event.alpha !== undefined) {
      heading = (360 - event.alpha) % 360;
      setHasSensor(true);
    }

    setDeviceHeading(Math.round(heading));
  }, []);

  const requestOrientationPermission = async () => {
    const devEvent = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<string>;
    };
    const attachListeners = () => {
      const win: Window = window;
      win.removeEventListener("deviceorientationabsolute", handleOrientation, true);
      win.removeEventListener("deviceorientation", handleOrientation, true);
      const hasAbsolute =
        "ondeviceorientationabsolute" in (win as unknown as Record<string, unknown>);
      if (hasAbsolute) {
        win.addEventListener("deviceorientationabsolute", handleOrientation, true);
      } else {
        win.addEventListener("deviceorientation", handleOrientation, true);
      }
    };

    if (typeof window !== "undefined" && typeof devEvent?.requestPermission === "function") {
      try {
        const response = await devEvent.requestPermission();
        if (response === "granted") {
          setPermissionState("granted");
          attachListeners();
        } else {
          setPermissionState("denied");
        }
      } catch (err) {
        console.error("Error requesting orientation permission:", err);
        setPermissionState("denied");
      }
    } else if (typeof window !== "undefined") {
      attachListeners();
      setPermissionState("granted");
    }
  };

  useEffect(() => {
    const devEvent = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<string>;
    };
    if (typeof window !== "undefined") {
      if (typeof devEvent?.requestPermission !== "function") {
        const win: Window = window;
        const hasAbsolute =
          "ondeviceorientationabsolute" in (win as unknown as Record<string, unknown>);
        if (hasAbsolute) {
          win.addEventListener("deviceorientationabsolute", handleOrientation, true);
        } else {
          win.addEventListener("deviceorientation", handleOrientation, true);
        }
      }
    }

    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("deviceorientationabsolute", handleOrientation, true);
        window.removeEventListener("deviceorientation", handleOrientation, true);
      }
    };
  }, [handleOrientation]);

  useEffect(() => {
    if (!isCalibrating) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsCalibrating(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isCalibrating]);

  return (
    <div className="space-y-5 max-w-2xl mx-auto">
      {/* Alignment Status Banner */}
      <div
        className={`rounded-2xl p-4 transition-all duration-300 border flex items-center justify-between ${
          isAligned
            ? "bg-gradient-to-r from-emerald-950 via-teal-900 to-emerald-950 border-emerald-400 text-emerald-200 shadow-lg shadow-emerald-500/20"
            : "bg-slate-900/80 border-slate-800 text-slate-300"
        }`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`p-2.5 rounded-xl ${
              isAligned
                ? "bg-emerald-500/20 text-emerald-300 animate-pulse"
                : "bg-slate-800 text-slate-400"
            }`}
          >
            {isAligned ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            ) : (
              <Compass className="w-5 h-5 text-teal-400" />
            )}
          </div>
          <div>
            <h3 className="font-bold text-sm text-white">
              {isAligned
                ? "Aligned with Kaaba! مواجه للكعبة"
                : `Rotate Phone toward ${qiblaAngle.toFixed(0)}° ${directionName}`}
            </h3>
            <p className="text-xs text-slate-400">
              Qibla Bearing:{" "}
              <strong className="text-emerald-400">{qiblaAngle.toFixed(1)}°</strong> from True North
            </p>
          </div>
        </div>

        <div className="text-right">
          <div className="text-xs font-mono font-bold text-white">
            {distanceKm.toLocaleString()} km
          </div>
          <div className="text-[10px] text-slate-400">To Makkah</div>
        </div>
      </div>

      {/* Compass Interactive Dial */}
      <div className="relative flex flex-col items-center justify-center py-6">
        {/* Alignment Glow Ring */}
        <div
          className={`relative w-72 h-72 sm:w-80 sm:h-80 rounded-full flex items-center justify-center transition-all duration-500 ${
            isAligned
              ? "ring-8 ring-emerald-500/40 shadow-2xl shadow-emerald-500/30 scale-105"
              : "ring-2 ring-slate-800 shadow-xl"
          } bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900`}
        >
          {/* Compass Face Dial (Rotates opposite to device heading along shortest path) */}
          <div
            className="absolute inset-4 rounded-full border border-slate-800/80 flex items-center justify-center transition-transform duration-200 ease-out"
            style={{ transform: `rotate(${smoothDialAngle}deg)` }}
          >
            {/* Cardinal Direction Markers */}
            <span className="absolute top-2 text-xs font-bold font-mono text-rose-400">N</span>
            <span className="absolute right-2 text-xs font-bold font-mono text-slate-400">E</span>
            <span className="absolute bottom-2 text-xs font-bold font-mono text-slate-400">S</span>
            <span className="absolute left-2 text-xs font-bold font-mono text-slate-400">W</span>

            {/* Dial Ticks (Every 30 degrees) */}
            {Array.from({ length: 12 }).map((_, i) => (
              <div
                key={i}
                className="absolute w-full h-full pointer-events-none flex justify-center"
                style={{ transform: `rotate(${i * 30}deg)` }}
              >
                <div
                  className={`w-0.5 ${
                    i % 3 === 0 ? "h-3 bg-slate-500" : "h-1.5 bg-slate-700"
                  }`}
                />
              </div>
            ))}

            {/* Live Sun Direction Marker on Dial (Daylight Compass-Free Cross-Check) */}
            {solar.isDaylight && (
              <div
                className="absolute w-full h-full flex flex-col items-center pointer-events-none"
                style={{ transform: `rotate(${solar.sunAzimuthDeg}deg)` }}
              >
                <div className="mt-1.5 flex flex-col items-center">
                  <div className="w-5 h-5 rounded-full bg-amber-400/20 border border-amber-300 flex items-center justify-center shadow-sm shadow-amber-400/40">
                    <Sun className="w-3 h-3 text-amber-300" />
                  </div>
                </div>
              </div>
            )}

            {/* Kaaba Direction Indicator on Dial */}
            <div
              className="absolute w-full h-full flex flex-col items-center pointer-events-none"
              style={{ transform: `rotate(${qiblaAngle}deg)` }}
            >
              {/* Kaaba Marker (Authored SVG Emblem) */}
              <div className="mt-1 flex flex-col items-center">
                <div className="w-7 h-7 bg-slate-950 rounded-lg flex items-center justify-center shadow-lg shadow-amber-400/35 border border-amber-300">
                  <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
                    <rect
                      x="4"
                      y="5"
                      width="16"
                      height="15"
                      rx="2"
                      fill="#0f172a"
                      stroke="#fbbf24"
                      strokeWidth="1.5"
                    />
                    <rect x="4" y="8.5" width="16" height="2.6" fill="#fbbf24" />
                    <rect x="13" y="13" width="3" height="5" rx="0.6" fill="#fbbf24" />
                  </svg>
                </div>
                <span className="text-[11px] font-bold text-amber-300 bg-slate-950/80 px-1.5 rounded mt-0.5">
                  Qibla
                </span>
              </div>
            </div>
          </div>

          {/* Center Phone Bearing Crosshair & Target Needle */}
          <div className="relative z-10 w-24 h-24 rounded-full bg-slate-900/90 border border-emerald-500/30 flex flex-col items-center justify-center shadow-inner">
            <span className="text-xl font-mono font-extrabold text-emerald-400">
              {relativeAngle.toFixed(0)}°
            </span>
            <span className="text-[10px] text-slate-400 uppercase font-semibold">
              {isAligned ? "Aligned" : "Offset"}
            </span>
          </div>

          {/* North Needle Indicator (Top of device) */}
          <div className="absolute top-0 w-3 h-3 bg-emerald-500 transform rotate-45 -translate-y-1 shadow-sm" />
        </div>
      </div>

      {/* Sensor / Simulator Controls */}
      <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-emerald-400" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Orientation Sensor & Calibration
            </h4>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsCalibrating(true)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 font-semibold transition"
            >
              <RotateCw className="w-3.5 h-3.5 text-amber-400" />
              <span>Calibrate (Figure-8)</span>
            </button>

            <button
              onClick={() => setUseManualMode(!useManualMode)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
            >
              <Sliders className="w-3.5 h-3.5 text-teal-400" />
              <span>{useManualMode ? "Use Live Sensor" : "Simulate / Manual"}</span>
            </button>

            {needsOrientationPermission && permissionState !== "granted" && (
              <button
                onClick={requestOrientationPermission}
                className="px-2.5 py-1 rounded-lg text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-medium"
              >
                Enable Sensor
              </button>
            )}
          </div>
        </div>

        {useManualMode ? (
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Simulate Phone Compass Heading:</span>
              <span className="font-mono font-bold text-white">{manualOffset}°</span>
            </div>
            <input
              type="range"
              min="0"
              max="359"
              value={manualOffset}
              onChange={(e) => setManualOffset(Number(e.target.value))}
              className="w-full accent-emerald-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-mono">
              <span>0° (North)</span>
              <span>90° (East)</span>
              <span>180° (South)</span>
              <span>270° (West)</span>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
            <span>
              Status:{" "}
              <strong className={hasSensor ? "text-emerald-400" : "text-amber-400"}>
                {hasSensor
                  ? "Active Sensor Feed"
                  : "No hardware magnetometer detected (use Simulate / Manual slider)"}
              </strong>
            </span>
            <span className="font-mono">Current Heading: {currentHeading}°</span>
          </div>
        )}
      </div>

      {/* Compass-Free Sun & Map Verification Card */}
      <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sun className="w-4 h-4 text-amber-400" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Compass-Free Sun & Map Verification
            </h4>
          </div>
          <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-950 border border-slate-800 text-amber-300">
            {solar.isDaylight
              ? `Sun ${Math.round(solar.sunAzimuthDeg)}° ${solar.sunDirectionName} • Alt ${Math.round(
                  solar.sunAltitudeDeg
                )}°`
              : "Nighttime (Sun Below Horizon)"}
          </span>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">{solar.guidanceText}</p>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <span className="text-[11px] text-slate-400">
            Works 100% offline even when metal walls or cases disturb phone sensors.
          </span>
          <a
            href="https://qiblafinder.withgoogle.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-emerald-300 hover:text-white active:scale-95 transition"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open Qibla Map Sightline</span>
          </a>
        </div>
      </div>

      {/* Geodetic Great-Circle Reference & Nearby Masjids Card */}
      <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-4 text-xs text-slate-400 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <p className="font-semibold text-slate-200 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-emerald-400" />
            <span>
              Great-Circle Vector from {location.city}, {location.country}
            </span>
          </p>
          <p className="text-slate-400">
            Face <strong className="text-emerald-300">{qiblaAngle.toFixed(1)}° ({directionName})</strong>{" "}
            clockwise from True North toward Al-Masjid al-Haram (21.4225°N, 39.8262°E).
          </p>
        </div>

        <button
          onClick={() => setIsMasjidsOpen(true)}
          className="px-3.5 py-2.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600 border border-emerald-500/40 text-emerald-300 hover:text-white font-bold flex items-center justify-center gap-1.5 shrink-0 active:scale-95 transition"
        >
          <Navigation className="w-3.5 h-3.5" />
          <span>Nearby Masjids & Home Pin</span>
        </button>
      </div>

      {/* Nearby Masjids OpenStreetMap Bottom Sheet */}
      <NearbyMasjidsSheet
        isOpen={isMasjidsOpen}
        onClose={() => setIsMasjidsOpen(false)}
        location={location}
      />

      {/* Figure-8 Calibration Bottom Sheet / Modal */}
      {isCalibrating && (
        <div
          onClick={() => setIsCalibrating(false)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-slate-900 border-t sm:border border-slate-800 rounded-t-3xl sm:rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl safe-area-pb"
          >
            <div className="w-10 h-1.5 rounded-full bg-slate-700/80 mx-auto sm:hidden" />
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <RotateCw className="w-4 h-4 text-amber-400" />
                <span>Compass Figure-8 Calibration</span>
              </h3>
              <button
                onClick={() => setIsCalibrating(false)}
                className="p-1.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col items-center text-center space-y-3">
              <div className="text-4xl font-extrabold text-emerald-400 font-mono">8</div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Wave and tilt your device slowly in a <strong>Figure-8 motion</strong> 3 to 4 times
                away from metal tables, laptop magnets, or magnetic phone cases.
              </p>
            </div>

            <button
              onClick={() => setIsCalibrating(false)}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs active:scale-95 transition"
            >
              Done Calibrating
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
