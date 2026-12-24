package com.muslim.companion;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Persists and schedules exact Adhan alarms via AlarmManager.setAlarmClock so prayer
 * calls bypass Doze, wake locked screens, and launch AdhanAlarmService on USAGE_ALARM.
 */
public final class AdhanAlarmScheduler {
    public static final String PREFS_NAME = "noor_adhan_alarms_v1";
    private static final String KEY_ALARMS_JSON = "alarms_json";
    private static final String KEY_SCHEDULED_IDS = "scheduled_ids";
    public static final int TEST_ALARM_ID = 99999;

    private AdhanAlarmScheduler() {}

    public static void saveAndSchedule(Context context, JSONArray alarms) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        cancelScheduledNonTest(context);

        JSONArray futureToSave = new JSONArray();
        JSONArray scheduledIds = new JSONArray();
        long now = System.currentTimeMillis();

        for (int i = 0; i < alarms.length(); i++) {
            JSONObject obj = alarms.optJSONObject(i);
            if (obj == null) continue;
            int id = obj.optInt("id", -1);
            long atMs = obj.optLong("atMs", 0L);
            if (id <= 0 || atMs <= now) continue;

            String title = obj.optString("title", "Time for Prayer");
            String body = obj.optString("body", "");
            String voice = obj.optString("voice", "makkah");
            String mode = AdhanAlarmService.normalizeMode(obj.optString("mode", AdhanAlarmService.MODE_UNINTERRUPTIBLE));

            if (scheduleOne(context, id, atMs, title, body, voice, mode)) {
                futureToSave.put(obj);
                scheduledIds.put(id);
            }
        }

        prefs.edit()
            .putString(KEY_ALARMS_JSON, futureToSave.toString())
            .putString(KEY_SCHEDULED_IDS, scheduledIds.toString())
            .apply();
    }

    public static void cancelScheduledNonTest(Context context) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String rawIds = prefs.getString(KEY_SCHEDULED_IDS, "[]");
        try {
            JSONArray ids = new JSONArray(rawIds);
            for (int i = 0; i < ids.length(); i++) {
                int id = ids.optInt(i, -1);
                if (id <= 0 || id == TEST_ALARM_ID) continue;
                PendingIntent pi = buildAlarmPendingIntent(
                    context,
                    id,
                    "",
                    "",
                    "makkah",
                    AdhanAlarmService.MODE_UNINTERRUPTIBLE,
                    PendingIntent.FLAG_NO_CREATE
                );
                if (pi != null) {
                    am.cancel(pi);
                    pi.cancel();
                }
            }
        } catch (Exception ignored) {
            // Reset safely if persisted JSON is malformed
        }
        prefs.edit().putString(KEY_SCHEDULED_IDS, "[]").putString(KEY_ALARMS_JSON, "[]").apply();
    }

    public static void rescheduleFromPrefs(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String raw = prefs.getString(KEY_ALARMS_JSON, "[]");
        try {
            JSONArray saved = new JSONArray(raw);
            if (saved.length() > 0) {
                saveAndSchedule(context, saved);
            }
        } catch (Exception ignored) {
            // Ignore malformed stored JSON
        }
    }

    public static boolean scheduleOne(
        Context context,
        int id,
        long atMs,
        String title,
        String body,
        String voice,
        String rawMode
    ) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null || atMs <= System.currentTimeMillis()) return false;

        String mode = AdhanAlarmService.normalizeMode(rawMode);
        boolean isInterruptible = AdhanAlarmService.MODE_INTERRUPTIBLE.equals(mode);

        PendingIntent firePi = buildAlarmPendingIntent(
            context,
            id,
            title,
            body,
            voice,
            mode,
            PendingIntent.FLAG_UPDATE_CURRENT
        );
        if (firePi == null) return false;

        Intent showAppIntent = new Intent(context, MainActivity.class);
        showAppIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int showFlags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        PendingIntent showPi = PendingIntent.getActivity(context, id, showAppIntent, showFlags);

        boolean canExact = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            canExact = am.canScheduleExactAlarms();
        }

        try {
            if (canExact && !isInterruptible) {
                AlarmManager.AlarmClockInfo info = new AlarmManager.AlarmClockInfo(atMs, showPi);
                am.setAlarmClock(info, firePi);
            } else if (canExact) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, atMs, firePi);
            } else {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, atMs, firePi);
            }
            return true;
        } catch (SecurityException se) {
            try {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, atMs, firePi);
                return true;
            } catch (Exception ignored) {
                return false;
            }
        }
    }

    private static PendingIntent buildAlarmPendingIntent(
        Context context,
        int id,
        String title,
        String body,
        String voice,
        String mode,
        int baseFlag
    ) {
        Intent intent = new Intent(context, AdhanAlarmReceiver.class);
        intent.setAction(AdhanAlarmReceiver.ACTION_FIRE_ADHAN);
        intent.putExtra(AdhanAlarmService.EXTRA_TITLE, title);
        intent.putExtra(AdhanAlarmService.EXTRA_BODY, body);
        intent.putExtra(AdhanAlarmService.EXTRA_VOICE, voice);
        intent.putExtra(AdhanAlarmService.EXTRA_MODE, mode);
        intent.putExtra(AdhanAlarmService.EXTRA_NOTIFICATION_ID, id);
        return PendingIntent.getBroadcast(
            context,
            id,
            intent,
            baseFlag | PendingIntent.FLAG_IMMUTABLE
        );
    }
}
