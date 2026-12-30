package com.muslim.companion;

import android.app.AlarmManager;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.os.Build;
import android.provider.Settings;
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

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

@CapacitorPlugin(name = "NoorAdhan")
public class NoorAdhanPlugin extends Plugin {
    private TextToSpeech inAppTts = null;
    private boolean inAppTtsReady = false;
    private PluginCall pendingSpeechCall = null;
    private String activeUtteranceId = null;
    private String pendingEnglishFollowUp = null;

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
     * Bridges native Android TextToSpeech into the Capacitor WebView so in-app Adhkar
     * supplications can be read aloud across multiple distinct neural and offline voices.
     */
    @PluginMethod
    public void speakText(PluginCall call) {
        final String arabic = call.getString("arabic", "");
        final String fallbackText = call.getString("fallbackText", "");
        final Float rateObj = call.getFloat("rate");
        final Float pitchObj = call.getFloat("pitch");
        final float rate = rateObj != null ? rateObj : -1f;
        final float pitch = pitchObj != null ? pitchObj : -1f;
        final String voicePreset = call.getString("voicePreset", "clear");

        stopInAppTtsInternal();
        pendingSpeechCall = call;

        ensureInAppTtsReady(() -> {
            if (pendingSpeechCall == call) {
                dispatchUtterance(call, arabic, fallbackText, rate, pitch, voicePreset);
            }
        }, () -> {
            if (pendingSpeechCall == call) {
                resolvePendingSpeech(false, "unavailable");
            }
        });
    }

    @PluginMethod
    public void stopSpeech(PluginCall call) {
        stopInAppTtsInternal();
        call.resolve();
    }

    /**
     * Lists all distinct Arabic and English TTS speakers discovered on this Android phone.
     */
    @PluginMethod
    public void getAvailableVoices(PluginCall call) {
        ensureInAppTtsReady(() -> {
            JSObject res = new JSObject();
            res.put("voices", AdhanAlarmService.buildAvailableVoicesArray(getContext(), inAppTts));
            call.resolve(res);
        }, () -> {
            JSObject res = new JSObject();
            res.put("voices", new JSArray());
            call.resolve(res);
        });
    }

    /**
     * Opens Google Speech Services / Android System TTS voice pack installer so users can
     * download extra high-quality offline Arabic and English voices in 1 tap.
     */
    @PluginMethod
    public void openTtsVoiceSettings(PluginCall call) {
        Context ctx = getContext();
        boolean launched = false;
        String[] actions = new String[] {
            TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA,
            "com.android.settings.TTS_SETTINGS",
            Settings.ACTION_SETTINGS
        };
        for (String act : actions) {
            try {
                Intent intent = new Intent(act);
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(intent);
                launched = true;
                break;
            } catch (Exception ignored) {}
        }
        JSObject res = new JSObject();
        res.put("launched", launched);
        call.resolve(res);
    }

    /**
     * Downloads a remote Muezzin Adhan MP3 into filesDir/athan_voices so scheduled Android prayer
     * alarms play that Muezzin 100% offline.
     */
    @PluginMethod
    public void cacheAthanVoiceNative(PluginCall call) {
        final Context appCtx = getContext().getApplicationContext();
        final String voiceId = call.getString("voiceId", "makkah");
        final String remoteUrl = AdhanAlarmService.resolveRemoteAthanUrl(voiceId);
        if (remoteUrl == null) {
            JSObject res = new JSObject();
            res.put("ok", true);
            res.put("cached", true);
            call.resolve(res);
            return;
        }

        new Thread(() -> {
            File dest = AdhanAlarmService.getAthanCacheFile(appCtx, voiceId);
            boolean ok = (dest.exists() && dest.length() > 16384L)
                || downloadToFile(remoteUrl, dest);
            JSObject res = new JSObject();
            res.put("ok", ok);
            res.put("cached", ok);
            call.resolve(res);
        }, "NoorAthanCache").start();
    }

    @PluginMethod
    public void getCachedAthanVoicesNative(PluginCall call) {
        Context ctx = getContext();
        String[] candidates = new String[] {
            "alafasy", "ali_mulla", "surayhi", "qatami", "egypt", "quds",
            "fajr_makkah", "fajr_alafasy"
        };
        JSArray ids = new JSArray();
        for (String id : candidates) {
            File f = AdhanAlarmService.getAthanCacheFile(ctx, id);
            if (f.exists() && f.length() > 16384L) {
                ids.put(id);
            }
        }
        JSObject res = new JSObject();
        res.put("cachedIds", ids);
        call.resolve(res);
    }

    /**
     * Checks whether a Human Sheikh's Morning and Evening Adhkar recitations are saved locally
     * inside filesDir so scheduled Read-Aloud alarms play the Sheikh 100% offline.
     */
    @PluginMethod
    public void getCachedSheikhStatus(PluginCall call) {
        Context ctx = getContext();
        String preset = call.getString("voicePreset", "hisn_studio");
        File morningFile = AdhanAlarmService.getSheikhCacheFile(ctx, preset, false);
        File eveningFile = AdhanAlarmService.getSheikhCacheFile(ctx, preset, true);
        boolean morningCached = morningFile.exists() && morningFile.length() > 16384L;
        boolean eveningCached = eveningFile.exists() && eveningFile.length() > 16384L;

        JSObject res = new JSObject();
        res.put("voicePreset", preset);
        res.put("morningCached", morningCached);
        res.put("eveningCached", eveningCached);
        res.put("fullyCached", morningCached && eveningCached);
        call.resolve(res);
    }

    /**
     * Downloads a Human Sheikh's Morning and Evening Adhkar MP3s into filesDir for 100% offline
     * scheduled alarm playback.
     */
    @PluginMethod
    public void cacheSheikhAdhkar(PluginCall call) {
        final Context appCtx = getContext().getApplicationContext();
        final String preset = call.getString("voicePreset", "hisn_studio");
        final String morningUrl = AdhanAlarmService.resolveSheikhAlarmUrl(preset, false);
        final String eveningUrl = AdhanAlarmService.resolveSheikhAlarmUrl(preset, true);

        if (morningUrl == null || eveningUrl == null) {
            JSObject res = new JSObject();
            res.put("ok", false);
            res.put("morningCached", false);
            res.put("eveningCached", false);
            call.resolve(res);
            return;
        }

        new Thread(() -> {
            File morningDest = AdhanAlarmService.getSheikhCacheFile(appCtx, preset, false);
            File eveningDest = AdhanAlarmService.getSheikhCacheFile(appCtx, preset, true);

            boolean mOk = (morningDest.exists() && morningDest.length() > 16384L)
                || downloadToFile(morningUrl, morningDest);
            boolean eOk;
            if (morningUrl.equals(eveningUrl) && mOk) {
                eOk = (eveningDest.exists() && eveningDest.length() > 16384L)
                    || copyLocalFile(morningDest, eveningDest);
            } else {
                eOk = (eveningDest.exists() && eveningDest.length() > 16384L)
                    || downloadToFile(eveningUrl, eveningDest);
            }

            JSObject res = new JSObject();
            res.put("ok", mOk && eOk);
            res.put("morningCached", mOk);
            res.put("eveningCached", eOk);
            call.resolve(res);
        }, "NoorSheikhAlarmCache").start();
    }

    private static boolean downloadToFile(String urlStr, File dest) {
        File tmp = new File(dest.getParentFile(), dest.getName() + ".part");
        HttpURLConnection conn = null;
        try {
            String currentUrl = urlStr;
            for (int hop = 0; hop < 5; hop++) {
                conn = (HttpURLConnection) new URL(currentUrl).openConnection();
                conn.setInstanceFollowRedirects(true);
                conn.setConnectTimeout(15000);
                conn.setReadTimeout(45000);
                conn.setRequestProperty("User-Agent", "NoorMuslimCompanion/1.1");
                int code = conn.getResponseCode();
                if (code == HttpURLConnection.HTTP_MOVED_PERM
                    || code == HttpURLConnection.HTTP_MOVED_TEMP
                    || code == HttpURLConnection.HTTP_SEE_OTHER
                    || code == 307
                    || code == 308) {
                    String loc = conn.getHeaderField("Location");
                    conn.disconnect();
                    if (loc == null || loc.isEmpty()) return false;
                    currentUrl = new URL(new URL(currentUrl), loc).toString();
                    continue;
                }
                if (code < 200 || code >= 300) {
                    return false;
                }
                break;
            }
            if (conn == null) return false;
            try (InputStream in = conn.getInputStream();
                 FileOutputStream out = new FileOutputStream(tmp)) {
                byte[] buf = new byte[16384];
                int n;
                long total = 0;
                while ((n = in.read(buf)) > 0) {
                    out.write(buf, 0, n);
                    total += n;
                }
                out.flush();
                if (total < 16384L) {
                    //noinspection ResultOfMethodCallIgnored
                    tmp.delete();
                    return false;
                }
            }
            if (dest.exists()) {
                //noinspection ResultOfMethodCallIgnored
                dest.delete();
            }
            return tmp.renameTo(dest);
        } catch (Exception e) {
            //noinspection ResultOfMethodCallIgnored
            tmp.delete();
            return false;
        } finally {
            if (conn != null) {
                try {
                    conn.disconnect();
                } catch (Exception ignored) {}
            }
        }
    }

    private static boolean copyLocalFile(File src, File dest) {
        try (java.io.FileInputStream in = new java.io.FileInputStream(src);
             FileOutputStream out = new FileOutputStream(dest)) {
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) > 0) {
                out.write(buf, 0, n);
            }
            out.flush();
            return dest.exists() && dest.length() > 16384L;
        } catch (Exception e) {
            return false;
        }
    }

    private synchronized void ensureInAppTtsReady(Runnable onReady, Runnable onFailure) {
        if (inAppTts != null && inAppTtsReady) {
            onReady.run();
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
                    onFailure.run();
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
                        handleUtteranceCompleted(utteranceId, true);
                    }

                    @Override
                    @SuppressWarnings("deprecation")
                    public void onError(String utteranceId) {
                        handleUtteranceCompleted(utteranceId, false);
                    }
                });
                onReady.run();
            });
        } catch (Exception e) {
            onFailure.run();
        }
    }

    private synchronized void handleUtteranceCompleted(String utteranceId, boolean ok) {
        if (utteranceId == null || !utteranceId.equals(activeUtteranceId)) {
            return;
        }
        if (ok && pendingEnglishFollowUp != null && !pendingEnglishFollowUp.trim().isEmpty() && inAppTts != null && inAppTtsReady) {
            String followUp = pendingEnglishFollowUp;
            pendingEnglishFollowUp = null;
            try {
                AdhanAlarmService.applyEnglishFollowUpVoice(getContext(), inAppTts);
                String nextUttId = "noor_inapp_adhkar_en_" + System.currentTimeMillis();
                activeUtteranceId = nextUttId;
                int res = inAppTts.speak(followUp, TextToSpeech.QUEUE_FLUSH, null, nextUttId);
                if (res != TextToSpeech.ERROR) {
                    return;
                }
            } catch (Exception ignored) {}
        }
        resolvePendingSpeech(ok, ok ? "done" : "error");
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
            boolean hasArabic = arabic != null && !arabic.trim().isEmpty();
            boolean hasFallback = fallbackText != null && !fallbackText.trim().isEmpty();

            AdhanAlarmService.VoiceSelectionResult sel = AdhanAlarmService.applyAdhkarVoicePreset(
                getContext(),
                inAppTts,
                voicePreset,
                rate,
                pitch
            );

            String primaryText = (sel.useArabicText && hasArabic)
                ? arabic
                : (hasFallback ? fallbackText : arabic);
            if (primaryText == null || primaryText.trim().isEmpty()) {
                resolvePendingSpeech(false, "empty");
                return;
            }

            pendingEnglishFollowUp = (sel.bilingualAddEnglish && sel.useArabicText && hasArabic && hasFallback)
                ? fallbackText
                : null;

            String uttId = "noor_inapp_adhkar_" + System.currentTimeMillis();
            activeUtteranceId = uttId;
            int res = inAppTts.speak(primaryText, TextToSpeech.QUEUE_FLUSH, null, uttId);
            if (res == TextToSpeech.ERROR) {
                pendingEnglishFollowUp = null;
                resolvePendingSpeech(false, "speak_error");
            }
        } catch (Exception e) {
            pendingEnglishFollowUp = null;
            resolvePendingSpeech(false, "speak_exception");
        }
    }

    private synchronized void stopInAppTtsInternal() {
        activeUtteranceId = null;
        pendingEnglishFollowUp = null;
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
        pendingEnglishFollowUp = null;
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
