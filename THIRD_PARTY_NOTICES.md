# Third-party notices

## Hisn al-Muslim adhkar library

The Library tab in the Adhkar screen (`src/data/hisnLibrary.json`) is built from the
Arabic and English data of **Islamic-Pro-azkar-API** by YousefAsalya
(https://github.com/YousefAsalya/Islamic-Pro-azkar-API), which compiles the book
*Hisn al-Muslim* (Fortress of the Muslim) by Sa'id bin Ali bin Wahf al-Qahtani.

The data was merged by chapter and item id, whitespace was normalised, and nothing was
added to the wording. The dataset contains no transliteration or hadith references, so
the Library tab does not show them. The curated sections above it keep their own references.
On-demand per-supplication Hisn al-Muslim studio recitations (`1.mp3` through `267.mp3`)
stream from the same MIT-licensed **Islamic-Pro-azkar-API** repository via jsDelivr (with
`hisnmuslim.com` fallback), and full-session Morning/Evening Sheikh Adhkar streams load
on demand from public Internet Archive collections (`archive.org/details/adkar-Morning-Evening`)
and cache locally on the user's device only when played or saved offline.

License text of Islamic-Pro-azkar-API:

MIT License

Copyright (c) 2026 Islamic Pro - Azkar API Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Bundled Adhan audio (Web, PWA, and Android)

The Adhan audio files in `public/audio/` and `android/app/src/main/res/raw/` are mono,
44.1 kHz, 56 kbps AAC-LC `.m4a` copies remastered for phone speakers with `ffmpeg`
(`highpass=f=180, acompressor, loudnorm=I=-10:TP=-0.5:LRA=7, alimiter=limit=0.95`)
from open-licensed recordings hosted on Wikimedia Commons:

1. **`athan_makkah.m4a`** — *"Adhan, Great Mosque of Mecca - Jan 21, 2013"* by **Seyfula Islam**
   - Source: https://commons.wikimedia.org/wiki/File:Adhan,_Great_Mosque_of_Mecca_-_Jan_21,_2013.webm
   - License: **CC BY 3.0** (https://creativecommons.org/licenses/by/3.0/)
   - Modifications: Audio extracted, mixed to mono, loudness-normalized, encoded as AAC `.m4a`.

2. **`athan_madinah.m4a`** — *"Call to prayer from the Prophet's Mosque"* by **ejaz215** (Freesound #33937)
   - Source: https://commons.wikimedia.org/wiki/File:33937_ejaz215_call-to-prayer-from-the-prophet-s-mo.ogg
   - License: **CC BY 3.0** (https://creativecommons.org/licenses/by/3.0/)
   - Modifications: Mixed to mono, loudness-normalized, encoded as AAC `.m4a`.

3. **`athan_classic.m4a`** — *"The Adhan - Muslim Call to Prayer - Aaqib Azeez"* by **Atcovi** (recited by Aaqib Azeez)
   - Source: https://commons.wikimedia.org/wiki/File:The_Adhan_-_Muslim_Call_to_Prayer_-_Aaqib_Azeez.mp3
   - License: **CC0 1.0 Universal (Public Domain Dedication)** (https://creativecommons.org/publicdomain/zero/1.0/)
   - Modifications: Mixed to mono, loudness-normalized, encoded as AAC `.m4a`.

4. **`athan_fajr.m4a`** — *"Eid al-Fitr Fajr azan at Malmö Mosque - 19 August 2012"* by **Islamic Center Malmö**
   - Source: https://commons.wikimedia.org/wiki/File:Eid_al-Fitr_Fajr_azan_at_Malm%C3%B6_Mosque_-_19_August_2012.webm
   - License: **CC BY 3.0** (https://creativecommons.org/licenses/by/3.0/)
   - Modifications: Audio extracted, trimmed (`00:05.05` to `03:56.60`, removing opening cough and trailing Salawat), mixed to mono, faded smoothly at edges, remastered for phone speakers (`highpass=f=180`, compression, `-10 LUFS`, limiter), encoded as 44.1 kHz 56 kbps AAC `.m4a`.

5. **`athan_takbir.m4a`** — Short 10.5-second Opening Takbir ("Allahu Akbar, Allahu Akbar") derived from item #1 (`athan_makkah.m4a`, **Seyfula Islam**, **CC BY 3.0**)
   - Source: https://commons.wikimedia.org/wiki/File:Adhan,_Great_Mosque_of_Mecca_-_Jan_21,_2013.webm
   - License: **CC BY 3.0** (https://creativecommons.org/licenses/by/3.0/)
   - Modifications: First `10.5` seconds trimmed with smooth fade-in and fade-out edges, mono 44.1 kHz 56 kbps AAC `.m4a` (`public/audio/athan_takbir.m4a` and `android/app/src/main/res/raw/athan_takbir.m4a`).

The previous `islamcan.com` preview copies (`azan1.mp3`, `azan2.mp3`, `azan3.mp3` / `athan_aqsa.m4a`)
were removed on 2026-12-23 so all bundled Adhan audio carries verified redistribution rights.

## On-demand Extended Muezzin & Dedicated Fajr Library

Additional renowned Muezzin calls (Mishary Rashid Alafasy, Sheikh Ali Ahmed Mulla, Sheikh Essam Bukhari / Madinah Surayhi, Nasser Al-Qatami, Abdulnasser Harak of Egypt, Naji Al-Qazzaz of Al-Aqsa, plus Makkah Haramain Fajr and Alafasy Fajr) are NOT bundled inside the repository or APK. They stream on demand from public Internet Archive collections (`archive.org/download/...`) and cache locally on the user's device only when played or saved offline.

## Bundled iOS notification sounds

The files in `ios/App/App/*.caf` (`athan_makkah.caf`, `athan_madinah.caf`, `athan_classic.caf`,
`athan_fajr.caf`, and `athan_takbir.caf`) are opening excerpts trimmed from the same verified
Wikimedia Commons recordings above, encoded as mono 22.05 kHz `.caf` with smooth
fade-in/fade-out edges to satisfy Apple's 30-second local notification sound limit.

`ios/App/App/athan_chime.caf` (2.64 seconds, mono 22.05 kHz IMA4 ADPCM `.caf`) is an original
soft two-tone bell chime synthesized with `ffmpeg` (`sine` tones at 523.25 Hz and 783.99 Hz).
The older unverified `ios/App/App/athan.wav` file was removed.

## On-demand Offline Quran AI Model (Hifdh Recite & Reveal)

The optional Offline Quran AI engine (`obadx/muaalem-fastconformer-base-v1`) is NOT bundled inside the repository or APK. It downloads directly from Hugging Face (`https://huggingface.co/obadx/muaalem-fastconformer-base-v1`) only when the user opts into Offline Quran AI Mode, and runs locally on-device via Google LiteRT.js (`@litertjs/core`, Apache-2.0).

- **Model:** `obadx/muaalem-fastconformer-base-v1` (Copyright (c) 2025 obadx and contributors)
- **License:** **Quran Muaalem License (QML), Version 1.1** (Apache License 2.0 + Sharia compliance, no advertisements, free access, and mandatory AI advisory notice)
- **Mandatory AI Advisory Notice (EN):** "This Quranic Teacher is an artificial-intelligence model that may make mistakes. It is intended for assistance only and must not be relied upon. It is not a replacement for a proficient, authorized teacher, because the Quran is only received through oral transmission (mushafahah)."
- **Mandatory AI Advisory Notice (AR):** "هذا المعلّم القرآني نموذج ذكاء اصطناعي قد يخطئ؛ فهو للإعانة فقط ولا يُعتمد عليه، وليس بديلاً عن معلّمٍ مُتقِنٍ مُجاز؛ لأنّ القرآن لا يُؤخذ إلا بالمشافهة."

## Speech & Runtime Packages

- **`@litertjs/core`** — Google LLC, **Apache License 2.0** (on-device WebAssembly LiteRT inference runtime, downloaded on demand only for Offline Quran AI Mode).
- **`@capacitor-community/speech-recognition`** — Capacitor Community contributors, **MIT License** (native Android/iOS bridge for optional 0 MB Instant Speech Mode).