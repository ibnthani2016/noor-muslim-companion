package com.muslim.companion;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.provider.Settings;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.ArrayList;
import java.util.List;

@CapacitorPlugin(name = "NoorFocusGuard")
public class NoorFocusGuardPlugin extends Plugin {

    @PluginMethod
    public void getStatus(PluginCall call) {
        Context context = getContext();
        JSObject res = new JSObject();
        res.put("supported", true);
        res.put("hasUsageAccess", FocusGuardService.hasUsageAccess(context));
        res.put("hasOverlayPermission", FocusGuardService.hasOverlayPermission(context));
        res.put("isRunning", FocusGuardService.isRunning());
        res.put("endAtMs", FocusGuardService.getSavedEndAtMs(context));
        res.put("packageCount", FocusGuardService.getSavedPackageCount(context));
        call.resolve(res);
    }

    @PluginMethod
    public void openUsageAccessSettings(PluginCall call) {
        Context context = getContext();
        try {
            Intent intent = new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(intent);
        } catch (Exception e) {
            openAppDetailsFallback(context);
        }
        call.resolve();
    }

    @PluginMethod
    public void openOverlaySettings(PluginCall call) {
        Context context = getContext();
        try {
            Intent intent = new Intent(
                Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                Uri.parse("package:" + context.getPackageName())
            );
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(intent);
        } catch (Exception e) {
            openAppDetailsFallback(context);
        }
        call.resolve();
    }

    @PluginMethod
    public void startGuard(PluginCall call) {
        Context context = getContext();
        if (!FocusGuardService.hasUsageAccess(context) || !FocusGuardService.hasOverlayPermission(context)) {
            JSObject denied = new JSObject();
            denied.put("started", false);
            denied.put("reason", "permissions_missing");
            call.resolve(denied);
            return;
        }

        JSArray rawPkgs = call.getArray("packages", new JSArray());
        List<String> list = new ArrayList<>();
        try {
            List<String> items = rawPkgs.toList();
            for (Object obj : items) {
                if (obj instanceof String) {
                    String s = ((String) obj).trim();
                    if (!s.isEmpty()) list.add(s);
                }
            }
        } catch (Exception ignored) {}

        if (list.isEmpty()) {
            JSObject empty = new JSObject();
            empty.put("started", false);
            empty.put("reason", "no_packages");
            call.resolve(empty);
            return;
        }

        long endAtMs = 0L;
        Double rawEnd = call.getDouble("endAtMs");
        if (rawEnd != null && rawEnd > 0) {
            endAtMs = rawEnd.longValue();
        }
        String label = call.getString("label", "Ibadah Focus");

        Intent svc = new Intent(context, FocusGuardService.class);
        svc.setAction(FocusGuardService.ACTION_START);
        svc.putExtra(FocusGuardService.EXTRA_PACKAGES, list.toArray(new String[0]));
        svc.putExtra(FocusGuardService.EXTRA_END_AT_MS, endAtMs);
        svc.putExtra(FocusGuardService.EXTRA_LABEL, label);

        try {
            ContextCompat.startForegroundService(context, svc);
            JSObject ok = new JSObject();
            ok.put("started", true);
            ok.put("packageCount", list.size());
            call.resolve(ok);
        } catch (Exception e) {
            call.reject("Could not start Ibadah Focus Guard", e);
        }
    }

    @PluginMethod
    public void stopGuard(PluginCall call) {
        Context context = getContext();
        try {
            Intent svc = new Intent(context, FocusGuardService.class);
            svc.setAction(FocusGuardService.ACTION_STOP);
            context.startService(svc);
        } catch (Exception ignored) {}
        call.resolve();
    }

    private void openAppDetailsFallback(Context context) {
        try {
            Intent details = new Intent(
                Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                Uri.parse("package:" + context.getPackageName())
            );
            details.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(details);
        } catch (Exception ignored) {}
    }
}
