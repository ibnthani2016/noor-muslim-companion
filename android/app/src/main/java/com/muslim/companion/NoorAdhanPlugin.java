package com.muslim.companion;

import android.app.AlarmManager;
import android.content.Context;
import android.content.Intent;
import android.media.AudioManager;
import android.os.Build;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;

@CapacitorPlugin(name = "NoorAdhan")
public class NoorAdhanPlugin extends Plugin {

    @PluginMethod
    public void scheduleAlarms(PluginCall call) {
        JSArray alarms = call.getArray("alarms", new JSArray());
        try {
            AdhanAlarmScheduler.saveAndSchedule(getContext(), new JSONArray(alarms.toString()));
            call.resolve();
        } catch (Exception e) {
            call.reject("Failed to schedule native Adhan alarms", e);
        }
    }

    @PluginMethod
    public void cancelAlarms(PluginCall call) {
        try {
            AdhanAlarmScheduler.cancelScheduledNonTest(getContext());
            call.resolve();
        } catch (Exception e) {
            call.reject("Failed to cancel native Adhan alarms", e);
        }
    }

    @PluginMethod
    public void testAdhan(PluginCall call) {
        Context context = getContext();
        String voice = call.getString("voice", "makkah");
        String title = call.getString("title", "Test Adhan");
        String body = call.getString("body", "Testing Adhan on Alarm volume.");
        String mode = AdhanAlarmService.normalizeMode(call.getString("mode", AdhanAlarmService.MODE_UNINTERRUPTIBLE));
        int delaySeconds = call.getInt("delaySeconds", 10);

        if (delaySeconds <= 0) {
            Intent svc = new Intent(context, AdhanAlarmService.class);
            svc.setAction(AdhanAlarmService.ACTION_START);
            svc.putExtra(AdhanAlarmService.EXTRA_TITLE, title);
            svc.putExtra(AdhanAlarmService.EXTRA_BODY, body);
            svc.putExtra(AdhanAlarmService.EXTRA_VOICE, voice);
            svc.putExtra(AdhanAlarmService.EXTRA_MODE, mode);
            ContextCompat.startForegroundService(context, svc);
            call.resolve(buildVolumeResult(context, true));
            return;
        }

        long atMs = System.currentTimeMillis() + (delaySeconds * 1000L);
        boolean ok = AdhanAlarmScheduler.scheduleOne(
            context,
            AdhanAlarmScheduler.TEST_ALARM_ID,
            atMs,
            title,
            body,
            voice,
            mode
        );
        call.resolve(buildVolumeResult(context, ok));
    }

    @PluginMethod
    public void stopAdhan(PluginCall call) {
        Context context = getContext();
        try {
            Intent svc = new Intent(context, AdhanAlarmService.class);
            svc.setAction(AdhanAlarmService.ACTION_STOP);
            context.startService(svc);
        } catch (Exception ignored) {
            // Safe if service is not running
        }
        call.resolve();
    }

    @PluginMethod
    public void getAlarmVolumeStatus(PluginCall call) {
        call.resolve(buildVolumeResult(getContext(), true));
    }

    private JSObject buildVolumeResult(Context context, boolean ok) {
        AudioManager am = (AudioManager) context.getSystemService(Context.AUDIO_SERVICE);
        int vol = am != null ? am.getStreamVolume(AudioManager.STREAM_ALARM) : 0;
        int max = am != null ? Math.max(1, am.getStreamMaxVolume(AudioManager.STREAM_ALARM)) : 1;
        int pct = Math.round((vol * 100f) / max);

        boolean canExact = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (alarmManager != null) canExact = alarmManager.canScheduleExactAlarms();
        }

        JSObject res = new JSObject();
        res.put("ok", ok);
        res.put("alarmVolume", vol);
        res.put("alarmMaxVolume", max);
        res.put("alarmPercent", pct);
        res.put("canScheduleExactAlarms", canExact);
        return res;
    }
}
