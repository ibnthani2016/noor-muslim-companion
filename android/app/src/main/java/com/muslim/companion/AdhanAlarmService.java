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
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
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

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;

import java.io.File;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * Plays the Adhan or Morning/Evening Adhkar recitation (human Sheikh MP3 or distinct neural/local
 * TTS voice) in either full uninterruptible mode (USAGE_ALARM, exclusive audio focus, full-screen
 * lockscreen Stop UI + heads-up Stop action) or interruptible mode (USAGE_NOTIFICATION, yields to
 * calls or other audio, respects Silent/Vibrate, heads-up Stop action + swipe-to-dismiss).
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
    private static final long MAX_PLAY_MS = 6 * 60 * 1000L; // 6-minute safety cap for Adhan
    private static final long ADHKAR_MAX_PLAY_MS = 22 * 60 * 1000L; // 22-minute safety cap for full Sheikh Adhkar
    private static final long SUHOOR_MAX_PLAY_MS = 2 * 60 * 1000L; // 2-minute Suhoor wake-up cap
    private static final long SHEIKH_STREAM_CONNECT_TIMEOUT_MS = 8000L;

    private static final String ARCHIVE_ADKAR_BASE = "https://archive.org/download/adkar-Morning-Evening";
    private static final String HISN_DOORS_BASE = "https://www.hisnmuslim.com/audio/ar";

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

    public static final class VoiceSelectionResult {
        public final boolean useArabicText;
        public final boolean bilingualAddEnglish;
        public final float rate;
        public final float pitch;

        public VoiceSelectionResult(boolean useArabicText, boolean bilingualAddEnglish, float rate, float pitch) {
            this.useArabicText = useArabicText;
            this.bilingualAddEnglish = bilingualAddEnglish;
            this.rate = rate;
            this.pitch = pitch;
        }
    }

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
    private Runnable pendingStreamFallback = null;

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
     * Immediately stops any active Adhan or Adhkar playback on the main thread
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
        if (voice == null) return "hisn_studio";
        int colon = voice.indexOf(':');
        if (colon < 0 || colon >= voice.length() - 1) return "hisn_studio";
        String raw = voice.substring(colon + 1).trim();
        if (raw.toLowerCase(Locale.US).startsWith("device:")) {
            return "device:" + raw.substring(7).trim();
        }
        return raw.toLowerCase(Locale.US);
    }

    public static boolean isNetworkAvailable(@Nullable Context context) {
        if (context == null) return false;
        try {
            ConnectivityManager cm = (ConnectivityManager) context.getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm == null) return false;
            Network active = cm.getActiveNetwork();
            if (active == null) return false;
            NetworkCapabilities caps = cm.getNetworkCapabilities(active);
            return caps != null && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
        } catch (Exception e) {
            return false;
        }
    }

    @Nullable
    public static String resolveSheikhAlarmUrl(@Nullable String presetRaw, boolean isEvening) {
        if (presetRaw == null) return null;
        String preset = presetRaw.trim().toLowerCase(Locale.US);
        switch (preset) {
            case "hisn_studio":
                return HISN_DOORS_BASE + "/ar_7esn_AlMoslem_by_Doors_028.mp3";
            case "sheikh_alafasy":
                return ARCHIVE_ADKAR_BASE + (isEvening ? "/athkar_04.mp3" : "/athkar_03.mp3");
            case "sheikh_fares":
                return ARCHIVE_ADKAR_BASE + (isEvening ? "/athkar_06.mp3" : "/athkar_05.mp3");
            case "sheikh_utaybi":
                return ARCHIVE_ADKAR_BASE + (isEvening ? "/athkar_22.mp3" : "/athkar_21.mp3");
            case "sheikh_qatami":
                return ARCHIVE_ADKAR_BASE + (isEvening ? "/athkar_02.mp3" : "/athkar_20.mp3");
            case "sheikh_muaiqly":
                return ARCHIVE_ADKAR_BASE + (isEvening ? "/athkar_12.mp3" : "/athkar_25.mp3");
            case "sheikh_jibreel":
                return ARCHIVE_ADKAR_BASE + (isEvening ? "/athkar_08.mp3" : "/athkar_07.mp3");
            case "sheikh_rifai":
                return ARCHIVE_ADKAR_BASE + "/athkar_30.mp3";
            default:
                return null;
        }
    }

    public static File getSheikhCacheFile(Context context, String presetRaw, boolean isEvening) {
        String safe = (presetRaw == null ? "hisn_studio" : presetRaw.trim().toLowerCase(Locale.US))
            .replaceAll("[^a-z0-9_]", "");
        if (safe.isEmpty()) safe = "hisn_studio";
        File dir = new File(context.getFilesDir(), "adhkar_sheikhs");
        if (!dir.exists()) {
            //noinspection ResultOfMethodCallIgnored
            dir.mkdirs();
        }
        return new File(dir, safe + "_" + (isEvening ? "evening" : "morning") + ".mp3");
    }

    private static String extractSpeakerStem(String voiceName) {
        if (voiceName == null) return "";
        String lower = voiceName.toLowerCase(Locale.US);
        if (lower.endsWith("-local")) {
            return lower.substring(0, lower.length() - 6);
        }
        if (lower.endsWith("-network")) {
            return lower.substring(0, lower.length() - 8);
        }
        return lower;
    }

    /**
     * Infers speaker gender from known Google Speech Services, Samsung, and OS TTS voice naming
     * conventions (e.g., Google Arabic -arc/-ard = Male, -are/-arz = Female; Google English
     * -iom/-tpd/-gbd/-gbb/-aub = Male, -sfg/-gba/-gbc/-aua/-tfn = Female).
     */
    public static String inferVoiceGender(@Nullable String voiceName) {
        if (voiceName == null) return "neutral";
        String n = voiceName.toLowerCase(Locale.US);
        if (n.contains("female") || n.contains("#female")
            || n.contains("-are") || n.contains("-arz") || n.contains("-sfg")
            || n.contains("-tpf") || n.contains("-tpc") || n.contains("-gba")
            || n.contains("-gbc") || n.contains("-aua") || n.contains("-auc")
            || n.contains("-tfn") || n.contains("-ene") || n.contains("-ena")
            || n.contains("wavenet-a") || n.contains("wavenet-c")
            || n.contains("standard-a") || n.contains("standard-c")
            || n.contains("zariyah") || n.contains("salma") || n.contains("laila")) {
            return "female";
        }
        if (n.contains("male") || n.contains("#male")
            || n.contains("-arc") || n.contains("-ard") || n.contains("-arb")
            || n.contains("-iom") || n.contains("-iol") || n.contains("-tpd")
            || n.contains("-gbd") || n.contains("-gbb") || n.contains("-aub")
            || n.contains("-aud") || n.contains("-end") || n.contains("-enb")
            || n.contains("wavenet-b") || n.contains("wavenet-d")
            || n.contains("standard-b") || n.contains("standard-d")
            || n.contains("hamed") || n.contains("shakir") || n.contains("maged")) {
            return "male";
        }
        return "neutral";
    }

    private static List<Voice> collectDistinctVoicesForLanguage(
        Set<Voice> allVoices,
        String langPrefix,
        boolean allowNetworkVoices
    ) {
        if (allVoices == null || allVoices.isEmpty()) return Collections.emptyList();
        Map<String, Voice> byStem = new HashMap<>();
        for (Voice v : allVoices) {
            if (v == null || v.getLocale() == null || v.getName() == null) continue;
            Set<String> features = v.getFeatures();
            if (features != null && features.contains("notInstalled") && !v.isNetworkConnectionRequired() && !allowNetworkVoices) {
                continue;
            }
            if (v.isNetworkConnectionRequired() && !allowNetworkVoices) {
                continue;
            }
            String vLang = v.getLocale().getLanguage();
            if (vLang == null || !vLang.toLowerCase(Locale.US).startsWith(langPrefix)) {
                continue;
            }
            String stem = extractSpeakerStem(v.getName());
            Voice existing = byStem.get(stem);
            // Prefer local voice over network voice when both share the same speaker stem
            if (existing == null || (existing.isNetworkConnectionRequired() && !v.isNetworkConnectionRequired())) {
                byStem.put(stem, v);
            }
        }
        List<Voice> list = new ArrayList<>(byStem.values());
        Collections.sort(list, Comparator.comparing(Voice::getName));
        return list;
    }

    @Nullable
    private static Voice pickVoiceByGenderAndSlot(List<Voice> pool, String targetGender, int slot) {
        if (pool == null || pool.isEmpty()) return null;
        List<Voice> genderMatched = new ArrayList<>();
        List<Voice> neutral = new ArrayList<>();
        List<Voice> opposite = new ArrayList<>();
        for (Voice v : pool) {
            String g = inferVoiceGender(v.getName());
            if (targetGender.equals(g)) {
                genderMatched.add(v);
            } else if ("neutral".equals(g)) {
                neutral.add(v);
            } else {
                opposite.add(v);
            }
        }
        List<Voice> ordered = new ArrayList<>(pool.size());
        ordered.addAll(genderMatched);
        ordered.addAll(neutral);
        ordered.addAll(opposite);
        int idx = Math.abs(slot) % ordered.size();
        return ordered.get(idx);
    }

    /**
     * Selects a genuinely distinct installed or neural TTS speaker model on Android
     * (supporting exact device:<voiceName>, 4 distinct Arabic neural speakers, English Male/Female
     * narrators, and Bilingual Arabic+English mode) and sets rate + pitch.
     */
    public static VoiceSelectionResult applyAdhkarVoicePreset(
        @Nullable Context context,
        TextToSpeech tts,
        @Nullable String presetRaw,
        float overrideRate,
        float overridePitch
    ) {
        if (tts == null) {
            return new VoiceSelectionResult(false, false, 0.90f, 1.0f);
        }
        String raw = presetRaw != null ? presetRaw.trim() : "clear";
        boolean online = isNetworkAvailable(context);
        Set<Voice> allVoices = null;
        try {
            allVoices = tts.getVoices();
        } catch (Exception ignored) {}

        // 1. Direct user-chosen device voice ("device:<exactVoiceName>")
        if (raw.toLowerCase(Locale.US).startsWith("device:") && raw.length() > 7) {
            String exactName = raw.substring(7).trim();
            if (allVoices != null) {
                for (Voice v : allVoices) {
                    if (v != null && exactName.equals(v.getName())) {
                        if (!v.isNetworkConnectionRequired() || online) {
                            try {
                                if (v.getLocale() != null) tts.setLanguage(v.getLocale());
                                tts.setVoice(v);
                            } catch (Exception ignored) {}
                            float r = overrideRate > 0 ? overrideRate : 0.90f;
                            float p = overridePitch > 0 ? overridePitch : 1.0f;
                            try {
                                tts.setSpeechRate(Math.max(0.5f, Math.min(1.5f, r)));
                                tts.setPitch(Math.max(0.5f, Math.min(1.5f, p)));
                            } catch (Exception ignored) {}
                            boolean isAr = v.getLocale() != null
                                && v.getLocale().getLanguage() != null
                                && v.getLocale().getLanguage().toLowerCase(Locale.US).startsWith("ar");
                            return new VoiceSelectionResult(isAr, false, r, p);
                        }
                    }
                }
            }
        }

        String preset = raw.toLowerCase(Locale.US);
        boolean wantsEnglishOnly = "en_male".equals(preset) || "en_female".equals(preset);
        boolean wantsBilingual = "bilingual".equals(preset);

        float rate = 0.90f;
        float pitch = 1.00f;
        String targetGender = "male";
        int slot = 0;

        switch (preset) {
            case "deep":
                rate = 0.84f;
                pitch = 0.84f;
                targetGender = "male";
                slot = 1;
                break;
            case "gentle":
                rate = 0.93f;
                pitch = 1.08f;
                targetGender = "female";
                slot = 0;
                break;
            case "reflective":
                rate = 0.76f;
                pitch = 0.94f;
                targetGender = "female";
                slot = 1;
                break;
            case "en_male":
                rate = 0.92f;
                pitch = 0.92f;
                targetGender = "male";
                slot = 0;
                break;
            case "en_female":
                rate = 0.92f;
                pitch = 1.04f;
                targetGender = "female";
                slot = 0;
                break;
            case "bilingual":
                rate = 0.90f;
                pitch = 1.00f;
                targetGender = "male";
                slot = 0;
                break;
            default:
                // "clear" and any human-sheikh fallback
                rate = 0.90f;
                pitch = 1.00f;
                targetGender = "male";
                slot = 0;
                break;
        }

        if (overrideRate > 0) rate = overrideRate;
        if (overridePitch > 0) pitch = overridePitch;

        List<Voice> arabicPool = collectDistinctVoicesForLanguage(allVoices, "ar", online);
        List<Voice> englishPool = collectDistinctVoicesForLanguage(allVoices, "en", online);

        boolean canUseArabic = !wantsEnglishOnly && !arabicPool.isEmpty();
        if (!wantsEnglishOnly && arabicPool.isEmpty()) {
            try {
                int arLangStatus = tts.isLanguageAvailable(new Locale("ar"));
                canUseArabic = arLangStatus >= TextToSpeech.LANG_AVAILABLE;
            } catch (Exception ignored) {}
        }

        try {
            if (canUseArabic) {
                Voice chosenAr = pickVoiceByGenderAndSlot(arabicPool, targetGender, slot);
                if (chosenAr != null) {
                    if (chosenAr.getLocale() != null) tts.setLanguage(chosenAr.getLocale());
                    tts.setVoice(chosenAr);
                } else {
                    tts.setLanguage(new Locale("ar"));
                }
            } else {
                Voice chosenEn = pickVoiceByGenderAndSlot(englishPool, targetGender, slot);
                if (chosenEn != null) {
                    if (chosenEn.getLocale() != null) tts.setLanguage(chosenEn.getLocale());
                    tts.setVoice(chosenEn);
                } else {
                    tts.setLanguage(Locale.US);
                }
            }
        } catch (Exception ignored) {}

        try {
            tts.setSpeechRate(Math.max(0.5f, Math.min(1.5f, rate)));
            tts.setPitch(Math.max(0.5f, Math.min(1.5f, pitch)));
        } catch (Exception ignored) {}

        return new VoiceSelectionResult(canUseArabic, wantsBilingual && canUseArabic, rate, pitch);
    }

    public static void applyEnglishFollowUpVoice(@Nullable Context context, TextToSpeech tts) {
        if (tts == null) return;
        try {
            List<Voice> englishPool = collectDistinctVoicesForLanguage(
                tts.getVoices(),
                "en",
                isNetworkAvailable(context)
            );
            Voice chosenEn = pickVoiceByGenderAndSlot(englishPool, "male", 0);
            if (chosenEn != null) {
                if (chosenEn.getLocale() != null) tts.setLanguage(chosenEn.getLocale());
                tts.setVoice(chosenEn);
            } else {
                tts.setLanguage(Locale.US);
            }
            tts.setSpeechRate(0.94f);
            tts.setPitch(0.98f);
        } catch (Exception ignored) {}
    }

    /**
     * Builds a clean catalog of distinct Arabic and English TTS voices available on this Android
     * device so users can inspect and choose any individual speaker directly.
     */
    public static JSArray buildAvailableVoicesArray(@Nullable Context context, @Nullable TextToSpeech tts) {
        JSArray arr = new JSArray();
        if (tts == null) return arr;
        Set<Voice> allVoices;
        try {
            allVoices = tts.getVoices();
        } catch (Exception e) {
            return arr;
        }
        if (allVoices == null || allVoices.isEmpty()) return arr;

        List<Voice> arVoices = collectDistinctVoicesForLanguage(allVoices, "ar", true);
        List<Voice> enVoices = collectDistinctVoicesForLanguage(allVoices, "en", true);

        List<Voice> combined = new ArrayList<>();
        combined.addAll(arVoices);
        int enCap = Math.min(10, enVoices.size());
        for (int i = 0; i < enCap; i++) {
            combined.add(enVoices.get(i));
        }

        int arIndex = 0;
        int enIndex = 0;
        for (Voice v : combined) {
            if (v == null || v.getName() == null || v.getLocale() == null) continue;
            String langCode = v.getLocale().getLanguage().toLowerCase(Locale.US);
            boolean isAr = langCode.startsWith("ar");
            int idx = isAr ? (++arIndex) : (++enIndex);
            String country = v.getLocale().getCountry();
            String gender = inferVoiceGender(v.getName());
            String genderLabel = "male".equals(gender)
                ? "Male"
                : ("female".equals(gender) ? "Female" : "Speaker");
            boolean offlineReady = !v.isNetworkConnectionRequired();
            String regionTag = (country != null && !country.isEmpty()) ? (" (" + country.toUpperCase(Locale.US) + ")") : "";
            String humanLabel = (isAr ? "Arabic" : "English")
                + regionTag
                + " \u2022 " + genderLabel + " #" + idx
                + (offlineReady ? " (Offline)" : " (Neural)");

            JSObject item = new JSObject();
            item.put("id", "device:" + v.getName());
            item.put("voiceName", v.getName());
            item.put("label", humanLabel);
            item.put("lang", v.getLocale().toLanguageTag());
            item.put("gender", gender);
            item.put("offlineReady", offlineReady);
            arr.put(item);
        }
        return arr;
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

        long maxDurationMs = isSuhoor
            ? SUHOOR_MAX_PLAY_MS
            : (isAdhkarSpeech ? ADHKAR_MAX_PLAY_MS : MAX_PLAY_MS);
        acquireWakeLock(maxDurationMs);
        startPlayback(voice, isInterruptibleMode);

        safetyHandler.removeCallbacks(safetyStop);
        safetyHandler.postDelayed(safetyStop, maxDurationMs);
        return START_NOT_STICKY;
    }

    private void ensureChannels() {
        NotificationManager manager = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager == null) return;

        try {
            manager.deleteNotificationChannel(LEGACY_CHANNEL_ALARM_V1);
            manager.deleteNotificationChannel(LEGACY_CHANNEL_INTERRUPTIBLE_V1);
        } catch (Exception ignored) {}

        if (manager.getNotificationChannel(CHANNEL_ALARM_ID) == null) {
            NotificationChannel alarmChannel = new NotificationChannel(
                CHANNEL_ALARM_ID,
                "Active Adhan & Adhkar Alarm",
                NotificationManager.IMPORTANCE_HIGH
            );
            alarmChannel.setDescription("High-priority prayer and Adhkar alarm with full-screen & heads-up Stop button.");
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
            softChannel.setDescription("Heads-up & swipe-dismissible alert while Interruptible Adhan or Adhkar is playing.");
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

    @Nullable
    public static String resolveRemoteAthanUrl(@Nullable String voiceRaw) {
        if (voiceRaw == null) return null;
        String voice = voiceRaw.trim().toLowerCase(Locale.US);
        switch (voice) {
            case "alafasy":
                return "https://archive.org/download/AthanAlafasyHighQuality/Athan%20Alafasy-High%20Quality.mp3";
            case "ali_mulla":
                return "https://archive.org/download/alfirdwsiy1356856856835683535683_gmail/%D8%B9%D9%84%D9%8A%20%D8%A3%D8%AD%D9%85%D8%AF%20%D9%85%D9%84%D8%A7%20-%20%D8%A7%D8%B3%D8%AA%D9%85%D8%A7%D8%B9%20%D9%88%D8%AA%D8%AD%D9%85%D9%8A%D9%84%20%D8%A7%D9%84%D9%82%D8%B1%D8%A2%D9%86%20%D8%A7%D9%84%D9%83%D8%B1%D9%8A%D9%85%20-%20%D8%AA%D9%8A%20%D9%81%D9%8A%20%D9%82%D8%B1%D8%A2%D9%86.MP3";
            case "surayhi":
                return "https://archive.org/download/MadinahAsrAdhan2913SheikhSurayhi/Madinah%20Asr%20Adhan%202-9-13%20Sheikh%20Surayhi.mp3";
            case "qatami":
                return "https://archive.org/download/azan-by-nasir-al-qatami/Azan%20by%20Nasir%20Al%20Qatami.mp3";
            case "egypt":
                return "https://archive.org/download/adhan-from-egypt-abdulnasser-harak/Adhan%20from%20Egypt%20Abdulnasser%20Harak.mp3";
            case "quds":
                return "https://archive.org/download/24-1445-9-10-2023/%D8%A3%D8%B0%D8%A7%D9%86%20%D8%A7%D9%84%D9%85%D8%BA%D8%B1%D8%A8%20%D9%8A%D8%B1%D9%81%D8%B9%D9%87%20%D9%86%D8%A7%D8%AC%D9%8A%20%D8%A7%D9%84%D9%82%D8%B2%D8%A7%D8%B2%20%D9%85%D9%86%20%D8%A7%D9%84%D9%85%D8%B3%D8%AC%D8%AF%20%D8%A7%D9%84%D8%A3%D9%82%D8%B5%D9%89%20%D8%A7%D9%84%D9%85%D8%A8%D8%A7%D8%B1%D9%83%20%20%D8%A7%D9%84%D8%A5%D8%AB%D9%86%D9%8A%D9%86%2024%20%D8%B1%D8%A8%D9%8A%D8%B9%20%D8%A7%D9%84%D8%A3%D9%88%D9%84%201445%D9%87%D8%AC%D8%B1%D9%8A%209%2010%202023%D9%85.mp3";
            case "fajr_makkah":
                return "https://archive.org/download/AzanFajrPrayerFromTheHolyMosqueInMecca/wma.mp3";
            case "fajr_alafasy":
                return "https://archive.org/download/AthanAl-fajirMuhammediezanMisharyRashedAlafasy/AthanAl-fajirMuhammediezanMisharyRashedAlafasy.mp3";
            default:
                return null;
        }
    }

    public static File getAthanCacheFile(Context context, String voiceRaw) {
        String safe = (voiceRaw == null ? "makkah" : voiceRaw.trim().toLowerCase(Locale.US))
            .replaceAll("[^a-z0-9_]", "");
        if (safe.isEmpty()) safe = "makkah";
        File dir = new File(context.getFilesDir(), "athan_voices");
        if (!dir.exists()) {
            //noinspection ResultOfMethodCallIgnored
            dir.mkdirs();
        }
        return new File(dir, safe + ".mp3");
    }

    private int resolveRawResource(String voice) {
        if (isSuhoorVoice(voice)) return R.raw.athan;
        if ("fajr".equals(voice) || "fajr_makkah".equals(voice) || "fajr_alafasy".equals(voice)) {
            return R.raw.athan_fajr;
        }
        if ("takbir".equals(voice)) return R.raw.athan_takbir;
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
        String sheikhUrl = isSpeech ? resolveSheikhAlarmUrl(adhkarPreset, isEveningSpeech) : null;
        boolean isHumanSheikhSpeech = isSpeech && sheikhUrl != null;

        AudioAttributes attrs = new AudioAttributes.Builder()
            .setUsage(interruptible ? AudioAttributes.USAGE_NOTIFICATION : AudioAttributes.USAGE_ALARM)
            .setContentType(
                (isSpeech && !isHumanSheikhSpeech)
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

        if (isHumanSheikhSpeech) {
            startSheikhAdhkarPlayback(adhkarPreset, sheikhUrl, isEveningSpeech, attrs);
            return;
        }

        if (isSpeech) {
            startAdhkarTts(attrs, isEveningSpeech, adhkarPreset);
            return;
        }

        String remoteAthanUrl = resolveRemoteAthanUrl(voice);
        if (remoteAthanUrl != null) {
            startRemoteAthanPlayback(voice, remoteAthanUrl, attrs);
            return;
        }

        startRawMediaPlayback(resolveRawResource(voice), attrs, isSuhoorVoice(voice));
    }

    private void startRemoteAthanPlayback(String voice, String remoteUrl, AudioAttributes attrs) {
        sIsPlaying = true;
        final int fallbackRaw = resolveRawResource(voice);
        File cachedFile = getAthanCacheFile(this, voice);
        if (cachedFile.exists() && cachedFile.length() > 16384L) {
            try {
                MediaPlayer mp = new MediaPlayer();
                mediaPlayer = mp;
                mp.setAudioAttributes(attrs);
                mp.setWakeMode(getApplicationContext(), PowerManager.PARTIAL_WAKE_LOCK);
                mp.setDataSource(cachedFile.getAbsolutePath());
                mp.setVolume(1.0f, 1.0f);
                mp.setOnCompletionListener(player -> stopAndRelease(true));
                mp.setOnErrorListener((player, what, extra) -> {
                    startRawMediaPlayback(fallbackRaw, attrs, false);
                    return true;
                });
                mp.prepare();
                mp.start();
                sIsPlaying = true;
                return;
            } catch (Exception e) {
                try {
                    if (mediaPlayer != null) mediaPlayer.release();
                } catch (Exception ignored) {}
                mediaPlayer = null;
            }
        }

        if (!isNetworkAvailable(this)) {
            startRawMediaPlayback(fallbackRaw, attrs, false);
            return;
        }

        final AdhanAlarmService owner = this;
        try {
            final MediaPlayer mp = new MediaPlayer();
            mediaPlayer = mp;
            mp.setAudioAttributes(attrs);
            mp.setWakeMode(getApplicationContext(), PowerManager.PARTIAL_WAKE_LOCK);
            mp.setDataSource(remoteUrl);
            mp.setVolume(1.0f, 1.0f);

            pendingStreamFallback = () -> {
                if (!sIsPlaying || sActiveInstance != owner || mediaPlayer != mp) return;
                try {
                    if (!mp.isPlaying()) {
                        try {
                            mp.release();
                        } catch (Exception ignored) {}
                        mediaPlayer = null;
                        startRawMediaPlayback(fallbackRaw, attrs, false);
                    }
                } catch (Exception e) {
                    mediaPlayer = null;
                    startRawMediaPlayback(fallbackRaw, attrs, false);
                }
            };
            safetyHandler.postDelayed(pendingStreamFallback, 6000L);

            mp.setOnPreparedListener(player -> {
                if (pendingStreamFallback != null) {
                    safetyHandler.removeCallbacks(pendingStreamFallback);
                    pendingStreamFallback = null;
                }
                if (!sIsPlaying || sActiveInstance != owner || mediaPlayer != player) return;
                try {
                    player.start();
                    sIsPlaying = true;
                } catch (Exception e) {
                    startRawMediaPlayback(fallbackRaw, attrs, false);
                }
            });
            mp.setOnCompletionListener(player -> stopAndRelease(true));
            mp.setOnErrorListener((player, what, extra) -> {
                if (pendingStreamFallback != null) {
                    safetyHandler.removeCallbacks(pendingStreamFallback);
                    pendingStreamFallback = null;
                }
                try {
                    player.release();
                } catch (Exception ignored) {}
                if (mediaPlayer == player) mediaPlayer = null;
                if (sIsPlaying && sActiveInstance == owner) {
                    startRawMediaPlayback(fallbackRaw, attrs, false);
                }
                return true;
            });
            mp.prepareAsync();
        } catch (Exception e) {
            if (pendingStreamFallback != null) {
                safetyHandler.removeCallbacks(pendingStreamFallback);
                pendingStreamFallback = null;
            }
            mediaPlayer = null;
            startRawMediaPlayback(fallbackRaw, attrs, false);
        }
    }

    private void startSheikhAdhkarPlayback(
        String adhkarPreset,
        String remoteUrl,
        boolean isEvening,
        AudioAttributes attrs
    ) {
        sIsPlaying = true;
        File cachedFile = getSheikhCacheFile(this, adhkarPreset, isEvening);
        if (cachedFile.exists() && cachedFile.length() > 16384L) {
            try {
                MediaPlayer mp = new MediaPlayer();
                mediaPlayer = mp;
                mp.setAudioAttributes(attrs);
                mp.setWakeMode(getApplicationContext(), PowerManager.PARTIAL_WAKE_LOCK);
                mp.setDataSource(cachedFile.getAbsolutePath());
                mp.setVolume(1.0f, 1.0f);
                mp.setOnCompletionListener(player -> stopAndRelease(true));
                mp.setOnErrorListener((player, what, extra) -> {
                    startAdhkarTts(attrs, isEvening, "clear");
                    return true;
                });
                mp.prepare();
                mp.start();
                sIsPlaying = true;
                return;
            } catch (Exception e) {
                try {
                    if (mediaPlayer != null) mediaPlayer.release();
                } catch (Exception ignored) {}
                mediaPlayer = null;
            }
        }

        if (!isNetworkAvailable(this)) {
            startAdhkarTts(attrs, isEvening, "clear");
            return;
        }

        final AdhanAlarmService owner = this;
        try {
            final MediaPlayer mp = new MediaPlayer();
            mediaPlayer = mp;
            mp.setAudioAttributes(attrs);
            mp.setWakeMode(getApplicationContext(), PowerManager.PARTIAL_WAKE_LOCK);
            mp.setDataSource(remoteUrl);
            mp.setVolume(1.0f, 1.0f);

            pendingStreamFallback = () -> {
                if (!sIsPlaying || sActiveInstance != owner || mediaPlayer != mp) return;
                try {
                    if (!mp.isPlaying()) {
                        try {
                            mp.release();
                        } catch (Exception ignored) {}
                        mediaPlayer = null;
                        startAdhkarTts(attrs, isEvening, "clear");
                    }
                } catch (Exception e) {
                    mediaPlayer = null;
                    startAdhkarTts(attrs, isEvening, "clear");
                }
            };
            safetyHandler.postDelayed(pendingStreamFallback, SHEIKH_STREAM_CONNECT_TIMEOUT_MS);

            mp.setOnPreparedListener(player -> {
                if (pendingStreamFallback != null) {
                    safetyHandler.removeCallbacks(pendingStreamFallback);
                    pendingStreamFallback = null;
                }
                if (!sIsPlaying || sActiveInstance != owner || mediaPlayer != player) return;
                try {
                    player.start();
                    sIsPlaying = true;
                } catch (Exception e) {
                    startAdhkarTts(attrs, isEvening, "clear");
                }
            });
            mp.setOnCompletionListener(player -> stopAndRelease(true));
            mp.setOnErrorListener((player, what, extra) -> {
                if (pendingStreamFallback != null) {
                    safetyHandler.removeCallbacks(pendingStreamFallback);
                    pendingStreamFallback = null;
                }
                try {
                    player.release();
                } catch (Exception ignored) {}
                if (mediaPlayer == player) mediaPlayer = null;
                if (sIsPlaying && sActiveInstance == owner) {
                    startAdhkarTts(attrs, isEvening, "clear");
                }
                return true;
            });
            mp.prepareAsync();
        } catch (Exception e) {
            if (pendingStreamFallback != null) {
                safetyHandler.removeCallbacks(pendingStreamFallback);
                pendingStreamFallback = null;
            }
            mediaPlayer = null;
            startAdhkarTts(attrs, isEvening, "clear");
        }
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
                    VoiceSelectionResult sel = applyAdhkarVoicePreset(
                        getApplicationContext(),
                        alarmTts,
                        adhkarPreset,
                        -1f,
                        -1f
                    );

                    final String[] arPassages = isEvening ? EVENING_ADHKAR_ARABIC : MORNING_ADHKAR_ARABIC;
                    final String[] enPassages = isEvening ? EVENING_ADHKAR_FALLBACK_EN : MORNING_ADHKAR_FALLBACK_EN;
                    final boolean chainEnglishAfterArabic = sel.bilingualAddEnglish;

                    alarmTts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                        @Override
                        public void onStart(String utteranceId) {}

                        @Override
                        public void onDone(String utteranceId) {
                            if ("adhkar_alarm_ar_last".equals(utteranceId) && chainEnglishAfterArabic) {
                                new Handler(Looper.getMainLooper()).post(() -> {
                                    if (!sIsPlaying || sActiveInstance != owner || alarmTts == null) return;
                                    try {
                                        applyEnglishFollowUpVoice(getApplicationContext(), alarmTts);
                                        for (int j = 0; j < enPassages.length; j++) {
                                            int qMode = (j == 0) ? TextToSpeech.QUEUE_FLUSH : TextToSpeech.QUEUE_ADD;
                                            String uId = (j == enPassages.length - 1)
                                                ? "adhkar_alarm_last"
                                                : ("adhkar_alarm_en_" + j);
                                            alarmTts.speak(enPassages[j], qMode, null, uId);
                                        }
                                    } catch (Exception e) {
                                        stopAndRelease(true);
                                    }
                                });
                                return;
                            }
                            if ("adhkar_alarm_last".equals(utteranceId)) {
                                new Handler(Looper.getMainLooper()).post(() -> stopAndRelease(true));
                            }
                        }

                        @Override
                        @SuppressWarnings("deprecation")
                        public void onError(String utteranceId) {
                            if ("adhkar_alarm_last".equals(utteranceId) || "adhkar_alarm_ar_last".equals(utteranceId)) {
                                new Handler(Looper.getMainLooper()).post(() -> stopAndRelease(true));
                            }
                        }
                    });

                    String[] passages = sel.useArabicText ? arPassages : enPassages;
                    for (int i = 0; i < passages.length; i++) {
                        int queueMode = (i == 0) ? TextToSpeech.QUEUE_FLUSH : TextToSpeech.QUEUE_ADD;
                        boolean isFinalPass = i == passages.length - 1;
                        String uttId = isFinalPass
                            ? (chainEnglishAfterArabic ? "adhkar_alarm_ar_last" : "adhkar_alarm_last")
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

    private void acquireWakeLock(long timeoutMs) {
        try {
            if (wakeLock == null) {
                PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
                if (pm != null) {
                    wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "NoorCompanion::AdhanAlarm");
                    wakeLock.setReferenceCounted(false);
                }
            }
            if (wakeLock != null && !wakeLock.isHeld()) {
                wakeLock.acquire(timeoutMs);
            }
        } catch (Exception ignored) {}
    }

    private void releasePlayer() {
        sIsPlaying = false;
        if (pendingStreamFallback != null) {
            safetyHandler.removeCallbacks(pendingStreamFallback);
            pendingStreamFallback = null;
        }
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
