"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AdhanAlertMode,
  AdhkarAlertMode,
  AdhkarVoiceId,
  AthanVoiceId,
  FajrAthanVoiceId,
  MorningAdhkarAlertMode,
  PrayerAlertKey,
} from "@/types";
import { isHumanSheikhVoiceId } from "@/data/adhkarAudioMap";
import {
  ADHAN_ALERT_MODES,
  ATHAN_VOICES,
  cacheAthanVoice,
  FAJR_ATHAN_VOICES,
  isAthanVoiceCached,
  normalizeFajrAthanVoiceId,
} from "@/utils/athanAudio";
import {
  createAdhkarAudioController,
  previewAdhkarVoiceSample,
  type AdhkarAudioController,
} from "@/utils/adhkarVoicePlayback";
import {
  ADHKAR_ALERT_MODES,
  ADHKAR_VOICE_GROUPS,
  ADHKAR_VOICE_STORAGE_KEY,
  cacheNativeAthanVoice,
  cacheNativeSheikhAlarmAudio,
  getAdhkarVoiceProfile,
  getEffectivePrayerAdhanMode,
  getNativeCachedAthanVoices,
  getNativeSheikhAlarmCacheStatus,
  isAndroidNativePlatform,
  isAndroidWidgetSupported,
  isNativeNotificationPlatform,
  listAvailableAdhkarDeviceVoices,
  MORNING_ADHKAR_ALERT_MODES,
  normalizeAdhkarAlertMode,
  normalizeAdhkarVoiceId,
  normalizeMorningAdhkarMode,
  normalizeSuhoorAlarmMode,
  normalizeSuhoorAlarmScope,
  normalizeSuhoorLeadMinutes,
  NotificationSettings,
  openNativeTtsVoiceInstaller,
  requestPinAndroidPrayerWidget,
  scheduleTestAdhkarNotification,
  scheduleTestAthanNotification,
  scheduleTestMorningAdhkarNotification,
  scheduleTestSuhoorNotification,
  stopAllAthanAudio,
  SUHOOR_LEAD_OPTIONS,
  WORKDAY_SMART_PRAYER_MODES,
  type DiscoveredDeviceVoice,
} from "@/utils/notifications";
import { showToast } from "@/components/ToastHost";
import { Bell, Check, Download, Moon, Smartphone, Square, Volume2 } from "lucide-react";

interface SettingsNotificationsTabProps {
  notificationSettings: NotificationSettings;
  onUpdateNotifications: (settings: NotificationSettings) => void;
  selectedAdhanMode: AdhanAlertMode;
  notifPermission: string;
  previewingVoice: AthanVoiceId | FajrAthanVoiceId | null;
  city: string;
  onRequestPermission: () => void;
  onToggleNotificationItem: (key: keyof NotificationSettings) => void;
  onSelectAdhanMode: (mode: AdhanAlertMode) => void;
  onSelectAthanVoice: (voiceId: AthanVoiceId) => void;
  onPreviewVoice: (voiceId: AthanVoiceId | FajrAthanVoiceId) => void;
}

export const SettingsNotificationsTab: React.FC<SettingsNotificationsTabProps> = ({
  notificationSettings,
  onUpdateNotifications,
  selectedAdhanMode,
  notifPermission,
  previewingVoice,
  city,
  onRequestPermission,
  onToggleNotificationItem,
  onSelectAdhanMode,
  onSelectAthanVoice,
  onPreviewVoice,
}) => {
  const [deviceVoices, setDeviceVoices] = useState<DiscoveredDeviceVoice[]>([]);
  const [isPreviewingAdhkarVoice, setIsPreviewingAdhkarVoice] = useState(false);
  const [cachedSheikhMap, setCachedSheikhMap] = useState<Record<string, boolean>>({});
  const [isSavingSheikhAlarm, setIsSavingSheikhAlarm] = useState(false);
  const [cachedAthanMap, setCachedAthanMap] = useState<Record<string, boolean>>({});
  const [savingAthanId, setSavingAthanId] = useState<string | null>(null);
  const adhkarPreviewCtrlRef = useRef<AdhkarAudioController | null>(null);

  const selectedAdhkarVoice = normalizeAdhkarVoiceId(notificationSettings.adhkarVoice);
  const selectedAdhkarProfile = getAdhkarVoiceProfile(selectedAdhkarVoice);
  const sheikhAlarmCached = Boolean(cachedSheikhMap[selectedAdhkarVoice]);
  const selectedFajrVoice = normalizeFajrAthanVoiceId(notificationSettings.fajrAdhanVoice);
  const usePerPrayerModes = Boolean(notificationSettings.usePerPrayerModes);

  useEffect(() => {
    let cancelled = false;
    void listAvailableAdhkarDeviceVoices().then((list) => {
      if (!cancelled) setDeviceVoices(list);
    });
    // Check offline cache status for extended Muezzin & Fajr voices
    void (async () => {
      const nextMap: Record<string, boolean> = {};
      const nativeCached = await getNativeCachedAthanVoices();
      const nativeSet = new Set(nativeCached);
      const remoteVoices: (AthanVoiceId | FajrAthanVoiceId)[] = [
        ...ATHAN_VOICES.filter((v) => !v.isBundledOffline).map((v) => v.id),
        ...FAJR_ATHAN_VOICES.filter((v) => !v.isBundledOffline).map((v) => v.id),
      ];
      for (const vid of remoteVoices) {
        const webOk = await isAthanVoiceCached(vid);
        nextMap[vid] = isAndroidNativePlatform() ? nativeSet.has(vid) : webOk;
      }
      if (!cancelled) setCachedAthanMap(nextMap);
    })();
    return () => {
      cancelled = true;
      adhkarPreviewCtrlRef.current?.stop();
      adhkarPreviewCtrlRef.current = null;
    };
  }, []);

  const handleSaveAthanVoiceOffline = async (voiceId: AthanVoiceId | FajrAthanVoiceId) => {
    if (savingAthanId) return;
    setSavingAthanId(voiceId);
    const [webOk, nativeOk] = await Promise.all([
      cacheAthanVoice(voiceId),
      cacheNativeAthanVoice(voiceId),
    ]);
    setSavingAthanId(null);
    const ok = isAndroidNativePlatform() ? nativeOk || webOk : webOk;
    if (ok) {
      setCachedAthanMap((prev) => ({ ...prev, [voiceId]: true }));
      showToast("Muezzin Adhan saved for 100% offline playback.", "success");
    } else {
      showToast("Connect to the internet once to save this Muezzin offline.", "error");
    }
  };

  const handleSetSinglePrayerMode = (prayerKey: PrayerAlertKey, mode: AdhanAlertMode) => {
    onUpdateNotifications({
      ...notificationSettings,
      usePerPrayerModes: true,
      perPrayerModes: {
        ...(notificationSettings.perPrayerModes || {}),
        [prayerKey]: mode,
      },
    });
  };

  useEffect(() => {
    let cancelled = false;
    if (!isAndroidNativePlatform() || !isHumanSheikhVoiceId(selectedAdhkarVoice)) {
      return;
    }
    const key = selectedAdhkarVoice;
    void getNativeSheikhAlarmCacheStatus(selectedAdhkarVoice).then((st) => {
      if (!cancelled) {
        const ok = Boolean(st?.fullyCached);
        setCachedSheikhMap((prev) => (prev[key] === ok ? prev : { ...prev, [key]: ok }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [selectedAdhkarVoice]);

  const handleTogglePreviewAdhkarVoice = async () => {
    if (isPreviewingAdhkarVoice) {
      adhkarPreviewCtrlRef.current?.stop();
      adhkarPreviewCtrlRef.current = null;
      setIsPreviewingAdhkarVoice(false);
      return;
    }
    adhkarPreviewCtrlRef.current?.stop();
    const ctrl = createAdhkarAudioController();
    adhkarPreviewCtrlRef.current = ctrl;
    setIsPreviewingAdhkarVoice(true);

    const res = await previewAdhkarVoiceSample(selectedAdhkarVoice, "morning", ctrl);
    if (adhkarPreviewCtrlRef.current === ctrl) {
      adhkarPreviewCtrlRef.current = null;
      setIsPreviewingAdhkarVoice(false);
      if (res.error) {
        showToast(res.error, "error");
      }
    }
  };

  const handleSaveSheikhAlarmOffline = async () => {
    if (isSavingSheikhAlarm || !isHumanSheikhVoiceId(selectedAdhkarVoice)) return;
    setIsSavingSheikhAlarm(true);
    const res = await cacheNativeSheikhAlarmAudio(selectedAdhkarVoice);
    setIsSavingSheikhAlarm(false);
    if (res.ok) {
      setCachedSheikhMap((prev) => ({ ...prev, [selectedAdhkarVoice]: true }));
      showToast("Saved Sheikh Morning & Evening Adhkar for 100% offline alarms.", "success");
    } else {
      showToast("Connect to the internet once to save this Sheikh offline.", "error");
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h4 className="font-bold text-sm text-white">Prayer &amp; Adhkar Reminders</h4>
            <p className="text-xs text-slate-400 mt-0.5">
              {isNativeNotificationPlatform()
                ? selectedAdhanMode === "notification"
                  ? "Sends prayer-time notifications without Adhan audio."
                  : selectedAdhanMode === "interruptible"
                  ? "Plays Adhan on Notification volume and yields to calls or other audio."
                  : "Uses exact wake-up alarms on Alarm volume with your chosen Muezzin voice."
                : notifPermission === "granted"
                ? "Browser alerts are enabled for open tabs."
                : notifPermission === "denied"
                ? "Blocked in browser settings. Re-enable in site permissions."
                : "Allow alerts when prayer windows begin."}
            </p>
          </div>
          <button
            onClick={onRequestPermission}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow shrink-0 active:scale-95 transition"
          >
            {isNativeNotificationPlatform()
              ? selectedAdhanMode === "notification"
                ? "Test Notification (10s)"
                : "Test Athan (10s)"
              : notifPermission === "granted"
              ? "Test Alert"
              : "Allow Alerts"}
          </button>
        </div>
        <p className="text-[11px] text-amber-300/90 leading-snug">
          On Infinix, Xiaomi, Tecno, and Samsung phones, set Noor&apos;s Battery setting to{" "}
          <strong>Unrestricted</strong> so Athan still calls when the screen is off.
        </p>
      </div>

      <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-950/40 border border-slate-800">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
            <Bell className="w-4 h-4" />
          </div>
          <div>
            <h5 className="font-bold text-sm text-white">Enable All Reminders</h5>
            <p className="text-[11px] text-slate-400">Master alarm switch</p>
          </div>
        </div>

        <input
          type="checkbox"
          checked={notificationSettings.enabled}
          onChange={() => onToggleNotificationItem("enabled")}
          className="w-5 h-5 accent-emerald-500 cursor-pointer"
        />
      </div>

      {/* Prayer Alert Mode: Same for all 5 prayers OR Choose different mode per prayer */}
      <div
        className={`space-y-2 transition-opacity ${
          notificationSettings.enabled ? "" : "opacity-50 pointer-events-none"
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-xs font-bold text-slate-200">Prayer Alert Mode</h4>
          <span className="text-[10px] text-emerald-300 font-semibold">
            {usePerPrayerModes
              ? "Custom per prayer"
              : ADHAN_ALERT_MODES.find((m) => m.id === selectedAdhanMode)?.shortLabel}
          </span>
        </div>

        <div
          className="grid grid-cols-2 gap-1.5 text-[11px]"
          role="radiogroup"
          aria-label="Prayer Alert Scope"
        >
          <button
            type="button"
            role="radio"
            aria-checked={!usePerPrayerModes}
            disabled={!notificationSettings.enabled}
            onClick={() =>
              onUpdateNotifications({
                ...notificationSettings,
                usePerPrayerModes: false,
              })
            }
            className={`py-2 px-2.5 rounded-xl border font-semibold transition active:scale-[0.99] ${
              !usePerPrayerModes
                ? "bg-emerald-600 border-emerald-400 text-white"
                : "bg-slate-950/60 border-slate-800 text-slate-300 hover:text-white"
            }`}
          >
            Same for all 5 prayers
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={usePerPrayerModes}
            disabled={!notificationSettings.enabled}
            onClick={() =>
              onUpdateNotifications({
                ...notificationSettings,
                usePerPrayerModes: true,
                perPrayerModes: {
                  fajr: notificationSettings.perPrayerModes?.fajr || selectedAdhanMode,
                  dhuhr: notificationSettings.perPrayerModes?.dhuhr || selectedAdhanMode,
                  asr: notificationSettings.perPrayerModes?.asr || selectedAdhanMode,
                  maghrib: notificationSettings.perPrayerModes?.maghrib || selectedAdhanMode,
                  isha: notificationSettings.perPrayerModes?.isha || selectedAdhanMode,
                },
              })
            }
            className={`py-2 px-2.5 rounded-xl border font-semibold transition active:scale-[0.99] ${
              usePerPrayerModes
                ? "bg-emerald-600 border-emerald-400 text-white"
                : "bg-slate-950/60 border-slate-800 text-slate-300 hover:text-white"
            }`}
          >
            Choose per prayer
          </button>
        </div>

        {usePerPrayerModes ? (
          <div className="p-3 rounded-xl bg-emerald-950/25 border border-emerald-500/35 space-y-2 text-[11px]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-slate-200 leading-snug">
                Pick <strong>Notification</strong>, <strong>Interruptible</strong>, or{" "}
                <strong>Full Alarm</strong> individually for each Salah in the 5-prayer list below.
              </span>
              <button
                type="button"
                disabled={!notificationSettings.enabled}
                onClick={() => {
                  onUpdateNotifications({
                    ...notificationSettings,
                    usePerPrayerModes: true,
                    perPrayerModes: { ...WORKDAY_SMART_PRAYER_MODES },
                  });
                  showToast(
                    "Workday preset applied: Fajr Full Alarm, Dhuhr & Asr Notification, Maghrib & Isha Interruptible.",
                    "success"
                  );
                }}
                className="shrink-0 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-emerald-500/40 text-emerald-300 font-semibold hover:text-white active:scale-95 transition"
              >
                Apply Workday Preset
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2 text-xs" role="radiogroup" aria-label="Prayer Alert Mode">
            {ADHAN_ALERT_MODES.map((mode) => {
              const isSelected = selectedAdhanMode === mode.id;
              return (
                <button
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  key={mode.id}
                  disabled={!notificationSettings.enabled}
                  onClick={() => onSelectAdhanMode(mode.id)}
                  className={`w-full p-3 rounded-xl border text-left transition active:scale-[0.99] flex items-start justify-between gap-3 ${
                    isSelected
                      ? "bg-emerald-950/50 border-emerald-500 text-emerald-100"
                      : "bg-slate-950/50 border-slate-800 text-slate-300 hover:border-slate-700"
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="font-bold text-white flex items-center gap-1.5">
                      <span>{mode.label}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                    </div>
                    <p className="text-[11px] text-slate-300/90 leading-snug">{mode.description}</p>
                  </div>
                  <span
                    className={`mt-1 w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center ${
                      isSelected ? "border-emerald-400" : "border-slate-600"
                    }`}
                  >
                    {isSelected && <span className="w-2 h-2 rounded-full bg-emerald-400" />}
                  </span>
                </button>
              );
            })}
          </div>
        )}
        <p className="text-[10px] text-slate-400 leading-snug">
          On iPhone, Apple caps local prayer sounds at 30 seconds and obeys the Silent switch.
        </p>
      </div>

      {/* Pre-Prayer Reminder Lead Time */}
      <div
        className={`space-y-2 transition-opacity ${
          notificationSettings.enabled ? "" : "opacity-50 pointer-events-none"
        }`}
      >
        <h4 className="text-xs font-bold text-slate-200">Pre-Prayer Reminder Offset</h4>
        <div className="grid grid-cols-4 gap-1.5 text-xs">
          {([0, 5, 10, 15] as const).map((mins) => {
            const active = (notificationSettings.prePrayerMinutes || 0) === mins;
            return (
              <button
                type="button"
                key={mins}
                disabled={!notificationSettings.enabled}
                onClick={() =>
                  onUpdateNotifications({
                    ...notificationSettings,
                    prePrayerMinutes: mins,
                  })
                }
                className={`py-2 px-2 rounded-xl border font-semibold transition active:scale-95 ${
                  active
                    ? "bg-emerald-600 border-emerald-400 text-white"
                    : "bg-slate-950/50 border-slate-800 text-slate-300 hover:text-white"
                }`}
              >
                {mins === 0 ? "At Time" : `${mins}m Early`}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selectable Muezzin Athan Library (5 Bundled Offline + 6 Extended Renowned Muezzins + 3 Fajr Voices) */}
      <div
        className={`space-y-2.5 transition-opacity ${
          !usePerPrayerModes && selectedAdhanMode === "notification" ? "opacity-65" : ""
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-xs font-bold text-slate-200">
            Muezzin Athan Library ({ATHAN_VOICES.length} Voices)
          </h4>
          {!usePerPrayerModes && selectedAdhanMode === "notification" && (
            <span className="text-[10px] text-amber-300">
              Preview only in Notification Only mode
            </span>
          )}
        </div>

        {(["bundled", "library"] as const).map((groupKey) => {
          const groupVoices = ATHAN_VOICES.filter((v) => v.group === groupKey);
          return (
            <div key={groupKey} className="space-y-1.5 text-xs">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1 pt-0.5">
                {groupKey === "bundled"
                  ? "Built-In Offline Muezzins & Short Takbir"
                  : "Extended Muezzin Library (Stream or Save Offline)"}
              </div>
              {groupVoices.map((voice) => {
                const isSelected = (notificationSettings.athanVoice || "makkah") === voice.id;
                const isPlaying = previewingVoice === voice.id;
                const isSaved = voice.isBundledOffline || Boolean(cachedAthanMap[voice.id]);
                const isSavingThis = savingAthanId === voice.id;
                return (
                  <div
                    key={voice.id}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-2 transition ${
                      isSelected
                        ? "bg-emerald-950/50 border-emerald-500 text-emerald-200"
                        : "bg-slate-950/50 border-slate-800 text-slate-300"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectAthanVoice(voice.id)}
                      className="text-left flex-1 min-w-0"
                    >
                      <div className="font-bold text-white flex items-center gap-1.5">
                        <span className="truncate">{voice.name}</span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">{voice.subtitle}</div>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {!voice.isBundledOffline && (
                        <button
                          type="button"
                          disabled={Boolean(savingAthanId)}
                          onClick={() => {
                            void handleSaveAthanVoiceOffline(voice.id);
                          }}
                          title="Save this Muezzin locally for 100% offline prayer alarms"
                          className={`px-2 py-1.5 rounded-lg text-[10px] font-semibold border inline-flex items-center gap-1 active:scale-95 transition ${
                            isSaved
                              ? "bg-emerald-950/60 border-emerald-500/40 text-emerald-300"
                              : "bg-slate-900 border-slate-700 text-slate-300 hover:text-white"
                          }`}
                        >
                          {isSavingThis ? (
                            <span>...</span>
                          ) : isSaved ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-400" />
                              <span>Offline</span>
                            </>
                          ) : (
                            <>
                              <Download className="w-3 h-3 text-emerald-400" />
                              <span>Save</span>
                            </>
                          )}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onPreviewVoice(voice.id)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border shrink-0 active:scale-95 transition ${
                          isPlaying
                            ? "bg-rose-600 border-rose-500 text-white"
                            : "bg-slate-800 border-slate-700 text-emerald-300 hover:text-white"
                        }`}
                      >
                        {isPlaying ? "Stop" : "Test"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}

        {/* Dedicated Fajr Adhan Choices (includes As-salatu khayrun min an-nawm) */}
        <div className="p-3 rounded-xl border border-emerald-500/35 bg-emerald-950/25 space-y-2.5 text-xs">
          <div className="flex items-start justify-between gap-2">
            <button
              type="button"
              onClick={() =>
                onUpdateNotifications({
                  ...notificationSettings,
                  dedicatedFajrAdhan: notificationSettings.dedicatedFajrAdhan === false,
                })
              }
              className="text-left flex-1 min-w-0"
            >
              <div className="font-bold text-white flex items-center gap-1.5">
                <span>Dedicated Fajr Adhan ({FAJR_ATHAN_VOICES.length} Voices)</span>
                {notificationSettings.dedicatedFajrAdhan !== false && (
                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                )}
              </div>
              <div className="text-[10px] text-slate-300 leading-snug">
                Includes &ldquo;As-salatu khayrun min an-nawm&rdquo; (Prayer is better than sleep).
              </div>
            </button>
            <input
              type="checkbox"
              aria-label="Use dedicated Fajr Adhan"
              checked={notificationSettings.dedicatedFajrAdhan !== false}
              onChange={(e) =>
                onUpdateNotifications({
                  ...notificationSettings,
                  dedicatedFajrAdhan: e.target.checked,
                })
              }
              className="accent-emerald-500 mt-0.5 shrink-0"
            />
          </div>

          {notificationSettings.dedicatedFajrAdhan !== false && (
            <div className="space-y-1.5">
              {FAJR_ATHAN_VOICES.map((fv) => {
                const active = selectedFajrVoice === fv.id;
                const playing = previewingVoice === fv.id;
                const saved = fv.isBundledOffline || Boolean(cachedAthanMap[fv.id]);
                const saving = savingAthanId === fv.id;
                return (
                  <div
                    key={fv.id}
                    className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 transition ${
                      active
                        ? "bg-emerald-950/60 border-emerald-400 text-emerald-100"
                        : "bg-slate-950/60 border-slate-800 text-slate-300"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateNotifications({
                          ...notificationSettings,
                          fajrAdhanVoice: fv.id,
                        });
                        if (!fv.isBundledOffline) {
                          void handleSaveAthanVoiceOffline(fv.id);
                        }
                      }}
                      className="text-left flex-1 min-w-0"
                    >
                      <div className="font-semibold text-white flex items-center gap-1.5">
                        <span className="truncate">{fv.name}</span>
                        {active && <Check className="w-3 h-3 text-emerald-400 shrink-0" />}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">{fv.subtitle}</div>
                    </button>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!fv.isBundledOffline && (
                        <button
                          type="button"
                          disabled={Boolean(savingAthanId)}
                          onClick={() => {
                            void handleSaveAthanVoiceOffline(fv.id);
                          }}
                          className={`px-2 py-1 rounded-lg text-[10px] font-semibold border inline-flex items-center gap-1 ${
                            saved
                              ? "bg-emerald-950/60 border-emerald-500/40 text-emerald-300"
                              : "bg-slate-900 border-slate-700 text-slate-300"
                          }`}
                        >
                          {saving ? "..." : saved ? "Offline" : "Save"}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onPreviewVoice(fv.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                          playing
                            ? "bg-rose-600 border-rose-500 text-white"
                            : "bg-slate-800 border-slate-700 text-emerald-300 hover:text-white"
                        }`}
                      >
                        {playing ? "Stop" : "Preview"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {isNativeNotificationPlatform() &&
              getEffectivePrayerAdhanMode({
                globalMode: selectedAdhanMode,
                usePerPrayerModes,
                perPrayerModes: notificationSettings.perPrayerModes,
                prayerKey: "fajr",
              }) !== "notification" && (
                <button
                  type="button"
                  onClick={async () => {
                    const fajrEffectiveMode = getEffectivePrayerAdhanMode({
                      globalMode: selectedAdhanMode,
                      usePerPrayerModes,
                      perPrayerModes: notificationSettings.perPrayerModes,
                      prayerKey: "fajr",
                    });
                    const ok = await scheduleTestAthanNotification(
                      selectedFajrVoice,
                      city,
                      10,
                      fajrEffectiveMode
                    );
                    showToast(
                      ok
                        ? fajrEffectiveMode === "interruptible"
                          ? "Test interruptible Fajr Adhan scheduled in 10s on Notification volume."
                          : "Test Fajr Adhan scheduled in 10s on Alarm volume."
                        : "Could not schedule test Fajr Adhan.",
                      ok ? "success" : "error"
                    );
                  }}
                  className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border bg-slate-800 border-emerald-500/40 text-emerald-200 hover:text-white transition"
                >
                  Test Selected Fajr (10s)
                </button>
              )}
          </div>
        </div>
      </div>

      <div
        className={`space-y-2 transition-opacity ${
          notificationSettings.enabled ? "" : "opacity-50 pointer-events-none"
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-xs font-bold text-slate-200">Individual Prayer Alarms</h4>
          {usePerPrayerModes && (
            <span className="text-[10px] text-emerald-300 font-semibold">
              Tap Notif / Soft / Full per Salah
            </span>
          )}
        </div>
        <div className={usePerPrayerModes ? "space-y-2 text-xs" : "grid grid-cols-2 gap-2 text-xs"}>
          {(
            [
              { key: "fajr", name: "Fajr (الفجر)" },
              { key: "dhuhr", name: "Dhuhr (الظهر)" },
              { key: "asr", name: "Asr (العصر)" },
              { key: "maghrib", name: "Maghrib (المغرب)" },
              { key: "isha", name: "Isha (العشاء)" },
            ] as { key: PrayerAlertKey; name: string }[]
          ).map((p) => {
            const isChecked = notificationSettings[p.key];
            const activePrayerMode = getEffectivePrayerAdhanMode({
              globalMode: selectedAdhanMode,
              usePerPrayerModes,
              perPrayerModes: notificationSettings.perPrayerModes,
              prayerKey: p.key,
            });
            return (
              <div
                key={p.key}
                className={`rounded-xl border transition ${
                  isChecked && notificationSettings.enabled
                    ? "bg-emerald-950/40 border-emerald-500/60 text-emerald-300"
                    : "bg-slate-950/40 border-slate-800/80 text-slate-400"
                }`}
              >
                <button
                  type="button"
                  disabled={!notificationSettings.enabled}
                  onClick={() => onToggleNotificationItem(p.key)}
                  className="w-full cursor-pointer p-3 flex items-center justify-between text-left"
                >
                  <span className="font-semibold text-white">{p.name}</span>
                  <input
                    type="checkbox"
                    checked={isChecked && notificationSettings.enabled}
                    readOnly
                    tabIndex={-1}
                    className="accent-emerald-500 pointer-events-none"
                  />
                </button>

                {usePerPrayerModes && isChecked && (
                  <div
                    className="px-3 pb-2.5 grid grid-cols-3 gap-1 text-[10px]"
                    role="radiogroup"
                    aria-label={`${p.name} alert mode`}
                  >
                    {(
                      [
                        { id: "notification", label: "Notification" },
                        { id: "interruptible", label: "Interruptible" },
                        { id: "uninterruptible", label: "Full Alarm" },
                      ] as { id: AdhanAlertMode; label: string }[]
                    ).map((opt) => {
                      const chosen = activePrayerMode === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="radio"
                          aria-checked={chosen}
                          disabled={!notificationSettings.enabled}
                          onClick={() => handleSetSinglePrayerMode(p.key, opt.id)}
                          className={`py-1.5 px-1.5 rounded-lg font-semibold border transition active:scale-95 ${
                            chosen
                              ? "bg-emerald-600 border-emerald-400 text-white"
                              : "bg-slate-950/70 border-slate-800 text-slate-300 hover:text-white"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div
        className={`space-y-2 transition-opacity ${
          notificationSettings.enabled ? "" : "opacity-50 pointer-events-none"
        }`}
      >
        <h4 className="text-xs font-bold text-slate-200">Daily Supplications Reminders</h4>
        {(notificationSettings.adhkarMorning || notificationSettings.adhkarEvening) && (
          <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-white">Adhkar Voice &amp; Reciter</span>
              <div className="flex items-center gap-1.5 min-w-0 flex-1 sm:flex-initial justify-end">
                <select
                  aria-label="Select Scheduled Adhkar Voice"
                  value={selectedAdhkarVoice}
                  onChange={(e) => {
                    adhkarPreviewCtrlRef.current?.stop();
                    adhkarPreviewCtrlRef.current = null;
                    setIsPreviewingAdhkarVoice(false);
                    const chosen = normalizeAdhkarVoiceId(e.target.value) as AdhkarVoiceId;
                    if (typeof window !== "undefined") {
                      localStorage.setItem(ADHKAR_VOICE_STORAGE_KEY, chosen);
                    }
                    onUpdateNotifications({
                      ...notificationSettings,
                      adhkarVoice: chosen,
                    });
                  }}
                  className="min-w-0 max-w-[220px] sm:max-w-[260px] px-2.5 py-1.5 rounded-lg bg-slate-900 border border-emerald-500/40 text-emerald-300 font-semibold text-xs focus:outline-none cursor-pointer"
                >
                  {ADHKAR_VOICE_GROUPS.map((grp) => (
                    <optgroup
                      key={grp.id}
                      label={grp.label}
                      className="bg-slate-900 text-slate-300 font-semibold"
                    >
                      {grp.options.map((v) => (
                        <option key={v.id} value={v.id} className="bg-slate-900 text-white">
                          {v.label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                  {deviceVoices.length > 0 && (
                    <optgroup
                      label="Installed Voices on This Device"
                      className="bg-slate-900 text-slate-300 font-semibold"
                    >
                      {deviceVoices.map((dv) => (
                        <option key={dv.id} value={dv.id} className="bg-slate-900 text-white">
                          {dv.label}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>

                <button
                  type="button"
                  onClick={() => {
                    void handleTogglePreviewAdhkarVoice();
                  }}
                  aria-label="Preview Scheduled Adhkar Voice"
                  className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold border active:scale-95 transition ${
                    isPreviewingAdhkarVoice
                      ? "bg-rose-600 border-rose-400 text-white"
                      : "bg-slate-900 border-emerald-500/40 text-emerald-300 hover:border-emerald-400"
                  }`}
                >
                  {isPreviewingAdhkarVoice ? (
                    <>
                      <Square className="w-3 h-3" />
                      <span>Stop</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3 h-3" />
                      <span>Preview</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[10px] text-slate-400 flex-1 min-w-[180px]">
                {selectedAdhkarProfile.description} Used for in-app Adhkar and scheduled Read-Aloud
                reminders.
              </p>

              {isAndroidNativePlatform() && isHumanSheikhVoiceId(selectedAdhkarVoice) && (
                <button
                  type="button"
                  disabled={isSavingSheikhAlarm}
                  onClick={() => {
                    void handleSaveSheikhAlarmOffline();
                  }}
                  className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border active:scale-95 transition ${
                    sheikhAlarmCached
                      ? "bg-emerald-950/50 border-emerald-500/40 text-emerald-300"
                      : "bg-slate-900 border-slate-700 text-slate-200 hover:border-emerald-500/50"
                  }`}
                >
                  {isSavingSheikhAlarm ? (
                    <span>Saving Offline...</span>
                  ) : sheikhAlarmCached ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      <span>Saved Offline</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-3 h-3 text-emerald-400" />
                      <span>Save Sheikh Offline</span>
                    </>
                  )}
                </button>
              )}

              {isAndroidNativePlatform() && !isHumanSheikhVoiceId(selectedAdhkarVoice) && (
                <button
                  type="button"
                  onClick={() => {
                    void openNativeTtsVoiceInstaller();
                  }}
                  className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-900 border border-slate-700 text-slate-200 hover:border-emerald-500/50 active:scale-95 transition"
                >
                  <Download className="w-3 h-3 text-emerald-400" />
                  <span>+ Offline Voices</span>
                </button>
              )}
            </div>
          </div>
        )}
        <div className="space-y-2.5 text-xs">
          <div
            className={`rounded-xl border transition ${
              notificationSettings.adhkarMorning && notificationSettings.enabled
                ? "bg-teal-950/35 border-teal-500/60"
                : "bg-slate-950/40 border-slate-800/80"
            }`}
          >
            <button
              type="button"
              disabled={!notificationSettings.enabled}
              onClick={() => onToggleNotificationItem("adhkarMorning")}
              className="w-full cursor-pointer p-3 flex items-center justify-between transition text-left"
            >
              <div>
                <div className="font-semibold text-white">Morning Adhkar (أذكار الصباح)</div>
                <div className="text-[10px] text-slate-300">
                  30 mins after Sunrise •{" "}
                  {normalizeMorningAdhkarMode(notificationSettings.morningAdhkarMode) ===
                  "read-aloud"
                    ? "Read Aloud with Stop button"
                    : "Notification Only (Not Read Aloud)"}
                </div>
              </div>
              <input
                type="checkbox"
                checked={notificationSettings.adhkarMorning && notificationSettings.enabled}
                readOnly
                tabIndex={-1}
                className="accent-teal-500 pointer-events-none"
              />
            </button>

            {notificationSettings.adhkarMorning && notificationSettings.enabled && (
              <div className="px-3 pb-3 pt-1 border-t border-teal-500/20 space-y-2.5">
                <div
                  className="grid grid-cols-1 sm:grid-cols-2 gap-1.5"
                  role="radiogroup"
                  aria-label="Morning Adhkar Delivery Mode"
                >
                  {MORNING_ADHKAR_ALERT_MODES.map((mMode) => {
                    const currentMorningMode = normalizeMorningAdhkarMode(
                      notificationSettings.morningAdhkarMode
                    );
                    const isSelected = currentMorningMode === mMode.id;
                    return (
                      <button
                        type="button"
                        key={mMode.id}
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() =>
                          onUpdateNotifications({
                            ...notificationSettings,
                            morningAdhkarMode: mMode.id as MorningAdhkarAlertMode,
                          })
                        }
                        className={`p-2.5 rounded-xl border text-left transition active:scale-[0.99] ${
                          isSelected
                            ? "bg-emerald-950/70 border-emerald-400 text-white"
                            : "bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700"
                        }`}
                      >
                        <div className="font-bold text-[11px] flex items-center justify-between gap-1.5">
                          <span>{mMode.label}</span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                        </div>
                        <p className="text-[10px] text-slate-300/90 mt-0.5 leading-snug">
                          {mMode.description}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const chosenMode = normalizeMorningAdhkarMode(
                        notificationSettings.morningAdhkarMode
                      );
                      const ok = await scheduleTestMorningAdhkarNotification(
                        city,
                        10,
                        chosenMode,
                        selectedAdhanMode
                      );
                      showToast(
                        ok
                          ? isNativeNotificationPlatform()
                            ? chosenMode === "read-aloud"
                              ? "Morning Adhkar Read-Aloud test scheduled in 10s. Tap Stop Adhkar to silence."
                              : "Silent Morning Adhkar reminder test scheduled in 10s."
                            : chosenMode === "read-aloud"
                              ? "Reading Morning Adhkar aloud. Tap Stop to silence."
                              : "Silent Morning Adhkar notification sent."
                          : "Could not start Morning Adhkar test.",
                        ok ? "success" : "error"
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border bg-slate-900 border-emerald-500/40 text-emerald-200 hover:text-white active:scale-95 transition"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>
                      {normalizeMorningAdhkarMode(notificationSettings.morningAdhkarMode) ===
                      "read-aloud"
                        ? isNativeNotificationPlatform()
                          ? "Test Read-Aloud (10s)"
                          : "Test Read-Aloud"
                        : isNativeNotificationPlatform()
                          ? "Test Silent Reminder (10s)"
                          : "Test Silent Reminder"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      await stopAllAthanAudio();
                      showToast("Stopped active Morning Adhkar / Adhan audio.", "info");
                    }}
                    aria-label="Stop Morning Adhkar reading"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border bg-rose-950/70 border-rose-500/50 text-rose-200 hover:bg-rose-900 hover:text-white active:scale-95 transition"
                  >
                    <Square className="w-3 h-3" />
                    <span>Stop</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          <div
            className={`rounded-xl border transition ${
              notificationSettings.adhkarEvening && notificationSettings.enabled
                ? "bg-teal-950/35 border-teal-500/60"
                : "bg-slate-950/40 border-slate-800/80"
            }`}
          >
            <button
              type="button"
              disabled={!notificationSettings.enabled}
              onClick={() => onToggleNotificationItem("adhkarEvening")}
              className="w-full cursor-pointer p-3 flex items-center justify-between transition text-left"
            >
              <div>
                <div className="font-semibold text-white">Evening Adhkar (أذكار المساء)</div>
                <div className="text-[10px] text-slate-300">
                  30 mins after Asr •{" "}
                  {normalizeAdhkarAlertMode(notificationSettings.eveningAdhkarMode) ===
                  "read-aloud"
                    ? "Read Aloud with Stop button"
                    : "Notification Only (Not Read Aloud)"}
                </div>
              </div>
              <input
                type="checkbox"
                checked={notificationSettings.adhkarEvening && notificationSettings.enabled}
                readOnly
                tabIndex={-1}
                className="accent-teal-500 pointer-events-none"
              />
            </button>

            {notificationSettings.adhkarEvening && notificationSettings.enabled && (
              <div className="px-3 pb-3 pt-1 border-t border-teal-500/20 space-y-2.5">
                <div
                  className="grid grid-cols-1 sm:grid-cols-2 gap-1.5"
                  role="radiogroup"
                  aria-label="Evening Adhkar Delivery Mode"
                >
                  {ADHKAR_ALERT_MODES.map((mMode) => {
                    const currentEveningMode = normalizeAdhkarAlertMode(
                      notificationSettings.eveningAdhkarMode
                    );
                    const isSelected = currentEveningMode === mMode.id;
                    return (
                      <button
                        type="button"
                        key={mMode.id}
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() =>
                          onUpdateNotifications({
                            ...notificationSettings,
                            eveningAdhkarMode: mMode.id as AdhkarAlertMode,
                          })
                        }
                        className={`p-2.5 rounded-xl border text-left transition active:scale-[0.99] ${
                          isSelected
                            ? "bg-emerald-950/70 border-emerald-400 text-white"
                            : "bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700"
                        }`}
                      >
                        <div className="font-bold text-[11px] flex items-center justify-between gap-1.5">
                          <span>{mMode.label}</span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                        </div>
                        <p className="text-[10px] text-slate-300/90 mt-0.5 leading-snug">
                          {mMode.description}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const chosenMode = normalizeAdhkarAlertMode(
                        notificationSettings.eveningAdhkarMode
                      );
                      const ok = await scheduleTestAdhkarNotification(
                        "evening",
                        city,
                        10,
                        chosenMode,
                        selectedAdhanMode
                      );
                      showToast(
                        ok
                          ? isNativeNotificationPlatform()
                            ? chosenMode === "read-aloud"
                              ? "Evening Adhkar Read-Aloud test scheduled in 10s. Tap Stop Adhkar to silence."
                              : "Silent Evening Adhkar reminder test scheduled in 10s."
                            : chosenMode === "read-aloud"
                              ? "Reading Evening Adhkar aloud. Tap Stop to silence."
                              : "Silent Evening Adhkar notification sent."
                          : "Could not start Evening Adhkar test.",
                        ok ? "success" : "error"
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border bg-slate-900 border-emerald-500/40 text-emerald-200 hover:text-white active:scale-95 transition"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>
                      {normalizeAdhkarAlertMode(notificationSettings.eveningAdhkarMode) ===
                      "read-aloud"
                        ? isNativeNotificationPlatform()
                          ? "Test Read-Aloud (10s)"
                          : "Test Read-Aloud"
                        : isNativeNotificationPlatform()
                          ? "Test Silent Reminder (10s)"
                          : "Test Silent Reminder"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      await stopAllAthanAudio();
                      showToast("Stopped active Evening Adhkar / Adhan audio.", "info");
                    }}
                    aria-label="Stop Evening Adhkar reading"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border bg-rose-950/70 border-rose-500/50 text-rose-200 hover:bg-rose-900 hover:text-white active:scale-95 transition"
                  >
                    <Square className="w-3 h-3" />
                    <span>Stop</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Pre-Fajr Suhoor & Sunnah Fasting Alarms */}
      <div
        className={`space-y-2.5 transition-opacity ${
          notificationSettings.enabled ? "" : "opacity-50 pointer-events-none"
        }`}
      >
        <div className="flex items-center gap-1.5">
          <Moon className="w-3.5 h-3.5 text-amber-400" />
          <h4 className="text-xs font-bold text-slate-200">
            Pre-Fajr Suhoor &amp; Sunnah Fasting Alarms
          </h4>
        </div>

        <div
          className={`rounded-xl border transition text-xs ${
            notificationSettings.suhoorAlarmEnabled && notificationSettings.enabled
              ? "bg-amber-950/25 border-amber-500/50"
              : "bg-slate-950/40 border-slate-800/80"
          }`}
        >
          <button
            type="button"
            disabled={!notificationSettings.enabled}
            onClick={() =>
              onUpdateNotifications({
                ...notificationSettings,
                suhoorAlarmEnabled: !notificationSettings.suhoorAlarmEnabled,
              })
            }
            className="w-full cursor-pointer p-3 flex items-center justify-between transition text-left"
          >
            <div>
              <div className="font-semibold text-white">
                Pre-Fajr Suhoor Wake-Up Alarm (منبه السحور)
              </div>
              <div className="text-[10px] text-slate-300">
                {normalizeSuhoorLeadMinutes(notificationSettings.suhoorLeadMinutes)}m before Fajr •{" "}
                {normalizeSuhoorAlarmScope(notificationSettings.suhoorAlarmScope) === "every-day"
                  ? "Every Day"
                  : "Fasting Days (Ramadan, Sunnah & Tagged)"}
              </div>
            </div>
            <input
              type="checkbox"
              checked={Boolean(notificationSettings.suhoorAlarmEnabled && notificationSettings.enabled)}
              readOnly
              tabIndex={-1}
              className="accent-amber-500 pointer-events-none"
            />
          </button>

          {notificationSettings.suhoorAlarmEnabled && notificationSettings.enabled && (
            <div className="px-3 pb-3 pt-2 border-t border-amber-500/20 space-y-2.5">
              <div className="space-y-1">
                <div className="text-[11px] font-semibold text-slate-300">Minutes Before Fajr</div>
                <div className="grid grid-cols-4 gap-1.5">
                  {SUHOOR_LEAD_OPTIONS.map((mins) => {
                    const active =
                      normalizeSuhoorLeadMinutes(notificationSettings.suhoorLeadMinutes) === mins;
                    return (
                      <button
                        type="button"
                        key={mins}
                        onClick={() =>
                          onUpdateNotifications({
                            ...notificationSettings,
                            suhoorLeadMinutes: mins,
                          })
                        }
                        className={`py-1.5 px-2 rounded-lg border font-semibold transition active:scale-95 ${
                          active
                            ? "bg-amber-600 border-amber-400 text-white"
                            : "bg-slate-950/70 border-slate-800 text-slate-300 hover:text-white"
                        }`}
                      >
                        {mins}m
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {(
                  [
                    {
                      id: "fasting-days",
                      label: "Fasting Days Only",
                      desc: "Ramadan, Mon/Thu, White Days, Arafah, Ashura & tagged fasts",
                    },
                    {
                      id: "every-day",
                      label: "Every Morning",
                      desc: "Daily pre-Fajr Suhoor / Tahajjud wake-up (skips Eid & Tashreeq)",
                    },
                  ] as const
                ).map((sc) => {
                  const isSel =
                    normalizeSuhoorAlarmScope(notificationSettings.suhoorAlarmScope) === sc.id;
                  return (
                    <button
                      type="button"
                      key={sc.id}
                      onClick={() =>
                        onUpdateNotifications({
                          ...notificationSettings,
                          suhoorAlarmScope: sc.id,
                        })
                      }
                      className={`p-2.5 rounded-xl border text-left transition ${
                        isSel
                          ? "bg-emerald-950/70 border-emerald-400 text-white"
                          : "bg-slate-950/70 border-slate-800 text-slate-300"
                      }`}
                    >
                      <div className="font-bold text-[11px] flex items-center justify-between">
                        <span>{sc.label}</span>
                        {isSel && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                      </div>
                      <p className="text-[10px] text-slate-300/90 mt-0.5 leading-snug">{sc.desc}</p>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: "alarm", label: "Wake-Up Alarm + Stop Button" },
                    { id: "notification", label: "Silent Notification Only" },
                  ] as const
                ).map((md) => {
                  const isSel =
                    normalizeSuhoorAlarmMode(notificationSettings.suhoorAlarmMode) === md.id;
                  return (
                    <button
                      type="button"
                      key={md.id}
                      onClick={() =>
                        onUpdateNotifications({
                          ...notificationSettings,
                          suhoorAlarmMode: md.id,
                        })
                      }
                      className={`py-2 px-2.5 rounded-xl border text-[11px] font-semibold transition ${
                        isSel
                          ? "bg-amber-600/30 border-amber-400 text-amber-100"
                          : "bg-slate-950/70 border-slate-800 text-slate-300"
                      }`}
                    >
                      {md.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const mode = normalizeSuhoorAlarmMode(notificationSettings.suhoorAlarmMode);
                    const mins = normalizeSuhoorLeadMinutes(notificationSettings.suhoorLeadMinutes);
                    const ok = await scheduleTestSuhoorNotification(city, 10, mode, mins);
                    showToast(
                      ok
                        ? isNativeNotificationPlatform()
                          ? mode === "alarm"
                            ? "Suhoor Wake-Up Alarm test scheduled in 10s. Tap Stop Suhoor to silence."
                            : "Silent Suhoor reminder test scheduled in 10s."
                          : "Suhoor test triggered."
                        : "Could not start Suhoor alarm test.",
                      ok ? "success" : "error"
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border bg-slate-900 border-amber-500/40 text-amber-200 hover:text-white active:scale-95 transition"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>
                    {isNativeNotificationPlatform() ? "Test Suhoor (10s)" : "Test Suhoor"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    await stopAllAthanAudio();
                    showToast("Stopped active Suhoor / Adhan audio.", "info");
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border bg-rose-950/70 border-rose-500/50 text-rose-200 hover:bg-rose-900 hover:text-white active:scale-95 transition"
                >
                  <Square className="w-3 h-3" />
                  <span>Stop</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Night-Before Sunnah Fasting Reminders */}
        <div
          className={`rounded-xl border transition text-xs ${
            notificationSettings.sunnahFastingReminders && notificationSettings.enabled
              ? "bg-emerald-950/30 border-emerald-500/50"
              : "bg-slate-950/40 border-slate-800/80"
          }`}
        >
          <button
            type="button"
            disabled={!notificationSettings.enabled}
            onClick={() =>
              onUpdateNotifications({
                ...notificationSettings,
                sunnahFastingReminders: !notificationSettings.sunnahFastingReminders,
              })
            }
            className="w-full cursor-pointer p-3 flex items-center justify-between transition text-left"
          >
            <div>
              <div className="font-semibold text-white">
                Night-Before Sunnah Fasting Reminders
              </div>
              <div className="text-[10px] text-slate-300">
                35 mins after Maghrib before Mondays, Thursdays, White Days (13-15 Hijri), Arafah &amp; Ashura
              </div>
            </div>
            <input
              type="checkbox"
              checked={Boolean(
                notificationSettings.sunnahFastingReminders && notificationSettings.enabled
              )}
              readOnly
              tabIndex={-1}
              className="accent-emerald-500 pointer-events-none"
            />
          </button>

          {notificationSettings.sunnahFastingReminders && notificationSettings.enabled && (
            <div className="px-3 pb-3 pt-2 border-t border-emerald-500/20 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onUpdateNotifications({
                    ...notificationSettings,
                    sunnahMonThuReminder: notificationSettings.sunnahMonThuReminder === false,
                  })
                }
                className={`p-2.5 rounded-xl border flex items-center justify-between text-left transition ${
                  notificationSettings.sunnahMonThuReminder !== false
                    ? "bg-emerald-950/60 border-emerald-500/60 text-emerald-200"
                    : "bg-slate-950/60 border-slate-800 text-slate-400"
                }`}
              >
                <span className="font-semibold text-[11px]">Mondays &amp; Thursdays</span>
                <input
                  type="checkbox"
                  checked={notificationSettings.sunnahMonThuReminder !== false}
                  readOnly
                  tabIndex={-1}
                  className="accent-emerald-500 pointer-events-none"
                />
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateNotifications({
                    ...notificationSettings,
                    sunnahWhiteDaysReminder:
                      notificationSettings.sunnahWhiteDaysReminder === false,
                  })
                }
                className={`p-2.5 rounded-xl border flex items-center justify-between text-left transition ${
                  notificationSettings.sunnahWhiteDaysReminder !== false
                    ? "bg-emerald-950/60 border-emerald-500/60 text-emerald-200"
                    : "bg-slate-950/60 border-slate-800 text-slate-400"
                }`}
              >
                <span className="font-semibold text-[11px]">White Days (13, 14, 15 Hijri)</span>
                <input
                  type="checkbox"
                  checked={notificationSettings.sunnahWhiteDaysReminder !== false}
                  readOnly
                  tabIndex={-1}
                  className="accent-emerald-500 pointer-events-none"
                />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Android Home Screen Prayer Widget Helper */}
      {isAndroidWidgetSupported() && (
        <div className="p-3.5 rounded-2xl bg-slate-950/65 border border-emerald-500/30 flex items-center justify-between gap-3 text-xs">
          <div className="min-w-0">
            <div className="font-bold text-white flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Android Home Screen Prayer Widget</span>
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5 leading-snug">
              Shows 5 daily prayer times, live Next Salah countdown, Hijri date, and 1-tap Adhan mute offline.
            </p>
          </div>
          <button
            type="button"
            onClick={async () => {
              const res = await requestPinAndroidPrayerWidget();
              if (res?.pinRequested) {
                showToast("Confirm in the system prompt to pin Noor Prayer Times to your Home Screen.", "success");
              } else if (res && res.activeWidgets > 0) {
                showToast("Noor Home Screen Widget is already active and synced.", "info");
              } else {
                showToast("Long-press your Home Screen -> Widgets -> Noor Prayer Times to add it.", "info");
              }
            }}
            className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shrink-0 active:scale-95 transition"
          >
            Add Widget
          </button>
        </div>
      )}
    </div>
  );
};
