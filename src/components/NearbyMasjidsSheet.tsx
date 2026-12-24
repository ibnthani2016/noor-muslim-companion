"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LocationCoords, HomeMasjidConfig } from "@/types";
import { idbGet, idbSet } from "@/utils/offlineDb";
import {
  MapPin,
  Navigation,
  ExternalLink,
  RefreshCw,
  X,
  Compass,
  Star,
  Clock,
  Trash2,
} from "lucide-react";

const HOME_MASJID_KEY = "noor_home_masjid_v1";

interface MasjidPlace {
  id: string;
  name: string;
  lat: number;
  lon: number;
  distanceKm: number;
  address?: string;
}

interface NearbyMasjidsSheetProps {
  isOpen: boolean;
  onClose: () => void;
  location: LocationCoords;
}

const EMPTY_IQAMAH: HomeMasjidConfig["iqamah"] = {
  fajr: "",
  dhuhr: "",
  asr: "",
  maghrib: "",
  isha: "",
  jumuah: "",
};

const IQAMAH_FIELDS: { key: keyof HomeMasjidConfig["iqamah"]; label: string; placeholder: string }[] = [
  { key: "fajr", label: "Fajr", placeholder: "05:45" },
  { key: "dhuhr", label: "Dhuhr", placeholder: "13:30" },
  { key: "asr", label: "Asr", placeholder: "16:45" },
  { key: "maghrib", label: "Maghrib", placeholder: "18:30" },
  { key: "isha", label: "Isha", placeholder: "20:00" },
  { key: "jumuah", label: "Jumu'ah", placeholder: "13:15" },
];

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export const NearbyMasjidsSheet: React.FC<NearbyMasjidsSheetProps> = ({
  isOpen,
  onClose,
  location,
}) => {
  const [masjids, setMasjids] = useState<MasjidPlace[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [radiusMeters, setRadiusMeters] = useState<3000 | 8000>(3000);
  const activeControllerRef = useRef<AbortController | null>(null);

  // Home Masjid Pin & Iqamah Editor state
  const [homeMasjid, setHomeMasjid] = useState<HomeMasjidConfig | null>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem(HOME_MASJID_KEY);
        return saved ? (JSON.parse(saved) as HomeMasjidConfig) : null;
      } catch {
        return null;
      }
    }
    return null;
  });
  const [isEditingHome, setIsEditingHome] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [draftAddress, setDraftAddress] = useState("");
  const [draftCoords, setDraftCoords] = useState<{ lat?: number; lon?: number }>({});
  const [draftIqamah, setDraftIqamah] = useState<HomeMasjidConfig["iqamah"]>(EMPTY_IQAMAH);

  const validCoords =
    Number.isFinite(location.latitude) &&
    Number.isFinite(location.longitude) &&
    Math.abs(location.latitude) <= 90 &&
    Math.abs(location.longitude) <= 180;

  const notifyHomeMasjidUpdated = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("noor:home-masjid-updated"));
    }
  };

  const openEditorWith = (initial?: {
    name?: string;
    address?: string;
    lat?: number;
    lon?: number;
    iqamah?: HomeMasjidConfig["iqamah"];
  }) => {
    setDraftName(initial?.name || homeMasjid?.name || "");
    setDraftAddress(initial?.address ?? homeMasjid?.address ?? "");
    setDraftCoords({
      lat: initial?.lat ?? homeMasjid?.lat,
      lon: initial?.lon ?? homeMasjid?.lon,
    });
    setDraftIqamah({
      ...EMPTY_IQAMAH,
      ...(homeMasjid?.iqamah || {}),
      ...(initial?.iqamah || {}),
    });
    setIsEditingHome(true);
  };

  const handleSaveHomeMasjid = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = draftName.trim();
    if (!cleanedName) return;
    const config: HomeMasjidConfig = {
      name: cleanedName,
      address: draftAddress.trim() || undefined,
      lat: draftCoords.lat,
      lon: draftCoords.lon,
      iqamah: {
        fajr: draftIqamah.fajr.trim(),
        dhuhr: draftIqamah.dhuhr.trim(),
        asr: draftIqamah.asr.trim(),
        maghrib: draftIqamah.maghrib.trim(),
        isha: draftIqamah.isha.trim(),
        jumuah: draftIqamah.jumuah.trim(),
      },
    };
    setHomeMasjid(config);
    if (typeof window !== "undefined") {
      localStorage.setItem(HOME_MASJID_KEY, JSON.stringify(config));
    }
    notifyHomeMasjidUpdated();
    setIsEditingHome(false);
  };

  const handleClearHomeMasjid = () => {
    setHomeMasjid(null);
    setIsEditingHome(false);
    if (typeof window !== "undefined") {
      localStorage.removeItem(HOME_MASJID_KEY);
    }
    notifyHomeMasjidUpdated();
  };

  const loadMasjids = async (forceNetwork = false) => {
    if (!validCoords) {
      setErrorMsg("Location coordinates are unavailable. Update your city in Settings.");
      setLoading(false);
      return;
    }

    activeControllerRef.current?.abort();
    const controller = new AbortController();
    activeControllerRef.current = controller;
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    const safeLat = Number(location.latitude.toFixed(6));
    const safeLon = Number(location.longitude.toFixed(6));
    const cacheKey = `noor_masjids_${safeLat.toFixed(2)}_${safeLon.toFixed(2)}_${radiusMeters}`;

    setLoading(true);
    setErrorMsg(null);

    if (!forceNetwork) {
      const cached = await idbGet<MasjidPlace[]>(cacheKey);
      if (controller.signal.aborted) {
        clearTimeout(timeoutId);
        return;
      }
      if (cached && cached.length > 0) {
        setMasjids(cached);
        setLoading(false);
        clearTimeout(timeoutId);
        return;
      }
    }

    try {
      const query = `[out:json][timeout:12];(node["amenity"="place_of_worship"]["religion"="muslim"](around:${radiusMeters},${safeLat},${safeLon});way["amenity"="place_of_worship"]["religion"="muslim"](around:${radiusMeters},${safeLat},${safeLon}););out center 25;`;
      const res = await fetch("https://overpass-api.de/api/interpreter", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
        body: `data=${encodeURIComponent(query)}`,
        signal: controller.signal,
      });
      if (!res.ok) throw new Error("Overpass network response error");
      const json = await res.json();
      if (controller.signal.aborted) return;

      const items: MasjidPlace[] = (json.elements || [])
        .map(
          (el: {
            id: number;
            lat?: number;
            lon?: number;
            center?: { lat: number; lon: number };
            tags?: Record<string, string>;
          }) => {
            const lat = el.lat ?? el.center?.lat;
            const lon = el.lon ?? el.center?.lon;
            if (
              typeof lat !== "number" ||
              typeof lon !== "number" ||
              !Number.isFinite(lat) ||
              !Number.isFinite(lon)
            ) {
              return null;
            }
            const name =
              el.tags?.["name:en"] ||
              el.tags?.name ||
              el.tags?.["name:ar"] ||
              "Local Masjid / Prayer Room";
            const street = el.tags?.["addr:street"] || el.tags?.["addr:suburb"] || "";
            return {
              id: String(el.id),
              name,
              lat,
              lon,
              distanceKm: haversineKm(safeLat, safeLon, lat, lon),
              address: street || undefined,
            } satisfies MasjidPlace;
          }
        )
        .filter(Boolean)
        .sort((a: MasjidPlace, b: MasjidPlace) => a.distanceKm - b.distanceKm)
        .slice(0, 18);

      setMasjids(items);
      if (items.length > 0) {
        await idbSet(cacheKey, items);
      }
    } catch (err) {
      if (controller.signal.aborted && (err as Error)?.name === "AbortError") {
        if (activeControllerRef.current === controller) {
          setErrorMsg(
            "OpenStreetMap took too long to respond. You can open nearby mosques directly in Maps below."
          );
        }
        return;
      }
      setErrorMsg(
        "Could not reach OpenStreetMap right now. You can still open nearby mosques directly in Maps below."
      );
    } finally {
      clearTimeout(timeoutId);
      if (activeControllerRef.current === controller) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    let timerId: ReturnType<typeof setTimeout> | undefined;
    if (isOpen) {
      timerId = setTimeout(() => {
        void loadMasjids(false);
      }, 0);
    }
    return () => {
      if (timerId !== undefined) clearTimeout(timerId);
      activeControllerRef.current?.abort();
      activeControllerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, location.latitude, location.longitude, radiusMeters]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const externalMapsSearchUrl = `https://www.google.com/maps/search/mosque/@${location.latitude},${location.longitude},14z`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Nearby Masjids and Home Masjid Iqamah"
      onClick={onClose}
      className="fixed inset-0 z-[65] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg bg-slate-900 border-t sm:border border-white/[0.1] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col max-h-[88dvh] safe-area-pb overflow-hidden"
      >
        <div className="px-5 pt-3 pb-3 border-b border-slate-800 space-y-2 shrink-0">
          <div className="w-10 h-1.5 rounded-full bg-slate-700/80 mx-auto sm:hidden" />

          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Compass className="w-4 h-4 text-emerald-400" />
                <span>Nearby Masjids ({location.city})</span>
              </h3>
              <p className="text-[11px] text-slate-400">
                Pin your Home Masjid & Iqamah times onto the Prayer dashboard
              </p>
            </div>
            <button
              onClick={onClose}
              aria-label="Close Nearby Masjids"
              className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white active:scale-95 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-1.5 text-xs">
              {([3000, 8000] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setRadiusMeters(r)}
                  className={`px-3 py-1 rounded-xl font-semibold border transition ${
                    radiusMeters === r
                      ? "bg-emerald-600 border-emerald-400 text-white"
                      : "bg-slate-950 border-slate-800 text-slate-400"
                  }`}
                >
                  Within {r / 1000} km
                </button>
              ))}
            </div>

            <button
              onClick={() => loadMasjids(true)}
              disabled={loading}
              className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-800 text-xs text-slate-300 hover:text-white active:scale-95 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        <div className="flex-1 sheet-scroll p-4 space-y-3">
          {/* Home Masjid & Local Iqamah Pin Card */}
          <div className="p-3.5 rounded-2xl bg-emerald-950/25 border border-emerald-500/30 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Star className="w-4 h-4 text-amber-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">
                    {homeMasjid ? homeMasjid.name : "My Home Masjid & Iqamah"}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">
                    {homeMasjid
                      ? homeMasjid.address || "Pinned to your Prayer Home screen"
                      : "Save local Iqamah & Jumu'ah times offline"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => (isEditingHome ? setIsEditingHome(false) : openEditorWith())}
                  className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold active:scale-95 transition"
                >
                  {isEditingHome ? "Cancel" : homeMasjid ? "Edit Iqamah" : "Set Home Masjid"}
                </button>
                {homeMasjid && !isEditingHome && (
                  <button
                    onClick={handleClearHomeMasjid}
                    aria-label="Unpin Home Masjid"
                    title="Unpin Home Masjid"
                    className="p-1.5 rounded-xl bg-slate-800 hover:bg-rose-900/50 text-slate-400 hover:text-rose-300 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Active Pinned Iqamah Preview */}
            {homeMasjid && !isEditingHome && (
              <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                {IQAMAH_FIELDS.map((f) => {
                  const val = homeMasjid.iqamah[f.key];
                  return (
                    <div
                      key={f.key}
                      className="px-2 py-1.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between"
                    >
                      <span className="text-slate-400">{f.label}</span>
                      <span className="font-mono font-bold text-emerald-300">{val || "--"}</span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Home Masjid Editor Form */}
            {isEditingHome && (
              <form onSubmit={handleSaveHomeMasjid} className="space-y-2.5 pt-1 text-xs">
                <input
                  type="text"
                  required
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="Masjid Name (e.g., Al-Noor Central Masjid)"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
                <input
                  type="text"
                  value={draftAddress}
                  onChange={(e) => setDraftAddress(e.target.value)}
                  placeholder="Street / Neighborhood (optional)"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />

                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-emerald-300 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>Local Iqamah & Jumu&apos;ah Times (optional, e.g. 13:30 or 1:30 PM)</span>
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {IQAMAH_FIELDS.map((f) => (
                      <label key={f.key} className="space-y-1">
                        <span className="block text-[10px] text-slate-400 font-semibold">
                          {f.label}
                        </span>
                        <input
                          type="text"
                          value={draftIqamah[f.key]}
                          onChange={(e) =>
                            setDraftIqamah((prev) => ({ ...prev, [f.key]: e.target.value }))
                          }
                          placeholder={f.placeholder}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white font-mono text-xs placeholder-slate-600 focus:outline-none focus:border-emerald-500"
                        />
                      </label>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold active:scale-[0.98] transition"
                >
                  Pin Home Masjid to Prayer Screen
                </button>
              </form>
            )}
          </div>

          {/* OpenStreetMap Discovery List */}
          {loading ? (
            <div className="py-10 flex flex-col items-center justify-center gap-2.5 text-slate-400">
              <div className="w-7 h-7 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs">Finding Masjids near {location.city}...</p>
            </div>
          ) : errorMsg ? (
            <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 text-xs text-slate-300 space-y-3">
              <p>{errorMsg}</p>
              <a
                href={externalMapsSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-bold"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Nearby Mosques in Maps</span>
              </a>
            </div>
          ) : masjids.length === 0 ? (
            <div className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 text-center space-y-3 text-xs text-slate-300">
              <p>No mapped Masjids found within {radiusMeters / 1000} km in OpenStreetMap.</p>
              <a
                href={externalMapsSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Search in Google Maps</span>
              </a>
            </div>
          ) : (
            masjids.map((m) => {
              const isPinned = homeMasjid?.name === m.name;
              return (
                <div
                  key={m.id}
                  className="p-3.5 rounded-2xl bg-slate-950/75 border border-slate-800 flex items-center justify-between gap-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <h4 className="text-xs sm:text-sm font-bold text-white truncate">{m.name}</h4>
                    <p className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                      <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
                      <span className="truncate">
                        {m.distanceKm < 1
                          ? `${Math.round(m.distanceKm * 1000)} m away`
                          : `${m.distanceKm.toFixed(1)} km away`}
                        {m.address ? ` • ${m.address}` : ""}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() =>
                        openEditorWith({
                          name: m.name,
                          address: m.address,
                          lat: m.lat,
                          lon: m.lon,
                        })
                      }
                      className={`px-2.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1 active:scale-95 transition ${
                        isPinned
                          ? "bg-amber-500/20 border-amber-400/50 text-amber-300"
                          : "bg-slate-900 border-slate-700 text-slate-300 hover:text-amber-300"
                      }`}
                      title="Pin as Home Masjid"
                    >
                      <Star className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{isPinned ? "Pinned" : "Pin"}</span>
                    </button>

                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${m.lat},${m.lon}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600 border border-emerald-500/40 text-emerald-300 hover:text-white text-xs font-bold flex items-center gap-1.5 active:scale-95 transition"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>Go</span>
                    </a>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
