"use client";

import React from "react";
import { QuranBookmark, QuranVerseNote } from "@/types";
import { getNoteKey, normalizeBookmarkFolder } from "@/utils/quranStudy";
import { Bookmark, Folder, Plus, StickyNote, X } from "lucide-react";

interface QuranBookmarksNotesDrawerProps {
  bookmarks: QuranBookmark[];
  filteredBookmarks: QuranBookmark[];
  allBookmarkFolders: string[];
  activeBookmarkFolder: string;
  newFolderInput: string;
  savedNotesList: QuranVerseNote[];
  verseNotes: Record<string, QuranVerseNote>;
  onClose: () => void;
  onSelectFolder: (folder: string) => void;
  onChangeNewFolderInput: (val: string) => void;
  onAddCustomFolder: (e: React.FormEvent) => void;
  onOpenSurahAtAyah: (surahNum: number, ayahNum: number) => void;
  onToggleBookmarkAyah: (surahNum: number, surahName: string, ayahNum: number) => void;
  onUpdateBookmarkFolder: (surahNum: number, ayahNum: number, folder: string) => void;
}

export const QuranBookmarksNotesDrawer: React.FC<QuranBookmarksNotesDrawerProps> = ({
  bookmarks,
  filteredBookmarks,
  allBookmarkFolders,
  activeBookmarkFolder,
  newFolderInput,
  savedNotesList,
  verseNotes,
  onClose,
  onSelectFolder,
  onChangeNewFolderInput,
  onAddCustomFolder,
  onOpenSurahAtAyah,
  onToggleBookmarkAyah,
  onUpdateBookmarkFolder,
}) => {
  return (
    <div className="rounded-2xl bg-slate-900/90 border border-amber-500/30 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
          <Bookmark className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
          <span>Bookmarks &amp; Reflection Notes</span>
        </h4>
        <button onClick={onClose} className="text-xs text-slate-400 hover:text-white">
          Close
        </button>
      </div>

      {/* Folder Filter Pills + Notes Tab */}
      <div className="flex flex-wrap items-center gap-1.5">
        {["All", ...allBookmarkFolders, "Notes"].map((folder) => {
          const isSelected = activeBookmarkFolder === folder;
          const count =
            folder === "All"
              ? bookmarks.length
              : folder === "Notes"
              ? savedNotesList.length
              : bookmarks.filter((b) => normalizeBookmarkFolder(b.folder) === folder).length;
          return (
            <button
              key={folder}
              onClick={() => onSelectFolder(folder)}
              className={`min-h-9 px-3 py-1 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition ${
                isSelected
                  ? "bg-amber-500/20 border-amber-400 text-amber-200"
                  : "bg-slate-950/70 border-slate-800 text-slate-300 hover:text-white"
              }`}
            >
              {folder === "Notes" ? (
                <StickyNote className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <Folder className="w-3.5 h-3.5 text-emerald-400" />
              )}
              <span>
                {folder} ({count})
              </span>
            </button>
          );
        })}
      </div>

      {/* Add Custom Folder Row */}
      <form onSubmit={onAddCustomFolder} className="flex items-center gap-2">
        <input
          type="text"
          value={newFolderInput}
          onChange={(e) => onChangeNewFolderInput(e.target.value)}
          placeholder="New folder (e.g. Jumu'ah, Tafsir)..."
          aria-label="New bookmark folder name"
          className="flex-1 min-h-10 rounded-xl bg-slate-950 border border-slate-800 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
        />
        <button
          type="submit"
          className="min-h-10 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-emerald-900/60 border border-slate-700 text-xs font-semibold text-emerald-300 flex items-center gap-1 shrink-0 transition"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Folder</span>
        </button>
      </form>

      {activeBookmarkFolder === "Notes" ? (
        savedNotesList.length === 0 ? (
          <p className="text-xs text-slate-400">
            No reflection notes yet. Tap the Note button on any verse while reading to save a
            private reflection.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {savedNotesList.map((note) => (
              <div
                key={getNoteKey(note.surahNumber, note.ayahNumber)}
                onClick={() => onOpenSurahAtAyah(note.surahNumber, note.ayahNumber)}
                className="cursor-pointer p-3 rounded-xl bg-slate-950/80 hover:bg-amber-950/30 border border-slate-800 hover:border-amber-500/40 space-y-1.5 transition"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-amber-300">
                    Surah {note.surahName || note.surahNumber} ({note.surahNumber}:
                    {note.ayahNumber})
                  </span>
                  <span className="text-[10px] text-slate-400">Tap to open</span>
                </div>
                <p className="text-xs text-slate-200 line-clamp-3 whitespace-pre-wrap">
                  {note.text}
                </p>
              </div>
            ))}
          </div>
        )
      ) : filteredBookmarks.length === 0 ? (
        <p className="text-xs text-slate-400">
          {bookmarks.length === 0
            ? "No bookmarked verses yet. Tap the bookmark icon on any verse inside a Surah to save it here."
            : `No verses saved in "${activeBookmarkFolder}" yet.`}
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
          {filteredBookmarks.map((b) => {
            const folderValue = normalizeBookmarkFolder(b.folder);
            const notePreview = verseNotes[getNoteKey(b.surahNumber, b.ayahNumber)]?.text;
            return (
              <div
                key={`${b.surahNumber}:${b.ayahNumber}`}
                onClick={() => onOpenSurahAtAyah(b.surahNumber, b.ayahNumber)}
                className="cursor-pointer p-3 rounded-xl bg-slate-950/70 hover:bg-emerald-950/40 border border-slate-800 hover:border-emerald-500/40 space-y-2 transition"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">
                      Surah {b.surahName} ({b.surahNumber}:{b.ayahNumber})
                    </div>
                    <div className="text-[10px] text-slate-400">Tap to jump to verse</div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleBookmarkAyah(b.surahNumber, b.surahName, b.ayahNumber);
                    }}
                    className="p-1 text-slate-500 hover:text-rose-400 shrink-0"
                    title="Remove Bookmark"
                    aria-label={`Remove bookmark ${b.surahNumber}:${b.ayahNumber}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                {notePreview && (
                  <p className="text-[11px] text-amber-200/90 line-clamp-2 border-l-2 border-amber-500/50 pl-2">
                    {notePreview}
                  </p>
                )}
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800/80"
                >
                  <span className="text-[10px] text-slate-400">Folder:</span>
                  <select
                    value={folderValue}
                    onChange={(e) =>
                      onUpdateBookmarkFolder(b.surahNumber, b.ayahNumber, e.target.value)
                    }
                    aria-label={`Folder for ${b.surahNumber}:${b.ayahNumber}`}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-emerald-300 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="General">General</option>
                    {allBookmarkFolders.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
