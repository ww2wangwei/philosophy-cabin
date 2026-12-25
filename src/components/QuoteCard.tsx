"use client";
import { Heart } from "lucide-react";
import {
  useBookmarkedQuotes,
  useToggleQuote,
  isQuoteBookmarked,
} from "@/lib/user-store";

/**
 * 单条语录 + ❤ 收藏按钮(用于详情页侧栏与「我的」语录区)
 */
export default function QuoteCard({
  philosopherId,
  quoteIndex,
  text,
  variant = "default",
}: {
  philosopherId: string;
  quoteIndex: number;
  text: string;
  variant?: "default" | "compact";
}) {
  const [list] = useBookmarkedQuotes();
  const toggle = useToggleQuote();
  const active = isQuoteBookmarked(list, philosopherId, quoteIndex);

  return (
    <div
      className={
        "group relative flex gap-2 border-l-2 border-vermilion pl-3 pr-6 transition-colors " +
        (variant === "compact" ? "py-0.5" : "py-1")
      }
    >
      <span className="flex-1 font-serif italic leading-relaxed text-ink-soft">
        {text}
      </span>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          toggle(philosopherId, quoteIndex);
        }}
        aria-label={active ? "取消收藏" : "收藏此句"}
        title={active ? "已收藏 · 点此取消" : "收藏此句"}
        className={
          "absolute right-0 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded-md transition-all " +
          (active
            ? "text-vermilion opacity-100"
            : "text-ink-mute opacity-100 group-hover:opacity-100 hover:bg-vermilion/10 hover:text-vermilion")
        }
      >
        <Heart className={`h-3.5 w-3.5 ${active ? "fill-current" : ""}`} />
      </button>
    </div>
  );
}
