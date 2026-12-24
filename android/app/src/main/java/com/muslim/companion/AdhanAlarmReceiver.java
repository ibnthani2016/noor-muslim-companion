package com.muslim.companion;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

import androidx.core.content.ContextCompat;

/**
 * Receives exact private Adhan alarms and starts AdhanAlarmService on USAGE_ALARM.
 * Also re-registers saved alarms after reboot, app upgrade, or clock/timezone changes.
 */
public class AdhanAlarmReceiver extends BroadcastReceiver {
    public static final String ACTION_FIRE_ADHAN = "com.muslim.companion.action.FIRE_ADHAN";
    public static final String ACTION_STOP_ADHAN = "com.muslim.companion.action.STOP_ADHAN_BROADCAST";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();

        if (ACTION_STOP_ADHAN.equals(action)) {
            AdhanAlarmService.requestStop(context);
            return;
        }

        if (ACTION_FIRE_ADHAN.equals(action)) {
            Intent svc = new Intent(context, AdhanAlarmService.class);
            svc.setAction(AdhanAlarmService.ACTION_START);
            svc.putExtra(AdhanAlarmService.EXTRA_TITLE, intent.getStringExtra(AdhanAlarmService.EXTRA_TITLE));
            svc.putExtra(AdhanAlarmService.EXTRA_BODY, intent.getStringExtra(AdhanAlarmService.EXTRA_BODY));
            svc.putExtra(AdhanAlarmService.EXTRA_VOICE, intent.getStringExtra(AdhanAlarmService.EXTRA_VOICE));
            svc.putExtra(AdhanAlarmService.EXTRA_MODE, intent.getStringExtra(AdhanAlarmService.EXTRA_MODE));
            svc.putExtra(
                AdhanAlarmService.EXTRA_NOTIFICATION_ID,
                intent.getIntExtra(AdhanAlarmService.EXTRA_NOTIFICATION_ID, 70001)
            );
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
        }
    }
}
