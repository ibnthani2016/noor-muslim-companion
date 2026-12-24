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
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Plays the Adhan or spoken Morning Adhkar recitation in either full uninterruptible mode
 * (USAGE_ALARM, exclusive audio focus, full-screen lockscreen Stop UI + heads-up Stop action)
 * or interruptible mode (USAGE_NOTIFICATION, yields to calls or other audio, respects Silent/Vibrate,
 * heads-up Stop action + swipe-to-dismiss).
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
    public static final String VOICE_MORNING_ADHKAR = "morning_adhkar";
    public static final String VOICE_EVENING_ADHKAR = "evening_adhkar";
    public static final String VOICE_SUHOOR_ALARM = "suhoor_alarm";

    private static final String LEGACY_CHANNEL_ALARM_V1 = "noor_adhan_alarm_ctrl_v1";
    private static final String LEGACY_CHANNEL_INTERRUPTIBLE_V1 = "noor_adhan_interruptible_ctrl_v1";
    private static final String CHANNEL_ALARM_ID = "noor_adhan_alarm_ctrl_v2";
    private static final String CHANNEL_INTERRUPTIBLE_ID = "noor_adhan_interruptible_ctrl_v2";
    private static final int FOREGROUND_ID = 90020;
    private static final long MAX_PLAY_MS = 6 * 60 * 1000L; // 6-minute safety cap
    private static final long SUHOOR_MAX_PLAY_MS = 2 * 60 * 1000L; // 2-minute Suhoor wake-up cap

    private static final String[] MORNING_ADHKAR_ARABIC = new String[] {
        "\u0623\u064E\u0630\u0652\u0643\u064E\u0627\u0631\u064F \u0627\u0644\u0635\u0651\u064E\u0628\u064E\u0627\u062D\u0650. \u0628\u0650\u0633\u0652\u0645\u0650 \u0627\u0644\u0644\u0651\u064E\u0647\u0650 \u0627\u0644\u0631\u0651\u064E\u062D\u0652\u0645\u064E\u0670\u0646\u0650 \u0627\u0644\u0631\u0651\u064E\u062D\u0650\u064A\u0645\u0650.",
        "\u0627\u0644\u0644\u0651\u064E\u0647\u064F \u0644\u064E\u0627 \u0625\u0650\u0644\u064E\u0670\u0647\u064E \u0625\u0650\u0644\u0651\u064E\u0627 \u0647\u064F\u0648\u064E \u0627\u0644\u0652\u062D\u064E\u064A\u0651\u064F \u0627\u0644\u0652\u0642\u064E\u064A\u0651\u064F\u0648\u0645\u064F\u060C \u0644\u064E\u0627 \u062A\u064E\u0623\u0652\u062E\u064F\u0630\u064F\u0647\u064F \u0633\u0650\u0646\u064E\u0629\u064C \u0648\u064E\u0644\u064E\u0627 \u0646\u064E\u0648\u0652\u0645\u064C\u060C \u0644\u064E\u0647\u064F \u0645\u064E\u0627 \u0641\u0650\u064A \u0627\u0644\u0633\u0651\u064E\u0645\u064E\u0627\u0648\u064E\u0627\u062A\u0650 \u0648\u064E\u0645\u064E\u0627 \u0641\u0650\u064A \u0627\u0644\u0652\u0623\u064E\u0631\u0652\u0636\u0650\u060C \u0645\u064E\u0646\u0652 \u0630\u064E\u0627 \u0627\u0644\u0651\u064E\u0630\u0650\u064A \u064A\u064E\u0634\u0652\u0641\u064E\u0639\u064F \u0639\u0650\u0646\u0652\u062F\u064E\u0647\u064F \u0625\u0650\u0644\u0651\u064E\u0627 \u0628\u0650\u0625\u0650\u0630\u0652\u0646\u0650\u0647\u0650\u060C \u064A\u064E\u0639\u0652\u0644\u064E\u0645\u064F \u0645\u064E\u0627 \u0628\u064E\u064A\u0652\u0646\u064E \u0623\u064E\u064A\u0652\u062F\u0650\u064A\u0647\u0650\u0645\u0652 \u0648\u064E\u0645\u064E\u0627 \u062E\u064E\u0644\u0652\u0641\u064E\u0647\u064F\u0645\u0652\u060C \u0648\u064E\u0644\u064E\u0627 \u064A\u064F\u062D\u0650\u064A\u0637\u064F\u0648\u0646\u064E \u0628\u0650\u0634\u064E\u064A\u0652\u0621\u064D \u0645\u0650\u0646\u0652 \u0639\u0650\u0644\u0652\u0645\u0650\u0647\u0650 \u0625\u0650\u0644\u0651\u064E\u0627 \u0628\u0650\u0645\u064E\u0627 \u0634\u064E\u0627\u0621\u064E\u060C \u0648\u064E\u0633\u0650\u0639\u064E \u0643\u064F\u0631\u0652\u0633\u0650\u064A\u0651\u064F\u0647\u064F \u0627\u0644\u0633\u0651\u064E\u0645\u064E\u0627\u0648\u064E\u0627\u062A\u0650 \u0648\u064E\u0627\u0644\u0652\u0623\u064E\u0631\u0652\u0636\u064E \u0648\u064E\u0644\u064E\u0627 \u064A\u064E\u0626\u064F\u0648\u062F\u064F\u0647\u064F \u062D\u0650\u0641\u0652\u0638\u064F\u0647\u064F\u0645\u064E\u0627 \u0648\u064E\u0647\u064F\u0648\u064E \u0627\u0644\u0652\u0639\u064E\u0644\u0650\u064A\u0651\u064F \u0627\u0644\u0652\u0639\u064E\u0638\u0650\u064A\u0645\u064F.",
        "\u0623\u064E\u0635\u0652\u0628\u064E\u062D\u0652\u0646\u064E\u0627 \u0648\u064E\u0623\u064E\u0635\u0652\u0628\u064E\u062D\u064E \u0627\u0644\u0652\u0645\u064F\u0644\u0652\u0643\u064F \u0644\u0650\u0644\u0651\u064E\u0647\u0650\u060C \u0648\u064E\u0627\u0644\u0652\u062D\u064E\u0645\u0652\u062F\u064F \u0644\u0650\u0644\u0651\u064E\u0647\u0650\u060C \u0644\u064E\u0627 \u0625\u0650\u0644\u064E\u0647\u064E \u0625\u0650\u0644\u0651\u064E\u0627 \u0627\u0644\u0644\u0651\u064E\u0647\u064F \u0648\u064E\u062D\u0652\u062F\u064E\u0647\u064F \u0644\u064E\u0627 \u0634\u064E\u0631\u0650\u064A\u0643\u064E \u0644\u064E\u0647\u064F\u060C \u0644\u064E\u0647\u064F \u0627\u0644\u0652\u0645\u064F\u0644\u0652\u0643\u064F \u0648\u064E\u0644\u064E\u0647\u064F \u0627\u0644\u0652\u062D\u064E\u0645\u0652\u062F\u064F \u0648\u064E\u0647\u064F\u0648\u064E \u0639\u064E\u0644\u064E\u0649 \u0643\u064F\u0644\u0651\u0650 \u0634\u064E\u064A\u0652\u0621\u064D \u0642\u064E\u062F\u0650\u064A\u0631\u064C.",
        "\u0627\u0644\u0644\u0651\u064E\u0647\u064F\u0645\u0651\u064E \u0623\u064E\u0646\u0652\u062A\u064E \u0631\u064E\u0628\u0651\u0650\u064A \u0644\u064E\u0627 \u0625\u0650\u0644\u064E\u0647\u064E \u0625\u0650\u0644\u0651\u064E\u0627 \u0623\u064E\u0646\u0652\u062A\u064E\u060C \u062E\u064E\u0644\u064E\u0642\u0652\u062A\u064E\u0646\u0650\u064A \u0648\u064E\u0623\u064E\u0646\u064E\u0627 \u0639\u064E\u0628\u0652\u062F\u064F\u0643\u064E\u060C \u0648\u064E\u0623\u064E\u0646\u064E\u0627 \u0639\u064E\u0644\u064E\u0649 \u0639\u064E\u0647\u0652\u062F\u0650\u0643\u064E \u0648\u064E\u0648\u064E\u0639\u0652\u062F\u0650\u0643\u064E \u0645\u064E\u0627 \u0627\u0633\u0652\u062A\u064E\u0637\u064E\u0639\u0652\u062A\u064F\u060C \u0623\u064E\u0639\u064F\u0648\u0630\u064F \u0628\u0650\u0643\u064E \u0645\u0650\u0646\u0652 \u0634\u064E\u0631\u0651\u0650 \u0645\u064E\u0627 \u0635\u064E\u0646\u064E\u0639\u0652\u062A\u064F\u060C \u0623\u064E\u0628\u064F\u0648\u0621\u064F \u0644\u064E\u0643\u064E \u0628\u0650\u0646\u0650\u0639\u0652\u0645\u064E\u062A\u0650\u0643\u064E \u0639\u064E\u0644\u064E\u064A\u0651\u064E\u060C \u0648\u064E\u0623\u064E\u0628\u064F\u0648\u0621\u064F \u0628\u0650\u0630\u064E\u0646\u0652\u0628\u0650\u064A \u0641\u064E\u0627\u063A\u0652\u0641\u0650\u0631\u0652 \u0644\u0650\u064A \u0641\u064E\u0625\u0650\u0646\u0651\u064E\u0647\u064F \u0644\u064E\u0627 \u064A\u064E\u063A\u0652\u0641\u0650\u0631\u064F \u0627\u0644\u0630\u0651\u064F\u0646\u064F\u0648\u0628\u064E \u0625\u0650\u0644\u0651\u064E\u0627 \u0623\u064E\u0646\u0652\u062A\u064E.",
        "\u0628\u0650\u0633\u0652\u0645\u0650 \u0627\u0644\u0644\u0651\u064E\u0647\u0650 \u0627\u0644\u0651\u064E\u0630\u0650\u064A \u0644\u064E\u0627 \u064A\u064E\u0636\u064F\u0631\u0651\u064F \u0645\u064E\u0639\u064E \u0627\u0633\u0652\u0645\u0650\u0647\u0650 \u0634\u064E\u064A\u0652\u0621\u064C \u0641\u0650\u064A \u0627\u0644\u0652\u0623\u064E\u0631\u0652\u0636\u0650 \u0648\u064E\u0644\u064E\u0627 \u0641\u0650\u064A \u0627\u0644\u0633\u0651\u064E\u0645\u064E\u0627\u0621\u0650 \u0648\u064E\u0647\u064F\u0648\u064E \u0627\u0644\u0633\u0651\u064E\u0645\u0650\u064A\u0639\u064F \u0627\u0644\u0652\u0639\u064E\u0644\u0650\u064A\u0645\u064F.",
        "\u0631\u064E\u0636\u0650\u064A\u062A\u064F \u0628\u0650\u0627\u0644\u0644\u0651\u064E\u0647\u0650 \u0631\u064E\u0628\u0651\u064B\u0627\u060C \u0648\u064E\u0628\u0650\u0627\u0644\u0652\u0625\u0650\u0633\u0652\u0644\u064E\u0627\u0645\u0650 \u062F\u0650\u064A\u0646\u064B\u0627\u060C \u0648\u064E\u0628\u0650\u0645\u064F\u062D\u064E\u0645\u0651\u064E\u062F\u064D \u0635\u064E\u0644\u0651\u064E\u0649 \u0627\u0644\u0644\u0651\u064E\u0647\u064F \u0639\u064E\u0644\u064E\u064A\u0652\u0647\u0650 \u0648\u064E\u0633\u064E\u0644\u0651\u064E\u0645\u064E \u0646\u064E\u0628\u0650\u064A\u0651\u064B\u0627.",
        "\u0633\u064F\u0628\u0652\u062D\u064E\u0627\u0646\u064E \u0627\u0644\u0644\u0651\u064E\u0647\u0650 \u0648\u064E\u0628\u0650\u062D\u064E\u0645\u0652\u062F\u0650\u0647\u0650\u060C \u0639\u064E\u062F\u064E\u062F\u064E \u062E\u064E\u0644\u0652\u0642\u0650\u0647\u0650\u060C \u0648\u064E\u0631\u0650\u0636\u064E\u0627 \u0646\u064E\u0641\u0652\u0633\u0650\u0647\u0650\u060C \u0648\u064E\u0632\u0650\u0646\u064E\u0629\u064E \u0639\u064E\u0631\u0652\u0634\u0650\u0647\u0650\u060C \u0648\u064E\u0645\u0650\u062F\u064E\u0627\u062F\u064E \u0643\u064E\u0644\u0650\u0645\u064E\u0627\u062A\u0650\u0647\u0650."
    };

    private static final String[] MORNING_ADHKAR_FALLBACK_EN = new String[] {
        "Time for Morning Adhkar. Bismillahir Rahmanir Raheem.",
        "Ayat al-Kursi. Allahu la ilaha illa Huwa, Al-Hayyul Qayyum. Allah! There is no deity except Him, the Ever-Living, the Sustainer of all existence.",
        "Asbahna wa asbahal mulku lillah, wal hamdu lillah. We have entered the morning and the dominion belongs to Allah, and all praise is for Allah.",
        "Sayyid al-Istighfar. Allahumma Anta Rabbi la ilaha illa Anta, khalaqtani wa ana abduka. O Allah, You are my Lord, none has the right to be worshipped except You.",
        "Bismillahil-ladhi la yadurru ma'as-mihi shay'un fil-ardi wa la fis-sama'i wa Huwas-Sami'ul Aleem. In the Name of Allah, with Whose Name nothing on earth or in heaven can cause harm.",
        "Raditu billahi Rabba, wa bil-Islami dina, wa bi-Muhammadin sallallahu alayhi wa sallama Nabiyya.",
        "Subhanallahi wa bihamdih. Glory be to Allah and all praise is due to Him."
    };

    private static final String[] EVENING_ADHKAR_ARABIC = new String[] {
        "\u0623\u064E\u0630\u0652\u0643\u064E\u0627\u0631\u064F \u0627\u0644\u0645\u064E\u0633\u064E\u0627\u0621\u0650. \u0628\u0650\u0633\u0652\u0645\u0650 \u0627\u0644\u0644\u0651\u064E\u0647\u0650 \u0627\u0644\u0631\u0651\u064E\u062D\u0652\u0645\u064E\u0670\u0646\u0650 \u0627\u0644\u0631\u0651\u064E\u062D\u0650\u064A\u0645\u0650.",
        "\u0623\u064E\u0645\u0652\u0633\u064E\u064A\u0652\u0646\u064E\u0627 \u0648\u064E\u0623\u064E\u0645\u0652\u0633\u064E\u0649 \u0627\u0644\u0652\u0645\u064F\u0644\u0652\u0643\u064F \u0644\u0650\u0644\u0651\u064E\u0647\u0650\u060C \u0648\u064E\u0627\u0644\u0652\u062D\u064E\u0645\u0652\u062F\u064F \u0644\u0650\u0644\u0651\u064E\u0647\u0650\u060C \u0644\u064E\u0627 \u0625\u0650\u0644\u064E\u0647\u064E \u0625\u0650\u0644\u0651\u064E\u0627 \u0627\u0644\u0644\u0651\u064E\u0647\u064F \u0648\u064E\u062D\u0652\u062F\u064E\u0647\u064F \u0644\u064E\u0627 \u0634\u064E\u0631\u0650\u064A\u0643\u064E \u0644\u064E\u0647\u064F\u060C \u0644\u064E\u0647\u064F \u0627\u0644\u0652\u0645\u064F\u0644\u0652\u0643\u064F \u0648\u064E\u0644\u064E\u0647\u064F \u0627\u0644\u0652\u062D\u064E\u0645\u0652\u062F\u064F \u0648\u064E\u0647\u064F\u0648\u064E \u0639\u064E\u0644\u064E\u0649 \u0643\u064F\u0644\u0651\u0650 \u0634\u064E\u064A\u0652\u0621\u064D \u0642\u064E\u062F\u0650\u064A\u0631\u064C.",
        "\u0627\u0644\u0644\u0651\u064E\u0647\u064F \u0644\u064E\u0627 \u0625\u0650\u0644\u064E\u0670\u0647\u064E \u0625\u0650\u0644\u0651\u064E\u0627 \u0647\u064F\u0648\u064E \u0627\u0644\u0652\u062D\u064E\u064A\u0651\u064F \u0627\u0644\u0652\u0642\u064E\u064A\u0651\u064F\u0648\u0645\u064F\u060C \u0644\u064E\u0627 \u062A\u064E\u0623\u0652\u062E\u064F\u0630\u064F\u0647\u064F \u0633\u0650\u0646\u064E\u0629\u064C \u0648\u064E\u0644\u064E\u0627 \u0646\u064E\u0648\u0652\u0645\u064C\u060C \u0644\u064E\u0647\u064F \u0645\u064E\u0627 \u0641\u0650\u064A \u0627\u0644\u0633\u0651\u064E\u0645\u064E\u0627\u0648\u064E\u0627\u062A\u0650 \u0648\u064E\u0645\u064E\u0627 \u0641\u0650\u064A \u0627\u0644\u0652\u0623\u064E\u0631\u0652\u0636\u0650.",
        "\u0623\u064E\u0639\u064F\u0648\u0630\u064F \u0628\u0650\u0643\u064E\u0644\u0650\u0645\u064E\u0627\u062A\u0650 \u0627\u0644\u0644\u0651\u064E\u0647\u0650 \u0627\u0644\u062A\u0651\u064E\u0627\u0645\u0651\u064E\u0627\u062A\u0650 \u0645\u0650\u0646\u0652 \u0634\u064E\u0631\u0651\u0650 \u0645\u064E\u0627 \u062E\u064E\u0644\u064E\u0642\u064E.",
        "\u0627\u0644\u0644\u0651\u064E\u0647\u064F\u0645\u0651\u064E \u0623\u064E\u0646\u0652\u062A\u064E \u0631\u064E\u0628\u0651\u0650\u064A \u0644\u064E\u0627 \u0625\u0650\u0644\u064E\u0647\u064E \u0625\u0650\u0644\u0651\u064E\u0627 \u0623\u064E\u0646\u0652\u062A\u064E\u060C \u062E\u064E\u0644\u064E\u0642\u0652\u062A\u064E\u0646\u0650\u064A \u0648\u064E\u0623\u064E\u0646\u064E\u0627 \u0639\u064E\u0628\u0652\u062F\u064F\u0643\u064E\u060C \u0648\u064E\u0623\u064E\u0646\u064E\u0627 \u0639\u064E\u0644\u064E\u0649 \u0639\u064E\u0647\u0652\u062F\u0650\u0643\u064E \u0648\u064E\u0648\u064E\u0639\u0652\u062F\u0650\u0643\u064E \u0645\u064E\u0627 \u0627\u0633\u0652\u062A\u064E\u0637\u064E\u0639\u0652\u062A\u064F.",
        "\u0628\u0650\u0633\u0652\u0645\u0650 \u0627\u0644\u0644\u0651\u064E\u0647\u0650 \u0627\u0644\u0651\u064E\u0630\u0650\u064A \u0644\u064E\u0627 \u064A\u064E\u0636\u064F\u0631\u0651\u064F \u0645\u064E\u0639\u064E \u0627\u0633\u0652\u0645\u0650\u0647\u0650 \u0634\u064E\u064A\u0652\u0621\u064C \u0641\u0650\u064A \u0627\u0644\u0652\u0623\u064E\u0631\u0652\u0636\u0650 \u0648\u064E\u0644\u064E\u0627 \u0641\u0650\u064A \u0627\u0644\u0633\u0651\u064E\u0645\u064E\u0627\u0621\u0650 \u0648\u064E\u0647\u064F\u0648\u064E \u0627\u0644\u0633\u0651\u064E\u0645\u0650\u064A\u0639\u064F \u0627\u0644\u0652\u0639\u064E\u0644\u0650\u064A\u0645\u064F.",
        "\u0633\u064F\u0628\u0652\u062D\u064E\u0627\u0646\u064E \u0627\u0644\u0644\u0651\u064E\u0647\u0650 \u0648\u064E\u0628\u0650\u062D\u064E\u0645\u0652\u062F\u0650\u0647\u0650."
    };

    private static final String[] EVENING_ADHKAR_FALLBACK_EN = new String[] {
        "Time for Evening Adhkar. Bismillahir Rahmanir Raheem.",
        "Amsayna wa amsal mulku lillah, wal hamdu lillah. We have entered the evening and the dominion belongs to Allah, and all praise is for Allah.",
        "Ayat al-Kursi. Allahu la ilaha illa Huwa, Al-Hayyul Qayyum. Allah! There is no deity except Him, the Ever-Living, the Sustainer of all existence.",
        "A'udhu bikalimatil-lahit-tammati min sharri ma khalaq. I seek refuge in the perfect words of Allah from the evil of what He has created.",
        "Sayyid al-Istighfar. Allahumma Anta Rabbi la ilaha illa Anta, khalaqtani wa ana abduka.",
        "Bismillahil-ladhi la yadurru ma'as-mihi shay'un fil-ardi wa la fis-sama'i wa Huwas-Sami'ul Aleem.",
        "Subhanallahi wa bihamdih. Glory be to Allah and all praise is due to Him."
    };

    private static volatile AdhanAlarmService sActiveInstance = null;
    private static volatile boolean sIsPlaying = false;
    private static volatile String sActiveTitle = "";
    private static volatile String sActiveMode = MODE_UNINTERRUPTIBLE;
    private static volatile String sActiveVoice = "";

    private MediaPlayer mediaPlayer;
    private TextToSpeech alarmTts;
    private AudioManager audioManager;
    private AudioFocusRequest focusRequest;
    private PowerManager.WakeLock wakeLock;
    private boolean isInterruptibleMode = false;
    private final Handler safetyHandler = new Handler(Looper.getMainLooper());
    private final Runnable safetyStop = () -> stopAndRelease(true);

    public static boolean isActivePlaying() {
        return sIsPlaying;
    }

    public static String getActiveTitle() {
        return sActiveTitle != null ? sActiveTitle : "";
    }

    public static String getActiveMode() {
        return sActiveMode != null ? sActiveMode : MODE_UNINTERRUPTIBLE;
    }

    public static String getActiveVoice() {
        return sActiveVoice != null ? sActiveVoice : "";
    }

    /**
     * Immediately stops any active Adhan or Morning Adhkar playback on the main thread
     * without waiting for background service intent delivery.
     */
    public static void requestStop(Context context) {
        AdhanAlarmService live = sActiveInstance;
        if (live != null) {
            if (Looper.myLooper() == Looper.getMainLooper()) {
                live.stopAndRelease(true);
            } else {
                new Handler(Looper.getMainLooper()).post(() -> live.stopAndRelease(true));
            }
            return;
        }
        if (context != null) {
            try {
                NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
                if (nm != null) nm.cancel(FOREGROUND_ID);
                Intent svc = new Intent(context, AdhanAlarmService.class);
                context.stopService(svc);
            } catch (Exception ignored) {}
        }
    }

    private final AudioManager.OnAudioFocusChangeListener focusListener = focusChange -> {
        if (isInterruptibleMode) {
            if (
                focusChange == AudioManager.AUDIOFOCUS_LOSS ||
                focusChange == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT ||
                focusChange == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK
            ) {
                stopAndRelease(false);
            }
            return;
        }
        if (focusChange == AudioManager.AUDIOFOCUS_LOSS) {
            stopAndRelease(false);
        }
    };

    public static String normalizeMode(@Nullable String raw) {
        return MODE_INTERRUPTIBLE.equals(raw) ? MODE_INTERRUPTIBLE : MODE_UNINTERRUPTIBLE;
    }

    public static boolean isMorningAdhkarVoice(@Nullable String voice) {
        return voice != null && voice.startsWith(VOICE_MORNING_ADHKAR);
    }

    public static boolean isEveningAdhkarVoice(@Nullable String voice) {
        return voice != null && voice.startsWith(VOICE_EVENING_ADHKAR);
    }

    public static boolean isAnyAdhkarVoice(@Nullable String voice) {
        return isMorningAdhkarVoice(voice) || isEveningAdhkarVoice(voice);
    }

    public static boolean isSuhoorVoice(@Nullable String voice) {
        return voice != null && voice.startsWith(VOICE_SUHOOR_ALARM);
    }

    public static String extractAdhkarVoicePreset(@Nullable String voice) {
        if (voice == null) return "clear";
        int colon = voice.indexOf(':');
        if (colon < 0 || colon >= voice.length() - 1) return "clear";
        return voice.substring(colon + 1).trim().toLowerCase(Locale.US);
    }

    /**
     * Applies alternate voice selection (picking distinct installed device TTS voices when
     * multiple voices exist for the target language) plus natural pitch and speech-rate tuning.
     */
    public static void applyAdhkarVoicePreset(TextToSpeech tts, Locale targetLocale, @Nullable String presetRaw) {
        if (tts == null || targetLocale == null) return;
        String preset = presetRaw != null ? presetRaw.trim().toLowerCase(Locale.US) : "clear";
        float rate = 0.90f;
        float pitch = 1.00f;
        int slot = 0;

        if ("deep".equals(preset)) {
            rate = 0.84f;
            pitch = 0.82f;
            slot = 1;
        } else if ("gentle".equals(preset)) {
            rate = 0.93f;
            pitch = 1.12f;
            slot = 2;
        } else if ("reflective".equals(preset)) {
            rate = 0.75f;
            pitch = 0.92f;
            slot = 1;
        }

        try {
            tts.setLanguage(targetLocale);
            Set<Voice> allVoices = tts.getVoices();
            if (allVoices != null && !allVoices.isEmpty()) {
                String langPrefix = targetLocale.getLanguage().toLowerCase(Locale.US);
                List<Voice> localMatches = new ArrayList<>();
                List<Voice> anyMatches = new ArrayList<>();
                for (Voice v : allVoices) {
                    if (v == null || v.getLocale() == null) continue;
                    String vLang = v.getLocale().getLanguage();
                    if (vLang != null && vLang.toLowerCase(Locale.US).startsWith(langPrefix)) {
                        anyMatches.add(v);
                        if (!v.isNetworkConnectionRequired()) {
                            localMatches.add(v);
                        }
                    }
                }
                List<Voice> pool = !localMatches.isEmpty() ? localMatches : anyMatches;
                if (pool.size() > 1) {
                    Collections.sort(pool, Comparator.comparing(Voice::getName));
                    Voice chosen = pool.get(slot % pool.size());
                    tts.setVoice(chosen);
                }
            }
        } catch (Exception ignored) {}

        try {
            tts.setSpeechRate(rate);
            tts.setPitch(pitch);
        } catch (Exception ignored) {}
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null || ACTION_STOP.equals(intent.getAction())) {
            stopAndRelease(true);
            return START_NOT_STICKY;
        }

        sActiveInstance = this;

        String title = intent.getStringExtra(EXTRA_TITLE);
        String body = intent.getStringExtra(EXTRA_BODY);
        String voice = intent.getStringExtra(EXTRA_VOICE);
        String mode = normalizeMode(intent.getStringExtra(EXTRA_MODE));
        isInterruptibleMode = MODE_INTERRUPTIBLE.equals(mode);
        boolean isMorningAdhkar = isMorningAdhkarVoice(voice);
        boolean isEveningAdhkar = isEveningAdhkarVoice(voice);
        boolean isAdhkarSpeech = isMorningAdhkar || isEveningAdhkar;
        boolean isSuhoor = isSuhoorVoice(voice);

        if (title == null || title.trim().isEmpty()) {
            title = isSuhoor
                ? "Suhoor Wake-Up \u2022 \u0648\u0642\u062a \u0627\u0644\u0633\u062d\u0648\u0631"
                : (isEveningAdhkar
                    ? "Evening Adhkar \u2022 \u0623\u0630\u0643\u0627\u0631 \u0627\u0644\u0645\u0633\u0627\u0621"
                    : (isMorningAdhkar
                        ? "Morning Adhkar \u2022 \u0623\u0630\u0643\u0627\u0631 \u0627\u0644\u0635\u0628\u0627\u062d"
                        : "Time for Prayer"));
        }
        if (body == null || body.trim().isEmpty()) {
            body = isSuhoor
                ? "Pre-Fajr Suhoor wake-up alarm. Tap Stop Suhoor to silence."
                : (isAdhkarSpeech
                    ? (isEveningAdhkar
                        ? "Reading Evening Adhkar aloud. Tap Stop Adhkar to silence."
                        : "Reading Morning Adhkar aloud. Tap Stop Adhkar to silence.")
                    : (isInterruptibleMode
                        ? "Swipe away or tap Stop Adhan to silence."
                        : "Tap Stop Adhan to silence."));
        }

        sActiveTitle = title;
        sActiveMode = mode;
        sActiveVoice = voice != null ? voice : "";

        ensureChannels();
        startForegroundCompat(buildNotification(title, body, mode, sActiveVoice, isInterruptibleMode));

        if (isInterruptibleMode) {
            AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            if (am != null && am.getRingerMode() != AudioManager.RINGER_MODE_NORMAL) {
                stopAndRelease(false);
                return START_NOT_STICKY;
            }
        }

        acquireWakeLock();
        startPlayback(voice, isInterruptibleMode);

        safetyHandler.removeCallbacks(safetyStop);
        safetyHandler.postDelayed(safetyStop, isSuhoor ? SUHOOR_MAX_PLAY_MS : MAX_PLAY_MS);
        return START_NOT_STICKY;
    }

    private void ensureChannels() {
        NotificationManager manager = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager == null) return;

        // Clean up v1 channels that were previously demoted into silent shade
        try {
            manager.deleteNotificationChannel(LEGACY_CHANNEL_ALARM_V1);
            manager.deleteNotificationChannel(LEGACY_CHANNEL_INTERRUPTIBLE_V1);
        } catch (Exception ignored) {}

        // Sound is null on the channel because MediaPlayer/TextToSpeech renders the audio,
        // while keeping IMPORTANCE_HIGH (never silent-flagged) so heads-up banners
        // and the STOP button appear prominently at the top of the screen.
        if (manager.getNotificationChannel(CHANNEL_ALARM_ID) == null) {
            NotificationChannel alarmChannel = new NotificationChannel(
                CHANNEL_ALARM_ID,
                "Active Adhan & Adhkar Alarm",
                NotificationManager.IMPORTANCE_HIGH
            );
            alarmChannel.setDescription("High-priority prayer and Morning Adhkar alarm with full-screen & heads-up Stop button.");
            alarmChannel.setSound(null, null);
            alarmChannel.enableVibration(true);
            alarmChannel.enableLights(true);
            alarmChannel.setLightColor(0xFF10B981);
            alarmChannel.setBypassDnd(true);
            alarmChannel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            manager.createNotificationChannel(alarmChannel);
        }

        if (manager.getNotificationChannel(CHANNEL_INTERRUPTIBLE_ID) == null) {
            NotificationChannel softChannel = new NotificationChannel(
                CHANNEL_INTERRUPTIBLE_ID,
                "Interruptible Adhan & Adhkar Alert",
                NotificationManager.IMPORTANCE_HIGH
            );
            softChannel.setDescription("Heads-up & swipe-dismissible alert while Interruptible Adhan or Morning Adhkar is playing.");
            softChannel.setSound(null, null);
            softChannel.enableVibration(true);
            softChannel.enableLights(true);
            softChannel.setLightColor(0xFF10B981);
            softChannel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            manager.createNotificationChannel(softChannel);
        }
    }

    private Notification buildNotification(
        String title,
        String body,
        String mode,
        String voice,
        boolean interruptible
    ) {
        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        boolean isAdhkarVoice = isAnyAdhkarVoice(voice);
        boolean isSuhoor = isSuhoorVoice(voice);
        String stopLabel = isSuhoor ? "STOP SUHOOR" : (isAdhkarVoice ? "STOP ADHKAR" : "STOP ADHAN");

        Intent ringIntent = new Intent(this, AdhanRingActivity.class);
        ringIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        ringIntent.putExtra(EXTRA_TITLE, title);
        ringIntent.putExtra(EXTRA_BODY, body);
        ringIntent.putExtra(EXTRA_MODE, mode);
        ringIntent.putExtra(EXTRA_VOICE, voice);
        PendingIntent ringPendingIntent = PendingIntent.getActivity(this, 101, ringIntent, piFlags);

        Intent stopBroadcast = new Intent(this, AdhanAlarmReceiver.class);
        stopBroadcast.setAction(AdhanAlarmReceiver.ACTION_STOP_ADHAN);
        PendingIntent stopPendingIntent = PendingIntent.getBroadcast(this, 102, stopBroadcast, piFlags);

        NotificationCompat.Action stopAction = new NotificationCompat.Action.Builder(
            android.R.drawable.ic_media_pause,
            stopLabel,
            stopPendingIntent
        ).setShowsUserInterface(false).build();

        NotificationCompat.Builder builder = new NotificationCompat.Builder(
                this,
                interruptible ? CHANNEL_INTERRUPTIBLE_ID : CHANNEL_ALARM_ID
            )
            .setSmallIcon(R.drawable.ic_stat_name)
            .setColor(0xFF10B981)
            .setContentTitle(title)
            .setContentText("Tap " + stopLabel + " below (or tap card) to silence")
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body + "\nTap " + stopLabel + " to silence."))
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(!interruptible)
            .setAutoCancel(false)
            .setContentIntent(ringPendingIntent)
            .setDeleteIntent(stopPendingIntent)
            .addAction(stopAction);

        if (!interruptible) {
            builder.setFullScreenIntent(ringPendingIntent, true);
        }

        return builder.build();
    }

    private int resolveRawResource(String voice) {
        if (isSuhoorVoice(voice)) return R.raw.athan;
        if ("fajr".equals(voice)) return R.raw.athan_fajr;
        if ("madinah".equals(voice)) return R.raw.athan_madinah;
        if ("aqsa".equals(voice) || "classic".equals(voice)) return R.raw.athan_classic;
        if ("chime".equals(voice)) return R.raw.athan;
        return R.raw.athan_makkah;
    }

    private void startPlayback(String voice, boolean interruptible) {
        releasePlayer();
        audioManager = (AudioManager) getSystemService(Context.AUDIO_SERVICE);

        boolean isEveningSpeech = isEveningAdhkarVoice(voice);
        boolean isSpeech = isMorningAdhkarVoice(voice) || isEveningSpeech;
        String adhkarPreset = extractAdhkarVoicePreset(voice);
        AudioAttributes attrs = new AudioAttributes.Builder()
            .setUsage(interruptible ? AudioAttributes.USAGE_NOTIFICATION : AudioAttributes.USAGE_ALARM)
            .setContentType(
                isSpeech
                    ? AudioAttributes.CONTENT_TYPE_SPEECH
                    : (interruptible ? AudioAttributes.CONTENT_TYPE_SONIFICATION : AudioAttributes.CONTENT_TYPE_MUSIC)
            )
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
                    stopAndRelease(false);
                    return;
                }
            } catch (Exception ignored) {}
        }

        if (isSpeech) {
            startAdhkarTts(attrs, isEveningSpeech, adhkarPreset);
            return;
        }

        startRawMediaPlayback(resolveRawResource(voice), attrs, isSuhoorVoice(voice));
    }

    private void startAdhkarTts(AudioAttributes attrs, boolean isEvening, String adhkarPreset) {
        // Mark playing immediately so AdhanRingActivity & in-app Stop banner stay active while TTS binds
        sIsPlaying = true;
        final AdhanAlarmService owner = this;
        try {
            alarmTts = new TextToSpeech(getApplicationContext(), status -> {
                if (!sIsPlaying || sActiveInstance != owner || alarmTts == null) {
                    return;
                }
                if (status != TextToSpeech.SUCCESS) {
                    startRawMediaPlayback(R.raw.athan, attrs);
                    return;
                }
                try {
                    alarmTts.setAudioAttributes(attrs);
                    int arSupport = alarmTts.isLanguageAvailable(new Locale("ar"));
                    boolean useArabic = arSupport >= TextToSpeech.LANG_AVAILABLE;
                    Locale targetLocale = useArabic ? new Locale("ar") : Locale.US;
                    applyAdhkarVoicePreset(alarmTts, targetLocale, adhkarPreset);

                    alarmTts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                        @Override
                        public void onStart(String utteranceId) {}

                        @Override
                        public void onDone(String utteranceId) {
                            if ("adhkar_alarm_last".equals(utteranceId)) {
                                new Handler(Looper.getMainLooper()).post(() -> stopAndRelease(true));
                            }
                        }

                        @Override
                        @SuppressWarnings("deprecation")
                        public void onError(String utteranceId) {
                            if ("adhkar_alarm_last".equals(utteranceId)) {
                                new Handler(Looper.getMainLooper()).post(() -> stopAndRelease(true));
                            }
                        }
                    });

                    String[] passages = isEvening
                        ? (useArabic ? EVENING_ADHKAR_ARABIC : EVENING_ADHKAR_FALLBACK_EN)
                        : (useArabic ? MORNING_ADHKAR_ARABIC : MORNING_ADHKAR_FALLBACK_EN);
                    for (int i = 0; i < passages.length; i++) {
                        int queueMode = (i == 0) ? TextToSpeech.QUEUE_FLUSH : TextToSpeech.QUEUE_ADD;
                        String uttId = (i == passages.length - 1)
                            ? "adhkar_alarm_last"
                            : ("adhkar_alarm_" + i);
                        alarmTts.speak(passages[i], queueMode, null, uttId);
                    }
                } catch (Exception e) {
                    startRawMediaPlayback(R.raw.athan, attrs);
                }
            });
        } catch (Exception e) {
            startRawMediaPlayback(R.raw.athan, attrs);
        }
    }

    private void startRawMediaPlayback(int resId, AudioAttributes attrs) {
        startRawMediaPlayback(resId, attrs, false);
    }

    private void startRawMediaPlayback(int resId, AudioAttributes attrs, boolean loopUntilStopped) {
        try {
            mediaPlayer = MediaPlayer.create(this, resId, attrs, AudioManager.AUDIO_SESSION_ID_GENERATE);
            if (mediaPlayer == null) {
                stopAndRelease(false);
                return;
            }
            mediaPlayer.setVolume(1.0f, 1.0f);
            mediaPlayer.setLooping(loopUntilStopped);
            mediaPlayer.setWakeMode(getApplicationContext(), PowerManager.PARTIAL_WAKE_LOCK);
            mediaPlayer.setOnCompletionListener(mp -> {
                if (!loopUntilStopped) {
                    stopAndRelease(true);
                }
            });
            mediaPlayer.setOnErrorListener((mp, what, extra) -> {
                stopAndRelease(false);
                return true;
            });
            mediaPlayer.start();
            sIsPlaying = true;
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
        sIsPlaying = false;
        if (alarmTts != null) {
            try {
                alarmTts.stop();
            } catch (Exception ignored) {}
            try {
                alarmTts.shutdown();
            } catch (Exception ignored) {}
            alarmTts = null;
        }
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
        sIsPlaying = false;
        sActiveTitle = "";
        sActiveVoice = "";
        if (sActiveInstance == this) {
            sActiveInstance = null;
        }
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
        if (removeNotification) {
            try {
                NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
                if (nm != null) nm.cancel(FOREGROUND_ID);
            } catch (Exception ignored) {}
        }
        stopSelf();
    }

    @Override
    public void onDestroy() {
        sIsPlaying = false;
        sActiveTitle = "";
        sActiveVoice = "";
        if (sActiveInstance == this) {
            sActiveInstance = null;
        }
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
