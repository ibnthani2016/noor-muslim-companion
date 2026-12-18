"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

export type ToastVariant = "success" | "error" | "info";

interface ToastMessage {
  id: number;
  message: string;
  variant: ToastVariant;
  actionLabel?: string;
  onAction?: () => void;
}

const TOAST_EVENT = "noor:toast";

export function showToast(
  message: string,
  variant: ToastVariant = "info",
  options?: { actionLabel?: string; onAction?: () => void }
) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(TOAST_EVENT, {
      detail: {
        id: Date.now() + Math.random(),
        message,
        variant,
        actionLabel: options?.actionLabel,
        onAction: options?.onAction,
      } satisfies ToastMessage,
    })
  );
}

export const ToastHost: React.FC<{ hasMiniPlayer?: boolean }> = ({ hasMiniPlayer = false }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<ToastMessage>).detail;
      if (!detail) return;
      setToasts((prev) => [...prev.slice(-2), detail]);
      const duration = detail.actionLabel ? 8000 : 3200;
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== detail.id));
      }, duration);
    };

    window.addEventListener(TOAST_EVENT, handler);
    return () => window.removeEventListener(TOAST_EVENT, handler);
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className={`fixed left-3 right-3 sm:left-auto sm:right-6 sm:max-w-sm z-[70] flex flex-col gap-2 pointer-events-none transition-all ${
        hasMiniPlayer ? "bottom-36 md:bottom-24" : "bottom-20 md:bottom-6"
      }`}
    >
      {toasts.map((toast) => {
        const Icon =
          toast.variant === "success"
            ? CheckCircle2
            : toast.variant === "error"
            ? AlertCircle
            : Info;
        const styleClass =
          toast.variant === "success"
            ? "bg-emerald-950/95 border-emerald-500/50 text-emerald-100"
            : toast.variant === "error"
            ? "bg-rose-950/95 border-rose-500/50 text-rose-100"
            : "bg-slate-900/95 border-emerald-500/30 text-slate-100";

        return (
          <div
            key={toast.id}
            className={`preserve-dark pointer-events-auto flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-2xl border backdrop-blur-xl shadow-2xl ${styleClass}`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  toast.variant === "success"
                    ? "text-emerald-400"
                    : toast.variant === "error"
                    ? "text-rose-400"
                    : "text-teal-400"
                }`}
              />
              <span className="text-xs font-medium leading-snug">{toast.message}</span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {toast.actionLabel && toast.onAction && (
                <button
                  onClick={() => {
                    toast.onAction?.();
                    setToasts((prev) => prev.filter((t) => t.id !== toast.id));
                  }}
                  className="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 text-[11px] font-bold active:scale-95 transition"
                >
                  {toast.actionLabel}
                </button>
              )}
              <button
                onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                aria-label="Dismiss message"
                className="p-1 rounded-lg opacity-70 hover:opacity-100 transition"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
