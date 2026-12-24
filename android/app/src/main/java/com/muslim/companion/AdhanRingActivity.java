package com.muslim.companion;

import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;

/**
 * Full-screen Adhan & Morning Adhkar call/stop screen launched over the lockscreen
 * (or when tapping the active notification) so the user always has an unmistakable
 * one-tap STOP button.
 */
public class AdhanRingActivity extends AppCompatActivity {
    private final Handler pollHandler = new Handler(Looper.getMainLooper());
    private final Runnable checkPlayingTask = new Runnable() {
        @Override
        public void run() {
            if (!AdhanAlarmService.isActivePlaying()) {
                finish();
                return;
            }
            pollHandler.postDelayed(this, 800L);
        }
    };

    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        configureLockscreenWindow();

        renderFromIntent(getIntent());
        pollHandler.postDelayed(checkPlayingTask, 900L);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        renderFromIntent(intent);
    }

    @SuppressWarnings("deprecation")
    private void configureLockscreenWindow() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        } else {
            getWindow().addFlags(
                WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED |
                WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
            );
        }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    private void renderFromIntent(@Nullable Intent intent) {
        String title = intent != null ? intent.getStringExtra(AdhanAlarmService.EXTRA_TITLE) : null;
        String body = intent != null ? intent.getStringExtra(AdhanAlarmService.EXTRA_BODY) : null;
        String mode = intent != null ? intent.getStringExtra(AdhanAlarmService.EXTRA_MODE) : null;
        String voice = intent != null ? intent.getStringExtra(AdhanAlarmService.EXTRA_VOICE) : null;

        if (voice == null || voice.isEmpty()) {
            voice = AdhanAlarmService.getActiveVoice();
        }
        String lowerTitle = title != null ? title.toLowerCase() : "";
        boolean isSuhoorAlarm = AdhanAlarmService.isSuhoorVoice(voice)
            || lowerTitle.contains("suhoor");
        boolean isEveningAdhkar = !isSuhoorAlarm && (
            AdhanAlarmService.isEveningAdhkarVoice(voice)
            || lowerTitle.contains("evening adhkar")
        );
        boolean isMorningAdhkar = !isSuhoorAlarm && !isEveningAdhkar && (
            AdhanAlarmService.isMorningAdhkarVoice(voice)
            || lowerTitle.contains("morning adhkar")
        );
        boolean isAnyAdhkar = isMorningAdhkar || isEveningAdhkar;

        if (title == null || title.trim().isEmpty()) {
            String activeTitle = AdhanAlarmService.getActiveTitle();
            title = (activeTitle != null && !activeTitle.isEmpty())
                ? activeTitle
                : (isSuhoorAlarm
                    ? "Suhoor Wake-Up"
                    : (isEveningAdhkar ? "Evening Adhkar" : (isMorningAdhkar ? "Morning Adhkar" : "Time for Prayer")));
        }
        if (body == null || body.trim().isEmpty()) {
            body = isSuhoorAlarm
                ? "Tap Stop Suhoor Alarm below to silence the pre-Fajr wake-up chime."
                : (isEveningAdhkar
                    ? "Tap Stop Evening Adhkar below to silence the recitation."
                    : (isMorningAdhkar
                        ? "Tap Stop Morning Adhkar below to silence the recitation."
                        : "Tap Stop Adhan below to silence the call to prayer."));
        }
        boolean isInterruptible = AdhanAlarmService.MODE_INTERRUPTIBLE.equals(mode);

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER);
        root.setBackgroundColor(Color.parseColor("#020617"));
        int pad = dp(28);
        root.setPadding(pad, pad, pad, pad);

        TextView badge = new TextView(this);
        badge.setText(
            isSuhoorAlarm
                ? "NOOR SUHOOR ALARM"
                : (isEveningAdhkar
                    ? "NOOR EVENING ADHKAR"
                    : (isMorningAdhkar
                        ? "NOOR MORNING ADHKAR"
                        : (isInterruptible ? "NOOR ADHAN ALERT" : "NOOR PRAYER ALARM")))
        );
        badge.setTextColor(Color.parseColor("#6EE7B7"));
        badge.setTextSize(12);
        badge.setTypeface(Typeface.DEFAULT_BOLD);
        badge.setPadding(dp(16), dp(8), dp(16), dp(8));
        GradientDrawable badgeBg = new GradientDrawable();
        badgeBg.setColor(Color.parseColor("#064E3B"));
        badgeBg.setCornerRadius(dp(99));
        badgeBg.setStroke(dp(1), Color.parseColor("#10B981"));
        badge.setBackground(badgeBg);
        root.addView(badge, wrapParams(0, dp(22)));

        TextView arabic = new TextView(this);
        arabic.setText(
            isSuhoorAlarm
                ? "\u0627\u0644\u0633\u0651\u064F\u062D\u064F\u0648\u0631\u064F \u0628\u064E\u0631\u064E\u0643\u064E\u0629\u064C"
                : (isEveningAdhkar
                    ? "\u0623\u064E\u0630\u0652\u0643\u064E\u0627\u0631\u064F \u0627\u0644\u0645\u064E\u0633\u064E\u0627\u0621\u0650"
                    : (isMorningAdhkar
                        ? "\u0623\u064E\u0630\u0652\u0643\u064E\u0627\u0631\u064F \u0627\u0644\u0635\u0651\u064E\u0628\u064E\u0627\u062D\u0650"
                        : "\u062D\u064E\u064A\u0651\u064E \u0639\u064E\u0644\u064E\u0649 \u0627\u0644\u0635\u0651\u064E\u0644\u064E\u0627\u0629\u0650"))
        );
        arabic.setTextColor(Color.parseColor("#A7F3D0"));
        arabic.setTextSize(28);
        arabic.setTypeface(Typeface.SERIF, Typeface.BOLD);
        arabic.setGravity(Gravity.CENTER);
        root.addView(arabic, wrapParams(0, dp(14)));

        TextView titleView = new TextView(this);
        titleView.setText(title);
        titleView.setTextColor(Color.WHITE);
        titleView.setTextSize(24);
        titleView.setTypeface(Typeface.DEFAULT_BOLD);
        titleView.setGravity(Gravity.CENTER);
        root.addView(titleView, wrapParams(0, dp(10)));

        TextView subView = new TextView(this);
        subView.setText(body);
        subView.setTextColor(Color.parseColor("#CBD5E1"));
        subView.setTextSize(14);
        subView.setGravity(Gravity.CENTER);
        root.addView(subView, wrapParams(0, dp(32)));

        Button stopBtn = new Button(this);
        stopBtn.setText(
            isSuhoorAlarm
                ? "STOP SUHOOR ALARM"
                : (isEveningAdhkar
                    ? "STOP EVENING ADHKAR"
                    : (isMorningAdhkar ? "STOP MORNING ADHKAR" : "STOP ADHAN"))
        );
        stopBtn.setAllCaps(false);
        stopBtn.setTextColor(Color.WHITE);
        stopBtn.setTextSize(18);
        stopBtn.setTypeface(Typeface.DEFAULT_BOLD);
        stopBtn.setPadding(dp(20), dp(18), dp(20), dp(18));
        GradientDrawable stopBg = new GradientDrawable();
        stopBg.setColor(Color.parseColor("#DC2626"));
        stopBg.setCornerRadius(dp(18));
        stopBg.setStroke(dp(1), Color.parseColor("#F87171"));
        stopBtn.setBackground(stopBg);
        stopBtn.setOnClickListener(v -> {
            AdhanAlarmService.requestStop(AdhanRingActivity.this);
            finish();
        });
        LinearLayout.LayoutParams stopParams = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        );
        stopParams.bottomMargin = dp(14);
        root.addView(stopBtn, stopParams);

        Button openBtn = new Button(this);
        openBtn.setText("Stop & Open Noor");
        openBtn.setAllCaps(false);
        openBtn.setTextColor(Color.parseColor("#ECFDF5"));
        openBtn.setTextSize(15);
        openBtn.setTypeface(Typeface.DEFAULT_BOLD);
        openBtn.setPadding(dp(20), dp(14), dp(20), dp(14));
        GradientDrawable openBg = new GradientDrawable();
        openBg.setColor(Color.parseColor("#065F46"));
        openBg.setCornerRadius(dp(16));
        openBg.setStroke(dp(1), Color.parseColor("#10B981"));
        openBtn.setBackground(openBg);
        openBtn.setOnClickListener(v -> {
            AdhanAlarmService.requestStop(AdhanRingActivity.this);
            Intent openIntent = new Intent(AdhanRingActivity.this, MainActivity.class);
            openIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            startActivity(openIntent);
            finish();
        });
        LinearLayout.LayoutParams openParams = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        );
        openParams.bottomMargin = dp(20);
        root.addView(openBtn, openParams);

        TextView tip = new TextView(this);
        tip.setText(
            isSuhoorAlarm
                ? "Tip: Press either Volume button to silence Suhoor Alarm immediately."
                : (isAnyAdhkar
                    ? "Tip: Press either Volume button to silence Adhkar immediately."
                    : "Tip: Press either Volume button to silence Adhan immediately.")
        );
        tip.setTextColor(Color.parseColor("#64748B"));
        tip.setTextSize(12);
        tip.setGravity(Gravity.CENTER);
        root.addView(tip, wrapParams(0, 0));

        setContentView(root);
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_VOLUME_DOWN || keyCode == KeyEvent.KEYCODE_VOLUME_UP) {
            AdhanAlarmService.requestStop(this);
            finish();
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }

    @Override
    protected void onDestroy() {
        pollHandler.removeCallbacks(checkPlayingTask);
        super.onDestroy();
    }

    private LinearLayout.LayoutParams wrapParams(int topMargin, int bottomMargin) {
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.WRAP_CONTENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        );
        lp.topMargin = topMargin;
        lp.bottomMargin = bottomMargin;
        return lp;
    }

    private int dp(int value) {
        float density = getResources().getDisplayMetrics().density;
        return Math.round(value * density);
    }
}
