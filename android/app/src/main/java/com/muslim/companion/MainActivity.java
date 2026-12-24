package com.muslim.companion;

import android.os.Bundle;
import android.webkit.WebSettings;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(NoorMediaPlugin.class);
        registerPlugin(NoorAdhanPlugin.class);
        registerPlugin(NoorFocusGuardPlugin.class);
        super.onCreate(savedInstanceState);
        applyWebViewDisplayPrefs();
    }

    @Override
    public void onResume() {
        super.onResume();
        applyWebViewDisplayPrefs();
    }

    private void applyWebViewDisplayPrefs() {
        if (bridge == null) return;
        WebView webView = bridge.getWebView();
        if (webView == null) return;
        WebSettings settings = webView.getSettings();
        // Allow pinch-to-zoom without floating +/- buttons
        settings.setSupportZoom(true);
        settings.setBuiltInZoomControls(true);
        settings.setDisplayZoomControls(false);
        // Keep Chromium's internal multiplier at 100% so CSS --noor-sys-font-scale
        // (fed from Android's fontScale via NoorMedia.getSystemFontScale) never double-scales
        settings.setTextZoom(100);
    }
}
