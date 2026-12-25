"use client";
import type { TimelineItem } from "@/data/philosophers";

export default function Timeline({ items }: { items: TimelineItem[] }) {
  return (
    <ol className="relative border-s border-ink/15 ps-6 space-y-5">
      {items.map((it, i) => (
        <li key={`${it.year}-${i}`} className="relative">
          <span
            className="absolute -start-[33px] top-1.5 inline-flex h-3 w-3 rounded-full border border-ink/30 bg-paper"
            aria-hidden
          />
          <div className="font-serif text-base text-ink">
            <span className="mr-2 rounded bg-ink/5 px-1.5 py-0.5 text-xs font-sans text-ink-mute">
              {it.year}
            </span>
            <span className="font-medium">{it.title}</span>
          </div>
          {it.detail && (
            <p className="mt-1 text-sm leading-relaxed text-ink-soft">{it.detail}</p>
          )}
        </li>
      ))}
    </ol>
  );
}
