package com.muslim.companion;

import android.app.AlarmManager;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.os.Build;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;

import java.util.Locale;

@CapacitorPlugin(name = "NoorAdhan")
public class NoorAdhanPlugin extends Plugin {
    private TextToSpeech inAppTts = null;
    private boolean inAppTtsReady = false;
    private PluginCall pendingSpeechCall = null;
    private String activeUtteranceId = null;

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
        AdhanAlarmService.requestStop(getContext());
        stopInAppTtsInternal();
        call.resolve();
    }

    /**
     * Bridges native Android TextToSpeech into the Capacitor WebView so in-app Morning Adhkar
     * (and all non-Quranic prophetic Duas) can be read aloud reliably even when Android WebView
     * omits window.speechSynthesis.
     */
    @PluginMethod
    public void speakText(PluginCall call) {
        final String arabic = call.getString("arabic", "");
        final String fallbackText = call.getString("fallbackText", "");
        final float rate = call.getFloat("rate", 0.88f);
        final float pitch = call.getFloat("pitch", 1.0f);
        final String voicePreset = call.getString("voicePreset", "clear");

        stopInAppTtsInternal();
        pendingSpeechCall = call;

        if (inAppTts != null && inAppTtsReady) {
            dispatchUtterance(call, arabic, fallbackText, rate, pitch, voicePreset);
            return;
        }

        try {
            if (inAppTts != null) {
                try {
                    inAppTts.shutdown();
                } catch (Exception ignored) {}
                inAppTts = null;
            }
            inAppTtsReady = false;
            inAppTts = new TextToSpeech(getContext().getApplicationContext(), status -> {
                if (status != TextToSpeech.SUCCESS || inAppTts == null) {
                    inAppTtsReady = false;
                    resolvePendingSpeech(false, "unavailable");
                    return;
                }
                inAppTtsReady = true;
                AudioAttributes attrs = new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                    .build();
                inAppTts.setAudioAttributes(attrs);
                inAppTts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override
                    public void onStart(String utteranceId) {}

                    @Override
                    public void onDone(String utteranceId) {
                        if (utteranceId != null && utteranceId.equals(activeUtteranceId)) {
                            resolvePendingSpeech(true, "done");
                        }
                    }

                    @Override
                    @SuppressWarnings("deprecation")
                    public void onError(String utteranceId) {
                        if (utteranceId != null && utteranceId.equals(activeUtteranceId)) {
                            resolvePendingSpeech(false, "error");
                        }
                    }
                });

                if (pendingSpeechCall == call) {
                    dispatchUtterance(call, arabic, fallbackText, rate, pitch, voicePreset);
                }
            });
        } catch (Exception e) {
            resolvePendingSpeech(false, "exception");
        }
    }

    @PluginMethod
    public void stopSpeech(PluginCall call) {
        stopInAppTtsInternal();
        call.resolve();
    }

    private synchronized void dispatchUtterance(
        PluginCall call,
        String arabic,
        String fallbackText,
        float rate,
        float pitch,
        String voicePreset
    ) {
        if (inAppTts == null || !inAppTtsReady) {
            resolvePendingSpeech(false, "not_ready");
            return;
        }
        try {
            int arSupport = inAppTts.isLanguageAvailable(new Locale("ar"));
            boolean canSpeakArabic = arSupport >= TextToSpeech.LANG_AVAILABLE && arabic != null && !arabic.trim().isEmpty();
            Locale targetLocale = canSpeakArabic ? new Locale("ar") : Locale.US;
            AdhanAlarmService.applyAdhkarVoicePreset(inAppTts, targetLocale, voicePreset);
            inAppTts.setSpeechRate(Math.max(0.5f, Math.min(1.5f, rate)));
            inAppTts.setPitch(Math.max(0.5f, Math.min(1.5f, pitch)));
            String textToRead = canSpeakArabic
                ? arabic
                : ((fallbackText != null && !fallbackText.trim().isEmpty()) ? fallbackText : arabic);
            if (textToRead == null || textToRead.trim().isEmpty()) {
                resolvePendingSpeech(false, "empty");
                return;
            }
            String uttId = "noor_inapp_adhkar_" + System.currentTimeMillis();
            activeUtteranceId = uttId;
            int res = inAppTts.speak(textToRead, TextToSpeech.QUEUE_FLUSH, null, uttId);
            if (res == TextToSpeech.ERROR) {
                resolvePendingSpeech(false, "speak_error");
            }
        } catch (Exception e) {
            resolvePendingSpeech(false, "speak_exception");
        }
    }

    private synchronized void stopInAppTtsInternal() {
        activeUtteranceId = null;
        if (inAppTts != null) {
            try {
                inAppTts.stop();
            } catch (Exception ignored) {}
        }
        if (pendingSpeechCall != null) {
            JSObject cancelled = new JSObject();
            cancelled.put("completed", false);
            cancelled.put("reason", "stopped");
            try {
                pendingSpeechCall.resolve(cancelled);
            } catch (Exception ignored) {}
            pendingSpeechCall = null;
        }
    }

    private synchronized void resolvePendingSpeech(boolean completed, String reason) {
        activeUtteranceId = null;
        if (pendingSpeechCall != null) {
            JSObject res = new JSObject();
            res.put("completed", completed);
            res.put("reason", reason);
            try {
                pendingSpeechCall.resolve(res);
            } catch (Exception ignored) {}
            pendingSpeechCall = null;
        }
    }

    @Override
    protected void handleOnDestroy() {
        stopInAppTtsInternal();
        if (inAppTts != null) {
            try {
                inAppTts.shutdown();
            } catch (Exception ignored) {}
            inAppTts = null;
            inAppTtsReady = false;
        }
        super.handleOnDestroy();
    }

    @PluginMethod
    public void getPlaybackStatus(PluginCall call) {
        JSObject res = new JSObject();
        res.put("isPlaying", AdhanAlarmService.isActivePlaying());
        res.put("title", AdhanAlarmService.getActiveTitle());
        res.put("mode", AdhanAlarmService.getActiveMode());
        res.put("voice", AdhanAlarmService.getActiveVoice());
        call.resolve(res);
    }

    @PluginMethod
    public void getAlarmVolumeStatus(PluginCall call) {
        call.resolve(buildVolumeResult(getContext(), true));
    }

    @PluginMethod
    public void syncWidgetData(PluginCall call) {
        String city = call.getString("city", "");
        String hijri = call.getString("hijri", "");
        boolean audioEnabled = call.getBoolean("audioEnabled", true);
        boolean updateAudioTs = call.getBoolean("userToggledAudio", false);
        JSArray days = call.getArray("days", new JSArray());
        try {
            NoorPrayerWidgetProvider.saveStateAndRefresh(
                getContext(),
                city,
                hijri,
                audioEnabled,
                new JSONArray(days.toString()),
                updateAudioTs
            );
            JSObject res = new JSObject();
            res.put("ok", true);
            res.put("activeWidgets", NoorPrayerWidgetProvider.getActiveWidgetCount(getContext()));
            call.resolve(res);
        } catch (Exception e) {
            call.reject("Failed to sync Noor prayer widget", e);
        }
    }

    @PluginMethod
    public void getWidgetAudioState(PluginCall call) {
        Context ctx = getContext();
        JSObject res = new JSObject();
        res.put("audioEnabled", NoorPrayerWidgetProvider.isAudioEnabled(ctx));
        res.put("toggledAtMs", NoorPrayerWidgetProvider.getAudioToggledAtMs(ctx));
        res.put("activeWidgets", NoorPrayerWidgetProvider.getActiveWidgetCount(ctx));
        call.resolve(res);
    }

    @PluginMethod
    public void requestPinWidget(PluginCall call) {
        Context ctx = getContext();
        boolean requested = NoorPrayerWidgetProvider.requestPinToHomeScreen(ctx);
        JSObject res = new JSObject();
        res.put("supported", Build.VERSION.SDK_INT >= Build.VERSION_CODES.O);
        res.put("pinRequested", requested);
        res.put("activeWidgets", NoorPrayerWidgetProvider.getActiveWidgetCount(ctx));
        call.resolve(res);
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
