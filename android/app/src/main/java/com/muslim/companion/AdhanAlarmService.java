package com.muslim.companion;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;

/**
 * Plays the Adhan on Android's dedicated Alarm audio stream (USAGE_ALARM) with
 * exclusive audio focus and a partial wake lock so incoming notifications cannot
 * duck or interrupt prayer calls and playback stays clearly audible.
 */
public class AdhanAlarmService extends Service {
    public static final String ACTION_START = "com.muslim.companion.action.START_ADHAN";
    public static final String ACTION_STOP = "com.muslim.companion.action.STOP_ADHAN";
    public static final String EXTRA_TITLE = "title";
    public static final String EXTRA_BODY = "body";
    public static final String EXTRA_VOICE = "voice";
    public static final String EXTRA_NOTIFICATION_ID = "notification_id";

    private static final String CHANNEL_ID = "noor_adhan_alarm_ctrl_v1";
    private static final int FOREGROUND_ID = 90020;
    private static final long MAX_PLAY_MS = 5 * 60 * 1000L; // 5-minute safety cap

    private MediaPlayer mediaPlayer;
    private AudioManager audioManager;
    private AudioFocusRequest focusRequest;
    private PowerManager.WakeLock wakeLock;
    private final Handler safetyHandler = new Handler(Looper.getMainLooper());
    private final Runnable safetyStop = this::stopAndRelease;

    private final AudioManager.OnAudioFocusChangeListener focusListener = focusChange -> {
        // Keep playing through short notification ducks; stop only on permanent loss (e.g. phone call takeover).
        if (focusChange == AudioManager.AUDIOFOCUS_LOSS) {
            stopAndRelease();
        }
    };

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null || ACTION_STOP.equals(intent.getAction())) {
            stopAndRelease();
            return START_NOT_STICKY;
        }

        String title = intent.getStringExtra(EXTRA_TITLE);
        String body = intent.getStringExtra(EXTRA_BODY);
        String voice = intent.getStringExtra(EXTRA_VOICE);
        if (title == null || title.trim().isEmpty()) {
            title = "Time for Prayer";
        }
        if (body == null || body.trim().isEmpty()) {
            body = "Tap Stop Adhan to silence.";
        }

        ensureChannel();
        startForegroundCompat(buildNotification(title, body));
        acquireWakeLock();
        startPlayback(voice);

        safetyHandler.removeCallbacks(safetyStop);
        safetyHandler.postDelayed(safetyStop, MAX_PLAY_MS);
        return START_NOT_STICKY;
    }

    private void ensureChannel() {
        NotificationManager manager = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager == null) return;
        if (manager.getNotificationChannel(CHANNEL_ID) != null) return;

        // Audio comes from MediaPlayer on USAGE_ALARM, so keep the notification channel silent.
        NotificationChannel channel = new NotificationChannel(
            CHANNEL_ID,
            "Active Adhan Alarm",
            NotificationManager.IMPORTANCE_HIGH
        );
        channel.setDescription("High-priority alert with Stop button while the Adhan is playing.");
        channel.setSound(null, null);
        channel.enableVibration(true);
        channel.enableLights(true);
        channel.setLightColor(0xFF10B981);
        channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        manager.createNotificationChannel(channel);
    }

    private Notification buildNotification(String title, String body) {
        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;

        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent contentIntent = PendingIntent.getActivity(this, 101, openIntent, piFlags);

        Intent stopIntent = new Intent(this, AdhanAlarmService.class);
        stopIntent.setAction(ACTION_STOP);
        PendingIntent stopPendingIntent = PendingIntent.getService(this, 102, stopIntent, piFlags);

        return new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_name)
            .setColor(0xFF10B981)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(true)
            .setAutoCancel(false)
            .setSilent(true)
            .setContentIntent(contentIntent)
            .setDeleteIntent(stopPendingIntent)
            .addAction(0, "Stop Adhan", stopPendingIntent)
            .build();
    }

    private int resolveRawResource(String voice) {
        if ("fajr".equals(voice)) return R.raw.athan_fajr;
        if ("madinah".equals(voice)) return R.raw.athan_madinah;
        if ("aqsa".equals(voice) || "classic".equals(voice)) return R.raw.athan_classic;
        if ("chime".equals(voice)) return R.raw.athan;
        return R.raw.athan_makkah;
    }

    private void startPlayback(String voice) {
        releasePlayer();
        audioManager = (AudioManager) getSystemService(Context.AUDIO_SERVICE);

        AudioAttributes attrs = new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ALARM)
            .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
            .build();

        if (audioManager != null) {
            focusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_EXCLUSIVE)
                .setAudioAttributes(attrs)
                .setWillPauseWhenDucked(false)
                .setAcceptsDelayedFocusGain(false)
                .setOnAudioFocusChangeListener(focusListener)
                .build();
            try {
                audioManager.requestAudioFocus(focusRequest);
            } catch (Exception ignored) {
                // Proceed even if OEM denies focus request
            }
        }

        try {
            int resId = resolveRawResource(voice);
            mediaPlayer = MediaPlayer.create(this, resId, attrs, AudioManager.AUDIO_SESSION_ID_GENERATE);
            if (mediaPlayer == null) {
                stopAndRelease();
                return;
            }
            mediaPlayer.setVolume(1.0f, 1.0f);
            mediaPlayer.setLooping(false);
            mediaPlayer.setWakeMode(getApplicationContext(), PowerManager.PARTIAL_WAKE_LOCK);
            mediaPlayer.setOnCompletionListener(mp -> stopAndRelease());
            mediaPlayer.setOnErrorListener((mp, what, extra) -> {
                stopAndRelease();
                return true;
            });
            mediaPlayer.start();
        } catch (Exception e) {
            stopAndRelease();
        }
    }

    private void startForegroundCompat(Notification notification) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(
                FOREGROUND_ID,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
            );
        } else {
            startForeground(FOREGROUND_ID, notification);
        }
    }

    private void acquireWakeLock() {
        try {
            if (wakeLock == null) {
                PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
                if (pm != null) {
                    wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "NoorCompanion::AdhanAlarm");
                    wakeLock.setReferenceCounted(false);
                }
            }
            if (wakeLock != null && !wakeLock.isHeld()) {
                wakeLock.acquire(MAX_PLAY_MS);
            }
        } catch (Exception ignored) {}
    }

    private void releasePlayer() {
        if (mediaPlayer != null) {
            try {
                if (mediaPlayer.isPlaying()) mediaPlayer.stop();
            } catch (Exception ignored) {}
            try {
                mediaPlayer.release();
            } catch (Exception ignored) {}
            mediaPlayer = null;
        }
        if (audioManager != null && focusRequest != null) {
            try {
                audioManager.abandonAudioFocusRequest(focusRequest);
            } catch (Exception ignored) {}
            focusRequest = null;
        }
    }

    private void stopAndRelease() {
        safetyHandler.removeCallbacks(safetyStop);
        releasePlayer();
        try {
            if (wakeLock != null && wakeLock.isHeld()) {
                wakeLock.release();
            }
        } catch (Exception ignored) {}
        try {
            stopForeground(STOP_FOREGROUND_REMOVE);
        } catch (Exception ignored) {}
        stopSelf();
    }

    @Override
    public void onDestroy() {
        safetyHandler.removeCallbacks(safetyStop);
        releasePlayer();
        try {
            if (wakeLock != null && wakeLock.isHeld()) {
                wakeLock.release();
            }
        } catch (Exception ignored) {}
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
