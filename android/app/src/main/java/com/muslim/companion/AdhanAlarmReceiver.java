package com.muslim.companion;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;

/**
 * Receives exact private Adhan alarms and starts AdhanAlarmService on USAGE_ALARM.
 * Also re-registers saved alarms after reboot, app upgrade, or clock/timezone changes.
 */
public class AdhanAlarmReceiver extends BroadcastReceiver {
    public static final String ACTION_FIRE_ADHAN = "com.muslim.companion.action.FIRE_ADHAN";
    public static final String ACTION_STOP_ADHAN = "com.muslim.companion.action.STOP_ADHAN_BROADCAST";
    private static final String SILENT_WIDGET_CHANNEL_ID = "noor_adhkar_reminders_v2";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();

        if (ACTION_STOP_ADHAN.equals(action)) {
            AdhanAlarmService.requestStop(context);
            return;
        }

        if (ACTION_FIRE_ADHAN.equals(action)) {
            NoorPrayerWidgetProvider.refreshAllWidgets(context);

            String title = intent.getStringExtra(AdhanAlarmService.EXTRA_TITLE);
            String body = intent.getStringExtra(AdhanAlarmService.EXTRA_BODY);
            String voice = intent.getStringExtra(AdhanAlarmService.EXTRA_VOICE);
            int notifId = intent.getIntExtra(AdhanAlarmService.EXTRA_NOTIFICATION_ID, 70001);

            // Respect 1-tap Adhan Mute toggled from the Home Screen Widget (except explicit Suhoor wake-up alarms and manual tests)
            if (
                !NoorPrayerWidgetProvider.isAudioEnabled(context) &&
                !AdhanAlarmService.isSuhoorVoice(voice) &&
                notifId != AdhanAlarmScheduler.TEST_ALARM_ID
            ) {
                postMutedNotification(context, notifId, title, body);
                return;
            }

            Intent svc = new Intent(context, AdhanAlarmService.class);
            svc.setAction(AdhanAlarmService.ACTION_START);
            svc.putExtra(AdhanAlarmService.EXTRA_TITLE, title);
            svc.putExtra(AdhanAlarmService.EXTRA_BODY, body);
            svc.putExtra(AdhanAlarmService.EXTRA_VOICE, voice);
            svc.putExtra(AdhanAlarmService.EXTRA_MODE, intent.getStringExtra(AdhanAlarmService.EXTRA_MODE));
            svc.putExtra(AdhanAlarmService.EXTRA_NOTIFICATION_ID, notifId);
            try {
                ContextCompat.startForegroundService(context, svc);
            } catch (Exception ignored) {
                // Guard against OEM background-start restrictions
            }
            return;
        }

        if (
            Intent.ACTION_BOOT_COMPLETED.equals(action) ||
            Intent.ACTION_MY_PACKAGE_REPLACED.equals(action) ||
            Intent.ACTION_TIME_CHANGED.equals(action) ||
            Intent.ACTION_TIMEZONE_CHANGED.equals(action)
        ) {
            AdhanAlarmScheduler.rescheduleFromPrefs(context);
            NoorPrayerWidgetProvider.refreshAllWidgets(context);
        }
    }

    private static void postMutedNotification(Context context, int id, String title, String body) {
        try {
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && nm.getNotificationChannel(SILENT_WIDGET_CHANNEL_ID) == null) {
                NotificationChannel ch = new NotificationChannel(
                    SILENT_WIDGET_CHANNEL_ID,
                    "Adhkar & Pre-Prayer Reminders",
                    NotificationManager.IMPORTANCE_DEFAULT
                );
                ch.setSound(null, null);
                ch.enableVibration(true);
                nm.createNotificationChannel(ch);
            }
            Intent openIntent = new Intent(context, MainActivity.class);
            openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent pi = PendingIntent.getActivity(
                context,
                id,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            NotificationCompat.Builder builder = new NotificationCompat.Builder(context, SILENT_WIDGET_CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_stat_name)
                .setColor(0xFF10B981)
                .setContentTitle(title != null && !title.isEmpty() ? title : "Time for Prayer")
                .setContentText(body != null && !body.isEmpty() ? body : "Adhan audio is muted.")
                .setAutoCancel(true)
                .setContentIntent(pi);
            nm.notify(id, builder.build());
        } catch (Exception ignored) {}
    }
}
