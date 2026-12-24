package com.muslim.companion;

import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.widget.Toast;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

@CapacitorPlugin(name = "NoorMedia")
public class NoorMediaPlugin extends Plugin {
    private static final List<String> PREFERRED_BROWSERS = Arrays.asList(
        "com.android.chrome",
        "org.mozilla.firefox",
        "com.sec.android.app.sbrowser",
        "com.brave.browser",
        "com.microsoft.emmx",
        "com.opera.browser",
        "com.opera.mini.native"
    );

    @Override
    public Boolean shouldOverrideLoad(Uri url) {
        if (url == null) return null;
        String scheme = url.getScheme();
        if (scheme == null || (!"http".equalsIgnoreCase(scheme) && !"https".equalsIgnoreCase(scheme))) {
            return null;
        }
        String host = url.getHost();
        if (host == null || host.isEmpty()) return null;
        String lowerHost = host.toLowerCase();
        String appHost = bridge != null && bridge.getHost() != null ? bridge.getHost().toLowerCase() : "localhost";
        if (lowerHost.equals("localhost") || lowerHost.equals("127.0.0.1") || lowerHost.equals(appHost)) {
            return null;
        }
        String path = url.getPath();
        if (lowerHost.endsWith("youtube-nocookie.com") && path != null && path.startsWith("/embed/")) {
            return null;
        }

        openExternalUrlSafely(getContext(), url, lowerHost);
        return true;
    }

    private void openExternalUrlSafely(Context context, Uri url, String lowerHost) {
        if (context == null) return;
        PackageManager pm = context.getPackageManager();
        String selfPkg = context.getPackageName();
        boolean isYouTube = lowerHost.equals("youtu.be")
            || lowerHost.equals("youtube.com")
            || lowerHost.endsWith(".youtube.com");

        if (isYouTube) {
            Intent ytIntent = new Intent(Intent.ACTION_VIEW, url);
            ytIntent.addCategory(Intent.CATEGORY_BROWSABLE);
            ytIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ytIntent.setPackage("com.google.android.youtube");
            if (tryStartActivity(context, ytIntent)) {
                return;
            }
        }

        Intent baseIntent = new Intent(Intent.ACTION_VIEW, url);
        baseIntent.addCategory(Intent.CATEGORY_BROWSABLE);
        baseIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);

        // Only launch the OS default handler directly when its target activity is exported.
        // Broken third-party apps (e.g. unexported WebView activities) otherwise throw
        // SecurityException across Chromium JNI and abort the app on Android 11+.
        try {
            ResolveInfo defaultInfo = pm.resolveActivity(baseIntent, PackageManager.MATCH_DEFAULT_ONLY);
            if (
                defaultInfo != null
                && defaultInfo.activityInfo != null
                && defaultInfo.activityInfo.exported
                && !selfPkg.equals(defaultInfo.activityInfo.packageName)
            ) {
                Intent explicit = new Intent(baseIntent);
                explicit.setComponent(
                    new ComponentName(defaultInfo.activityInfo.packageName, defaultInfo.activityInfo.name)
                );
                if (tryStartActivity(context, explicit)) {
                    return;
                }
            }
        } catch (Exception ignored) {}

        // Fall back across all exported handlers, preferring real browsers.
        try {
            List<ResolveInfo> matches = pm.queryIntentActivities(baseIntent, PackageManager.MATCH_ALL);
            List<ResolveInfo> exported = new ArrayList<>();
            for (ResolveInfo info : matches) {
                if (
                    info != null
                    && info.activityInfo != null
                    && info.activityInfo.exported
                    && !selfPkg.equals(info.activityInfo.packageName)
                ) {
                    exported.add(info);
                }
            }
            // First pass: known browsers
            for (String browserPkg : PREFERRED_BROWSERS) {
                for (ResolveInfo info : exported) {
                    if (browserPkg.equals(info.activityInfo.packageName)) {
                        Intent explicit = new Intent(baseIntent);
                        explicit.setComponent(
                            new ComponentName(info.activityInfo.packageName, info.activityInfo.name)
                        );
                        if (tryStartActivity(context, explicit)) {
                            return;
                        }
                    }
                }
            }
            // Second pass: any remaining exported handler
            for (ResolveInfo info : exported) {
                Intent explicit = new Intent(baseIntent);
                explicit.setComponent(
                    new ComponentName(info.activityInfo.packageName, info.activityInfo.name)
                );
                if (tryStartActivity(context, explicit)) {
                    return;
                }
            }
        } catch (Exception ignored) {}

        new Handler(Looper.getMainLooper()).post(() ->
            Toast.makeText(
                context,
                "Could not open external link safely on this device.",
                Toast.LENGTH_SHORT
            ).show()
        );
    }

    private boolean tryStartActivity(Context context, Intent intent) {
        try {
            context.startActivity(intent);
            return true;
        } catch (SecurityException | ActivityNotFoundException | IllegalArgumentException ignored) {
            return false;
        }
    }

    @PluginMethod
    public void start(PluginCall call) {
        Context context = getContext();
        String title = call.getString("title", "Noor Audio");
        String subtitle = call.getString("subtitle", "Playing in background");

        try {
            Intent intent = new Intent(context, MediaPlaybackService.class);
            intent.setAction(MediaPlaybackService.ACTION_START);
            intent.putExtra(MediaPlaybackService.EXTRA_TITLE, title);
            intent.putExtra(MediaPlaybackService.EXTRA_SUBTITLE, subtitle);
            ContextCompat.startForegroundService(context, intent);
        } catch (Exception ignored) {
            // Avoid crashing if an OEM blocks background service start
        }
        call.resolve();
    }

    @PluginMethod
    public void stop(PluginCall call) {
        Context context = getContext();
        try {
            Intent intent = new Intent(context, MediaPlaybackService.class);
            intent.setAction(MediaPlaybackService.ACTION_STOP);
            context.startService(intent);
        } catch (Exception ignored) {
            // Safe if service is not running
        }
        call.resolve();
    }

    @PluginMethod
    public void getSystemFontScale(PluginCall call) {
        float fontScale = getContext().getResources().getConfiguration().fontScale;
        JSObject result = new JSObject();
        result.put("fontScale", fontScale);
        call.resolve(result);
    }
}
