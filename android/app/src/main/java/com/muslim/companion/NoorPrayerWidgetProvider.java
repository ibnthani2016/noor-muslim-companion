package com.muslim.companion;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.os.Build;
import android.os.SystemClock;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

/**
 * Offline Android Home Screen Prayer Widget showing today's 5 Salah times,
 * live Next Salah countdown, Hijri date, and a 1-tap Adhan Mute toggle.
 */
public class NoorPrayerWidgetProvider extends AppWidgetProvider {
    public static final String PREFS_NAME = "noor_widget_state_v1";
    public static final String KEY_CITY = "city";
    public static final String KEY_HIJRI = "hijri";
    public static final String KEY_AUDIO_ENABLED = "audio_enabled";
    public static final String KEY_AUDIO_TOGGLED_AT = "audio_toggled_at";
    public static final String KEY_DAYS_JSON = "days_json";

    public static final String ACTION_TOGGLE_MUTE = "com.muslim.companion.action.WIDGET_TOGGLE_MUTE";
    public static final String ACTION_REFRESH_WIDGET = "com.muslim.companion.action.WIDGET_REFRESH";

    private static final int REQ_OPEN_APP = 94101;
    private static final int REQ_TOGGLE_MUTE = 94102;
    private static final int REQ_BOUNDARY_REFRESH = 94103;
    private static final long ONE_DAY_MS = 24L * 60L * 60L * 1000L;

    private static final String[] PRAYER_NAMES = new String[] {
        "Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"
    };
    private static final String[] PRAYER_KEYS = new String[] {
        "fajrMs", "dhuhrMs", "asrMs", "maghribMs", "ishaMs"
    };

    public static boolean isAudioEnabled(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        return prefs.getBoolean(KEY_AUDIO_ENABLED, true);
    }

    public static long getAudioToggledAtMs(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        return prefs.getLong(KEY_AUDIO_TOGGLED_AT, 0L);
    }

    public static void saveStateAndRefresh(
        Context context,
        String city,
        String hijri,
        boolean audioEnabled,
        JSONArray days,
        boolean updateAudioTimestamp
    ) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        SharedPreferences.Editor editor = prefs.edit();
        if (city != null && !city.trim().isEmpty()) {
            editor.putString(KEY_CITY, city.trim());
        }
        if (hijri != null && !hijri.trim().isEmpty()) {
            editor.putString(KEY_HIJRI, hijri.trim());
        }
        editor.putBoolean(KEY_AUDIO_ENABLED, audioEnabled);
        if (updateAudioTimestamp) {
            editor.putLong(KEY_AUDIO_TOGGLED_AT, System.currentTimeMillis());
        }
        if (days != null && days.length() > 0) {
            editor.putString(KEY_DAYS_JSON, days.toString());
        }
        editor.apply();
        refreshAllWidgets(context);
    }

    public static int getActiveWidgetCount(Context context) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(context);
        if (mgr == null) return 0;
        int[] ids = mgr.getAppWidgetIds(new ComponentName(context, NoorPrayerWidgetProvider.class));
        return ids != null ? ids.length : 0;
    }

    public static boolean requestPinToHomeScreen(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return false;
        AppWidgetManager mgr = AppWidgetManager.getInstance(context);
        if (mgr == null || !mgr.isRequestPinAppWidgetSupported()) return false;
        ComponentName provider = new ComponentName(context, NoorPrayerWidgetProvider.class);
        return mgr.requestPinAppWidget(provider, null, null);
    }

    public static void refreshAllWidgets(Context context) {
        if (context == null) return;
        AppWidgetManager mgr = AppWidgetManager.getInstance(context);
        if (mgr == null) return;
        ComponentName provider = new ComponentName(context, NoorPrayerWidgetProvider.class);
        int[] appWidgetIds = mgr.getAppWidgetIds(provider);
        if (appWidgetIds == null || appWidgetIds.length == 0) return;

        long nextBoundaryMs = 0L;
        for (int id : appWidgetIds) {
            long candidate = updateSingleWidget(context, mgr, id);
            if (candidate > 0L && (nextBoundaryMs == 0L || candidate < nextBoundaryMs)) {
                nextBoundaryMs = candidate;
            }
        }
        if (nextBoundaryMs > System.currentTimeMillis()) {
            scheduleNextBoundaryRefresh(context, nextBoundaryMs);
        }
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        long nextBoundaryMs = 0L;
        for (int appWidgetId : appWidgetIds) {
            long candidate = updateSingleWidget(context, appWidgetManager, appWidgetId);
            if (candidate > 0L && (nextBoundaryMs == 0L || candidate < nextBoundaryMs)) {
                nextBoundaryMs = candidate;
            }
        }
        if (nextBoundaryMs > System.currentTimeMillis()) {
            scheduleNextBoundaryRefresh(context, nextBoundaryMs);
        }
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (intent == null) return;
        String action = intent.getAction();
        if (ACTION_TOGGLE_MUTE.equals(action)) {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            boolean nextEnabled = !prefs.getBoolean(KEY_AUDIO_ENABLED, true);
            prefs.edit()
                .putBoolean(KEY_AUDIO_ENABLED, nextEnabled)
                .putLong(KEY_AUDIO_TOGGLED_AT, System.currentTimeMillis())
                .apply();
            if (!nextEnabled) {
                AdhanAlarmService.requestStop(context);
            }
            refreshAllWidgets(context);
        } else if (ACTION_REFRESH_WIDGET.equals(action)) {
            refreshAllWidgets(context);
        }
    }

    private static long updateSingleWidget(
        Context context,
        AppWidgetManager mgr,
        int appWidgetId
    ) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String city = prefs.getString(KEY_CITY, "");
        String fallbackHijri = prefs.getString(KEY_HIJRI, "");
        boolean audioEnabled = prefs.getBoolean(KEY_AUDIO_ENABLED, true);
        String daysRaw = prefs.getString(KEY_DAYS_JSON, "[]");

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_noor_prayer);

        // Tap card -> open Noor MainActivity
        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent openPi = PendingIntent.getActivity(
            context,
            REQ_OPEN_APP,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_root, openPi);

        // Tap mute pill -> toggle Adhan audio on/off
        Intent muteIntent = new Intent(context, NoorPrayerWidgetProvider.class);
        muteIntent.setAction(ACTION_TOGGLE_MUTE);
        PendingIntent mutePi = PendingIntent.getBroadcast(
            context,
            REQ_TOGGLE_MUTE,
            muteIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_mute_btn, mutePi);

        views.setTextViewText(R.id.widget_mute_btn, audioEnabled ? "Adhan On" : "Muted");
        views.setTextColor(
            R.id.widget_mute_btn,
            Color.parseColor(audioEnabled ? "#A7F3D0" : "#FDA4AF")
        );
        views.setInt(
            R.id.widget_mute_btn,
            "setBackgroundResource",
            audioEnabled ? R.drawable.widget_btn_audio_on : R.drawable.widget_btn_audio_muted
        );

        String headerCity = (city != null && !city.isEmpty()) ? ("Noor \u2022 " + city) : "Noor \u2022 Prayer Times";
        views.setTextViewText(R.id.widget_city, headerCity);

        long nowMs = System.currentTimeMillis();
        ResolvedSchedule resolved = resolveSchedule(daysRaw, fallbackHijri, nowMs);

        if (resolved == null) {
            views.setTextViewText(
                R.id.widget_hijri,
                (fallbackHijri != null && !fallbackHijri.isEmpty()) ? fallbackHijri : "Open Noor once to sync schedule"
            );
            views.setTextViewText(R.id.widget_next_name, "Tap to open Noor");
            views.setViewVisibility(R.id.widget_countdown, View.GONE);
            setColumn(views, 0, "--:--", false);
            setColumn(views, 1, "--:--", false);
            setColumn(views, 2, "--:--", false);
            setColumn(views, 3, "--:--", false);
            setColumn(views, 4, "--:--", false);
            mgr.updateAppWidget(appWidgetId, views);
            return 0L;
        }

        views.setTextViewText(R.id.widget_hijri, resolved.hijriLabel);

        SimpleDateFormat shortTimeFmt = new SimpleDateFormat("h:mm", Locale.getDefault());
        SimpleDateFormat fullTimeFmt = new SimpleDateFormat("h:mm a", Locale.getDefault());

        for (int i = 0; i < 5; i++) {
            String formatted = resolved.todayTimesMs[i] > 0L
                ? shortTimeFmt.format(new Date(resolved.todayTimesMs[i]))
                : "--:--";
            setColumn(views, i, formatted, i == resolved.nextIndex);
        }

        String nextTimeText = fullTimeFmt.format(new Date(resolved.nextAtMs));
        views.setTextViewText(
            R.id.widget_next_name,
            PRAYER_NAMES[resolved.nextIndex] + " \u2022 " + nextTimeText
        );

        long deltaMs = Math.max(0L, resolved.nextAtMs - nowMs);
        views.setViewVisibility(R.id.widget_countdown, View.VISIBLE);
        views.setChronometerCountDown(R.id.widget_countdown, true);
        views.setChronometer(
            R.id.widget_countdown,
            SystemClock.elapsedRealtime() + deltaMs,
            "in %s",
            deltaMs > 0L
        );

        mgr.updateAppWidget(appWidgetId, views);
        return resolved.nextAtMs;
    }

    private static void setColumn(RemoteViews views, int index, String timeText, boolean isActive) {
        int colId;
        int nameId;
        int timeId;
        switch (index) {
            case 0:
                colId = R.id.col_fajr;
                nameId = R.id.name_fajr;
                timeId = R.id.time_fajr;
                break;
            case 1:
                colId = R.id.col_dhuhr;
                nameId = R.id.name_dhuhr;
                timeId = R.id.time_dhuhr;
                break;
            case 2:
                colId = R.id.col_asr;
                nameId = R.id.name_asr;
                timeId = R.id.time_asr;
                break;
            case 3:
                colId = R.id.col_maghrib;
                nameId = R.id.name_maghrib;
                timeId = R.id.time_maghrib;
                break;
            default:
                colId = R.id.col_isha;
                nameId = R.id.name_isha;
                timeId = R.id.time_isha;
                break;
        }
        views.setTextViewText(timeId, timeText);
        views.setInt(
            colId,
            "setBackgroundResource",
            isActive ? R.drawable.widget_pill_active : R.drawable.widget_pill_idle
        );
        views.setTextColor(nameId, Color.parseColor(isActive ? "#6EE7B7" : "#94A3B8"));
        views.setTextColor(timeId, Color.parseColor(isActive ? "#FFFFFF" : "#E2E8F0"));
    }

    private static void scheduleNextBoundaryRefresh(Context context, long nextPrayerMs) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        Intent refreshIntent = new Intent(context, NoorPrayerWidgetProvider.class);
        refreshIntent.setAction(ACTION_REFRESH_WIDGET);
        PendingIntent pi = PendingIntent.getBroadcast(
            context,
            REQ_BOUNDARY_REFRESH,
            refreshIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        // Non-wakeup RTC updates the widget cleanly when the screen is active without waking sleeping CPUs
        am.set(AlarmManager.RTC, nextPrayerMs + 1500L, pi);
    }

    private static final class ResolvedSchedule {
        final String hijriLabel;
        final long[] todayTimesMs;
        final int nextIndex;
        final long nextAtMs;

        ResolvedSchedule(String hijriLabel, long[] todayTimesMs, int nextIndex, long nextAtMs) {
            this.hijriLabel = hijriLabel;
            this.todayTimesMs = todayTimesMs;
            this.nextIndex = nextIndex;
            this.nextAtMs = nextAtMs;
        }
    }

    private static ResolvedSchedule resolveSchedule(String daysRaw, String fallbackHijri, long nowMs) {
        try {
            JSONArray arr = new JSONArray(daysRaw);
            if (arr.length() == 0) return null;

            String todayKey = buildLocalDateKey(nowMs);
            int matchedIndex = -1;
            for (int i = 0; i < arr.length(); i++) {
                JSONObject obj = arr.optJSONObject(i);
                if (obj != null && todayKey.equals(obj.optString("dateKey", ""))) {
                    matchedIndex = i;
                    break;
                }
            }

            long shiftDays = 0L;
            JSONObject todayObj;
            JSONObject tomorrowObj = null;

            if (matchedIndex >= 0) {
                todayObj = arr.optJSONObject(matchedIndex);
                if (matchedIndex + 1 < arr.length()) {
                    tomorrowObj = arr.optJSONObject(matchedIndex + 1);
                }
            } else {
                // Fallback when >7 days elapsed without opening app: shift latest stored day forward by whole days
                todayObj = arr.optJSONObject(arr.length() - 1);
                if (todayObj == null) return null;
                long refFajr = todayObj.optLong("fajrMs", 0L);
                if (refFajr <= 0L) return null;
                shiftDays = Math.max(0L, (startOfLocalDay(nowMs) - startOfLocalDay(refFajr)) / ONE_DAY_MS);
            }

            if (todayObj == null) return null;
            long shiftMs = shiftDays * ONE_DAY_MS;
            long[] todayTimes = new long[5];
            for (int i = 0; i < 5; i++) {
                long raw = todayObj.optLong(PRAYER_KEYS[i], 0L);
                todayTimes[i] = raw > 0L ? (raw + shiftMs) : 0L;
            }

            int nextIdx = -1;
            long nextAt = 0L;
            for (int i = 0; i < 5; i++) {
                if (todayTimes[i] > nowMs) {
                    nextIdx = i;
                    nextAt = todayTimes[i];
                    break;
                }
            }

            if (nextIdx < 0) {
                // All 5 prayers today have passed -> next is tomorrow's Fajr
                nextIdx = 0;
                if (tomorrowObj != null && tomorrowObj.optLong("fajrMs", 0L) > nowMs) {
                    nextAt = tomorrowObj.optLong("fajrMs", 0L);
                } else {
                    nextAt = todayTimes[0] + ONE_DAY_MS;
                }
            }

            String hijri = todayObj.optString("hijri", "");
            if (hijri.isEmpty() || shiftDays > 0L) {
                hijri = (fallbackHijri != null && !fallbackHijri.isEmpty())
                    ? (shiftDays > 0L ? (fallbackHijri + " \u2022 Tap to sync") : fallbackHijri)
                    : "Tap to sync Noor";
            }
            return new ResolvedSchedule(hijri, todayTimes, nextIdx, nextAt);
        } catch (Exception e) {
            return null;
        }
    }

    private static String buildLocalDateKey(long epochMs) {
        Calendar cal = Calendar.getInstance();
        cal.setTimeInMillis(epochMs);
        int y = cal.get(Calendar.YEAR);
        int m = cal.get(Calendar.MONTH) + 1;
        int d = cal.get(Calendar.DAY_OF_MONTH);
        return String.format(Locale.US, "%04d-%02d-%02d", y, m, d);
    }

    private static long startOfLocalDay(long epochMs) {
        Calendar cal = Calendar.getInstance();
        cal.setTimeInMillis(epochMs);
        cal.set(Calendar.HOUR_OF_DAY, 0);
        cal.set(Calendar.MINUTE, 0);
        cal.set(Calendar.SECOND, 0);
        cal.set(Calendar.MILLISECOND, 0);
        return cal.getTimeInMillis();
    }
}
