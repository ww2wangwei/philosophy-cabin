"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useNote } from "@/lib/user-store";

export default function MyNotePreview({
  id,
  name,
}: {
  id: string;
  name: string;
}) {
  const [note] = useNote(id);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  if (!hydrated || !note) return null;
  return (
    <div className="mt-4 rounded-md border-2 border-ink/15 bg-paper-2/70 p-3">
      <div className="text-[10px] tracking-[0.4em] text-vermilion">
        · 我对 {name} 的笔记 ·
      </div>
      <p className="mt-1 whitespace-pre-wrap font-serif text-xs leading-relaxed text-ink-soft line-clamp-4">
        {note}
      </p>
      <Link
        href={`/philosophers/${id}`}
        className="mt-2 inline-block text-[10px] text-vermilion hover:underline"
      >
        去改 →
      </Link>
    </div>
  );
}