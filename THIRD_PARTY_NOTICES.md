# Third-party notices

## Hisn al-Muslim adhkar library

The Library tab in the Adhkar screen (`src/data/hisnLibrary.json`) is built from the
Arabic and English data of **Islamic-Pro-azkar-API** by YousefAsalya
(https://github.com/YousefAsalya/Islamic-Pro-azkar-API), which compiles the book
*Hisn al-Muslim* (Fortress of the Muslim) by Sa'id bin Ali bin Wahf al-Qahtani.

The data was merged by chapter and item id, whitespace was normalised, and nothing was
added to the wording. The dataset contains no transliteration or hadith references, so
the Library tab does not show them. The curated sections above it keep their own references.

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

## Bundled Android Adhan audio

The native Android notification audio files in `android/app/src/main/res/raw/`
(`athan_makkah.m4a`, `athan_madinah.m4a`, `athan_aqsa.m4a`) are mono loudness-normalized
copies of the preview recordings already configured in `src/utils/athanAudio.ts` from
https://www.islamcan.com/audio/adhan/ (`azan1.mp3`, `azan2.mp3`, `azan3.mp3`). Verify
redistribution rights for those recordings before commercial store distribution.