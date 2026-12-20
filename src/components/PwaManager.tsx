"use client";

import React, { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { Download, Share, X, WifiOff } from "lucide-react";
import { requestPersistentStorage } from "@/utils/offlineDb";
import { showToast } from "@/components/ToastHost";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface PwaManagerProps {
  hasMiniPlayer?: boolean;
  suppressInstallPill?: boolean;
}

export const PwaManager: React.FC<PwaManagerProps> = ({
  hasMiniPlayer = false,
  suppressInstallPill = false,
}) => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosHint, setShowIosHint] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [dismissedInstall, setDismissedInstall] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setIsOffline(!navigator.onLine);
      if (localStorage.getItem("noor_pwa_install_dismissed") === "true") {
        setDismissedInstall(true);
      }
      const ua = navigator.userAgent || "";
      const isIos = /iPad|iPhone|iPod/.test(ua);
      const isStandalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
      if (isIos && !isStandalone) {
        setShowIosHint(true);
      }
    });

    const onOnline = () => {
      setIsOffline(false);
      showToast("Back online. Offline caches are active.", "success");
    };
    const onOffline = () => {
      setIsOffline(true);
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    // Request durable storage on first user pointer interaction
    const requestDurabilityOnce = () => {
      requestPersistentStorage();
      window.removeEventListener("pointerdown", requestDurabilityOnce);
    };
    window.addEventListener("pointerdown", requestDurabilityOnce, { passive: true });

    // Register scope-relative Service Worker ONLY in production builds so Next.js dev mode
    // never pairs fresh SSR HTML with stale Stale-While-Revalidate Turbopack chunks.
    // Skip inside Capacitor native shells so the web SW cannot intercept bundled bridge assets.
    if (!Capacitor.isNativePlatform() && "serviceWorker" in navigator) {
      if (process.env.NODE_ENV === "production") {
        navigator.serviceWorker
          .register("./sw.js")
          .then((reg) => {
            reg.addEventListener("updatefound", () => {
              const installing = reg.installing;
              if (!installing) return;
              installing.addEventListener("statechange", () => {
                if (installing.state === "installed" && navigator.serviceWorker.controller) {
                  showToast("A newer version of Noor is ready.", "info", {
                    actionLabel: "Reload",
                    onAction: () => {
                      let reloaded = false;
                      const reloadOnce = () => {
                        if (reloaded) return;
                        reloaded = true;
                        window.location.reload();
                      };
                      navigator.serviceWorker.addEventListener("controllerchange", reloadOnce, {
                        once: true,
                      });
                      installing.postMessage({ type: "SKIP_WAITING" });
                      setTimeout(reloadOnce, 600);
                    },
                  });
                }
              });
            });
          })
          .catch(() => {
            // Ignore SW registration failure in restricted webviews
          });
      } else {
        // Self-heal dev sessions that previously registered ./sw.js on localhost
        navigator.serviceWorker.getRegistrations().then((regs) => {
          regs.forEach((reg) => {
            reg.unregister().catch(() => {});
          });
        });
        if ("caches" in window) {
          caches.keys().then((keys) => {
            keys
              .filter((k) => k.startsWith("noor-app-shell-"))
              .forEach((k) => {
                caches.delete(k).catch(() => {});
              });
          });
        }
      }
    }

    // Android / Desktop Chrome WebAPK Install Prompt
    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);

    return () => {
      cancelled = true;
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("pointerdown", requestDurabilityOnce);
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    };
  }, []);

  const handleDismissInstall = () => {
    setDismissedInstall(true);
    if (typeof window !== "undefined") {
      localStorage.setItem("noor_pwa_install_dismissed", "true");
    }
  };

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const res = await deferredPrompt.userChoice;
    if (res.outcome === "accepted") {
      setDeferredPrompt(null);
      handleDismissInstall();
      showToast("Noor installed to your Home Screen!", "success");
    }
  };

  return (
    <>
      {/* Subtle Offline Mode Pill */}
      {isOffline && (
        <div className="bg-amber-950/90 border-b border-amber-500/30 px-4 py-1.5 text-center text-[11px] text-amber-200 flex items-center justify-center gap-1.5">
          <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>Offline Mode: Prayer times, Qibla, Adhkar, and saved Surahs remain ready.</span>
        </div>
      )}

      {/* Dismissible Floating Home-Screen Install Pill (overlay positioned to prevent CLS) */}
      {!dismissedInstall && !suppressInstallPill && (deferredPrompt || showIosHint) && (
        <div
          className={`fixed left-3 right-3 sm:left-auto sm:right-5 sm:max-w-sm z-30 pointer-events-auto transition-all ${
            hasMiniPlayer ? "bottom-36 md:bottom-24" : "bottom-20 md:bottom-5"
          }`}
        >
          <div className="rounded-2xl bg-slate-900/95 backdrop-blur-xl border border-emerald-500/35 px-3.5 py-2.5 flex items-center justify-between gap-3 shadow-2xl">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-300 shrink-0">
                {deferredPrompt ? <Download className="w-4 h-4" /> : <Share className="w-4 h-4" />}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate">
                  Install Noor for 100% Offline Access
                </p>
                <p className="text-[11px] text-emerald-200/80 line-clamp-1">
                  {deferredPrompt
                    ? "Add Noor to your phone Home Screen for instant fullscreen offline launch."
                    : "In Safari, tap Share and choose 'Add to Home Screen' for fullscreen offline mode."}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {deferredPrompt && (
                <button
                  onClick={handleInstallClick}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold active:scale-95 transition"
                >
                  Install
                </button>
              )}
              <button
                onClick={handleDismissInstall}
                aria-label="Dismiss install prompt"
                className="p-1.5 rounded-xl text-emerald-300/70 hover:text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
