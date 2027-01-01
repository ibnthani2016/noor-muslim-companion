import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  clampSystemFontScale,
  computeEffectiveSystemScale,
} from "@/utils/systemFontScale";
import {
  alignInstantWords,
  alignPhonemeStream,
  buildSimpleAlternatives,
  buildSurahHifdhWords,
  extractExpectedEndingVowel,
  normalizeMuaalemPhonemes,
  normalizeSimpleArabicWord,
  uthmaniWordToPhonemeKey,
} from "@/utils/hifdhAlignment";
import {
  computeSpotlightCardPosition,
  HIFDH_MINI_GUIDE_STEPS,
  WALKTHROUGH_STEPS,
} from "@/data/walkthroughSteps";
import {
  CLOUDFLARE_HIFDH_ASR_URL,
  encodeMono16kWav,
  sanitizeAsrArabicText,
} from "@/utils/hifdhSpeechEngine";
import {
  Coordinates,
  CalculationMethod,
  PrayerTimes,
  Madhab,
  HighLatitudeRule,
} from "adhan";
import {
  getHijriDate,
  formatHijriDate,
  hijriToGregorian,
  findNextIslamicEventDate,
  generateIslamicEventsIcs,
  ISLAMIC_EVENTS,
} from "@/utils/hijri";
import {
  migrateLegacyFastingLogs,
  summarizeFastingStore,
  setFastingDayNote,
  MAX_FASTING_NOTE_LENGTH,
} from "@/utils/fastingLogs";
import {
  isValidFocusPin,
  generateFocusSalt,
  hashFocusPin,
  verifyFocusPin,
  isWithinFocusSchedule,
  formatFocusTimer,
} from "@/utils/focusLock";
import { resolveBlockedPackages } from "@/utils/focusGuard";
import { APP_GUIDE_SECTIONS, filterGuideSections } from "@/data/appGuideData";
import {
  buildDayFastingAlerts,
  evaluateFastingDayStatus,
  getProhibitedFastingReason,
  normalizeSuhoorAlarmMode,
  normalizeSuhoorAlarmScope,
  normalizeSuhoorLeadMinutes,
  SUHOOR_LEAD_OPTIONS,
} from "@/utils/fastingAlarms";
import {
  APP_VERSION,
  compareAppVersions,
  evaluateGitHubReleasePayload,
  parseAppVersion,
} from "@/utils/appUpdater";
import {
  MEME_LAYOUT_FORMATS,
  MEME_STICKER_OPTIONS,
  MEME_TEXT_SUGGESTIONS,
  getRandomMemeSuggestion,
  getRandomDialogueSuggestion,
} from "@/data/cardTemplates";
import {
  calculateZakatSummary,
  calculatePureGoldGrams,
  summarizeZakatPayouts,
} from "@/utils/zakat";
import {
  CURATED_MEDIA,
  QURAN_RADIO_STREAMS,
  extractYouTubeVideoId,
  recordRecentlyPlayed,
  isValidDirectAudioUrl,
  isApprovedSunniMediaItem,
  buildScholarScopedSearchLinks,
  createCustomScholar,
  DEFAULT_SELECTED_SCHOLAR_IDS,
  filterSunniScholars,
  matchQuranRadioChannels,
  matchQuranReciters,
  matchQuranSurahs,
  normalizeSearchText,
  NIGERIAN_SUNNI_SCHOLARS,
  GLOBAL_SUNNI_SCHOLARS,
  sanitizeCustomScholars,
  sanitizeSelectedScholarIds,
  SUNNI_SCHOLAR_DIRECTORY,
  POPULAR_SPEAKERS,
  POPULAR_RECITERS,
} from "@/data/mediaData";
import {
  getTranslations,
  getLanguageDirection,
  SUPPORTED_UI_LANGUAGES,
} from "@/i18n/translations";
import {
  calculateQiblaDirection,
  calculateDistanceToKaaba,
  getDirectionName,
  calculateSolarPosition,
  getSolarQiblaGuidance,
} from "@/utils/qibla";
import { generateMonthlyPrayerSchedule, scheduleToCsv } from "@/utils/prayerSchedule";
import { ADHKAR_CATEGORIES, HISN_DAILY_CATEGORIES } from "@/data/adhkarData";
import {
  ADHKAR_SHEIKH_SESSIONS,
  getHisnAudioIdForChapterItem,
  getHisnItemAudioUrls,
  getSheikhSessionTrackForCategory,
  HISN_CHAPTER_AUDIO_IDS,
  isHumanSheikhVoiceId,
} from "@/data/adhkarAudioMap";
import {
  ADHAN_ALERT_MODES,
  ADHKAR_VOICE_GROUPS,
  ADHKAR_VOICE_OPTIONS,
  ATHAN_VOICES,
  DEDICATED_FAJR_ATHAN,
  DEFAULT_ADHKAR_VOICE_ID,
  extractDeviceVoiceName,
  FAJR_ATHAN_VOICES,
  formatDeviceAdhkarVoiceId,
  getAdhkarVoiceProfile,
  getEffectiveAdhanMode,
  getEffectivePrayerAdhanMode,
  getFajrAthanMeta,
  isDeviceCustomAdhkarVoice,
  MORNING_ADHKAR_ALERT_MODES,
  normalizeAdhanMode,
  normalizeAdhkarVoiceId,
  normalizeFajrAthanVoiceId,
  normalizeMorningAdhkarMode,
  resolveAnyAthanVoiceMeta,
  WORKDAY_SMART_PRAYER_MODES,
} from "@/utils/athanAudio";
import {
  findNearestOfflineCity,
  parseCoordinateInput,
  upsertSavedLocation,
  removeSavedLocation,
} from "@/data/cities";
import {
  stripLeadingBismillah,
  toArabicIndicDigits,
  getAyahAudioUrl,
  getSurahAudioUrl,
  isFullSurahReciter,
  OFFLINE_SURAHS,
  SURAH_LIST,
  JUZ_DATA,
  isSurahInJuz,
  ENGLISH_TAFSIR_EDITIONS,
  cleanTafsirText,
  hydrateCompactQuranCorpus,
  isEnglishTafsirEditionId,
  isSurahBundledOffline,
  searchQuranVerses,
  type CompactQuranCorpus,
} from "@/data/quranData";
import {
  autoScrollPixelsPerSecond,
  clampHifzDelay,
  getAyahMadaniPage,
  getNoteKey,
  normalizeArabicForSearch,
  normalizeBookmarkFolder,
  parseQuranComWordsResponse,
  parseVerseReference,
  resolveQuranComAudioUrl,
  searchOfflineAyahCollection,
  upsertVerseNote,
} from "@/utils/quranStudy";
import { TAJWEED_RULES, stripTajweedTags } from "@/utils/tajweedRules";
import {
  sanitizeLiveFeedItems,
  parseItunesPodcastSearchResults,
  parsePlayableMediaLink,
  sanitizeSearchPlayableItems,
  toMediaItemFromLiveFeed,
  toMediaItemFromSearchResult,
} from "@/utils/scholarFeeds";
import {
  parseYouTubeAtomFeed,
  decodeXmlEntities,
} from "../workers/scholar-feeds/src/rss";
import { APPROVED_SCHOLAR_CHANNELS } from "../workers/scholar-feeds/src/channels";
import {
  buildArchiveSearchUrl,
  buildArchiveVideoSearchUrl,
  filterYouTubeFeedMatches,
  parseArchiveAudioFiles,
  parseArchiveVideoFiles,
  parseDailymotionVideos,
  sanitizeSearchQuery,
} from "../workers/scholar-feeds/src/search";
import {
  clampSleepMinutes,
  computeFadeVolume,
  createSleepTimerEndMs,
  formatSleepCountdown,
} from "@/utils/sleepTimer";
import { importNoorBackupJson, exportNoorBackupJson } from "@/utils/offlineDb";

describe("Astronomical Prayer Times (adhan)", () => {
  const fixedDate = new Date("2026-03-20T12:00:00Z");

  it("computes strictly chronological prayer times for Makkah, Lagos, and London", () => {
    const cities = [
      { name: "Makkah", coords: new Coordinates(21.4225, 39.8262), params: CalculationMethod.UmmAlQura() },
      { name: "Lagos", coords: new Coordinates(6.5244, 3.3792), params: CalculationMethod.Egyptian() },
      {
        name: "London",
        coords: new Coordinates(51.5074, -0.1278),
        params: (() => {
          const p = CalculationMethod.MuslimWorldLeague();
          p.highLatitudeRule = HighLatitudeRule.SeventhOfTheNight;
          return p;
        })(),
      },
    ];

    for (const c of cities) {
      const pt = new PrayerTimes(c.coords, fixedDate, c.params);
      assert.ok(pt.fajr < pt.sunrise, `${c.name}: Fajr before Sunrise`);
      assert.ok(pt.sunrise < pt.dhuhr, `${c.name}: Sunrise before Dhuhr`);
      assert.ok(pt.dhuhr < pt.asr, `${c.name}: Dhuhr before Asr`);
      assert.ok(pt.asr < pt.maghrib, `${c.name}: Asr before Maghrib`);
      assert.ok(pt.maghrib < pt.isha, `${c.name}: Maghrib before Isha`);
    }
  });

  it("computes Hanafi Asr later than Shafi Asr for the same location and date", () => {
    const coords = new Coordinates(9.0765, 7.3986); // Abuja
    const shafiParams = CalculationMethod.Egyptian();
    shafiParams.madhab = Madhab.Shafi;
    const hanafiParams = CalculationMethod.Egyptian();
    hanafiParams.madhab = Madhab.Hanafi;

    const ptShafi = new PrayerTimes(coords, fixedDate, shafiParams);
    const ptHanafi = new PrayerTimes(coords, fixedDate, hanafiParams);
    assert.ok(ptHanafi.asr.getTime() > ptShafi.asr.getTime());
  });
});

describe("Hijri Calendar & Qibla Geodesy", () => {
  it("converts Gregorian dates to valid Hijri day/month/year and respects moon-sighting offset", () => {
    const baseDate = new Date("2026-06-15T12:00:00Z");
    const h0 = getHijriDate(baseDate, 0);
    const hPlus1 = getHijriDate(baseDate, 1);

    assert.ok(h0.day >= 1 && h0.day <= 30);
    assert.ok(h0.month >= 1 && h0.month <= 12);
    assert.ok(h0.year >= 1447);
    assert.match(formatHijriDate(baseDate, 0), /AH$/);
    assert.notEqual(h0.day, hPlus1.day);
  });

  it("calculates accurate Qibla bearing and distance to Makkah", () => {
    // Lagos (6.5244, 3.3792) -> ENE (~64 degrees)
    const lagosBearing = calculateQiblaDirection(6.5244, 3.3792);
    assert.ok(lagosBearing > 60 && lagosBearing < 68, `Expected ~64 deg, got ${lagosBearing}`);
    assert.equal(getDirectionName(lagosBearing), "ENE");

    // London (51.5074, -0.1278) -> ESE (~119 degrees)
    const londonBearing = calculateQiblaDirection(51.5074, -0.1278);
    assert.ok(londonBearing > 115 && londonBearing < 123, `Expected ~119 deg, got ${londonBearing}`);

    const distKm = calculateDistanceToKaaba(6.5244, 3.3792);
    assert.ok(distKm > 4200 && distKm < 4700);
  });

  it("matches nearby coordinates to offline city catalog", () => {
    const nearKano = findNearestOfflineCity(12.0022, 8.592, 55);
    assert.ok(nearKano);
    assert.equal(nearKano.country, "Nigeria");
  });
});

describe("Zakat Nisab & Fitrana Maths", () => {
  it("returns 0 Zakat when net wealth is below Gold Nisab", () => {
    const summary = calculateZakatSummary({
      assets: {
        cash: 5000,
        goldGrams: 0,
        silverGrams: 0,
        investments: 0,
        businessGoods: 0,
        moneyOwedToYou: 0,
        shortTermDebts: 1000,
      },
      goldPricePerGram: 88, // Gold Nisab = 85 * 88 = 7480
      silverPricePerGram: 1.05,
      nisabStandard: "gold",
    });

    assert.equal(summary.goldNisabValue, 7480);
    assert.equal(summary.netZakatableWealth, 4000);
    assert.equal(summary.isEligible, false);
    assert.equal(summary.zakatDue, 0);
  });

  it("computes 2.5% Zakat on net wealth at or above Nisab plus Fitrana and Fidyah", () => {
    const summary = calculateZakatSummary({
      assets: {
        cash: 10000,
        goldGrams: 20, // 20 * 100 = 2000
        silverGrams: 0,
        investments: 3000,
        businessGoods: 0,
        moneyOwedToYou: 0,
        shortTermDebts: 2000,
      },
      goldPricePerGram: 100, // Nisab = 8500; Net = 13000
      silverPricePerGram: 1.2,
      nisabStandard: "gold",
      householdMembers: 5,
      fitranaPerPerson: 12,
      missedFastDays: 3,
    });

    assert.equal(summary.netZakatableWealth, 13000);
    assert.equal(summary.isEligible, true);
    assert.equal(summary.zakatDue, 325); // 2.5% of 13000
    assert.equal(summary.totalFitrana, 60);
    assert.equal(summary.totalFidyah, 36);
  });
});

describe("Quran Bismillah Deduplication & Tajweed Integrity", () => {
  it("contains all 114 Surahs in canonical order", () => {
    assert.equal(SURAH_LIST.length, 114);
    assert.equal(SURAH_LIST[0].transliteration, "Al-Fatihah");
    assert.equal(SURAH_LIST[113].transliteration, "An-Nas");
  });

  it("strips leading Bismillah from verse 1 of Surahs 2-114 (except 9) across Uthmani, Simple, and Tajweed", () => {
    const uthmaniKahf =
      "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ ٱلْحَمْدُ لِلَّهِ ٱلَّذِىٓ أَنزَلَ عَلَىٰ عَبْدِهِ ٱلْكِتَـٰبَ";
    assert.equal(
      stripLeadingBismillah(uthmaniKahf, 18, 1),
      "ٱلْحَمْدُ لِلَّهِ ٱلَّذِىٓ أَنزَلَ عَلَىٰ عَبْدِهِ ٱلْكِتَـٰبَ"
    );

    const simpleKahf =
      "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ الْحَمْدُ لِلَّهِ الَّذِي أَنزَلَ";
    assert.equal(stripLeadingBismillah(simpleKahf, 18, 1), "الْحَمْدُ لِلَّهِ الَّذِي أَنزَلَ");

    const tajweedKahf =
      "بِسْمِ [h:1[ٱ]للَّهِ [h:2[ٱ][l[ل]رَّحْمَ[n[ـٰ]نِ [h:3[ٱ][l[ل]رَّح[p[ِي]مِ [h:4[ٱ]لْحَمْدُ لِلَّهِ";
    assert.equal(stripLeadingBismillah(tajweedKahf, 18, 1), "[h:4[ٱ]لْحَمْدُ لِلَّهِ");

    // Must preserve Surah 1 (Al-Fatihah) and Surah 9 (At-Tawbah) and non-first verses (e.g. 27:30)
    const fatihah1 = "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ";
    assert.equal(stripLeadingBismillah(fatihah1, 1, 1), fatihah1);
    assert.equal(stripLeadingBismillah(uthmaniKahf, 9, 1), uthmaniKahf);
    assert.equal(stripLeadingBismillah(uthmaniKahf, 27, 30), uthmaniKahf);
  });

  it("enforces color-only Tajweed classes so Arabic cursive letter joins never break", () => {
    assert.equal(TAJWEED_RULES.q.name, "Qalqalah");
    assert.ok(TAJWEED_RULES.a, "Idgham with Ghunnah code 'a' must be registered");
    for (const rule of Object.values(TAJWEED_RULES)) {
      assert.doesNotMatch(
        rule.colorClass,
        /font-(semibold|bold|medium|extrabold)|opacity-/,
        `Rule ${rule.code} (${rule.name}) must use color-only classes without weight or opacity changes`
      );
      assert.match(rule.colorClass, /^text-/);
    }
  });

  it("maps all 30 Juz to true canonical Surah:Ayah boundaries including Juz 2 and Juz 5", () => {
    assert.equal(JUZ_DATA.length, 30);
    assert.deepEqual(
      { s: JUZ_DATA[1].startSurah, a: JUZ_DATA[1].startAyah },
      { s: 2, a: 142 }
    );
    assert.deepEqual(
      { s: JUZ_DATA[4].startSurah, a: JUZ_DATA[4].startAyah },
      { s: 4, a: 24 }
    );
    assert.equal(isSurahInJuz(2, 2), true);
    assert.equal(isSurahInJuz(4, 5), true);
    assert.equal(isSurahInJuz(1, 2), false);
    for (let j = 1; j <= 30; j++) {
      const matches = SURAH_LIST.filter((s) => isSurahInJuz(s.number, j));
      assert.ok(matches.length >= 1, `Juz ${j} must match at least 1 Surah`);
    }
  });

  it("contains valid 11-character YouTube IDs and matching thumbnails in Media Hub", () => {
    assert.ok(CURATED_MEDIA.length >= 8);
    for (const item of CURATED_MEDIA) {
      assert.match(item.youtubeId || "", /^[a-zA-Z0-9_-]{11}$/);
      assert.ok(item.thumbnailUrl.includes(item.youtubeId || ""));
    }
  });

  it("strips nested Tajweed bracket tags and formats Arabic-Indic digits and audio URLs", () => {
    const tagged = "بِسْمِ [h:1[ٱ]للَّهِ [h:2[ٱ][l[ل]رَّحْمَ[n[ـٰ]نِ";
    assert.equal(stripTajweedTags(tagged), "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ");
    assert.equal(toArabicIndicDigits(286), "٢٨٦");
    assert.equal(getAyahAudioUrl(9, 0, "alafasy"), "");
    assert.match(getAyahAudioUrl(18, 0, "alafasy"), /\/018000\.mp3$/);
    assert.match(getAyahAudioUrl(18, 1, "alafasy"), /\/018001\.mp3$/);
  });
});

describe("Portable JSON Backup Validation", () => {
  const store = new Map<string, string>();

  beforeEach(() => {
    store.clear();
    const mockStorage = {
      get length() {
        return store.size;
      },
      key(index: number) {
        return Array.from(store.keys())[index] ?? null;
      },
      getItem(k: string) {
        return store.has(k) ? store.get(k)! : null;
      },
      setItem(k: string, v: string) {
        store.set(k, String(v));
      },
      removeItem(k: string) {
        store.delete(k);
      },
      clear() {
        store.clear();
      },
    };
    Object.defineProperty(globalThis, "window", {
      value: { localStorage: mockStorage },
      configurable: true,
      writable: true,
    });
    Object.defineProperty(globalThis, "localStorage", {
      value: mockStorage,
      configurable: true,
      writable: true,
    });
  });

  it("rejects empty, oversized, or malformed backup payloads", () => {
    assert.throws(() => importNoorBackupJson(""), /empty or exceeds/);
    assert.throws(() => importNoorBackupJson("x".repeat(600 * 1024)), /512 KB/);
    assert.throws(
      () => importNoorBackupJson(JSON.stringify({ app: "other-app", entries: {} })),
      /Invalid Noor backup/
    );
  });

  it("exports and restores only safe noor_ preference keys while excluding bulky surah caches", () => {
    store.set("noor_method", "Egyptian");
    store.set("noor_quran_notes_v1", JSON.stringify({ "1:1": { surahNumber: 1, ayahNumber: 1, text: "Test", updatedAt: 1 } }));
    store.set("noor_surah_text_v2_18", "huge-cached-text");
    store.set("noor_wbw_v1_1", "huge-wbw-cache");
    store.set("unrelated_token", "secret");

    const exported = exportNoorBackupJson();
    store.clear();

    const injectedPayload = JSON.parse(exported);
    injectedPayload.entries.unrelated_key = "ignored";
    injectedPayload.entries.noor_surah_text_v2_1 = "ignored";
    injectedPayload.entries.noor_wbw_v1_2 = "ignored";

    const result = importNoorBackupJson(JSON.stringify(injectedPayload));
    assert.equal(result.restoredKeys, 2);
    assert.equal(store.get("noor_method"), "Egyptian");
    assert.ok(store.has("noor_quran_notes_v1"));
    assert.equal(store.has("unrelated_key"), false);
    assert.equal(store.has("noor_surah_text_v2_1"), false);
    assert.equal(store.has("noor_wbw_v1_2"), false);
  });
});

describe("Phase 7 Daily Worship Core (Monthly Timetable, Solar Qibla, Hisn Adhkar & Muezzin Voices)", () => {
  it("generates full offline monthly prayer timetable and valid CSV export", () => {
    const location = {
      latitude: 6.5244,
      longitude: 3.3792,
      city: "Lagos",
      country: "Nigeria",
    };
    const rows = generateMonthlyPrayerSchedule(
      location,
      2026,
      3, // April (0-indexed -> 30 days)
      "Egyptian",
      "shafi",
      "MiddleOfTheNight",
      { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
      0
    );
    assert.equal(rows.length, 30);
    for (const r of rows) {
      assert.ok(r.dayNumber >= 1 && r.dayNumber <= 30);
      assert.match(r.dateKey, /^2026-04-\d{2}$/);
      assert.ok(r.hijriShort.length > 0);
      assert.ok(r.imsak.length > 0 && r.fajr.length > 0 && r.sunrise.length > 0);
      assert.ok(r.dhuhr.length > 0 && r.asr.length > 0 && r.maghrib.length > 0 && r.isha.length > 0);
    }

    const csv = scheduleToCsv(rows, location, "April 2026");
    const lines = csv.trim().split("\n");
    assert.equal(lines.length, 32); // 1 comment header + 1 column header + 30 rows
    assert.match(lines[1], /^Date,Day,Hijri,Imsak \(-10m\),Fajr,Sunrise,Dhuhr,Asr,Maghrib,Isha$/);
  });

  it("computes accurate offline solar azimuth and compass-free Qibla guidance", () => {
    // Solar noon in London on Vernal Equinox -> Sun due South (~180°)
    const londonNoon = calculateSolarPosition(51.5074, -0.1278, new Date("2026-03-20T12:08:00Z"));
    assert.equal(londonNoon.isDaylight, true);
    assert.ok(
      londonNoon.azimuthDeg > 170 && londonNoon.azimuthDeg < 190,
      `Expected London noon azimuth near 180°, got ${londonNoon.azimuthDeg}`
    );

    // Solar noon in Sydney on Vernal Equinox -> Sun due North (~0°/360°)
    const sydneyNoon = calculateSolarPosition(-33.8688, 151.2093, new Date("2026-03-20T02:02:00Z"));
    assert.equal(sydneyNoon.isDaylight, true);
    assert.ok(
      sydneyNoon.azimuthDeg < 15 || sydneyNoon.azimuthDeg > 345,
      `Expected Sydney noon azimuth near North, got ${sydneyNoon.azimuthDeg}`
    );

    const guidance = getSolarQiblaGuidance(51.5074, -0.1278, new Date("2026-03-20T12:08:00Z"));
    assert.equal(guidance.isDaylight, true);
    assert.ok(guidance.turnFromSunDeg >= 0 && guidance.turnFromSunDeg <= 180);
    assert.match(guidance.guidanceText, /Face the sun/i);
  });

  it("ships 12 authentic Adhkar categories including 8 Hisn al-Muslim daily situations and valid Quran audio refs", () => {
    assert.equal(ADHKAR_CATEGORIES.length, 12);
    assert.equal(HISN_DAILY_CATEGORIES.length, 8);
    const totalItems = ADHKAR_CATEGORIES.reduce((n, cat) => n + cat.items.length, 0);
    assert.ok(totalItems >= 110, `Expected >= 110 total main Adhkar items, got ${totalItems}`);
    const seenIds = new Set<string>();
    const byId = new Map(ADHKAR_CATEGORIES.map((c) => [c.id, c]));
    assert.ok((byId.get("morning")?.items.length ?? 0) >= 20);
    assert.ok((byId.get("evening")?.items.length ?? 0) >= 16);
    assert.ok((byId.get("after-salah")?.items.length ?? 0) >= 10);
    assert.ok((byId.get("sleep")?.items.length ?? 0) >= 10);
    let quranRefCount = 0;
    for (const cat of ADHKAR_CATEGORIES) {
      assert.ok(cat.items.length >= 3, `Category ${cat.id} must have >= 3 authentic items`);
      for (const item of cat.items) {
        assert.ok(!seenIds.has(item.id), `Duplicate dhikr id: ${item.id}`);
        seenIds.add(item.id);
        assert.ok(item.arabic.length > 0);
        assert.ok(!item.arabic.includes("((") && !item.arabic.includes("))"), `Unclean arabic wrapper in ${item.id}`);
        assert.ok(item.transliteration.trim().length > 0, `Missing transliteration in ${item.id}`);
        assert.ok(item.reference.length > 0);
        if (item.quranAudioRef) {
          quranRefCount++;
          for (const ref of item.quranAudioRef) {
            assert.ok(ref.surah >= 1 && ref.surah <= 114);
            assert.ok(ref.ayah >= 1);
          }
        }
      }
    }
    assert.ok(quranRefCount >= 5, `Expected >= 5 Quranic Adhkar items with audio refs, got ${quranRefCount}`);
  });

  it("exposes verified open-license bundled Athan voices, extended Muezzin library, and offline synthesized chime fallback", () => {
    assert.equal(ATHAN_VOICES.length, 11);
    const chime = ATHAN_VOICES.find((v) => v.id === "chime");
    assert.ok(chime && chime.url === null && chime.isBundledOffline);
    const bundledVoices = ATHAN_VOICES.filter((v) => v.isBundledOffline && v.url !== null);
    assert.equal(bundledVoices.length, 4);
    for (const v of bundledVoices) {
      assert.match(v.url || "", /^\.\/audio\/athan_[a-z]+\.m4a$/);
      const fileName = path.basename(v.url || "");
      assert.ok(
        fs.existsSync(path.join(process.cwd(), "public", "audio", fileName)),
        `Missing web audio file: public/audio/${fileName}`
      );
      assert.ok(
        fs.existsSync(path.join(process.cwd(), "android", "app", "src", "main", "res", "raw", fileName)),
        `Missing Android raw audio file: android/app/src/main/res/raw/${fileName}`
      );
    }
    const extendedVoices = ATHAN_VOICES.filter((v) => !v.isBundledOffline);
    assert.equal(extendedVoices.length, 6);
    for (const v of extendedVoices) {
      assert.match(v.url || "", /^https:\/\/archive\.org\/download\/.+/);
    }
    assert.equal(DEDICATED_FAJR_ATHAN.url, "./audio/athan_fajr.m4a");
    assert.ok(fs.existsSync(path.join(process.cwd(), "public", "audio", "athan_fajr.m4a")));
    assert.ok(
      fs.existsSync(path.join(process.cwd(), "android", "app", "src", "main", "res", "raw", "athan_fajr.m4a"))
    );

    const iosAppDir = path.join(process.cwd(), "ios", "App", "App");
    assert.equal(fs.existsSync(path.join(iosAppDir, "athan.wav")), false);
    const iosPbxproj = fs.readFileSync(
      path.join(process.cwd(), "ios", "App", "App.xcodeproj", "project.pbxproj"),
      "utf8"
    );
    for (const iosClip of [
      "athan_makkah.caf",
      "athan_madinah.caf",
      "athan_classic.caf",
      "athan_fajr.caf",
      "athan_chime.caf",
      "athan_takbir.caf",
    ]) {
      assert.ok(
        fs.existsSync(path.join(iosAppDir, iosClip)),
        `Missing iOS notification clip: ios/App/App/${iosClip}`
      );
      assert.ok(
        iosPbxproj.includes(`${iosClip} in Resources`),
        `iOS Xcode project does not bundle ${iosClip} in Resources`
      );
    }
    const iosPlist = fs.readFileSync(path.join(iosAppDir, "Info.plist"), "utf8");
    assert.match(iosPlist, /<key>UIBackgroundModes<\/key>[\s\S]*?<string>audio<\/string>/);
    const deploymentTargets = iosPbxproj.match(/IPHONEOS_DEPLOYMENT_TARGET = ([^;]+);/g) ?? [];
    assert.ok(deploymentTargets.length >= 4, "Expected all Debug/Release iOS deployment targets");
    for (const target of deploymentTargets) {
      assert.equal(target, "IPHONEOS_DEPLOYMENT_TARGET = 16.0;");
    }
    const capSpmPackage = fs.readFileSync(
      path.join(process.cwd(), "ios", "App", "CapApp-SPM", "Package.swift"),
      "utf8"
    );
    assert.match(capSpmPackage, /platforms:\s*\[\.iOS\(\.v16\)\]/);
  });
});

describe("Phase 8 Deep Quran & Study Suite (Search, Notes, Madani Pages, Word-by-Word, Hifdh & Haram Taraweeh)", () => {
  it("parses valid Surah:Ayah references and rejects out-of-bounds references", () => {
    assert.deepEqual(parseVerseReference("2:255"), { surah: 2, ayah: 255 });
    assert.deepEqual(parseVerseReference("Surah 18:10"), { surah: 18, ayah: 10 });
    assert.deepEqual(parseVerseReference("112 4"), { surah: 112, ayah: 4 });
    assert.equal(parseVerseReference("1:8"), null); // Al-Fatihah only has 7 ayahs
    assert.equal(parseVerseReference("115:1"), null); // Only 114 surahs
    assert.equal(parseVerseReference("mercy"), null);
  });

  it("performs diacritic-insensitive Arabic and English offline verse search across local Surahs", () => {
    assert.equal(normalizeArabicForSearch("بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ"), "بسم الله الرحمن الرحيم");
    assert.equal(normalizeArabicForSearch("قُلْ هُوَ اللَّهُ أَحَدٌ"), "قل هو الله احد");

    const localEntries = Object.entries(OFFLINE_SURAHS).map(([s, ayahs]) => ({
      surahNumber: parseInt(s, 10),
      ayahs,
    }));

    const englishHits = searchOfflineAyahCollection("Eternal Refuge", localEntries);
    assert.ok(englishHits.some((h) => h.surahNumber === 112 && h.ayahNumber === 2 && h.source === "offline"));

    const arabicHits = searchOfflineAyahCollection("الله الصمد", localEntries);
    assert.ok(arabicHits.some((h) => h.surahNumber === 112 && h.ayahNumber === 2));

    const refHits = searchOfflineAyahCollection("2:255", localEntries);
    assert.equal(refHits[0]?.surahNumber, 2);
    assert.equal(refHits[0]?.ayahNumber, 255);
    assert.equal(refHits[0]?.source, "reference");
  });

  it("manages Hifdh repeat delay, Auto-Scroll speed, Madani 604-page markers, bookmark folders, and private notes", () => {
    assert.equal(clampHifzDelay(-3), 0);
    assert.equal(clampHifzDelay(4.6), 5);
    assert.equal(clampHifzDelay(25), 10);

    assert.equal(autoScrollPixelsPerSecond("off"), 0);
    assert.ok(autoScrollPixelsPerSecond("slow") > 0);
    assert.ok(autoScrollPixelsPerSecond("fast") > autoScrollPixelsPerSecond("medium"));

    assert.equal(getAyahMadaniPage(1, { page: undefined }), 1);
    assert.equal(getAyahMadaniPage(112, { page: undefined }), 604);
    assert.equal(getAyahMadaniPage(2, { page: 42 }), 42);

    assert.equal(normalizeBookmarkFolder("  Duas  "), "Duas");
    assert.equal(normalizeBookmarkFolder("   "), "General");

    const notes1 = upsertVerseNote({}, 2, 255, "  Ayat al-Kursi nightly protection  ", "Al-Baqarah", 1000);
    assert.equal(notes1[getNoteKey(2, 255)]?.text, "Ayat al-Kursi nightly protection");
    const notes2 = upsertVerseNote(notes1, 2, 255, "   ", "Al-Baqarah", 2000);
    assert.equal(notes2[getNoteKey(2, 255)], undefined);
  });

  it("parses Quran.com v4 Word-by-Word payload and resolves word audio URLs", () => {
    assert.equal(
      resolveQuranComAudioUrl("wbw/001_001_001.mp3"),
      "https://audio.qurancdn.com/wbw/001_001_001.mp3"
    );
    const parsed = parseQuranComWordsResponse({
      verses: [
        {
          verse_number: 1,
          words: [
            {
              position: 1,
              char_type_name: "word",
              text_uthmani: "بِسْمِ",
              audio_url: "wbw/001_001_001.mp3",
              translation: { text: "In (the) name" },
              transliteration: { text: "bis'mi" },
            },
            {
              position: 2,
              char_type_name: "end",
              text_uthmani: "١",
              audio_url: null,
            },
          ],
        },
      ],
    });
    assert.equal(parsed[1]?.length, 1);
    assert.equal(parsed[1][0].textUthmani, "بِسْمِ");
    assert.equal(parsed[1][0].translation, "In (the) name");
    assert.equal(parsed[1][0].audioUrl, "https://audio.qurancdn.com/wbw/001_001_001.mp3");
  });

  it("distinguishes Ali Jaber (Haram Taraweeh) full-Surah playback from Ali Jaber (Studio) Murattal", () => {
    assert.equal(isFullSurahReciter("ali_jaber_haram"), true);
    assert.equal(isFullSurahReciter("ali_jaber"), false);
    assert.equal(isFullSurahReciter("alafasy"), false);
    assert.equal(
      getSurahAudioUrl(18, "ali_jaber_haram"),
      "https://archive.org/download/ali-jaber_202205/018.mp3"
    );
  });
});

describe("Phase 9 Lifestyle Tools, Creative Studio, Media & Localization", () => {
  it("performs accurate two-way Hijri <-> Gregorian conversion and valid .ics calendar export", () => {
    const sampleDate = new Date(2026, 2, 20); // March 20, 2026
    const hijri = getHijriDate(sampleDate, 0);
    const roundTrip = hijriToGregorian(hijri.year, hijri.month, hijri.day, 0);
    assert.ok(roundTrip !== null);
    assert.equal(roundTrip.getFullYear(), 2026);
    assert.equal(roundTrip.getMonth(), 2);
    assert.equal(roundTrip.getDate(), 20);

    const nextRamadan = findNextIslamicEventDate(9, 1, sampleDate, 0);
    assert.ok(nextRamadan !== null && nextRamadan.daysRemaining >= 0 && nextRamadan.daysRemaining <= 366);

    const ics = generateIslamicEventsIcs(ISLAMIC_EVENTS.slice(0, 2), sampleDate, 0);
    assert.ok(ics.includes("BEGIN:VCALENDAR"));
    assert.ok(ics.includes("BEGIN:VEVENT"));
    assert.ok(ics.includes("DTSTART;VALUE=DATE:"));
    assert.ok(ics.includes("END:VCALENDAR"));
  });

  it("migrates legacy fasting logs and summarizes Ramadan, Sunnah, Shawwal, and Qaza counts", () => {
    const migrated = migrateLegacyFastingLogs({
      "2026-03-01": true,
      "2026-03-02": false,
    });
    assert.equal(migrated.logs["2026-03-01"], "sunnah");
    assert.equal(migrated.logs["2026-03-02"], undefined);

    const summary = summarizeFastingStore({
      logs: {
        "2026-03-01": "ramadan",
        "2026-04-02": "shawwal",
        "2026-04-03": "shawwal",
        "2026-04-05": "qaza",
      },
      qazaOwedTarget: 5,
    });
    assert.equal(summary.totalFasted, 4);
    assert.equal(summary.shawwalCount, 2);
    assert.equal(summary.qazaCompletedCount, 1);
    assert.equal(summary.qazaRemaining, 4);
  });

  it("computes multi-karat pure gold grams and Zakat partial payout progress", () => {
    // 24g of 24K + 24g of 18K (18g pure) + 24g of 21K (21g pure) + 24g of 22K (22g pure) = 85g pure gold
    const pure = calculatePureGoldGrams({ k24: 24, k22: 24, k21: 24, k18: 24 });
    assert.equal(pure, 85);

    const payoutSummary = summarizeZakatPayouts(850, [
      { id: "1", date: "2026-03-10", amount: 300, recipient: "Food Bank" },
      { id: "2", date: "2026-03-15", amount: 125, recipient: "Orphan Fund" },
    ]);
    assert.equal(payoutSummary.totalPaid, 425);
    assert.equal(payoutSummary.remainingDue, 425);
    assert.equal(payoutSummary.percentPaid, 50);
  });

  it("extracts YouTube video IDs cleanly and exposes verified direct MP3 Quran radio streams", () => {
    assert.equal(extractYouTubeVideoId("https://www.youtube.com/watch?v=yUvp5FblDl4&t=12s"), "yUvp5FblDl4");
    assert.equal(extractYouTubeVideoId("https://youtu.be/ifGIMi82aFE"), "ifGIMi82aFE");
    assert.equal(extractYouTubeVideoId("https://www.youtube.com/shorts/6rXG_fPTbl8"), "6rXG_fPTbl8");
    assert.equal(extractYouTubeVideoId("not-a-valid-url"), null);

    assert.ok(QURAN_RADIO_STREAMS.length >= 4);
    for (const ch of QURAN_RADIO_STREAMS) {
      assert.match(ch.streamUrl, /^https:\/\/server\d+\.mp3quran\.net\/.+\.mp3$/);
    }
  });

  it("provides six UI dictionaries (en/ar/fr/ur/id/tr) with matching keys", () => {
    assert.equal(SUPPORTED_UI_LANGUAGES.length, 6);
    assert.equal(getLanguageDirection("ar"), "rtl");
    assert.equal(getLanguageDirection("ur"), "rtl");
    assert.equal(getLanguageDirection("en"), "ltr");
    assert.equal(getLanguageDirection("fr"), "ltr");
    assert.equal(getLanguageDirection("id"), "ltr");
    assert.equal(getLanguageDirection("tr"), "ltr");

    const en = getTranslations("en");
    const ar = getTranslations("ar");
    const fr = getTranslations("fr");
    assert.equal(ar.navPrayer, "الصلاة");
    assert.equal(fr.navPrayer, "Prière");
    assert.deepEqual(Object.keys(en).sort(), Object.keys(ar).sort());
    assert.deepEqual(Object.keys(en).sort(), Object.keys(fr).sort());
    for (const lang of ["ur", "id", "tr"] as const) {
      assert.deepEqual(
        Object.keys(getTranslations(lang)).sort(),
        Object.keys(en).sort(),
        `${lang} dictionary key mismatch`
      );
    }
  });

  it("exposes 4 scholarly English Tafsir editions and cleans raw Tafsir HTML cleanly", () => {
    assert.equal(ENGLISH_TAFSIR_EDITIONS.length, 4);
    assert.equal(isEnglishTafsirEditionId("en-tafsir-al-mukhtasar"), true);
    assert.equal(isEnglishTafsirEditionId("en-tafisr-ibn-kathir"), true);
    assert.equal(isEnglishTafsirEditionId("en-tafsir-maarif-ul-quran"), true);
    assert.equal(isEnglishTafsirEditionId("en-al-jalalayn"), true);
    assert.equal(isEnglishTafsirEditionId("unknown-edition"), false);

    const cleaned = cleanTafsirText(
      "<h2>Virtues</h2><p>First &amp; second.<br/>Line two &quot;quoted&quot;.</p>"
    );
    assert.equal(cleaned, 'Virtues\n\nFirst & second.\nLine two "quoted".');
  });
});

describe("Ibadah Focus, Card Meme Studio, Media Hub & Fasting Notes", () => {
  it("validates, hashes, and verifies Focus PINs without storing plaintext", async () => {
    assert.equal(isValidFocusPin("123"), false);
    assert.equal(isValidFocusPin("1234"), true);
    assert.equal(isValidFocusPin("123456"), true);
    assert.equal(isValidFocusPin("1234567"), false);
    assert.equal(isValidFocusPin("12ab"), false);

    const salt = generateFocusSalt();
    const hash = await hashFocusPin("4829", salt);
    assert.notEqual(hash, "4829");
    assert.ok(hash.length >= 16);
    assert.equal(await verifyFocusPin("4829", { pinHash: hash, pinSalt: salt }), true);
    assert.equal(await verifyFocusPin("1111", { pinHash: hash, pinSalt: salt }), false);
  });

  it("evaluates Focus schedules accurately for always, custom, overnight, and fasting hours", () => {
    assert.equal(isWithinFocusSchedule({ type: "always" }, new Date()), true);

    const noon = new Date("2026-03-04T12:30:00"); // Wednesday
    const night = new Date("2026-03-04T23:30:00");
    const fajr = new Date("2026-03-04T05:15:00");
    const maghrib = new Date("2026-03-04T18:20:00");

    assert.equal(isWithinFocusSchedule({ type: "ramadan-hours" }, noon, fajr, maghrib), true);
    assert.equal(isWithinFocusSchedule({ type: "ramadan-hours" }, night, fajr, maghrib), false);
    assert.equal(isWithinFocusSchedule({ type: "ramadan-hours" }, noon, null, null), false);

    assert.equal(
      isWithinFocusSchedule(
        { type: "scheduled", startTime: "09:00", endTime: "17:00", days: [3] },
        noon
      ),
      true
    );
    assert.equal(
      isWithinFocusSchedule(
        { type: "scheduled", startTime: "09:00", endTime: "17:00", days: [0, 6] },
        noon
      ),
      false
    );
    assert.equal(
      isWithinFocusSchedule(
        { type: "scheduled", startTime: "22:00", endTime: "05:00" },
        night
      ),
      true
    );

    assert.equal(formatFocusTimer(90), "01:30");
    assert.equal(formatFocusTimer(3661), "01:01:01");
  });

  it("exposes meme layouts, stickers, and non-repeating random suggestions", () => {
    assert.equal(MEME_LAYOUT_FORMATS.length, 5);
    assert.equal(MEME_STICKER_OPTIONS.length, 6);
    assert.equal(MEME_TEXT_SUGGESTIONS.top.length, 10);
    assert.equal(MEME_TEXT_SUGGESTIONS.bottom.length, 10);

    const firstTop = MEME_TEXT_SUGGESTIONS.top[0];
    const next = getRandomMemeSuggestion(firstTop, () => 0);
    assert.notEqual(next.top, firstTop);
    assert.ok(next.bottom.length > 0);

    const dialogue = getRandomDialogueSuggestion(MEME_TEXT_SUGGESTIONS.dialogue[0][0], () => 0);
    assert.equal(dialogue.length, 4);
    assert.notEqual(dialogue[0], MEME_TEXT_SUGGESTIONS.dialogue[0][0]);
  });

  it("tracks recently played media, validates direct HTTPS audio, and leads with Nigerian Sunni scholars", () => {
    assert.ok(NIGERIAN_SUNNI_SCHOLARS.length >= 6);
    assert.ok(GLOBAL_SUNNI_SCHOLARS.length >= 5);
    assert.equal(POPULAR_SPEAKERS[0].region, "nigeria");
    assert.equal(POPULAR_SPEAKERS[NIGERIAN_SUNNI_SCHOLARS.length - 1].region, "nigeria");
    assert.equal(POPULAR_SPEAKERS[NIGERIAN_SUNNI_SCHOLARS.length].region, "global");
    assert.equal(CURATED_MEDIA[0].id, "ng-1");
    for (const item of CURATED_MEDIA) {
      assert.equal(isApprovedSunniMediaItem(item), true, `Unapproved item in curated media: ${item.id}`);
    }
    const scoped = buildScholarScopedSearchLinks("Zakat", "Isa Ali Pantami", "nigeria");
    assert.equal(scoped.length, 11);
    assert.deepEqual(
      scoped.map((l) => l.id),
      [
        "youtube",
        "facebook",
        "tiktok",
        "mixlr",
        "instagram",
        "x",
        "telegram",
        "audiomack",
        "soundcloud",
        "spotify",
        "web",
      ]
    );
    for (const link of scoped) {
      assert.ok(decodeURIComponent(link.url).includes("Isa Ali Pantami"), `${link.id} missing scholar scope`);
      assert.match(link.url, /^https:\/\//);
    }
    const groupScoped = buildScholarScopedSearchLinks("Ramadan", "", "nigeria");
    assert.ok(decodeURIComponent(groupScoped[0].url).includes("Jafar Mahmud Adam"));
    assert.equal(SUNNI_SCHOLAR_DIRECTORY.length, 40);
    assert.equal(NIGERIAN_SUNNI_SCHOLARS.length, 34);
    assert.equal(GLOBAL_SUNNI_SCHOLARS.length, 6);
    assert.equal(new Set(SUNNI_SCHOLAR_DIRECTORY.map((s) => s.id)).size, 40);
    assert.deepEqual(
      sanitizeSelectedScholarIds(["non-sunni-fake", "spk-ng-jafar", "spk-ng-jafar", 42]),
      ["spk-ng-jafar"]
    );
    assert.deepEqual(sanitizeSelectedScholarIds([]), DEFAULT_SELECTED_SCHOLAR_IDS);
    assert.deepEqual(sanitizeSelectedScholarIds("bad"), DEFAULT_SELECTED_SCHOLAR_IDS);
    assert.ok(filterSunniScholars("yoruba", "nigeria").length >= 8);
    assert.ok(filterSunniScholars("kano", "ahlus-sunnah").length >= 4);
    assert.equal(filterSunniScholars("", "jibwis").length, 5);
    const custom = createCustomScholar({
      name: "  Dr. Bilal   Philips ",
      region: "global",
      language: "English",
      badge: "Aqeedah",
    });
    assert.ok(custom);
    assert.equal(custom.name, "Dr. Bilal Philips");
    assert.equal(custom.isCustom, true);
    assert.equal(createCustomScholar({ name: "x" }), null);
    const sanitizedCustom = sanitizeCustomScholars([
      custom,
      { name: "Dr. Bilal Philips" },
      { name: "ab" },
      null,
    ]);
    assert.equal(sanitizedCustom.length, 1);
    assert.deepEqual(
      sanitizeSelectedScholarIds(["non-sunni-fake", custom.id], sanitizedCustom),
      [custom.id]
    );
    assert.equal(filterSunniScholars("bilal", "custom", [], sanitizedCustom).length, 1);
    assert.equal(
      isApprovedSunniMediaItem(
        {
          id: "ext-1",
          title: "Foundations of Faith",
          speakerOrArtist: "Dr. Bilal Philips",
          category: "lectures",
          duration: "Lecture",
          thumbnailUrl: "",
          description: "",
        },
        sanitizedCustom
      ),
      true
    );
    assert.ok(POPULAR_SPEAKERS.length >= 12);
    assert.ok(POPULAR_RECITERS.length >= 4);
    assert.ok(CURATED_MEDIA.some((m) => m.category === "documentaries" && m.youtubeId?.length === 11));
    assert.ok(CURATED_MEDIA.some((m) => m.category === "kids" && m.youtubeId?.length === 11));

    assert.equal(isValidDirectAudioUrl("https://server8.mp3quran.net/afs/018.mp3"), true);
    assert.equal(isValidDirectAudioUrl("http://insecure.example/audio.mp3"), false);
    assert.equal(isValidDirectAudioUrl("javascript:alert(1)"), false);

    let list = recordRecentlyPlayed([], { id: "m1", kind: "video" }, 100, 3);
    list = recordRecentlyPlayed(list, { id: "radio-kahf", kind: "radio" }, 200, 3);
    list = recordRecentlyPlayed(list, { id: "m1", kind: "video" }, 300, 3);
    assert.equal(list.length, 2);
    assert.equal(list[0].id, "m1");
    assert.equal(list[0].playedAt, 300);
    list = recordRecentlyPlayed(list, { id: "m2", kind: "video" }, 400, 2);
    assert.equal(list.length, 2);
    assert.equal(list[0].id, "m2");
  });

  it("saves, trims, caps, and clears per-day fasting notes", () => {
    const base = { logs: { "2026-03-01": "ramadan" as const }, qazaOwedTarget: 2, notes: {} };
    const withNote = setFastingDayNote(base, "2026-03-01", "  Felt energized today  ");
    assert.equal(withNote.notes?.["2026-03-01"], "Felt energized today");

    const capped = setFastingDayNote(withNote, "2026-03-02", "x".repeat(400));
    assert.equal(capped.notes?.["2026-03-02"]?.length, MAX_FASTING_NOTE_LENGTH);

    const cleared = setFastingDayNote(capped, "2026-03-01", "   ");
    assert.equal(cleared.notes?.["2026-03-01"], undefined);
    assert.equal(cleared.logs["2026-03-01"], "ramadan");
  });

  it("parses exact decimal, DMS, Google Maps, OSM, and geo coordinates and rejects invalid inputs", () => {
    const dec = parseCoordinateInput("6.5942, 3.3515");
    assert.ok(dec);
    assert.equal(dec.latitude.toFixed(4), "6.5942");
    assert.equal(dec.longitude.toFixed(4), "3.3515");

    const hemi = parseCoordinateInput("33.8688° S, 151.2093° E");
    assert.ok(hemi);
    assert.equal(hemi.latitude.toFixed(4), "-33.8688");
    assert.equal(hemi.longitude.toFixed(4), "151.2093");

    const dms = parseCoordinateInput('21°25\'21"N 39°49\'34"E');
    assert.ok(dms);
    assert.ok(Math.abs(dms.latitude - 21.4225) < 0.001);
    assert.ok(Math.abs(dms.longitude - 39.8261) < 0.001);

    const gmapsAt = parseCoordinateInput(
      "https://www.google.com/maps/place/Kaaba/@21.4225,39.8262,17z"
    );
    assert.deepEqual(gmapsAt, { latitude: 21.4225, longitude: 39.8262 });

    const gmapsQ = parseCoordinateInput("https://maps.google.com/?q=9.0765,7.3986");
    assert.deepEqual(gmapsQ, { latitude: 9.0765, longitude: 7.3986 });

    const osm = parseCoordinateInput("https://www.openstreetmap.org/#map=16/51.5074/-0.1278");
    assert.deepEqual(osm, { latitude: 51.5074, longitude: -0.1278 });

    const geoUri = parseCoordinateInput("geo:6.5244,3.3792");
    assert.deepEqual(geoUri, { latitude: 6.5244, longitude: 3.3792 });

    assert.equal(parseCoordinateInput("95.0, 3.0"), null);
    assert.equal(parseCoordinateInput("6.5, 190.0"), null);
    assert.equal(parseCoordinateInput("Abuja Nigeria"), null);
  });

  it("manages saved specific locations cleanly and adjusts prayer times with exact coordinates", () => {
    const home = {
      city: "Abuja",
      country: "Nigeria",
      label: "Home (Wuse II)",
      latitude: 9.0765,
      longitude: 7.3986,
      source: "manual" as const,
    };
    let saved = upsertSavedLocation([], home);
    assert.equal(saved.length, 1);

    // Same label updates/replaces rather than duplicating
    saved = upsertSavedLocation(saved, { ...home, latitude: 9.08, longitude: 7.41 });
    assert.equal(saved.length, 1);
    assert.equal(saved[0].latitude, 9.08);

    // Cap at 10 pins
    for (let i = 0; i < 12; i++) {
      saved = upsertSavedLocation(saved, {
        city: `City ${i}`,
        country: "Country",
        latitude: i * 1.5,
        longitude: i * 2.1,
      });
    }
    assert.equal(saved.length, 10);

    const afterRemove = removeSavedLocation(saved, saved[0]);
    assert.equal(afterRemove.length, 9);

    // Verify shifting longitude adjusts exact solar prayer time
    const dt = new Date("2026-03-20T12:00:00Z");
    const west = new PrayerTimes(
      new Coordinates(9.0765, 7.0),
      dt,
      CalculationMethod.Egyptian()
    );
    const east = new PrayerTimes(
      new Coordinates(9.0765, 7.8),
      dt,
      CalculationMethod.Egyptian()
    );
    assert.ok(east.maghrib.getTime() < west.maghrib.getTime());
  });
});

describe("Hisn al-Muslim library data", () => {
  it("ships 132 chapters and 267 adhkar with Arabic, English and a valid repeat count", async () => {
    const { readFileSync } = await import("node:fs");
    const chapters = JSON.parse(
      readFileSync(new URL("../src/data/hisnLibrary.json", import.meta.url), "utf8")
    ) as { i: number; t: string; a: string; d: [string, string, number][] }[];

    assert.equal(chapters.length, 132);
    assert.equal(chapters.reduce((n, c) => n + c.d.length, 0), 267);
    assert.equal(new Set(chapters.map((c) => c.i)).size, 132);
    for (const c of chapters) {
      assert.ok(c.t.length > 0 && c.a.length > 0, `chapter ${c.i} is missing a title`);
      for (const [arabic, english, count] of c.d) {
        assert.match(arabic, /[\u0600-\u06FF]/, `chapter ${c.i} has non-Arabic text in the Arabic field`);
        assert.ok(english.length > 3, `chapter ${c.i} has empty English text`);
        assert.ok(Number.isInteger(count) && count >= 1, `chapter ${c.i} has an invalid count`);
      }
    }
  });
});

describe("Android system font scale helper", () => {
  it("clamps extreme OS font scales and caps combined Large-Text scaling", () => {
    assert.equal(clampSystemFontScale(Number.NaN), 1);
    assert.equal(clampSystemFontScale(0), 1);
    assert.equal(clampSystemFontScale(0.75), 0.9);
    assert.equal(clampSystemFontScale(1.15), 1.15);
    assert.equal(clampSystemFontScale(2.0), 1.35);

    assert.equal(computeEffectiveSystemScale(1.0, false), 1.0);
    assert.equal(computeEffectiveSystemScale(1.3, false), 1.3);
    assert.equal(computeEffectiveSystemScale(1.0, true), 1.0);
    assert.equal(computeEffectiveSystemScale(1.15, true), 1.15);
    assert.ok(computeEffectiveSystemScale(1.35, true) * 118.75 <= 143.5);
  });
});

describe("Unified Media Hub search helpers", () => {
  it("normalizes punctuation, hyphens, and whitespace for forgiving matching", () => {
    assert.equal(normalizeSearchText("  Al-Ma'idah "), "almaidah");
    assert.equal(normalizeSearchText("Ya-Sin"), "yasin");
    assert.equal(normalizeSearchText("Ali 'Imran"), "ali imran");
  });

  it("matches Quran Surahs by exact number, Surah prefix, transliteration, meaning, and Arabic", () => {
    assert.deepEqual(matchQuranSurahs(SURAH_LIST, "").length, 0);
    assert.deepEqual(matchQuranSurahs(SURAH_LIST, "a").length, 0);

    assert.deepEqual(
      matchQuranSurahs(SURAH_LIST, "1").map((s) => s.number),
      [1]
    );
    assert.deepEqual(
      matchQuranSurahs(SURAH_LIST, "surah 18").map((s) => s.number),
      [18]
    );
    assert.deepEqual(
      matchQuranSurahs(SURAH_LIST, "#114").map((s) => s.number),
      [114]
    );
    assert.ok(matchQuranSurahs(SURAH_LIST, "yasin").some((s) => s.number === 36));
    assert.ok(matchQuranSurahs(SURAH_LIST, "surah kahf").some((s) => s.number === 18));
    assert.ok(matchQuranSurahs(SURAH_LIST, "al mulk").some((s) => s.number === 67));
    assert.ok(matchQuranSurahs(SURAH_LIST, "almulk").some((s) => s.number === 67));
    assert.ok(matchQuranSurahs(SURAH_LIST, "the cow").some((s) => s.number === 2));
    assert.ok(matchQuranSurahs(SURAH_LIST, "الكهف").some((s) => s.number === 18));
    assert.ok(matchQuranSurahs(SURAH_LIST, "ق").some((s) => s.number === 50));
    assert.equal(matchQuranSurahs(SURAH_LIST, "nonexistentsurahxyz").length, 0);
  });

  it("matches direct Quran Radio channels and reciters without noisy 1-letter hits", () => {
    assert.equal(matchQuranRadioChannels(QURAN_RADIO_STREAMS, "").length, 0);
    assert.equal(matchQuranRadioChannels(QURAN_RADIO_STREAMS, "a").length, 0);
    assert.equal(matchQuranRadioChannels(QURAN_RADIO_STREAMS, "18").length, 0);
    assert.ok(matchQuranRadioChannels(QURAN_RADIO_STREAMS, "surah kahf").some((c) => c.id === "radio-kahf"));
    assert.ok(matchQuranRadioChannels(QURAN_RADIO_STREAMS, "husary").some((c) => c.id === "radio-baqarah"));
    assert.ok(matchQuranRadioChannels(QURAN_RADIO_STREAMS, "الملك").some((c) => c.id === "radio-mulk"));

    const sampleReciters = [
      { id: "alafasy", name: "Mishary Rashid Alafasy", arabicName: "مشاري راشد العفاسي" },
      { id: "husary", name: "Mahmoud Khalil Al-Husary", arabicName: "محمود خليل الحصري" },
    ];
    assert.equal(matchQuranReciters(sampleReciters, "").length, 0);
    assert.equal(matchQuranReciters(sampleReciters, "m").length, 0);
    assert.deepEqual(
      matchQuranReciters(sampleReciters, "husary").map((r) => r.id),
      ["husary"]
    );
    assert.deepEqual(
      matchQuranReciters(sampleReciters, "العفاسي").map((r) => r.id),
      ["alafasy"]
    );
  });
});

describe("Live Official YouTube Scholar RSS Feeds", () => {
  it("keeps the Worker allowlist strictly scoped to 10 verified Sunni & family channels", () => {
    assert.equal(APPROVED_SCHOLAR_CHANNELS.length, 10);
    const ngCount = APPROVED_SCHOLAR_CHANNELS.filter((c) => c.region === "nigeria").length;
    const glCount = APPROVED_SCHOLAR_CHANNELS.filter((c) => c.region === "global").length;
    assert.equal(ngCount, 6);
    assert.equal(glCount, 4);
    for (const ch of APPROVED_SCHOLAR_CHANNELS) {
      assert.match(ch.channelId, /^UC[a-zA-Z0-9_-]{22}$/);
    }
  });

  it("parses valid YouTube Atom XML entries and rejects malformed video IDs", () => {
    const channel = APPROVED_SCHOLAR_CHANNELS[0];
    const sampleXml = `<?xml version="1.0" encoding="UTF-8"?>
      <feed xmlns:yt="http://www.youtube.com/xml/schemas/2015">
        <entry>
          <yt:videoId>NY4wF_Vt-lQ</yt:videoId>
          <title>Tafsir &amp; Guidance &#8212; Lesson 1</title>
          <author><name>Official Channel</name></author>
          <published>2026-12-22T10:00:00+00:00</published>
        </entry>
        <entry>
          <yt:videoId>invalid-id</yt:videoId>
          <title>Should Be Ignored</title>
          <published>2026-12-22T10:00:00+00:00</published>
        </entry>
      </feed>`;
    assert.equal(decodeXmlEntities("A &amp; B &lt;C&gt; &#39;ok&#39;"), "A & B <C> 'ok'");
    const parsed = parseYouTubeAtomFeed(sampleXml, channel, 4);
    assert.equal(parsed.length, 1);
    assert.equal(parsed[0].videoId, "NY4wF_Vt-lQ");
    assert.equal(parsed[0].title, "Tafsir & Guidance — Lesson 1");
    assert.equal(parsed[0].channelSlug, channel.id);

    const sanitized = sanitizeLiveFeedItems([...parsed, { videoId: "bad", title: "x" }]);
    assert.equal(sanitized.length, 1);
    const media = toMediaItemFromLiveFeed(sanitized[0]);
    assert.equal(media.youtubeId, "NY4wF_Vt-lQ");
    assert.equal(media.thumbnailUrl, "https://i.ytimg.com/vi/NY4wF_Vt-lQ/hqdefault.jpg");
  });
});

describe("Quran Sleep Timer helpers", () => {
  it("clamps custom durations and computes wall-clock expiration timestamps", () => {
    assert.equal(clampSleepMinutes(0), 1);
    assert.equal(clampSleepMinutes(-10), 1);
    assert.equal(clampSleepMinutes(20.4), 20);
    assert.equal(clampSleepMinutes(500), 180);
    assert.equal(clampSleepMinutes(Number.NaN), 20);
    assert.equal(createSleepTimerEndMs(20, 1_000), 1_000 + 20 * 60 * 1000);
  });

  it("formats countdown labels and smoothly fades volume over the last 6 seconds", () => {
    assert.equal(formatSleepCountdown(20 * 60 * 1000), "20:00");
    assert.equal(formatSleepCountdown(61_200), "1:02");
    assert.equal(formatSleepCountdown(65 * 60 * 1000 + 5_000), "1:05:05");
    assert.equal(formatSleepCountdown(0), "0:00");

    assert.equal(computeFadeVolume(10_000, 6_000), 1);
    assert.equal(computeFadeVolume(3_000, 6_000), 0.5);
    assert.equal(computeFadeVolume(100, 6_000), 0.05);
    assert.equal(computeFadeVolume(0, 6_000), 0);
  });
});

describe("Adhan Alert Modes", () => {
  it("exposes notification, interruptible, and uninterruptible options in order with safe fallbacks", () => {
    assert.deepEqual(
      ADHAN_ALERT_MODES.map((m) => m.id),
      ["notification", "interruptible", "uninterruptible"]
    );
    assert.equal(normalizeAdhanMode("notification"), "notification");
    assert.equal(normalizeAdhanMode("interruptible"), "interruptible");
    assert.equal(normalizeAdhanMode("uninterruptible"), "uninterruptible");
    assert.equal(normalizeAdhanMode(undefined), "uninterruptible");
    assert.equal(normalizeAdhanMode("unknown-mode"), "uninterruptible");

    assert.equal(getEffectiveAdhanMode("uninterruptible", true), "uninterruptible");
    assert.equal(getEffectiveAdhanMode("interruptible", true), "interruptible");
    assert.equal(getEffectiveAdhanMode("notification", true), "notification");
    assert.equal(getEffectiveAdhanMode("uninterruptible", false), "notification");
    assert.equal(getEffectiveAdhanMode("interruptible", false), "notification");
  });

  it("wires interruptible and full uninterruptible modes into Android AdhanAlarmService", () => {
    const serviceSrc = fs.readFileSync(
      path.join(
        process.cwd(),
        "android",
        "app",
        "src",
        "main",
        "java",
        "com",
        "muslim",
        "companion",
        "AdhanAlarmService.java"
      ),
      "utf8"
    );
    assert.ok(serviceSrc.includes("AudioAttributes.USAGE_NOTIFICATION"));
    assert.ok(serviceSrc.includes("AudioAttributes.USAGE_ALARM"));
    assert.ok(serviceSrc.includes("AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK"));
    assert.ok(serviceSrc.includes("AUDIOFOCUS_GAIN_TRANSIENT_EXCLUSIVE"));
    assert.ok(serviceSrc.includes("RINGER_MODE_NORMAL"));
    assert.ok(serviceSrc.includes("STOP_FOREGROUND_DETACH"));
    assert.equal(
      serviceSrc.includes(".setSilent(true)"),
      false,
      "setSilent(true) hides heads-up Stop Adhan action on Android 11+"
    );
    assert.ok(serviceSrc.includes("setFullScreenIntent"));
    assert.ok(serviceSrc.includes("AdhanRingActivity"));
    assert.ok(serviceSrc.includes("STOP ADHAN"));

    const manifestSrc = fs.readFileSync(
      path.join(process.cwd(), "android", "app", "src", "main", "AndroidManifest.xml"),
      "utf8"
    );
    assert.ok(manifestSrc.includes(".AdhanRingActivity"));
    assert.ok(manifestSrc.includes("USE_FULL_SCREEN_INTENT"));
  });
});

describe("Playable Scholar Media Search", () => {
  it("sanitizes search queries, builds scoped Archive URLs, and matches official YouTube channels", () => {
    assert.equal(sanitizeSearchQuery("  Sheikh\n  Sani   Umar  "), "Sheikh Sani Umar");
    const archiveUrl = buildArchiveSearchUrl("Assim Al-Hakeem", 5);
    assert.match(archiveUrl, /^https:\/\/archive\.org\/advancedsearch\.php\?/);
    assert.ok(decodeURIComponent(archiveUrl).includes("mediatype:audio"));

    const channel = APPROVED_SCHOLAR_CHANNELS[0];
    const sampleFeed = parseYouTubeAtomFeed(
      `<?xml version="1.0" encoding="UTF-8"?>
      <feed xmlns:yt="http://www.youtube.com/xml/schemas/2015">
        <entry>
          <yt:videoId>JkTxyXKJirw</yt:videoId>
          <title>Tafsir Lesson 43</title>
          <author><name>${channel.label}</name></author>
          <published>2026-12-23T10:00:00+00:00</published>
        </entry>
      </feed>`,
      channel,
      2
    );
    const ytMatches = filterYouTubeFeedMatches(sampleFeed, "Sani Umar", 4);
    assert.equal(ytMatches.length, 1);
    assert.equal(ytMatches[0].kind, "youtube");
    assert.equal(ytMatches[0].youtubeId, "JkTxyXKJirw");

    const archiveItems = parseArchiveAudioFiles(
      "assim-al-hakeem",
      "Assim Al-Hakeem",
      "enDawah",
      {
        metadata: { publicdate: "2024-01-10T00:00:00Z" },
        files: [
          { name: "assim-al-hakeem-about-patience.mp3", length: "600", size: "3000000" },
          { name: "notes.txt", size: "1200" },
        ],
      },
      2
    );
    assert.equal(archiveItems.length, 1);
    assert.equal(archiveItems[0].kind, "archive");
    assert.equal(archiveItems[0].duration, "10m");
    assert.equal(
      archiveItems[0].audioUrl,
      "https://archive.org/download/assim-al-hakeem/assim-al-hakeem-about-patience.mp3"
    );
  });

  it("filters Apple Podcasts episodes to HTTPS Islamic scholar audio and sanitizes playable items", () => {
    const parsed = parseItunesPodcastSearchResults(
      {
        results: [
          {
            trackId: 101,
            collectionName: "Tafsirin Mako Mako | Prof. Sani Umar",
            trackName: "229 | Suratul Baqara",
            genres: ["Islam"],
            trackTimeMillis: 3133000,
            releaseDate: "2026-12-23T06:29:13Z",
            episodeUrl: "https://podcasts.example.com/tafsir-229.mp3",
          },
          {
            trackId: 102,
            collectionName: "Random Pop Music Podcast",
            trackName: "Sani remix official audio",
            genres: ["Music"],
            episodeUrl: "https://music.example.com/track.mp3",
          },
          {
            trackId: 103,
            collectionName: "Islamic Talk",
            trackName: "Sani insecure HTTP stream",
            genres: ["Islam"],
            episodeUrl: "http://insecure.example.com/talk.mp3",
          },
        ],
      },
      "Sani Umar",
      5
    );
    assert.equal(parsed.length, 1);
    assert.equal(parsed[0].kind, "podcast");
    assert.equal(parsed[0].duration, "52m");

    const cleaned = sanitizeSearchPlayableItems([
      ...parsed,
      { id: "bad", kind: "podcast", title: "Bad", audioUrl: "javascript:alert(1)" },
    ]);
    assert.equal(cleaned.length, 1);

    const saved = toMediaItemFromSearchResult(cleaned[0], true);
    assert.equal(saved.isCustom, true);
    assert.equal(saved.audioUrl, "https://podcasts.example.com/tafsir-229.mp3");
  });

  it("guards Android external link launches against unexported third-party handlers", () => {
    const mediaPluginSrc = fs.readFileSync(
      path.join(
        process.cwd(),
        "android",
        "app",
        "src",
        "main",
        "java",
        "com",
        "muslim",
        "companion",
        "NoorMediaPlugin.java"
      ),
      "utf8"
    );
    assert.ok(mediaPluginSrc.includes("shouldOverrideLoad"));
    assert.ok(mediaPluginSrc.includes("com.google.android.youtube"));
    assert.ok(mediaPluginSrc.includes(".exported"));
    assert.ok(mediaPluginSrc.includes("SecurityException"));
    const manifestSrc = fs.readFileSync(
      path.join(process.cwd(), "android", "app", "src", "main", "AndroidManifest.xml"),
      "utf8"
    );
    assert.ok(manifestSrc.includes("<queries>"));
    assert.ok(manifestSrc.includes("com.google.android.youtube"));
  });

  it("extracts official in-app embeds and direct streams for modern media platforms", () => {
    const yt = parsePlayableMediaLink("https://www.youtube.com/watch?v=JkTxyXKJirw");
    assert.equal(yt?.kind, "youtube");
    assert.equal(yt?.youtubeId, "JkTxyXKJirw");

    const dm = parsePlayableMediaLink("https://www.dailymotion.com/video/x9hk8ia");
    assert.equal(dm?.kind, "dailymotion");
    assert.equal(dm?.embedUrl, "https://www.dailymotion.com/embed/video/x9hk8ia");

    const tt = parsePlayableMediaLink("https://www.tiktok.com/@muftimenk/video/7400123456789012345");
    assert.equal(tt?.kind, "tiktok");
    assert.equal(tt?.embedUrl, "https://www.tiktok.com/embed/v2/7400123456789012345");

    const fb = parsePlayableMediaLink("https://www.facebook.com/watch/?v=123456789");
    assert.equal(fb?.kind, "facebook");
    assert.match(fb?.embedUrl || "", /^https:\/\/www\.facebook\.com\/plugins\/video\.php\?/);

    const mx = parsePlayableMediaLink("https://mixlr.com/tafarkinsunnah");
    assert.equal(mx?.kind, "mixlr");
    assert.equal(mx?.embedUrl, "https://mixlr.com/users/tafarkinsunnah/embed");

    const sc = parsePlayableMediaLink("https://soundcloud.com/muslimcentral/mufti-menk-reminder");
    assert.equal(sc?.kind, "soundcloud");
    assert.match(sc?.embedUrl || "", /^https:\/\/w\.soundcloud\.com\/player\/\?/);

    const mp4 = parsePlayableMediaLink("https://archive.org/download/demo/lecture.mp4");
    assert.equal(mp4?.kind, "video");

    const mp3 = parsePlayableMediaLink("https://podcasts.example.com/lecture.mp3");
    assert.equal(mp3?.kind, "audio");

    assert.equal(parsePlayableMediaLink("http://insecure.example.com/lecture.mp3"), null);
    assert.equal(parsePlayableMediaLink("javascript:alert(1)"), null);

    const arcVidUrl = buildArchiveVideoSearchUrl("Mufti Menk", 4);
    assert.ok(decodeURIComponent(arcVidUrl).includes("mediatype:movies"));

    const arcVids = parseArchiveVideoFiles(
      "surah-yusuf-demo",
      "Understanding Surah Yusuf",
      "Sunni Academy",
      {
        files: [{ name: "lecture.mp4", length: "1200", size: "45000000" }],
      },
      2
    );
    assert.equal(arcVids.length, 1);
    assert.equal(arcVids[0].kind, "archive-video");

    const dmList = parseDailymotionVideos(
      {
        list: [
          { id: "x9hk8ia", title: "Mufti Menk reminder", "owner.screenname": "IslamHub", duration: 159 },
          { id: "x123456", title: "Mufti remix music video", "owner.screenname": "Pop", duration: 100 },
        ],
      },
      "Mufti Menk",
      4
    );
    assert.equal(dmList.length, 1);
    assert.equal(dmList[0].kind, "dailymotion");
  });

  it("maps Ibadah Focus distraction IDs to Android packages and configures FocusGuardService safely", () => {
    const pkgs = resolveBlockedPackages([
      "tiktok",
      "facebook",
      "custom:com.reddit.frontpage",
      "custom:com.muslim.companion",
      "custom:Not A Package",
    ]);
    assert.ok(pkgs.includes("com.zhiliaoapp.musically"));
    assert.ok(pkgs.includes("com.ss.android.ugc.trill"));
    assert.ok(pkgs.includes("com.facebook.katana"));
    assert.ok(pkgs.includes("com.facebook.lite"));
    assert.ok(pkgs.includes("com.reddit.frontpage"));
    assert.equal(pkgs.includes("com.muslim.companion"), false);
    assert.equal(pkgs.includes("Not A Package"), false);

    const guardSrc = fs.readFileSync(
      path.join(
        process.cwd(),
        "android",
        "app",
        "src",
        "main",
        "java",
        "com",
        "muslim",
        "companion",
        "FocusGuardService.java"
      ),
      "utf8"
    );
    assert.ok(guardSrc.includes("OPSTR_GET_USAGE_STATS"));
    assert.ok(guardSrc.includes("canDrawOverlays"));
    assert.ok(guardSrc.includes("com.android.settings"));
    assert.ok(guardSrc.includes("com.google.android.dialer"));

    const manifestSrc = fs.readFileSync(
      path.join(process.cwd(), "android", "app", "src", "main", "AndroidManifest.xml"),
      "utf8"
    );
    assert.ok(manifestSrc.includes("PACKAGE_USAGE_STATS"));
    assert.ok(manifestSrc.includes("SYSTEM_ALERT_WINDOW"));
    assert.ok(manifestSrc.includes("FOREGROUND_SERVICE_SPECIAL_USE"));
    assert.ok(manifestSrc.includes(".FocusGuardService"));
    assert.ok(manifestSrc.includes(".FocusBlockActivity"));
  });
});

describe("Offline App Guide", () => {
  it("covers Top Bar, Settings, and all 9 navigation tabs with unique IDs and non-empty guidance", () => {
    const sectionIds = new Set<string>();
    const subIds = new Set<string>();
    for (const sec of APP_GUIDE_SECTIONS) {
      assert.equal(sectionIds.has(sec.id), false, `Duplicate section id: ${sec.id}`);
      sectionIds.add(sec.id);
      assert.ok(sec.title.trim().length > 0);
      assert.ok(sec.overview.trim().length > 0);
      assert.ok(sec.subsections.length > 0, `Section ${sec.id} has no subsections`);
      for (const sub of sec.subsections) {
        assert.equal(subIds.has(sub.id), false, `Duplicate subsection id: ${sub.id}`);
        subIds.add(sub.id);
        assert.ok(sub.title.trim().length > 0);
        assert.ok(sub.summary.trim().length > 0);
        assert.ok(sub.howToUse.trim().length > 0);
      }
    }

    assert.ok(sectionIds.has("top-bar"));
    assert.ok(sectionIds.has("settings"));
    const coveredTabs = new Set(APP_GUIDE_SECTIONS.map((s) => s.targetTab).filter(Boolean));
    for (const tab of [
      "prayer",
      "quran",
      "adhkar",
      "qibla",
      "media",
      "cards",
      "zakat",
      "calendar",
      "focus",
    ]) {
      assert.ok(coveredTabs.has(tab as never), `Missing guide coverage for tab: ${tab}`);
    }
  });

  it("filters sections and subsections cleanly across English and Arabic queries", () => {
    assert.equal(filterGuideSections(APP_GUIDE_SECTIONS, "   ").length, APP_GUIDE_SECTIONS.length);
    const fajrMatches = filterGuideSections(APP_GUIDE_SECTIONS, "Malmö Mosque");
    assert.equal(fajrMatches.length, 1);
    assert.equal(fajrMatches[0].id, "settings");
    assert.equal(fajrMatches[0].subsections.length, 1);
    assert.equal(fajrMatches[0].subsections[0].id, "settings-notifications");

    const arabicMatches = filterGuideSections(APP_GUIDE_SECTIONS, "الزكاة");
    assert.equal(arabicMatches.length, 1);
    assert.equal(arabicMatches[0].id, "zakat");

    assert.equal(filterGuideSections(APP_GUIDE_SECTIONS, "zzznomatchxyz").length, 0);
  });
});

describe("Instant Offline-First Quran Verse Search", () => {
  it("emits bundled OFFLINE_SURAHS hits synchronously before awaiting IndexedDB or network", async () => {
    let syncHitCount = -1;
    let firstSurahRef = "";
    const promise = searchQuranVerses("Eternal Refuge", "en.sahih", (localRes) => {
      if (syncHitCount === -1) {
        syncHitCount = localRes.results.length;
        if (localRes.results[0]) {
          firstSurahRef = `${localRes.results[0].surahNumber}:${localRes.results[0].ayahNumber}`;
        }
      }
    });
    // Must already be populated on the very same synchronous tick!
    assert.ok(syncHitCount >= 1, "Expected synchronous bundled hit before any await");
    assert.equal(firstSurahRef, "112:2");

    const finalRes = await promise;
    assert.ok(finalRes.results.some((r) => r.surahNumber === 112 && r.ayahNumber === 2));
  });
});

describe("Morning Adhkar Read-Aloud Options & Stop Controls", () => {
  it("normalizes Morning Adhkar delivery modes and wires native Android TTS & Stop buttons", () => {
    assert.equal(MORNING_ADHKAR_ALERT_MODES.length, 2);
    assert.deepEqual(
      MORNING_ADHKAR_ALERT_MODES.map((m) => m.id),
      ["notification", "read-aloud"]
    );
    assert.equal(normalizeMorningAdhkarMode("read-aloud"), "read-aloud");
    assert.equal(normalizeMorningAdhkarMode("notification"), "notification");
    assert.equal(normalizeMorningAdhkarMode(undefined), "notification");
    assert.equal(normalizeMorningAdhkarMode("invalid"), "notification");

    const serviceSrc = fs.readFileSync(
      path.join(
        process.cwd(),
        "android",
        "app",
        "src",
        "main",
        "java",
        "com",
        "muslim",
        "companion",
        "AdhanAlarmService.java"
      ),
      "utf8"
    );
    assert.ok(serviceSrc.includes('VOICE_MORNING_ADHKAR = "morning_adhkar"'));
    assert.ok(serviceSrc.includes('VOICE_EVENING_ADHKAR = "evening_adhkar"'));
    assert.ok(serviceSrc.includes("TextToSpeech"));
    assert.ok(serviceSrc.includes("STOP ADHKAR"));

    const ringSrc = fs.readFileSync(
      path.join(
        process.cwd(),
        "android",
        "app",
        "src",
        "main",
        "java",
        "com",
        "muslim",
        "companion",
        "AdhanRingActivity.java"
      ),
      "utf8"
    );
    assert.ok(ringSrc.includes("STOP MORNING ADHKAR"));
    assert.ok(ringSrc.includes("STOP EVENING ADHKAR"));

    const pluginSrc = fs.readFileSync(
      path.join(
        process.cwd(),
        "android",
        "app",
        "src",
        "main",
        "java",
        "com",
        "muslim",
        "companion",
        "NoorAdhanPlugin.java"
      ),
      "utf8"
    );
    assert.ok(pluginSrc.includes("public void speakText"));
    assert.ok(pluginSrc.includes("public void stopSpeech"));

    const adhkarUiSrc = fs.readFileSync(
      path.join(process.cwd(), "src", "components", "AdhkarTasbih.tsx"),
      "utf8"
    );
    assert.ok(adhkarUiSrc.includes("Morning Adhkar Voice:"));
    assert.ok(adhkarUiSrc.includes("Evening Adhkar Voice:"));
    assert.ok(adhkarUiSrc.includes("Not Read Aloud"));
    assert.ok(adhkarUiSrc.includes("Read Aloud"));
    assert.ok(adhkarUiSrc.includes('aria-label="Stop Adhkar reading"'));

    const settingsTabSrc = fs.readFileSync(
      path.join(process.cwd(), "src", "components", "SettingsNotificationsTab.tsx"),
      "utf8"
    );
    assert.ok(settingsTabSrc.includes('aria-label="Morning Adhkar Delivery Mode"'));
    assert.ok(settingsTabSrc.includes('aria-label="Evening Adhkar Delivery Mode"'));
  });
});

describe("Built-In 114-Surah (6,236-Verse) Offline Quran Corpus", () => {
  it("bundles all 114 Surahs, 6,236 verses, stripped Bismillahs, and Madani pages 1..604 offline", () => {
    const corpusPath = path.join(process.cwd(), "public", "data", "quran-uthmani-sahih-v1.json");
    assert.equal(fs.existsSync(corpusPath), true, "Expected public/data/quran-uthmani-sahih-v1.json");

    const raw = JSON.parse(fs.readFileSync(corpusPath, "utf8")) as CompactQuranCorpus;
    const hydrated = hydrateCompactQuranCorpus(raw);

    assert.equal(Object.keys(hydrated).length, 114);
    let totalVerses = 0;
    let minPage = 999;
    let maxPage = 0;

    for (const meta of SURAH_LIST) {
      const ayahs = hydrated[meta.number];
      assert.ok(Array.isArray(ayahs), `Missing Surah ${meta.number}`);
      assert.equal(
        ayahs.length,
        meta.totalAyahs,
        `Surah ${meta.number} expected ${meta.totalAyahs} ayahs, got ${ayahs.length}`
      );
      assert.equal(isSurahBundledOffline(meta.number, "quran-uthmani", "en.sahih"), true);
      assert.equal(isSurahBundledOffline(meta.number, "quran-tajweed", "en.sahih"), false);
      assert.equal(isSurahBundledOffline(meta.number, "quran-uthmani", "fr.hamidullah"), false);

      for (const ayah of ayahs) {
        totalVerses += 1;
        assert.equal(ayah.number, totalVerses);
        assert.ok(ayah.textArabic.length > 0);
        assert.ok(ayah.textEnglish.length > 0);
        assert.ok(typeof ayah.page === "number" && ayah.page >= 1 && ayah.page <= 604);
        if (ayah.page < minPage) minPage = ayah.page;
        if (ayah.page > maxPage) maxPage = ayah.page;
      }
    }

    assert.equal(totalVerses, 6236);
    assert.equal(minPage, 1);
    assert.equal(maxPage, 604);
    // Verify Surah 2:1 has Bismillah stripped cleanly ("الٓمٓ") and 2:255 (Ayat al-Kursi) is present
    assert.equal(hydrated[2][0].textEnglish, "Alif, Lam, Meem.");
    assert.ok(
      hydrated[2][254].textEnglish.toLowerCase().includes("neither drowsiness overtakes him"),
      `Unexpected 2:255 English text: ${hydrated[2][254].textEnglish}`
    );

    // Verify expanded 15-option Adhkar voice catalog (8 Human Sheikhs + 5 Arabic/Bilingual + 2 English)
    assert.equal(ADHKAR_VOICE_OPTIONS.length, 15);
    assert.equal(DEFAULT_ADHKAR_VOICE_ID, "hisn_studio");
    assert.equal(normalizeAdhkarVoiceId("deep"), "deep");
    assert.equal(normalizeAdhkarVoiceId("gentle"), "gentle");
    assert.equal(normalizeAdhkarVoiceId("reflective"), "reflective");
    assert.equal(normalizeAdhkarVoiceId("sheikh_alafasy"), "sheikh_alafasy");
    assert.equal(normalizeAdhkarVoiceId("unknown"), "hisn_studio");
    assert.ok(getAdhkarVoiceProfile("deep").pitch < getAdhkarVoiceProfile("clear").pitch);
    assert.ok(getAdhkarVoiceProfile("reflective").rate < getAdhkarVoiceProfile("clear").rate);
  });
});


describe("Android Home Screen Prayer Widget ([DEC-060])", () => {
  it("wires AppWidgetProvider, RemoteViews Chronometer layout, manifest receiver, and Capacitor sync methods", () => {
    const manifestSrc = fs.readFileSync(
      path.join(process.cwd(), "android", "app", "src", "main", "AndroidManifest.xml"),
      "utf8"
    );
    assert.ok(manifestSrc.includes(".NoorPrayerWidgetProvider"));
    assert.ok(manifestSrc.includes("android.appwidget.action.APPWIDGET_UPDATE"));
    assert.ok(manifestSrc.includes("@xml/noor_prayer_widget_info"));

    const widgetInfoXml = fs.readFileSync(
      path.join(process.cwd(), "android", "app", "src", "main", "res", "xml", "noor_prayer_widget_info.xml"),
      "utf8"
    );
    assert.ok(widgetInfoXml.includes("@layout/widget_noor_prayer"));
    assert.ok(widgetInfoXml.includes('android:resizeMode="horizontal|vertical"'));

    const widgetLayoutXml = fs.readFileSync(
      path.join(process.cwd(), "android", "app", "src", "main", "res", "layout", "widget_noor_prayer.xml"),
      "utf8"
    );
    assert.ok(widgetLayoutXml.includes("<Chronometer"));
    assert.ok(widgetLayoutXml.includes('android:countDown="true"'));
    assert.ok(widgetLayoutXml.includes("widget_mute_btn"));
    assert.ok(widgetLayoutXml.includes("col_fajr"));
    assert.ok(widgetLayoutXml.includes("col_isha"));

    const providerJava = fs.readFileSync(
      path.join(
        process.cwd(),
        "android",
        "app",
        "src",
        "main",
        "java",
        "com",
        "muslim",
        "companion",
        "NoorPrayerWidgetProvider.java"
      ),
      "utf8"
    );
    assert.ok(providerJava.includes("ACTION_TOGGLE_MUTE"));
    assert.ok(providerJava.includes("setChronometerCountDown"));
    assert.ok(providerJava.includes("requestPinAppWidget"));

    const pluginJava = fs.readFileSync(
      path.join(
        process.cwd(),
        "android",
        "app",
        "src",
        "main",
        "java",
        "com",
        "muslim",
        "companion",
        "NoorAdhanPlugin.java"
      ),
      "utf8"
    );
    assert.ok(pluginJava.includes("public void syncWidgetData("));
    assert.ok(pluginJava.includes("public void getWidgetAudioState("));
    assert.ok(pluginJava.includes("public void requestPinWidget("));
  });
});

describe("Pre-Fajr Suhoor & Sunnah Fasting Alarms ([DEC-061])", () => {
  it("enforces Sunni fiqh fasting prohibitions on Eid al-Fitr, Eid al-Adha, and Days of Tashreeq (11-13 Dhul-Hijjah)", () => {
    assert.equal(getProhibitedFastingReason({ month: 10, day: 1 }), "Eid al-Fitr (1 Shawwal)");
    assert.equal(getProhibitedFastingReason({ month: 12, day: 10 }), "Eid al-Adha (10 Dhul-Hijjah)");
    assert.equal(getProhibitedFastingReason({ month: 12, day: 11 }), "Days of Tashreeq (11 Dhul-Hijjah)");
    assert.equal(getProhibitedFastingReason({ month: 12, day: 13 }), "Days of Tashreeq (13 Dhul-Hijjah)");
    assert.equal(getProhibitedFastingReason({ month: 12, day: 9 }), null); // Day of Arafah is permitted & recommended
    assert.equal(getProhibitedFastingReason({ month: 12, day: 14 }), null); // 14 Dhul-Hijjah White Day is permitted

    // Verify 13 Dhul-Hijjah does NOT trigger a White Day fast even though day === 13
    const tashreeq13 = hijriToGregorian(1447, 12, 13);
    assert.ok(tashreeq13);
    const evalTashreeq = evaluateFastingDayStatus(tashreeq13!, 0, {
      includeMonThu: true,
      includeWhiteDays: true,
    });
    assert.equal(evalTashreeq.isProhibited, true);
    assert.equal(evalTashreeq.qualifiesForFast, false);
    assert.equal(evalTashreeq.qualifiesForSunnahReminder, false);
  });

  it("identifies Ramadan, Arafah, White Days, Mondays/Thursdays, and builds Suhoor + Night-Before alerts", () => {
    assert.deepEqual(SUHOOR_LEAD_OPTIONS, [20, 30, 45, 60]);
    assert.equal(normalizeSuhoorLeadMinutes(30), 30);
    assert.equal(normalizeSuhoorLeadMinutes(99), 45);
    assert.equal(normalizeSuhoorAlarmScope("every-day"), "every-day");
    assert.equal(normalizeSuhoorAlarmScope("unknown"), "fasting-days");
    assert.equal(normalizeSuhoorAlarmMode("notification"), "notification");
    assert.equal(normalizeSuhoorAlarmMode("unknown"), "alarm");

    const ramadanDay = hijriToGregorian(1447, 9, 5);
    assert.ok(ramadanDay);
    const ramadanEval = evaluateFastingDayStatus(ramadanDay!, 0);
    assert.equal(ramadanEval.qualifiesForFast, true);
    assert.equal(ramadanEval.reason, "ramadan");
    assert.equal(ramadanEval.qualifiesForSunnahReminder, false);

    const whiteDay14 = hijriToGregorian(1447, 7, 14);
    assert.ok(whiteDay14);
    const whiteEval = evaluateFastingDayStatus(whiteDay14!, 0, { includeWhiteDays: true });
    assert.equal(whiteEval.qualifiesForFast, true);
    assert.equal(whiteEval.qualifiesForSunnahReminder, true);
    assert.equal(whiteEval.reason, "white-day");

    // Schedule test: Sunday evening before a Monday fast, with Suhoor enabled on Monday 45m before Fajr
    // Pick a known Sunday -> Monday pair outside Eid/Tashreeq (2026-11-01 is Sunday, 2026-11-02 is Monday)
    const sundayNow = new Date(2026, 10, 1, 10, 0, 0);
    const sundayFajr = new Date(2026, 10, 1, 5, 15, 0);
    const sundayMaghrib = new Date(2026, 10, 1, 18, 20, 0);
    const mondayDate = new Date(2026, 10, 2, 5, 15, 0);

    const sundayAlerts = buildDayFastingAlerts({
      dayDate: sundayFajr,
      fajr: sundayFajr,
      maghrib: sundayMaghrib,
      nextDayDate: mondayDate,
      nextDayFajr: mondayDate,
      now: sundayNow,
      cityName: "Lagos",
      config: {
        suhoorAlarmEnabled: true,
        suhoorLeadMinutes: 45,
        suhoorAlarmScope: "fasting-days",
        suhoorAlarmMode: "alarm",
        sunnahFastingReminders: true,
        sunnahMonThuReminder: true,
        sunnahWhiteDaysReminder: true,
      },
      isAudioEnabled: true,
      idOffset: 0,
    });
    // Sunday Fajr already passed, and tomorrow is Monday -> should schedule tonight's Sunnah reminder (82001)
    assert.equal(sundayAlerts.length, 1);
    assert.equal(sundayAlerts[0].id, 82001);
    assert.equal(sundayAlerts[0].playSound, false);
    assert.ok(sundayAlerts[0].title.includes("Sunnah Fast Tomorrow"));

    const mondayAlerts = buildDayFastingAlerts({
      dayDate: mondayDate,
      fajr: mondayDate,
      maghrib: new Date(2026, 10, 2, 18, 20, 0),
      nextDayDate: new Date(2026, 10, 3, 5, 15, 0),
      now: sundayNow,
      cityName: "Lagos",
      config: {
        suhoorAlarmEnabled: true,
        suhoorLeadMinutes: 45,
        suhoorAlarmScope: "fasting-days",
        suhoorAlarmMode: "alarm",
      },
      isAudioEnabled: true,
      idOffset: 10,
    });
    assert.ok(mondayAlerts.some((ev) => ev.id === 81011 && ev.customVoice === "suhoor_alarm" && ev.playSound));
    const suhoorEv = mondayAlerts.find((ev) => ev.id === 81011)!;
    assert.equal(suhoorEv.at.getTime(), mondayDate.getTime() - 45 * 60 * 1000);

    // Native Android Suhoor ring & service labels
    const svcSrc = fs.readFileSync(
      path.join(
        process.cwd(),
        "android",
        "app",
        "src",
        "main",
        "java",
        "com",
        "muslim",
        "companion",
        "AdhanAlarmService.java"
      ),
      "utf8"
    );
    const ringSrc = fs.readFileSync(
      path.join(
        process.cwd(),
        "android",
        "app",
        "src",
        "main",
        "java",
        "com",
        "muslim",
        "companion",
        "AdhanRingActivity.java"
      ),
      "utf8"
    );
    assert.ok(svcSrc.includes('VOICE_SUHOOR_ALARM = "suhoor_alarm"'));
    assert.ok(svcSrc.includes('"STOP SUHOOR"'));
    assert.ok(ringSrc.includes('"STOP SUHOOR ALARM"'));
  });
});

describe("Production Release Signing & In-App Update Checker ([DEC-062])", () => {
  it("parses SemVer tags, orders release > prerelease, extracts APK assets, and protects keystores from git", () => {
    assert.equal(APP_VERSION, "1.1.0");
    assert.deepEqual(parseAppVersion("v1.1.0"), {
      major: 1,
      minor: 1,
      patch: 0,
      prerelease: "",
    });
    assert.deepEqual(parseAppVersion("v1.0.0-debug.1"), {
      major: 1,
      minor: 0,
      patch: 0,
      prerelease: "debug.1",
    });

    assert.equal(compareAppVersions("1.1.0", "v1.0.0-debug.1"), 1);
    assert.equal(compareAppVersions("1.0.0", "1.0.0-debug.2"), 1);
    assert.equal(compareAppVersions("1.1.0", "v1.1.0"), 0);
    assert.equal(compareAppVersions("1.1.0", "1.2.0"), -1);

    const upToDate = evaluateGitHubReleasePayload(
      {
        tag_name: "v1.1.0",
        name: "Noor Companion v1.1.0",
        html_url: "https://github.com/ibnthani2016/noor-muslim-companion/releases/tag/v1.1.0",
        assets: [
          {
            name: "noor-companion-v1.1.0-release.apk",
            browser_download_url:
              "https://github.com/ibnthani2016/noor-muslim-companion/releases/download/v1.1.0/noor-companion-v1.1.0-release.apk",
            size: 22544384,
          },
        ],
      },
      "1.1.0"
    );
    assert.equal(upToDate.status, "up-to-date");
    assert.equal(upToDate.apkName, "noor-companion-v1.1.0-release.apk");
    assert.equal(upToDate.apkSizeMb, "21.5 MB");

    const newer = evaluateGitHubReleasePayload(
      {
        tag_name: "v1.2.0",
        name: "Noor Companion v1.2.0",
        body: "# Highlights\n- Hausa and Yoruba Quran translations\nSHA-256: abcdef",
        assets: [
          {
            name: "noor-companion-v1.2.0-release.apk",
            browser_download_url:
              "https://github.com/ibnthani2016/noor-muslim-companion/releases/download/v1.2.0/noor-companion-v1.2.0-release.apk",
            size: 23068672,
          },
        ],
      },
      "1.1.0"
    );
    assert.equal(newer.status, "update-available");
    assert.equal(newer.latestVersion, "1.2.0");
    assert.ok(newer.notesPreview.includes("Hausa and Yoruba"));
    assert.equal(newer.notesPreview.toLowerCase().includes("sha-256"), false);

    // Ensure keystores are excluded from git and loaded externally in build.gradle
    const rootGitignore = fs.readFileSync(path.join(process.cwd(), ".gitignore"), "utf8");
    const androidGitignore = fs.readFileSync(
      path.join(process.cwd(), "android", ".gitignore"),
      "utf8"
    );
    const buildGradle = fs.readFileSync(
      path.join(process.cwd(), "android", "app", "build.gradle"),
      "utf8"
    );
    assert.ok(rootGitignore.includes("*.jks"));
    assert.ok(rootGitignore.includes("*.keystore"));
    assert.ok(rootGitignore.includes("keystore.properties"));
    assert.ok(androidGitignore.includes("*.jks"));
    assert.equal(androidGitignore.includes("#*.jks"), false);
    assert.ok(buildGradle.includes(".noor-keys/keystore.properties"));
    assert.ok(buildGradle.includes('versionName "1.1.0"'));

    // Verify in-app App Guide (?) explainers and ROADMAP.md plan coverage
    const widgetGuide = filterGuideSections(APP_GUIDE_SECTIONS, "Home Screen Prayer Widget");
    assert.ok(widgetGuide.some((sec) => sec.subsections.some((sub) => sub.id === "home-screen-widget")));
    const suhoorGuide = filterGuideSections(APP_GUIDE_SECTIONS, "STOP SUHOOR ALARM");
    assert.ok(suhoorGuide.some((sec) => sec.subsections.some((sub) => sub.id === "suhoor-sunnah-alarms")));
    const updateGuide = filterGuideSections(APP_GUIDE_SECTIONS, "Check for Update");
    assert.ok(updateGuide.some((sec) => sec.subsections.some((sub) => sub.id === "settings-updates")));

    const roadmapMd = fs.readFileSync(path.join(process.cwd(), "ROADMAP.md"), "utf8");
    assert.ok(roadmapMd.includes("Automatic Mosque Silence Window"));
    assert.ok(roadmapMd.includes("Hausa & Yoruba"));
    assert.ok(roadmapMd.includes("Friday (Jumu'ah) Sunnah Companion Card"));
    assert.ok(roadmapMd.includes("40 Hadith Nawawi"));
    assert.ok(roadmapMd.includes("99 Names of Allah"));
  });
});

describe("Multi-Voice Adhkar Engine: 8 Human Sheikhs, 267 Hisn Studio Clips & Neural Speakers ([DEC-064])", () => {
  it("maps all 132 Hisn chapters (267 supplications) and curated Adhkar cards to verified studio audio IDs", () => {
    const hisnChapters = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), "src", "data", "hisnLibrary.json"), "utf8")
    ) as { i: number; d: [string, string, number][] }[];

    assert.equal(Object.keys(HISN_CHAPTER_AUDIO_IDS).length, 132);
    const seenIds = new Set<number>();
    for (const ch of hisnChapters) {
      const mapped = HISN_CHAPTER_AUDIO_IDS[ch.i];
      assert.ok(Array.isArray(mapped), `Missing audio IDs for Hisn chapter ${ch.i}`);
      assert.equal(mapped.length, ch.d.length, `Length mismatch on Hisn chapter ${ch.i}`);
      ch.d.forEach((_entry, idx) => {
        const audioId = getHisnAudioIdForChapterItem(ch.i, idx);
        assert.ok(typeof audioId === "number" && audioId >= 1 && audioId <= 267);
        seenIds.add(audioId!);
      });
    }
    assert.equal(seenIds.size, 267);

    const mirrors = getHisnItemAudioUrls(75);
    assert.equal(mirrors.length, 3);
    for (const u of mirrors) {
      assert.match(u, /^https:\/\/.+\/75\.mp3$/);
    }
    assert.deepEqual(getHisnItemAudioUrls(0), []);

    // Verify 116 of 117 main Adhkar cards carry human studio audio or Quranic Qari refs
    let humanCovered = 0;
    let totalCards = 0;
    for (const cat of ADHKAR_CATEGORIES) {
      for (const item of cat.items) {
        totalCards += 1;
        if (item.hisnAudioId || (item.quranAudioRef && item.quranAudioRef.length > 0)) {
          humanCovered += 1;
        }
      }
    }
    assert.equal(totalCards, 117);
    assert.ok(humanCovered >= 116, `Expected >=116 cards with human audio, got ${humanCovered}`);
  });

  it("exposes 8 human Sheikh reciters, distinct male/female neural & English speakers, and custom device:* voices", () => {
    assert.equal(ADHKAR_SHEIKH_SESSIONS.length, 8);
    assert.equal(ADHKAR_VOICE_GROUPS.length, 3);
    assert.equal(ADHKAR_VOICE_GROUPS[0].options.length, 8);
    assert.equal(ADHKAR_VOICE_GROUPS[1].options.length, 5);
    assert.equal(ADHKAR_VOICE_GROUPS[2].options.length, 2);

    for (const sheikh of ADHKAR_SHEIKH_SESSIONS) {
      assert.equal(isHumanSheikhVoiceId(sheikh.id), true);
      const morningTrack = getSheikhSessionTrackForCategory(sheikh.id, "morning");
      const eveningTrack = getSheikhSessionTrackForCategory(sheikh.id, "evening");
      assert.ok(morningTrack && morningTrack.url.startsWith("https://"));
      assert.ok(eveningTrack && eveningTrack.url.startsWith("https://"));
    }
    assert.equal(isHumanSheikhVoiceId("clear"), false);
    assert.equal(isHumanSheikhVoiceId("en_female"), false);

    // Custom device:<voiceName> round-trip & sanitization
    const devId = formatDeviceAdhkarVoiceId("ar-xa-x-arc-network");
    assert.equal(devId, "device:ar-xa-x-arc-network");
    assert.equal(isDeviceCustomAdhkarVoice(devId), true);
    assert.equal(extractDeviceVoiceName(devId), "ar-xa-x-arc-network");
    assert.equal(normalizeAdhkarVoiceId(devId), "device:ar-xa-x-arc-network");
    assert.equal(normalizeAdhkarVoiceId("device:   "), "hisn_studio");

    // Verify Android native service & plugin support distinct speaker stems, voice listing, and offline Sheikh caching
    const svcJava = fs.readFileSync(
      path.join(
        process.cwd(),
        "android",
        "app",
        "src",
        "main",
        "java",
        "com",
        "muslim",
        "companion",
        "AdhanAlarmService.java"
      ),
      "utf8"
    );
    const pluginJava = fs.readFileSync(
      path.join(
        process.cwd(),
        "android",
        "app",
        "src",
        "main",
        "java",
        "com",
        "muslim",
        "companion",
        "NoorAdhanPlugin.java"
      ),
      "utf8"
    );
    assert.ok(svcJava.includes("resolveSheikhAlarmUrl"));
    assert.ok(svcJava.includes("startSheikhAdhkarPlayback"));
    assert.ok(svcJava.includes("inferVoiceGender"));
    assert.ok(svcJava.includes("buildAvailableVoicesArray"));
    assert.ok(pluginJava.includes("public void getAvailableVoices("));
    assert.ok(pluginJava.includes("public void openTtsVoiceSettings("));
    assert.ok(pluginJava.includes("public void cacheSheikhAdhkar("));
    assert.ok(pluginJava.includes("public void getCachedSheikhStatus("));
  });
});

describe("Expanded Muezzin Library, Optional Per-Prayer Alert Modes & Cloudflare Workers Deploy ([DEC-065])", () => {
  it("supports 11 Muezzin voices (including 10.5s Short Takbir) and 3 Dedicated Fajr Adhan options", () => {
    assert.equal(ATHAN_VOICES.length, 11);
    assert.equal(FAJR_ATHAN_VOICES.length, 3);

    const takbir = resolveAnyAthanVoiceMeta("takbir");
    assert.equal(takbir.id, "takbir");
    assert.equal(takbir.url, "./audio/athan_takbir.m4a");
    assert.equal(takbir.isBundledOffline, true);

    assert.equal(normalizeFajrAthanVoiceId("fajr_makkah"), "fajr_makkah");
    assert.equal(normalizeFajrAthanVoiceId("fajr_alafasy"), "fajr_alafasy");
    assert.equal(normalizeFajrAthanVoiceId("invalid"), "fajr");
    assert.equal(getFajrAthanMeta("fajr").isBundledOffline, true);
    assert.match(getFajrAthanMeta("fajr_makkah").url, /^https:\/\/archive\.org\/download\/.+/);
    assert.match(getFajrAthanMeta("fajr_alafasy").url, /^https:\/\/archive\.org\/download\/.+/);
    assert.equal(resolveAnyAthanVoiceMeta("fajr_alafasy").id, "fajr_alafasy");
  });

  it("resolves global vs optional per-prayer alert modes cleanly and preserves Workday Smart Preset", () => {
    assert.equal(WORKDAY_SMART_PRAYER_MODES.fajr, "uninterruptible");
    assert.equal(WORKDAY_SMART_PRAYER_MODES.dhuhr, "notification");
    assert.equal(WORKDAY_SMART_PRAYER_MODES.asr, "notification");
    assert.equal(WORKDAY_SMART_PRAYER_MODES.maghrib, "interruptible");
    assert.equal(WORKDAY_SMART_PRAYER_MODES.isha, "interruptible");

    // Global mode (usePerPrayerModes = false): ignores perPrayerModes overrides
    assert.equal(
      getEffectivePrayerAdhanMode({
        prayerKey: "dhuhr",
        globalMode: "uninterruptible",
        usePerPrayerModes: false,
        perPrayerModes: WORKDAY_SMART_PRAYER_MODES,
        isAudioEnabled: true,
      }),
      "uninterruptible"
    );

    // Per-prayer mode (usePerPrayerModes = true): applies each prayer's chosen mode
    assert.equal(
      getEffectivePrayerAdhanMode({
        prayerKey: "dhuhr",
        globalMode: "uninterruptible",
        usePerPrayerModes: true,
        perPrayerModes: WORKDAY_SMART_PRAYER_MODES,
        isAudioEnabled: true,
      }),
      "notification"
    );
    assert.equal(
      getEffectivePrayerAdhanMode({
        prayerKey: "isha",
        globalMode: "uninterruptible",
        usePerPrayerModes: true,
        perPrayerModes: WORKDAY_SMART_PRAYER_MODES,
        isAudioEnabled: true,
      }),
      "interruptible"
    );
    assert.equal(
      getEffectivePrayerAdhanMode({
        prayerKey: "fajr",
        globalMode: "notification",
        usePerPrayerModes: true,
        perPrayerModes: WORKDAY_SMART_PRAYER_MODES,
        isAudioEnabled: true,
      }),
      "uninterruptible"
    );

    // When global audio is muted, every prayer downgrades safely to notification-only
    assert.equal(
      getEffectivePrayerAdhanMode({
        prayerKey: "fajr",
        globalMode: "uninterruptible",
        usePerPrayerModes: true,
        perPrayerModes: WORKDAY_SMART_PRAYER_MODES,
        isAudioEnabled: false,
      }),
      "notification"
    );
  });

  it("wires Android remote Muezzin offline caching and root Cloudflare Workers deployment config", () => {
    const svcJava = fs.readFileSync(
      path.join(
        process.cwd(),
        "android",
        "app",
        "src",
        "main",
        "java",
        "com",
        "muslim",
        "companion",
        "AdhanAlarmService.java"
      ),
      "utf8"
    );
    const pluginJava = fs.readFileSync(
      path.join(
        process.cwd(),
        "android",
        "app",
        "src",
        "main",
        "java",
        "com",
        "muslim",
        "companion",
        "NoorAdhanPlugin.java"
      ),
      "utf8"
    );
    assert.ok(svcJava.includes("resolveRemoteAthanUrl"));
    assert.ok(svcJava.includes("getAthanCacheFile"));
    assert.ok(svcJava.includes("startRemoteAthanPlayback"));
    assert.ok(svcJava.includes("R.raw.athan_takbir"));
    assert.ok(pluginJava.includes("public void cacheAthanVoiceNative("));
    assert.ok(pluginJava.includes("public void getCachedAthanVoicesNative("));

    const cfConfig = fs.readFileSync(path.join(process.cwd(), "cloudflare.config.ts"), "utf8");
    assert.ok(cfConfig.includes('name: "noor"'));
    assert.ok(cfConfig.includes("observability:"));
    assert.ok(cfConfig.includes("traces:"));

    const pkg = JSON.parse(fs.readFileSync(path.join(process.cwd(), "package.json"), "utf8")) as {
      scripts?: Record<string, string>;
    };
    assert.equal(pkg.scripts?.["deploy:cf"], "npm run build && npx cf deploy ./out");
  });
});

describe("Hifdh Recite & Reveal — Uthmani Alignment & Vowel-Ending Checker", () => {
  const quranCorpus = JSON.parse(
    fs.readFileSync(
      path.join(process.cwd(), "public", "data", "quran-uthmani-sahih-v1.json"),
      "utf8"
    )
  ) as Record<string, Array<[string, string, number]>>;

  const fatihahAyahs = quranCorpus["1"].map(([textArabic, textEnglish, page], idx) => ({
    number: idx + 1,
    numberInSurah: idx + 1,
    textArabic,
    textEnglish,
    page,
  }));

  it("indexes real Uthmani Quran verses with simple alternatives and expected vowel endings", () => {
    const words = buildSurahHifdhWords(1, fatihahAyahs);
    assert.equal(words.length, 29, "Surah Al-Fatihah should index 29 spoken Uthmani words");

    // Ayah 1: بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
    assert.equal(words[0].simpleKey, "بسم");
    assert.equal(words[0].expectedEndingVowel, "kasra");
    assert.equal(words[0].expectedEndingMark, "ِ");

    // Dagger alif alternatives for ٱلرَّحْمَٰنِ
    const rahmanAlts = buildSimpleAlternatives(words[2].displayUthmani);
    assert.ok(rahmanAlts.simpleAlts.includes("الرحمن"));
    assert.ok(rahmanAlts.simpleAlts.includes("الرحمان"));

    // Uthmani waw-dagger-alif spelling for الصَّلَوٰةَ
    const salahAlts = buildSimpleAlternatives("ٱلصَّلَوٰةَ");
    assert.ok(salahAlts.simpleAlts.includes("الصلاه"));

    // Ayah 5: إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ
    const nabudu = words.find(
      (w) => w.ayahNumber === 5 && normalizeSimpleArabicWord(w.displayUthmani) === "نعبد"
    );
    assert.ok(nabudu, "Should find نَعْبُدُ in Surah 1 Ayah 5");
    assert.equal(nabudu.expectedEndingVowel, "damma");
    assert.equal(nabudu.expectedEndingMark, "ُ");
    assert.equal(extractExpectedEndingVowel("عَلِيمًا").kind, "tanween_fath");
  });

  it("reveals words progressively and detects skipped words, wrong words, and ayah restarts in Instant Mode", () => {
    const words = buildSurahHifdhWords(1, fatihahAyahs);

    // 1. Clean progressive recitation of Ayah 1
    const clean = alignInstantWords({
      targets: words,
      startGlobalIndex: 0,
      spokenTranscript: "بسم الله الرحمن الرحيم",
      isFinalSegment: true,
    });
    assert.equal(clean.cursorIndex, 4);
    assert.equal(clean.evaluations[0].status, "correct");
    assert.equal(clean.evaluations[1].status, "correct");
    assert.equal(clean.evaluations[2].status, "correct");
    assert.equal(clean.evaluations[3].status, "correct");
    assert.equal(clean.mistakes.length, 0);

    // 2. Skipped word (skipped الرحمن -> jumped straight to الرحيم)
    const skipped = alignInstantWords({
      targets: words,
      startGlobalIndex: 0,
      spokenTranscript: "بسم الله الرحيم",
      isFinalSegment: true,
    });
    assert.equal(skipped.evaluations[2].status, "skipped");
    assert.equal(skipped.evaluations[3].status, "correct");
    assert.ok(skipped.mistakes.some((m) => m.kind === "skipped" && m.globalIndex === 2));

    // 3. Wrong word (substituted الكريم instead of الرحيم)
    const wrong = alignInstantWords({
      targets: words,
      startGlobalIndex: 0,
      spokenTranscript: "بسم الله الرحمن الكريم",
      isFinalSegment: true,
    });
    assert.equal(wrong.evaluations[3].status, "wrong_word");
    assert.equal(wrong.evaluations[3].heardText, "الكريم");
    assert.ok(wrong.mistakes.some((m) => m.kind === "wrong_word" && m.globalIndex === 3));

    // 4. Natural repeat from start of Ayah 1 without flagging bogus error
    const repeated = alignInstantWords({
      targets: words,
      startGlobalIndex: 0,
      spokenTranscript: "بسم الله بسم الله الرحمن الرحيم",
      isFinalSegment: true,
    });
    assert.equal(repeated.didRepeatRestart, true);
    assert.equal(repeated.cursorIndex, 4);
    assert.equal(repeated.mistakes.length, 0);

    // 5. Natural opening Isti'adhah before Al-Fatihah must be ignored without false mistakes
    const withIstiadhah = alignInstantWords({
      targets: words,
      startGlobalIndex: 0,
      spokenTranscript: "اعوذ بالله من الشيطان الرجيم بسم الله الرحمن الرحيم",
      isFinalSegment: true,
    });
    assert.equal(withIstiadhah.cursorIndex, 4);
    assert.equal(withIstiadhah.mistakes.length, 0);

    // 6. Opening Bismillah before Surah Al-Ikhlas (Surah 112) must be skipped cleanly
    const ikhlasAyahs = quranCorpus["112"].map(([textArabic, textEnglish, page], idx) => ({
      number: idx + 1,
      numberInSurah: idx + 1,
      textArabic,
      textEnglish,
      page,
    }));
    const ikhlasWords = buildSurahHifdhWords(112, ikhlasAyahs);
    const ikhlasRecite = alignInstantWords({
      targets: ikhlasWords,
      startGlobalIndex: 0,
      spokenTranscript: "بسم الله الرحمن الرحيم قل هو الله احد",
      isFinalSegment: true,
    });
    assert.equal(ikhlasRecite.cursorIndex, 4);
    assert.equal(ikhlasRecite.mistakes.length, 0);
  });

  it("normalizes real Muaalem FastConformer phoneme streams cleanly", () => {
    const rawSample = "قَاالُۥۥلَااعِلمَلَنَااااءِننننَكَءَںںںتَعَللَاامُلغُيُۥۥبڇ";
    const norm = normalizeMuaalemPhonemes(rawSample);
    assert.equal(norm, "قَالُولَاعِلمَلَنَاءِنَكَءَنتَعَلَامُلغُيُوب");
    assert.equal(uthmaniWordToPhonemeKey("بِسْمِ", true), "بِسمِ");
    assert.equal(uthmaniWordToPhonemeKey("ٱلرَّحْمَٰنِ", false), "رَحمَانِ");
  });

  it("reveals words from continuous phoneme streams, catches vowel-ending slips, and allows Quranic Waqf pauses", () => {
    const words = buildSurahHifdhWords(1, fatihahAyahs);
    const ayah5Start = words.findIndex((w) => w.ayahNumber === 5);
    assert.ok(ayah5Start > 0);

    // 1. Clean recitation of Ayah 1 with Waqf (sukun pause) on الرحيم (no trailing kasra)
    const waqfOk = alignPhonemeStream({
      targets: words,
      startGlobalIndex: 0,
      rawPhonemes: "بِسمِللااهِرَحمَاانِرَحِۦۦم",
      isFinalFlush: true,
    });
    assert.equal(waqfOk.cursorIndex, 4);
    assert.equal(waqfOk.evaluations[0].status, "correct");
    assert.equal(waqfOk.evaluations[2].status, "correct");
    assert.equal(waqfOk.evaluations[3].status, "correct", "Waqf stop with sukun at Ayah end must be accepted");
    assert.equal(waqfOk.mistakes.length, 0);

    // 2. Vowel-ending mistake on نَعْبُدُ (recited with Fatha نَعبُدَ instead of Damma نَعبُدُ)
    const vowelSlip = alignPhonemeStream({
      targets: words,
      startGlobalIndex: ayah5Start,
      rawPhonemes: "ءِيَااكَ" + "نَعبُدَ" + "وَءِيَااكَ" + "نَستَعِۦۦن",
      isFinalFlush: true,
    });
    assert.equal(vowelSlip.evaluations[ayah5Start].status, "correct");
    assert.equal(vowelSlip.evaluations[ayah5Start + 1].status, "vowel_mistake");
    assert.equal(vowelSlip.evaluations[ayah5Start + 1].vowelSlip?.expected, "damma");
    assert.equal(vowelSlip.evaluations[ayah5Start + 1].vowelSlip?.heard, "fatha");
    assert.equal(vowelSlip.evaluations[ayah5Start + 2].status, "correct");
    assert.equal(vowelSlip.evaluations[ayah5Start + 3].status, "correct");
    assert.equal(vowelSlip.mistakes.length, 1);
    assert.equal(vowelSlip.mistakes[0].kind, "vowel_mistake");

    // 3. Skipped word in continuous phoneme stream (skipped وَإِيَّاكَ in Ayah 5)
    const skippedPhoneme = alignPhonemeStream({
      targets: words,
      startGlobalIndex: ayah5Start,
      rawPhonemes: "ءِيَاكَنَعبُدُنَستَعِين",
      isFinalFlush: true,
    });
    assert.equal(skippedPhoneme.evaluations[ayah5Start].status, "correct");
    assert.equal(skippedPhoneme.evaluations[ayah5Start + 1].status, "correct");
    assert.equal(skippedPhoneme.evaluations[ayah5Start + 2].status, "skipped");
    assert.equal(skippedPhoneme.evaluations[ayah5Start + 3].status, "correct");

    // 4. Wrong word substitution in continuous phoneme stream (recited الحَكِيم instead of الرَّحِيم)
    const wrongWordPhoneme = alignPhonemeStream({
      targets: words,
      startGlobalIndex: 0,
      rawPhonemes: "بِسمِللااهِرَحمَاانِلحَكِۦۦم",
      isFinalFlush: true,
    });
    assert.equal(wrongWordPhoneme.evaluations[0].status, "correct");
    assert.equal(wrongWordPhoneme.evaluations[2].status, "correct");
    assert.equal(wrongWordPhoneme.evaluations[3].status, "wrong_word");
  });

  it("wires Android/iOS permissions, offline PCM worklet, service worker cache protection, and QML v1.1 notices", () => {
    const manifestXml = fs.readFileSync(
      path.join(process.cwd(), "android", "app", "src", "main", "AndroidManifest.xml"),
      "utf8"
    );
    assert.ok(manifestXml.includes("android.permission.RECORD_AUDIO"));
    assert.ok(manifestXml.includes("android.permission.MODIFY_AUDIO_SETTINGS"));
    assert.ok(manifestXml.includes("android.speech.RecognitionService"));

    const infoPlist = fs.readFileSync(
      path.join(process.cwd(), "ios", "App", "App", "Info.plist"),
      "utf8"
    );
    assert.ok(infoPlist.includes("NSMicrophoneUsageDescription"));
    assert.ok(infoPlist.includes("NSSpeechRecognitionUsageDescription"));

    assert.ok(fs.existsSync(path.join(process.cwd(), "public", "audio", "pcm-worklet.js")));

    const swJs = fs.readFileSync(path.join(process.cwd(), "public", "sw.js"), "utf8");
    assert.ok(swJs.includes("noor-muaalem-model-v1"));
    assert.ok(swJs.includes("audio/pcm-worklet.js"));

    const guideMatches = filterGuideSections(APP_GUIDE_SECTIONS, "mushafahah");
    assert.ok(guideMatches.length >= 1, "QML v1.1 AI advisory notice must be searchable in App Guide");

    const noticesMd = fs.readFileSync(path.join(process.cwd(), "THIRD_PARTY_NOTICES.md"), "utf8");
    assert.ok(noticesMd.includes("obadx/muaalem-fastconformer-base-v1"));
    assert.ok(noticesMd.includes("بالمشافهة"));
  });

  it("encodes valid 16 kHz mono WAV chunks, auto-boosts quiet laptop mics, filters Whisper silence hallucinations, and wires Cloudflare ASR", () => {
    const samples = new Float32Array(1600);
    samples[0] = 0.02; // Quiet -34 dB laptop mic sample
    samples[1] = -0.02;
    const wav = encodeMono16kWav(samples);
    assert.equal(wav.byteLength, 44 + 1600 * 2);
    assert.equal(String.fromCharCode(wav[0], wav[1], wav[2], wav[3]), "RIFF");
    assert.equal(String.fromCharCode(wav[8], wav[9], wav[10], wav[11]), "WAVE");
    // Verify quiet -34 dB peak was auto-normalized upward toward studio loudness (8x boost)
    const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
    const boostedSample0 = view.getInt16(44, true);
    assert.ok(boostedSample0 > 4500, `Expected auto-boosted sample > 4500, got ${boostedSample0}`);

    assert.equal(sanitizeAsrArabicText("اشتركوا في القناة"), "");
    assert.equal(sanitizeAsrArabicText("موسيقى"), "");
    assert.equal(sanitizeAsrArabicText("[موسيقى]"), "");
    assert.equal(sanitizeAsrArabicText("القرآن الكريم"), "");
    assert.equal(
      sanitizeAsrArabicText("  بسم الله الرحمن الرحيم  "),
      "بسم الله الرحمن الرحيم"
    );

    assert.ok(CLOUDFLARE_HIFDH_ASR_URL.startsWith("https://"));
    const workerSrc = fs.readFileSync(
      path.join(process.cwd(), "workers", "scholar-feeds", "src", "index.ts"),
      "utf8"
    );
    assert.ok(workerSrc.includes('url.pathname === "/hifdh-asr"'));
    assert.ok(workerSrc.includes("@cf/openai/whisper-large-v3-turbo"));
  });
});

describe("Guided Spotlight App Walkthrough & Hifdh Mini-Guide ([DEC-067])", () => {
  it("defines 6 unique walkthrough steps and 3 Hifdh mini-guide steps with wired DOM tour anchors", () => {
    assert.equal(WALKTHROUGH_STEPS.length, 6);
    const ids = new Set(WALKTHROUGH_STEPS.map((s) => s.id));
    assert.equal(ids.size, 6);
    assert.equal(HIFDH_MINI_GUIDE_STEPS.length, 3);

    const bottomNavSrc = fs.readFileSync(
      path.join(process.cwd(), "src", "components", "BottomNav.tsx"),
      "utf8"
    );
    const navbarSrc = fs.readFileSync(
      path.join(process.cwd(), "src", "components", "Navbar.tsx"),
      "utf8"
    );
    assert.ok(bottomNavSrc.includes('data-tour-id={`tour-nav-${item.id}`}'));
    assert.ok(bottomNavSrc.includes('data-tour-id="tour-nav-more"'));
    assert.ok(navbarSrc.includes('data-tour-id="tour-settings"'));
    assert.ok(navbarSrc.includes('data-tour-id="tour-guide"'));
  });

  it("places spotlight cards above bottom-nav mobile buttons, below top-bar buttons, and centered when missing", () => {
    // 1. Mobile 360x740 bottom nav target -> must place ABOVE and stay inside margins
    const mobileBottom = computeSpotlightCardPosition({
      targetRect: { top: 684, left: 290, width: 64, height: 50 },
      viewportWidth: 360,
      viewportHeight: 740,
      cardWidth: 336,
      cardHeight: 280,
    });
    assert.equal(mobileBottom.placement, "above");
    assert.ok(mobileBottom.left >= 12 && mobileBottom.left + 336 <= 348);
    assert.ok(mobileBottom.top >= 12 && mobileBottom.top + 280 < 684);

    // 2. Desktop top-bar settings button -> must place BELOW
    const desktopTop = computeSpotlightCardPosition({
      targetRect: { top: 10, left: 1320, width: 40, height: 40 },
      viewportWidth: 1400,
      viewportHeight: 900,
      cardWidth: 390,
      cardHeight: 280,
    });
    assert.equal(desktopTop.placement, "below");
    assert.ok(desktopTop.top >= 60);
    assert.ok(desktopTop.left + 390 <= 1388);

    // 3. No visible target -> centered fallback
    const centered = computeSpotlightCardPosition({
      targetRect: null,
      viewportWidth: 400,
      viewportHeight: 800,
      cardWidth: 320,
      cardHeight: 260,
    });
    assert.equal(centered.placement, "center");
    assert.equal(centered.left, 40);
    assert.equal(centered.top, 270);
  });
});
