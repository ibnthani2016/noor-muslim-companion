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
 * Plays the Adhan in either full uninterruptible mode (USAGE_ALARM, exclusive audio focus,
 * ongoing notification) or interruptible mode (USAGE_NOTIFICATION, yields to calls or other
 * audio, respects Silent/Vibrate, and stops when swiped away).
 */
public class AdhanAlarmService extends Service {
    public static final String ACTION_START = "com.muslim.companion.action.START_ADHAN";
    public static final String ACTION_STOP = "com.muslim.companion.action.STOP_ADHAN";
    public static final String EXTRA_TITLE = "title";
    public static final String EXTRA_BODY = "body";
    public static final String EXTRA_VOICE = "voice";
    public static final String EXTRA_MODE = "mode";
    public static final String EXTRA_NOTIFICATION_ID = "notification_id";

    public static final String MODE_INTERRUPTIBLE = "interruptible";
    public static final String MODE_UNINTERRUPTIBLE = "uninterruptible";

    private static final String CHANNEL_ALARM_ID = "noor_adhan_alarm_ctrl_v1";
    private static final String CHANNEL_INTERRUPTIBLE_ID = "noor_adhan_interruptible_ctrl_v1";
    private static final int FOREGROUND_ID = 90020;
    private static final long MAX_PLAY_MS = 5 * 60 * 1000L; // 5-minute safety cap

    private MediaPlayer mediaPlayer;
    private AudioManager audioManager;
    private AudioFocusRequest focusRequest;
    private PowerManager.WakeLock wakeLock;
    private boolean isInterruptibleMode = false;
    private final Handler safetyHandler = new Handler(Looper.getMainLooper());
    private final Runnable safetyStop = () -> stopAndRelease(true);

    private final AudioManager.OnAudioFocusChangeListener focusListener = focusChange -> {
        if (isInterruptibleMode) {
            // Interruptible mode yields right away to calls, media, or incoming notification audio.
            if (
                focusChange == AudioManager.AUDIOFOCUS_LOSS ||
                focusChange == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT ||
                focusChange == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK
            ) {
                stopAndRelease(false);
            }
            return;
        }
        // Full mode keeps playing through short notification ducks; stops only on permanent loss (e.g. phone call).
        if (focusChange == AudioManager.AUDIOFOCUS_LOSS) {
            stopAndRelease(false);
        }
    };

    public static String normalizeMode(@Nullable String raw) {
        return MODE_INTERRUPTIBLE.equals(raw) ? MODE_INTERRUPTIBLE : MODE_UNINTERRUPTIBLE;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null || ACTION_STOP.equals(intent.getAction())) {
            stopAndRelease(true);
            return START_NOT_STICKY;
        }

        String title = intent.getStringExtra(EXTRA_TITLE);
        String body = intent.getStringExtra(EXTRA_BODY);
        String voice = intent.getStringExtra(EXTRA_VOICE);
        String mode = normalizeMode(intent.getStringExtra(EXTRA_MODE));
        isInterruptibleMode = MODE_INTERRUPTIBLE.equals(mode);
        if (title == null || title.trim().isEmpty()) {
            title = "Time for Prayer";
        }
        if (body == null || body.trim().isEmpty()) {
            body = isInterruptibleMode
                ? "Swipe away or tap Stop Adhan to silence."
                : "Tap Stop Adhan to silence.";
        }

        ensureChannels();
        startForegroundCompat(buildNotification(title, body, isInterruptibleMode));

        if (isInterruptibleMode) {
            AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            if (am != null && am.getRingerMode() != AudioManager.RINGER_MODE_NORMAL) {
                // Respect Silent/Vibrate mode cleanly while keeping the prayer notification visible.
                stopAndRelease(false);
                return START_NOT_STICKY;
            }
        }

        acquireWakeLock();
        startPlayback(voice, isInterruptibleMode);

        safetyHandler.removeCallbacks(safetyStop);
        safetyHandler.postDelayed(safetyStop, MAX_PLAY_MS);
        return START_NOT_STICKY;
    }

    private void ensureChannels() {
        NotificationManager manager = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager == null) return;

        // Audio comes from MediaPlayer, so keep both control channels silent.
        if (manager.getNotificationChannel(CHANNEL_ALARM_ID) == null) {
            NotificationChannel alarmChannel = new NotificationChannel(
                CHANNEL_ALARM_ID,
                "Active Adhan Alarm",
                NotificationManager.IMPORTANCE_HIGH
            );
            alarmChannel.setDescription("High-priority alert with Stop button while Full Adhan is playing.");
            alarmChannel.setSound(null, null);
            alarmChannel.enableVibration(true);
            alarmChannel.enableLights(true);
            alarmChannel.setLightColor(0xFF10B981);
            alarmChannel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            manager.createNotificationChannel(alarmChannel);
        }

        if (manager.getNotificationChannel(CHANNEL_INTERRUPTIBLE_ID) == null) {
            NotificationChannel softChannel = new NotificationChannel(
                CHANNEL_INTERRUPTIBLE_ID,
                "Interruptible Adhan Alert",
                NotificationManager.IMPORTANCE_HIGH
            );
            softChannel.setDescription("Swipe-dismissible alert while Interruptible Adhan is playing.");
            softChannel.setSound(null, null);
            softChannel.enableVibration(true);
            softChannel.enableLights(true);
            softChannel.setLightColor(0xFF10B981);
            softChannel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            manager.createNotificationChannel(softChannel);
        }
    }

    private Notification buildNotification(String title, String body, boolean interruptible) {
        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;

        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent contentIntent = PendingIntent.getActivity(this, 101, openIntent, piFlags);

        Intent stopIntent = new Intent(this, AdhanAlarmService.class);
        stopIntent.setAction(ACTION_STOP);
        PendingIntent stopPendingIntent = PendingIntent.getService(this, 102, stopIntent, piFlags);

        return new NotificationCompat.Builder(
                this,
                interruptible ? CHANNEL_INTERRUPTIBLE_ID : CHANNEL_ALARM_ID
            )
            .setSmallIcon(R.drawable.ic_stat_name)
            .setColor(0xFF10B981)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(interruptible ? NotificationCompat.PRIORITY_HIGH : NotificationCompat.PRIORITY_MAX)
            .setCategory(interruptible ? NotificationCompat.CATEGORY_EVENT : NotificationCompat.CATEGORY_ALARM)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(!interruptible)
            .setAutoCancel(interruptible)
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

    private void startPlayback(String voice, boolean interruptible) {
        releasePlayer();
        audioManager = (AudioManager) getSystemService(Context.AUDIO_SERVICE);

        AudioAttributes attrs = new AudioAttributes.Builder()
            .setUsage(interruptible ? AudioAttributes.USAGE_NOTIFICATION : AudioAttributes.USAGE_ALARM)
            .setContentType(interruptible ? AudioAttributes.CONTENT_TYPE_SONIFICATION : AudioAttributes.CONTENT_TYPE_MUSIC)
            .build();

        if (audioManager != null) {
            int focusGain = interruptible
                ? AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK
                : AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_EXCLUSIVE;
            focusRequest = new AudioFocusRequest.Builder(focusGain)
                .setAudioAttributes(attrs)
                .setWillPauseWhenDucked(interruptible)
                .setAcceptsDelayedFocusGain(false)
                .setOnAudioFocusChangeListener(focusListener)
                .build();
            try {
                int focusResult = audioManager.requestAudioFocus(focusRequest);
                if (interruptible && focusResult != AudioManager.AUDIOFOCUS_REQUEST_GRANTED) {
                    // Leave the reminder notification visible without interrupting ongoing audio/calls.
                    stopAndRelease(false);
                    return;
                }
            } catch (Exception ignored) {
                // Proceed if OEM throws on focus API
            }
        }

        try {
            int resId = resolveRawResource(voice);
            mediaPlayer = MediaPlayer.create(this, resId, attrs, AudioManager.AUDIO_SESSION_ID_GENERATE);
            if (mediaPlayer == null) {
                stopAndRelease(false);
                return;
            }
            mediaPlayer.setVolume(1.0f, 1.0f);
            mediaPlayer.setLooping(false);
            mediaPlayer.setWakeMode(getApplicationContext(), PowerManager.PARTIAL_WAKE_LOCK);
            mediaPlayer.setOnCompletionListener(mp -> stopAndRelease(true));
            mediaPlayer.setOnErrorListener((mp, what, extra) -> {
                stopAndRelease(false);
                return true;
            });
            mediaPlayer.start();
        } catch (Exception e) {
            stopAndRelease(false);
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

    private void stopAndRelease(boolean removeNotification) {
        safetyHandler.removeCallbacks(safetyStop);
        releasePlayer();
        try {
            if (wakeLock != null && wakeLock.isHeld()) {
                wakeLock.release();
            }
        } catch (Exception ignored) {}
        try {
            stopForeground(removeNotification ? STOP_FOREGROUND_REMOVE : STOP_FOREGROUND_DETACH);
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
