"use client";

import React, { useEffect, useRef, useState } from "react";
import { LocationCoords } from "@/types";
import { idbGet, idbSet } from "@/utils/offlineDb";
import { MapPin, Navigation, ExternalLink, RefreshCw, X, Compass } from "lucide-react";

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

  const validCoords =
    Number.isFinite(location.latitude) &&
    Number.isFinite(location.longitude) &&
    Math.abs(location.latitude) <= 90 &&
    Math.abs(location.longitude) <= 180;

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
    const cacheKey = `noor_masjids_${safeLat.toFixed(2)}_${safeLon.toFixed(
      2
    )}_${radiusMeters}`;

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
            if (typeof lat !== "number" || typeof lon !== "number" || !Number.isFinite(lat) || !Number.isFinite(lon)) {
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
        // Check if aborted due to timeout vs unmount/reswitch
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
    if (isOpen) {
      loadMasjids(false);
    }
    return () => {
      activeControllerRef.current?.abort();
      activeControllerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, location.latitude, location.longitude, radiusMeters]);

  if (!isOpen) return null;

  const externalMapsSearchUrl = `https://www.google.com/maps/search/mosque/@${location.latitude},${location.longitude},14z`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Nearby Masjids and Jumu'ah Finder"
      onClick={onClose}
      className="fixed inset-0 z-[65] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg bg-slate-900 border-t sm:border border-white/[0.1] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col max-h-[85dvh] safe-area-pb overflow-hidden"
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
                Powered by OpenStreetMap • Cached offline per city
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

        <div className="flex-1 sheet-scroll p-4 space-y-2.5">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2.5 text-slate-400">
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
            masjids.map((m) => (
              <div
                key={m.id}
                className="p-3.5 rounded-2xl bg-slate-950/75 border border-slate-800 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <h4 className="text-xs sm:text-sm font-bold text-white truncate">{m.name}</h4>
                  <p className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                    <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
                    <span>
                      {m.distanceKm < 1
                        ? `${Math.round(m.distanceKm * 1000)} m away`
                        : `${m.distanceKm.toFixed(1)} km away`}
                      {m.address ? ` • ${m.address}` : ""}
                    </span>
                  </p>
                </div>

                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${m.lat},${m.lon}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600 border border-emerald-500/40 text-emerald-300 hover:text-white text-xs font-bold flex items-center gap-1.5 shrink-0 active:scale-95 transition"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Directions</span>
                </a>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
