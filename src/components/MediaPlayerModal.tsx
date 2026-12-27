"use client";

import React from "react";
import { MediaItem } from "@/types";
import { startBackgroundAudio, stopBackgroundAudio } from "@/utils/backgroundAudio";
import { CheckCircle2, Download, ExternalLink, Headphones, Volume2, X } from "lucide-react";

interface MediaPlayerModalProps {
  media: MediaItem;
  isTabActive: boolean;
  isRadioPlaying: boolean;
  isWatched: boolean;
  isAudioOnlyMode: boolean;
  isOfflineCached: boolean;
  offlineAudioUrl: string | null;
  onClose: () => void;
  onToggleWatched: (id: string) => void;
  onToggleAudioOnlyMode: () => void;
  onToggleCacheDirectAudio: (url: string, title: string, e: React.MouseEvent) => void;
}

export const MediaPlayerModal: React.FC<MediaPlayerModalProps> = ({
  media,
  isTabActive,
  isRadioPlaying,
  isWatched,
  isAudioOnlyMode,
  isOfflineCached,
  offlineAudioUrl,
  onClose,
  onToggleWatched,
  onToggleAudioOnlyMode,
  onToggleCacheDirectAudio,
}) => {
  const handleClose = () => {
    if ((media.audioUrl || media.videoUrl) && !isRadioPlaying) {
      stopBackgroundAudio("media");
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={media.title}
      onClick={handleClose}
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="preserve-dark relative w-full max-w-4xl bg-slate-900 rounded-3xl overflow-hidden border border-white/[0.1] shadow-2xl space-y-4"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between p-4 px-6 border-b border-white/[0.06] bg-slate-950/70">
          <div className="space-y-0.5 pr-4 min-w-0">
            <h3 className="text-sm md:text-base font-bold text-white truncate">{media.title}</h3>
            <p className="text-xs text-emerald-400 font-medium truncate">
              {media.speakerOrArtist}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleWatched(media.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition active:scale-95 ${
                isWatched
                  ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300"
                  : "bg-slate-800 border-white/[0.06] text-slate-300 hover:text-white"
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isWatched ? "Watched" : "Mark Watched"}</span>
            </button>

            {/* Focus Listen toggle (dims video visual while keeping controls playable on mobile) */}
            <button
              onClick={onToggleAudioOnlyMode}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition active:scale-95 ${
                isAudioOnlyMode
                  ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300"
                  : "bg-slate-800 border-white/[0.06] text-slate-300 hover:text-white"
              }`}
              title="Dim visual video to listen distraction-free"
            >
              <Headphones className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isAudioOnlyMode ? "Focus Listen" : "Video"}</span>
            </button>

            <button
              onClick={handleClose}
              aria-label="Close Media Player"
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors shrink-0 active:scale-95"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {(media.youtubeId || media.embedUrl) && (
          <p className="px-4 md:px-6 -mt-1 mb-1 text-[10px] text-slate-500">
            External content from {media.youtubeId ? "YouTube" : "a third-party platform"} —
            Noor does not control or endorse third-party media.
          </p>
        )}
        {/* Video Player Embed (keeps YouTube iframe visible enough for mobile playback & controls even in Focus Listen mode) */}
        <div className="px-4 md:px-6">
          <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-black shadow-inner border border-white/[0.08]">
            {media.youtubeId ? (
              <>
                {isTabActive && (
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${media.youtubeId}?rel=0&modestbranding=1`}
                    title={media.title}
                    referrerPolicy="strict-origin-when-cross-origin"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className={`w-full h-full border-0 transition-opacity duration-300 ${
                      isAudioOnlyMode ? "opacity-15" : "opacity-100"
                    }`}
                  />
                )}
                {isAudioOnlyMode && (
                  <div className="pointer-events-none absolute inset-x-0 top-0 bottom-14 flex flex-col items-center justify-center space-y-2.5 bg-gradient-to-b from-slate-950/95 via-emerald-950/85 to-slate-950/60 text-slate-200 p-6 text-center">
                    <div className="w-14 h-14 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                      <Headphones className="w-7 h-7" />
                    </div>
                    <p className="text-sm font-semibold text-white">Focus Listening Mode</p>
                    <p className="text-xs text-slate-300 max-w-sm">
                      YouTube pauses embeds when the screen locks (YouTube policy). Use Direct Quran
                      Audio Radio for locked-screen listening.
                    </p>
                  </div>
                )}
              </>
            ) : media.embedUrl ? (
              isTabActive ? (
                <iframe
                  src={media.embedUrl}
                  title={media.title}
                  referrerPolicy="strict-origin-when-cross-origin"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className={`w-full h-full border-0 transition-opacity duration-300 ${
                    isAudioOnlyMode ? "opacity-15" : "opacity-100"
                  }`}
                />
              ) : null
            ) : media.videoUrl ? (
              <video
                controls
                autoPlay
                playsInline
                src={media.videoUrl}
                poster={media.thumbnailUrl || undefined}
                onPlay={() =>
                  startBackgroundAudio("media", media.title, media.speakerOrArtist || "Video Lecture")
                }
                onPause={() => {
                  if (!isRadioPlaying) stopBackgroundAudio("media");
                }}
                onEnded={() => {
                  if (!isRadioPlaying) stopBackgroundAudio("media");
                }}
                className="w-full h-full object-contain bg-black"
              />
            ) : media.audioUrl ? (
              <div className="w-full h-full flex flex-col items-center justify-center space-y-4 bg-gradient-to-br from-slate-950 via-emerald-950/50 to-slate-950 p-6 text-slate-200">
                <Volume2 className="w-12 h-12 text-emerald-400" />
                <div className="text-center space-y-1">
                  <p className="text-sm font-bold text-white">{media.title}</p>
                  <p className="text-xs text-slate-400">
                    {isOfflineCached ? "Cached offline ready" : "Direct HTTPS audio stream"}
                  </p>
                </div>
                <audio
                  controls
                  autoPlay
                  src={offlineAudioUrl || media.audioUrl}
                  onPlay={() =>
                    startBackgroundAudio("media", media.title, media.speakerOrArtist || "Direct Audio")
                  }
                  onPause={() => stopBackgroundAudio("media")}
                  onEnded={() => stopBackgroundAudio("media")}
                  className="w-full max-w-md"
                />
                <button
                  type="button"
                  onClick={(e) => onToggleCacheDirectAudio(media.audioUrl!, media.title, e)}
                  className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1.5 transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isOfflineCached ? "Remove Offline Copy" : "Download for Offline"}</span>
                </button>
              </div>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center space-y-3 bg-slate-950 text-slate-400">
                <Volume2 className="w-12 h-12 text-emerald-400 animate-pulse" />
                <p className="text-sm">Audio stream ready</p>
              </div>
            )}
          </div>
        </div>

        {/* Video Info Details & Direct YouTube Fallback */}
        <div className="p-4 px-6 pb-6 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
            <div className="flex items-center gap-2">
              <span className="capitalize px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-semibold">
                {media.category}
              </span>
              <span className="font-mono text-slate-400">{media.duration}</span>
            </div>

            {media.youtubeId && (
              <a
                href={`https://www.youtube.com/watch?v=${media.youtubeId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 font-semibold transition"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open on YouTube</span>
              </a>
            )}
          </div>
          <p className="text-xs text-slate-300 leading-relaxed font-sans">{media.description}</p>
        </div>
      </div>
    </div>
  );
};
