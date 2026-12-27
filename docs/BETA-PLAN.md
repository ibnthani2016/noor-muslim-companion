# Noor Beta Plan (one page)

**Goal:** prayer-time correctness, alarm reliability, and daily-adhkar retention proven across **multiple timezones and devices** — the three things that make or break a prayer app.
**Cohort:** 20 beta users across ≥4 timezones (you + family in Nigeria, friends abroad — this is the hard-to-recruit-but-critical cohort). Android first (widget + alarms are Android-first), 3–5 iOS users.
**Duration:** 4 weeks (must span at least one month boundary to exercise Hijri rollover and date-keyed streaks).

## Week-by-week
| Week | Ask | What you verify |
|---|---|---|
| 1 | Install, set city/method, compare Fajr/Isha against local masjid timetable | Astronomy correctness per method; ±30m adjustments land |
| 2 | Enable adhan alarms + morning/evening adhkar; use the widget | Alarm firing through Doze/OEM killers (Xiaomi/Oppo/Infinix are the known offenders); widget refresh |
| 3 | Quran reader + mini-player through a full Juz; one hifdh session | Offline surah cache; audio caching; mini-player persistence across screens |
| 4 | Ibadah Focus app-blocking + backup/restore round trip | Usage-Access guard on real devices; JSON backup restores on a *second* device |

## Success metrics
- **Prayer-time correctness:** ≥95% of users report matching their local timetable within adjustment tolerance.
- **Alarm reliability:** ≥95% of expected adhan alarms fire (user-reported + heartbeat).
- **Retention:** ≥50% still opening adhkar daily in Week 4.
- **Timezone soak:** zero date-keyed streak resets reported at a timezone or month boundary.

## Instrumentation
- Error beacon (opt-in). No location data ever — city selection is manual; keep it that way (say so in the beta invite, it builds trust).
- One event counts as two: alarm-scheduled vs alarm-fired (the gap between them is the reliability metric).

## Exit criteria
- **Store submission:** alarm reliability ≥95% on the top-3 OEMs in your cohort *and* a clean 4th week (month-boundary rollover).
- **Iterate:** alarms fine but retention low → the daily loop needs work, not the astronomy.
- **Kill signal:** alarms unreliable on major OEMs after mitigation attempts — prayer apps live and die on this; don't ship unreliable alarms.

## Non-negotiables
- Beta APK distributed directly (Play closed testing later); the debug APK must never carry beta user data.
- Every beta user is told: "prayer times are calculated, always confirm with your local masjid" — in the app and the invite.
