package com.muslim.companion;

import android.app.AppOpsManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStatsManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.Process;
import android.provider.Settings;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;

import org.json.JSONArray;

import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;

/**
 * Foreground service that monitors foreground app launches during an active,
 * user-started Ibadah Focus session and displays FocusBlockActivity over
 * selected distraction apps. Never blocks system UI, Settings, launchers, or calls.
 */
public class FocusGuardService extends Service {
    public static final String ACTION_START = "com.muslim.companion.action.START_FOCUS_GUARD";
    public static final String ACTION_STOP = "com.muslim.companion.action.STOP_FOCUS_GUARD";
    public static final String EXTRA_PACKAGES = "packages";
    public static final String EXTRA_END_AT_MS = "end_at_ms";
    public static final String EXTRA_LABEL = "label";

    public static final String PREFS_NAME = "noor_focus_guard_v1";
    private static final String KEY_ACTIVE = "active";
    private static final String KEY_PACKAGES = "packages_json";
    private static final String KEY_END_AT_MS = "end_at_ms";
    private static final String KEY_LABEL = "label";

    private static final String CHANNEL_ID = "noor_focus_guard_v1";
    private static final int FOREGROUND_ID = 90030;
    private static final long POLL_INTERVAL_MS = 1200L;

    private static final Set<String> NEVER_BLOCK = new HashSet<>(Arrays.asList(
        "android",
        "com.android.settings",
        "com.android.systemui",
        "com.android.dialer",
        "com.google.android.dialer",
        "com.android.server.telecom",
        "com.android.emergency",
        "com.android.mms",
        "com.google.android.apps.messaging",
        "com.android.permissioncontroller",
        "com.google.android.permissioncontroller"
    ));

    private static volatile boolean running = false;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Set<String> blockedPackages = new HashSet<>();
    private String homeLauncherPkg = "";
    private String sessionLabel = "Ibadah Focus";
    private long endAtMs = 0L;
    private String lastLaunchedPkg = "";
    private long lastBlockMs = 0L;

    private final Runnable pollTask = new Runnable() {
        @Override
        public void run() {
            if (!running) return;
            long now = System.currentTimeMillis();
            if (endAtMs > 0L && now >= endAtMs) {
                stopAndClear();
                return;
            }
            if (!hasUsageAccess(FocusGuardService.this) || !hasOverlayPermission(FocusGuardService.this)) {
                handler.postDelayed(this, POLL_INTERVAL_MS * 2);
                return;
            }
            checkForegroundApp(now);
            handler.postDelayed(this, POLL_INTERVAL_MS);
        }
    };

    public static boolean isRunning() {
        return running;
    }

    public static boolean hasUsageAccess(Context context) {
        try {
            AppOpsManager appOps = (AppOpsManager) context.getSystemService(Context.APP_OPS_SERVICE);
            if (appOps == null) return false;
            int mode;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                mode = appOps.unsafeCheckOpNoThrow(
                    AppOpsManager.OPSTR_GET_USAGE_STATS,
                    Process.myUid(),
                    context.getPackageName()
                );
            } else {
                mode = appOps.checkOpNoThrow(
                    AppOpsManager.OPSTR_GET_USAGE_STATS,
                    Process.myUid(),
                    context.getPackageName()
                );
            }
            return mode == AppOpsManager.MODE_ALLOWED;
        } catch (Exception ignored) {
            return false;
        }
    }

    public static boolean hasOverlayPermission(Context context) {
        try {
            return Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(context);
        } catch (Exception ignored) {
            return false;
        }
    }

    public static long getSavedEndAtMs(Context context) {
        return context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).getLong(KEY_END_AT_MS, 0L);
    }

    public static int getSavedPackageCount(Context context) {
        String raw = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).getString(KEY_PACKAGES, "[]");
        try {
            return new JSONArray(raw).length();
        } catch (Exception ignored) {
            return 0;
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACTION_STOP.equals(intent.getAction())) {
            stopAndClear();
            return START_NOT_STICKY;
        }

        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        if (intent != null && intent.hasExtra(EXTRA_PACKAGES)) {
            String[] pkgs = intent.getStringArrayExtra(EXTRA_PACKAGES);
            endAtMs = intent.getLongExtra(EXTRA_END_AT_MS, 0L);
            String labelExtra = intent.getStringExtra(EXTRA_LABEL);
            if (labelExtra != null && !labelExtra.trim().isEmpty()) {
                sessionLabel = labelExtra.trim();
            }
            blockedPackages.clear();
            JSONArray jsonArr = new JSONArray();
            if (pkgs != null) {
                for (String pkg : pkgs) {
                    if (isBlockablePackage(pkg)) {
                        blockedPackages.add(pkg);
                        jsonArr.put(pkg);
                    }
                }
            }
            prefs.edit()
                .putBoolean(KEY_ACTIVE, true)
                .putString(KEY_PACKAGES, jsonArr.toString())
                .putLong(KEY_END_AT_MS, endAtMs)
                .putString(KEY_LABEL, sessionLabel)
                .apply();
        } else {
            // Restore saved session state if Android restarted the service
            boolean active = prefs.getBoolean(KEY_ACTIVE, false);
            if (!active) {
                stopAndClear();
                return START_NOT_STICKY;
            }
            endAtMs = prefs.getLong(KEY_END_AT_MS, 0L);
            sessionLabel = prefs.getString(KEY_LABEL, "Ibadah Focus");
            blockedPackages.clear();
            try {
                JSONArray arr = new JSONArray(prefs.getString(KEY_PACKAGES, "[]"));
                for (int i = 0; i < arr.length(); i++) {
                    String pkg = arr.optString(i, "");
                    if (isBlockablePackage(pkg)) blockedPackages.add(pkg);
                }
            } catch (Exception ignored) {}
        }

        if (blockedPackages.isEmpty() || (endAtMs > 0L && System.currentTimeMillis() >= endAtMs)) {
            stopAndClear();
            return START_NOT_STICKY;
        }

        homeLauncherPkg = resolveHomeLauncher();
        ensureChannel();
        startForegroundCompat(buildNotification());
        running = true;
        handler.removeCallbacks(pollTask);
        handler.post(pollTask);
        return START_STICKY;
    }

    private boolean isBlockablePackage(@Nullable String pkg) {
        if (pkg == null) return false;
        String trimmed = pkg.trim();
        if (trimmed.isEmpty()) return false;
        if (trimmed.equals(getPackageName())) return false;
        if (NEVER_BLOCK.contains(trimmed)) return false;
        return !trimmed.equals(homeLauncherPkg);
    }

    private String resolveHomeLauncher() {
        try {
            Intent home = new Intent(Intent.ACTION_MAIN);
            home.addCategory(Intent.CATEGORY_HOME);
            ResolveInfo info = getPackageManager().resolveActivity(home, PackageManager.MATCH_DEFAULT_ONLY);
            if (info != null && info.activityInfo != null && info.activityInfo.packageName != null) {
                return info.activityInfo.packageName;
            }
        } catch (Exception ignored) {}
        return "";
    }

    private void checkForegroundApp(long now) {
        try {
            UsageStatsManager usm = (UsageStatsManager) getSystemService(Context.USAGE_STATS_SERVICE);
            if (usm == null) return;
            UsageEvents events = usm.queryEvents(now - 5000L, now);
            if (events == null) return;

            UsageEvents.Event event = new UsageEvents.Event();
            String latestPkg = null;
            long latestTs = 0L;

            while (events.hasNextEvent()) {
                events.getNextEvent(event);
                int type = event.getEventType();
                if (
                    type == UsageEvents.Event.ACTIVITY_RESUMED ||
                    type == UsageEvents.Event.MOVE_TO_FOREGROUND
                ) {
                    if (event.getTimeStamp() >= latestTs) {
                        latestTs = event.getTimeStamp();
                        latestPkg = event.getPackageName();
                    }
                }
            }

            if (latestPkg == null) return;
            if (latestPkg.equals(getPackageName())) {
                lastLaunchedPkg = latestPkg;
                return;
            }
            if (!isBlockablePackage(latestPkg)) return;

            if (blockedPackages.contains(latestPkg)) {
                boolean samePkg = latestPkg.equals(lastLaunchedPkg);
                long cooldown = samePkg ? 2500L : 1000L;
                if (now - lastBlockMs >= cooldown) {
                    lastBlockMs = now;
                    lastLaunchedPkg = latestPkg;
                    showFocusShield(latestPkg);
                }
            } else {
                lastLaunchedPkg = latestPkg;
            }
        } catch (Exception ignored) {
            // Avoid crashing if OEM restricts UsageStats transiently
        }
    }

    private void showFocusShield(String blockedPkg) {
        try {
            Intent shield = new Intent(this, FocusBlockActivity.class);
            shield.addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK
                | Intent.FLAG_ACTIVITY_CLEAR_TOP
                | Intent.FLAG_ACTIVITY_SINGLE_TOP
            );
            shield.putExtra(FocusBlockActivity.EXTRA_BLOCKED_PKG, blockedPkg);
            shield.putExtra(FocusBlockActivity.EXTRA_LABEL, sessionLabel);
            shield.putExtra(FocusBlockActivity.EXTRA_END_AT_MS, endAtMs);
            startActivity(shield);
        } catch (Exception ignored) {
            // Fail safely if OS denies overlay start
        }
    }

    private void ensureChannel() {
        NotificationManager manager = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager == null || manager.getNotificationChannel(CHANNEL_ID) != null) return;

        NotificationChannel channel = new NotificationChannel(
            CHANNEL_ID,
            "Ibadah Focus App Guard",
            NotificationManager.IMPORTANCE_LOW
        );
        channel.setDescription("Active while Ibadah Focus is blocking selected distracting apps.");
        channel.setSound(null, null);
        channel.enableVibration(false);
        manager.createNotificationChannel(channel);
    }

    private Notification buildNotification() {
        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        Intent openNoor = new Intent(this, MainActivity.class);
        openNoor.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent contentIntent = PendingIntent.getActivity(this, 201, openNoor, piFlags);

        return new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_name)
            .setColor(0xFF10B981)
            .setContentTitle(sessionLabel + " Guard Active")
            .setContentText("Guarding " + blockedPackages.size() + " distracting app(s). Tap to return to Noor.")
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setCategory(NotificationCompat.CATEGORY_STATUS)
            .setOngoing(true)
            .setSilent(true)
            .setContentIntent(contentIntent)
            .build();
    }

    private void startForegroundCompat(Notification notification) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            startForeground(FOREGROUND_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        } else {
            startForeground(FOREGROUND_ID, notification);
        }
    }

    private void stopAndClear() {
        running = false;
        handler.removeCallbacks(pollTask);
        getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putBoolean(KEY_ACTIVE, false)
            .putLong(KEY_END_AT_MS, 0L)
            .apply();
        try {
            stopForeground(STOP_FOREGROUND_REMOVE);
        } catch (Exception ignored) {}
        stopSelf();
    }

    @Override
    public void onDestroy() {
        running = false;
        handler.removeCallbacks(pollTask);
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
