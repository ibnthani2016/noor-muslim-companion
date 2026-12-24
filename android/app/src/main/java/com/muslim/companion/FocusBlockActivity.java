package com.muslim.companion;

import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

import androidx.activity.OnBackPressedCallback;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;

/**
 * Calm full-screen reminder shield shown when a user opens a blocked distraction
 * app during an active Ibadah Focus Guard session on Android.
 */
public class FocusBlockActivity extends AppCompatActivity {
    public static final String EXTRA_BLOCKED_PKG = "blocked_pkg";
    public static final String EXTRA_LABEL = "label";
    public static final String EXTRA_END_AT_MS = "end_at_ms";

    private final Handler timerHandler = new Handler(Looper.getMainLooper());
    private TextView timerView;
    private long endAtMs = 0L;

    private final Runnable tickTask = new Runnable() {
        @Override
        public void run() {
            if (endAtMs > 0L) {
                long remainingSec = Math.max(0L, (endAtMs - System.currentTimeMillis() + 999L) / 1000L);
                if (remainingSec <= 0L) {
                    finish();
                    return;
                }
                timerView.setText(formatRemaining(remainingSec) + " remaining");
                timerHandler.postDelayed(this, 1000L);
            }
        }
    };

    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        String blockedPkg = getIntent().getStringExtra(EXTRA_BLOCKED_PKG);
        String label = getIntent().getStringExtra(EXTRA_LABEL);
        endAtMs = getIntent().getLongExtra(EXTRA_END_AT_MS, 0L);

        if (label == null || label.trim().isEmpty()) {
            label = "Ibadah Focus";
        }
        String appName = resolveAppLabel(blockedPkg);

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER);
        root.setBackgroundColor(Color.parseColor("#020617"));
        int pad = dp(28);
        root.setPadding(pad, pad, pad, pad);

        TextView badge = new TextView(this);
        badge.setText("IBADAH FOCUS GUARD");
        badge.setTextColor(Color.parseColor("#6EE7B7"));
        badge.setTextSize(12);
        badge.setTypeface(Typeface.DEFAULT_BOLD);
        badge.setPadding(dp(16), dp(8), dp(16), dp(8));
        GradientDrawable badgeBg = new GradientDrawable();
        badgeBg.setColor(Color.parseColor("#064E3B"));
        badgeBg.setCornerRadius(dp(99));
        badgeBg.setStroke(dp(1), Color.parseColor("#10B981"));
        badge.setBackground(badgeBg);
        root.addView(badge, wrapParams(0, dp(20)));

        TextView title = new TextView(this);
        title.setText(appName + " is paused");
        title.setTextColor(Color.WHITE);
        title.setTextSize(26);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        title.setGravity(Gravity.CENTER);
        root.addView(title, wrapParams(0, dp(10)));

        TextView sub = new TextView(this);
        sub.setText(label + " is active. Protect your focus and return to Noor.");
        sub.setTextColor(Color.parseColor("#CBD5E1"));
        sub.setTextSize(14);
        sub.setGravity(Gravity.CENTER);
        root.addView(sub, wrapParams(0, dp(18)));

        timerView = new TextView(this);
        timerView.setTextColor(Color.parseColor("#34D399"));
        timerView.setTextSize(18);
        timerView.setTypeface(Typeface.MONOSPACE, Typeface.BOLD);
        timerView.setGravity(Gravity.CENTER);
        timerView.setText(endAtMs > 0L ? "Checking timer..." : "Scheduled focus active");
        root.addView(timerView, wrapParams(0, dp(24)));

        LinearLayout quoteCard = new LinearLayout(this);
        quoteCard.setOrientation(LinearLayout.VERTICAL);
        quoteCard.setGravity(Gravity.CENTER);
        quoteCard.setPadding(dp(20), dp(18), dp(20), dp(18));
        GradientDrawable cardBg = new GradientDrawable();
        cardBg.setColor(Color.parseColor("#0F172A"));
        cardBg.setCornerRadius(dp(20));
        cardBg.setStroke(dp(1), Color.parseColor("#1E293B"));
        quoteCard.setBackground(cardBg);

        TextView arabic = new TextView(this);
        arabic.setText("أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ");
        arabic.setTextColor(Color.parseColor("#A7F3D0"));
        arabic.setTextSize(20);
        arabic.setGravity(Gravity.CENTER);
        quoteCard.addView(arabic, wrapParams(0, dp(8)));

        TextView eng = new TextView(this);
        eng.setText("\"Unquestionably, by the remembrance of Allah hearts are assured.\" (13:28)");
        eng.setTextColor(Color.parseColor("#94A3B8"));
        eng.setTextSize(12);
        eng.setGravity(Gravity.CENTER);
        quoteCard.addView(eng, wrapParams(0, 0));
        root.addView(quoteCard, matchWrapParams(dp(28)));

        Button returnBtn = new Button(this);
        returnBtn.setText("Return to Noor");
        returnBtn.setAllCaps(false);
        returnBtn.setTextColor(Color.WHITE);
        returnBtn.setTextSize(15);
        returnBtn.setTypeface(Typeface.DEFAULT_BOLD);
        GradientDrawable primaryBg = new GradientDrawable();
        primaryBg.setColor(Color.parseColor("#059669"));
        primaryBg.setCornerRadius(dp(16));
        returnBtn.setBackground(primaryBg);
        returnBtn.setPadding(dp(24), dp(14), dp(24), dp(14));
        returnBtn.setOnClickListener(v -> {
            Intent openNoor = new Intent(this, MainActivity.class);
            openNoor.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            startActivity(openNoor);
            finish();
        });
        root.addView(returnBtn, matchWrapParams(dp(12)));

        Button homeBtn = new Button(this);
        homeBtn.setText("Go to Home Screen");
        homeBtn.setAllCaps(false);
        homeBtn.setTextColor(Color.parseColor("#CBD5E1"));
        homeBtn.setTextSize(13);
        GradientDrawable secondaryBg = new GradientDrawable();
        secondaryBg.setColor(Color.parseColor("#1E293B"));
        secondaryBg.setCornerRadius(dp(16));
        homeBtn.setBackground(secondaryBg);
        homeBtn.setPadding(dp(24), dp(12), dp(24), dp(12));
        homeBtn.setOnClickListener(v -> goHome());
        root.addView(homeBtn, matchWrapParams(0));

        setContentView(root);

        // Sending Back to Home prevents dropping straight back into the paused app.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                goHome();
            }
        });
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        endAtMs = intent.getLongExtra(EXTRA_END_AT_MS, endAtMs);
    }

    @Override
    protected void onResume() {
        super.onResume();
        timerHandler.removeCallbacks(tickTask);
        timerHandler.post(tickTask);
    }

    @Override
    protected void onPause() {
        timerHandler.removeCallbacks(tickTask);
        super.onPause();
    }

    private void goHome() {
        Intent home = new Intent(Intent.ACTION_MAIN);
        home.addCategory(Intent.CATEGORY_HOME);
        home.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        startActivity(home);
        finish();
    }

    private String resolveAppLabel(@Nullable String pkg) {
        if (pkg == null || pkg.isEmpty()) return "This app";
        try {
            PackageManager pm = getPackageManager();
            ApplicationInfo info = pm.getApplicationInfo(pkg, 0);
            CharSequence label = pm.getApplicationLabel(info);
            if (label != null && label.length() > 0) return label.toString();
        } catch (Exception ignored) {}
        return "This app";
    }

    private String formatRemaining(long totalSec) {
        long hrs = totalSec / 3600L;
        long mins = (totalSec % 3600L) / 60L;
        long secs = totalSec % 60L;
        if (hrs > 0L) {
            return String.format("%02d:%02d:%02d", hrs, mins, secs);
        }
        return String.format("%02d:%02d", mins, secs);
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    private LinearLayout.LayoutParams wrapParams(int topMargin, int bottomMargin) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.WRAP_CONTENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        );
        p.topMargin = topMargin;
        p.bottomMargin = bottomMargin;
        return p;
    }

    private LinearLayout.LayoutParams matchWrapParams(int bottomMargin) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        );
        p.bottomMargin = bottomMargin;
        return p;
    }
}
