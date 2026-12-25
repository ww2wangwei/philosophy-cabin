"use client";
import { useEffect, useState } from "react";
import {
  useBookmarks,
  useNote,
  useAsked,
} from "@/lib/user-store";
import type { Philosopher } from "@/data/philosophers";
import { Bookmark, BookmarkCheck, Pencil, MessageCircle } from "lucide-react";
import PhilosopherAvatar from "@/components/PhilosopherAvatar";

export default function PhilosopherActions({
  p,
  layout = "row",
}: {
  p: Philosopher;
  layout?: "row" | "panel";
}) {
  const [bookmarks, setBookmarks] = useBookmarks();
  const [note, setNote] = useNote(p.id);
  const [asked] = useAsked();
  const askedCount = asked[p.id] ?? 0;
  const bookmarked = bookmarks.includes(p.id);

  const [editingNote, setEditingNote] = useState(false);
  const [draftNote, setDraftNote] = useState(note);
  useEffect(() => setDraftNote(note), [note]);

  function toggleBookmark() {
    setBookmarks((prev) =>
      prev.includes(p.id)
        ? prev.filter((id) => id !== p.id)
        : [...prev, p.id]
    );
  }

  function saveNote() {
    setNote(draftNote);
    setEditingNote(false);
  }

  if (layout === "panel") {
    return (
      <div className="scroll-edge rounded-md border-2 border-ink/15 bg-paper-2/80 p-5 shadow-ink-soft">
        <div className="flex items-center gap-3">
          <PhilosopherAvatar p={p} size="sm" />
          <div className="flex-1">
            <div className="text-brush text-lg text-ink">{p.name}</div>
            <div className="text-[10px] tracking-[0.3em] text-ink-mute">
              {p.era} · {askedCount > 0 ? `聊过 ${askedCount} 次` : "尚未问过"}
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            onClick={toggleBookmark}
            className={
              "inline-flex items-center gap-1 rounded-sm border px-3 py-1.5 text-xs transition-colors " +
              (bookmarked
                ? "border-vermilion bg-vermilion text-paper"
                : "border-ink/20 bg-paper text-ink-soft hover:bg-paper-2")
            }
          >
            {bookmarked ? (
              <BookmarkCheck className="h-3.5 w-3.5" />
            ) : (
              <Bookmark className="h-3.5 w-3.5" />
            )}
            {bookmarked ? "已收藏" : "收藏"}
          </button>
          <button
            onClick={() => setEditingNote((v) => !v)}
            className="inline-flex items-center gap-1 rounded-sm border border-ink/20 bg-paper px-3 py-1.5 text-xs text-ink-soft hover:bg-paper-2"
          >
            <Pencil className="h-3.5 w-3.5" />
            {note ? "改笔记" : "写笔记"}
          </button>
        </div>

        {(editingNote || note) && (
          <div className="mt-3">
            <textarea
              value={draftNote}
              onChange={(e) => setDraftNote(e.target.value)}
              placeholder="把他/她放在心里的哪一格?"
              rows={3}
              className="w-full resize-none rounded-sm border border-ink/20 bg-paper px-3 py-2 text-sm leading-relaxed text-ink placeholder:text-ink-mute focus:border-vermilion focus:outline-none"
            />
            {editingNote && (
              <div className="mt-2 flex items-center justify-end gap-2">
                <button
                  onClick={() => {
                    setDraftNote(note);
                    setEditingNote(false);
                  }}
                  className="rounded-sm border border-ink/20 px-3 py-1 text-xs text-ink-soft hover:bg-paper-2"
                >
                  取消
                </button>
                <button
                  onClick={saveNote}
                  className="rounded-sm bg-ink px-3 py-1 text-xs text-paper hover:bg-ink-soft"
                >
                  保存
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // layout === "row"
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        onClick={toggleBookmark}
        className={
          "inline-flex items-center gap-1.5 rounded-sm border px-3 py-1.5 text-xs transition-colors " +
          (bookmarked
            ? "border-vermilion bg-vermilion text-paper"
            : "border-ink/20 bg-paper-warm text-ink-soft hover:bg-paper-2")
        }
      >
        {bookmarked ? (
          <BookmarkCheck className="h-3.5 w-3.5" />
        ) : (
          <Bookmark className="h-3.5 w-3.5" />
        )}
        {bookmarked ? "已收藏" : "收藏"}
      </button>
      <button
        onClick={() => setEditingNote((v) => !v)}
        className="inline-flex items-center gap-1.5 rounded-sm border border-ink/20 bg-paper-warm px-3 py-1.5 text-xs text-ink-soft hover:bg-paper-2"
      >
        <Pencil className="h-3.5 w-3.5" />
        {note ? "改笔记" : "写笔记"}
      </button>
      <span className="inline-flex items-center gap-1 rounded-sm bg-paper-2 px-3 py-1.5 text-xs text-ink-mute">
        <MessageCircle className="h-3.5 w-3.5" />
        聊过 {askedCount} 次
      </span>
      {editingNote && (
        <div className="w-full">
          <textarea
            value={draftNote}
            onChange={(e) => setDraftNote(e.target.value)}
            placeholder="把他/她放在心里的哪一格?"
            rows={2}
            className="mt-2 w-full resize-none rounded-sm border border-ink/20 bg-paper px-3 py-2 text-sm leading-relaxed text-ink placeholder:text-ink-mute focus:border-vermilion focus:outline-none"
          />
          <div className="mt-2 flex items-center justify-end gap-2">
            <button
              onClick={() => {
                setDraftNote(note);
                setEditingNote(false);
              }}
              className="rounded-sm border border-ink/20 px-3 py-1 text-xs text-ink-soft hover:bg-paper-2"
            >
              取消
            </button>
            <button
              onClick={saveNote}
              className="rounded-sm bg-ink px-3 py-1 text-xs text-paper hover:bg-ink-soft"
            >
              保存笔记
            </button>
          </div>
        </div>
      )}
    </div>
  );
}