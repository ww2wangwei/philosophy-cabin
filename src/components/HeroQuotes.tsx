"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

/**
 * 4 句卷首题词 —— 跨东西方、跨哲学家文学家。
 */
export const HERO_QUOTES: { text: string; who: string; meta: string }[] = [
  { text: "天地与我并生,而万物与我为一。", who: "庄子", meta: "齐物论" },
  {
    text: "凡不可言说者,必须保持沉默。",
    who: "维特根斯坦",
    meta: "逻辑哲学论",
  },
  {
    text: "我们都是这样的孩子,迷失在林中。",
    who: "卡夫卡",
    meta: "致波兰克信",
  },
  {
    text: "美,是可怕之物的开端,我们尚可承受。",
    who: "里尔克",
    meta: "杜伊诺哀歌",
  },
];

export function QuoteItem({
  text,
  who,
  meta,
}: {
  text: string;
  who: string;
  meta: string;
}) {
  return (
    <div className="border-l-2 border-vermilion/50 pl-4">
      <p className="font-serif text-base sm:text-lg leading-relaxed text-ink-soft">
        {text}
      </p>
      <p className="mt-2 text-[10px] tracking-[0.4em] text-ink-mute">
        —— {who}
        <span className="mx-2 text-ink-mute/40">·</span>
        <span className="text-ink-mute/70">{meta}</span>
      </p>
    </div>
  );
}

/**
 * <HeroQuoteCarousel>:单条轮播
 *
 * - 同一时刻只显示一条,垂直居中
 * - 每 5 秒切换下一条(setInterval)
 * - 退场:y -40 + opacity 0(向上滑出 + 渐隐)
 * - 入场:从 y +40 滑回 0 + 渐显
 * - mode="wait" 保证旧条目退场完成后再入场,避免重叠抖动
 */
export default function HeroQuoteCarousel() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setIndex((i) => (i + 1) % HERO_QUOTES.length);
    }, 5000);
    return () => window.clearInterval(id);
  }, []);

  const current = HERO_QUOTES[index];

  return (
    <div className="relative h-full w-full flex items-center justify-center px-2">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={index}
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -40 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="w-full"
        >
          <QuoteItem
            text={current.text}
            who={current.who}
            meta={current.meta}
          />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}