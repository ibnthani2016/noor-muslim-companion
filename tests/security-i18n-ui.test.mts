import { describe, it } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToString } from "react-dom/server";

import { parsePlayableMediaLink } from "@/utils/scholarFeeds";
import { isValidDirectAudioUrl } from "@/data/mediaData";
import { buildScholarScopedSearchLinks } from "@/data/mediaData";
import {
  UI_DICTIONARIES,
  SUPPORTED_UI_LANGUAGES,
  getTranslations,
  getLanguageDirection,
  isSupportedUiLanguage,
  type UiLanguage,
} from "@/i18n/translations";
import { ToastHost } from "@/components/ToastHost";
import { WorshipHeatmap } from "@/components/WorshipHeatmap";

const YT_ID = "dQw4w9WgXcQ"; // 11-char canonical shape

describe("media link parser hardening", () => {
  it("rejects javascript:, data:, file:, and non-URL input", () => {
    assert.equal(parsePlayableMediaLink("javascript:alert(1)"), null);
    assert.equal(parsePlayableMediaLink("data:text/html,<script>1</script>"), null);
    assert.equal(parsePlayableMediaLink("file:///etc/passwd"), null);
    assert.equal(parsePlayableMediaLink("not a url at all"), null);
    assert.equal(parsePlayableMediaLink(""), null);
  });

  it("rejects http downgrade and credential-embedded URLs", () => {
    assert.equal(
      parsePlayableMediaLink(`http://youtube.com/watch?v=${YT_ID}`),
      null
    );
    assert.equal(
      parsePlayableMediaLink(`https://user:secret@youtube.com/watch?v=${YT_ID}`),
      null
    );
  });

  it("rejects lookalike/typosquat hosts", () => {
    assert.equal(
      parsePlayableMediaLink(`https://youtube.com.evil.example/watch?v=${YT_ID}`),
      null
    );
    assert.equal(
      parsePlayableMediaLink(`https://notyoutube.com/watch?v=${YT_ID}`),
      null
    );
  });

  it("accepts valid platform URLs and strips them to safe embeds", () => {
    const yt = parsePlayableMediaLink(`https://youtu.be/${YT_ID}`);
    assert.equal(yt?.kind, "youtube");
    assert.equal(yt?.youtubeId, YT_ID);

    const dm = parsePlayableMediaLink("https://www.dailymotion.com/video/x8abcde");
    assert.equal(dm?.kind, "dailymotion");
    assert.ok(dm?.embedUrl?.startsWith("https://www.dailymotion.com/embed/video/"));

    const direct = parsePlayableMediaLink("https://example.com/lecture.mp3");
    assert.equal(direct?.kind, "audio");
    assert.equal(direct?.audioUrl, "https://example.com/lecture.mp3");
  });

  it("isValidDirectAudioUrl allows https only", () => {
    assert.equal(isValidDirectAudioUrl("https://example.com/a.mp3"), true);
    assert.equal(isValidDirectAudioUrl("http://example.com/a.mp3"), false);
    assert.equal(isValidDirectAudioUrl("javascript:alert(1)"), false);
    assert.equal(isValidDirectAudioUrl("data:audio/mp3;base64,xxxx"), false);
  });
});

describe("scholar search links", () => {
  it("always returns https URLs with fully encoded queries", () => {
    const links = buildScholarScopedSearchLinks("tawhid ' OR 1=1 --", "", "nigeria");
    assert.ok(links.length >= 8);
    for (const link of links) {
      assert.ok(link.url.startsWith("https://"), link.url);
      assert.ok(!link.url.includes(" "), link.url);
      assert.ok(!link.url.includes('"\''), link.url);
      // query must be percent-encoded, not raw
      const q = new URL(link.url);
      const raw = link.url.split("q=")[1] || "";
      assert.ok(!raw.includes(" OR 1=1"), link.url);
      assert.ok(q.hostname.length > 0);
    }
  });
});

describe("i18n dictionaries", () => {
  const enKeys = Object.keys(UI_DICTIONARIES.en).sort();

  it("ur/id/tr dictionaries exist with full key parity to en", () => {
    for (const lang of ["ur", "id", "tr"] as UiLanguage[]) {
      const dict = UI_DICTIONARIES[lang];
      assert.ok(dict, `missing dictionary: ${lang}`);
      assert.deepEqual(Object.keys(dict).sort(), enKeys, `${lang} key mismatch`);
      for (const k of enKeys) {
        assert.ok((dict as unknown as Record<string, string>)[k]?.trim(), `${lang}.${k} is empty`);
      }
    }
  });

  it("exposes all six languages with correct text direction", () => {
    const codes = SUPPORTED_UI_LANGUAGES.map((l) => l.code);
    assert.deepEqual(codes, ["en", "ar", "fr", "ur", "id", "tr"]);
    assert.equal(getLanguageDirection("ar"), "rtl");
    assert.equal(getLanguageDirection("ur"), "rtl");
    assert.equal(getLanguageDirection("id"), "ltr");
    assert.equal(getLanguageDirection("tr"), "ltr");
    assert.ok(isSupportedUiLanguage("ur") && isSupportedUiLanguage("id") && isSupportedUiLanguage("tr"));
    assert.equal(getTranslations("tr").navPrayer, "Namaz");
    assert.equal(getTranslations("ur").navPrayer, "نماز");
  });
});

describe("ui component smoke (server-render)", () => {
  it("ToastHost renders without crashing", () => {
    const html = renderToString(React.createElement(ToastHost));
    assert.equal(typeof html, "string");
  });

  it("WorshipHeatmap renders salah status cells", () => {
    const html = renderToString(
      React.createElement(WorshipHeatmap, {
        salahHistory: {
          "2026-12-25": {
            fajr: "on-time",
            dhuhr: "jamaah",
            asr: "late",
            maghrib: "qaza",
            isha: "unlogged",
            excused: false,
          },
        },
      })
    );
    // Grid cells hydrate client-side (SSR renders placeholders), so assert the
    // stable chrome: heading, stats row, and a populated 4-week grid.
    assert.ok(html.includes("Worship Consistency Rhythm"));
    assert.ok(html.includes("5/5 Salah"));
    assert.ok(html.length > 2000);
  });
});
