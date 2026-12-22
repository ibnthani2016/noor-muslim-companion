package com.muslim.companion;

import android.content.Context;
import android.content.Intent;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "NoorMedia")
public class NoorMediaPlugin extends Plugin {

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
