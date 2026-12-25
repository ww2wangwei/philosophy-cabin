"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Shuffle, ArrowRight, Sparkles, Quote } from "lucide-react";
import { getAllPhilosophers } from "@/lib/philosophy";
import type { Philosopher } from "@/data/philosophers";
import PhilosopherAvatar from "@/components/PhilosopherAvatar";

/**
 * <SerendipityPicker>:随机挑一位哲人,展示一张"撕下来的卡片"。
 * 点"换一位"再随机换。
 *
 * 设计意图:与下方"21 位头像完整入口"形成功能互补 —— 这里强调
 * "我也不知道该跟谁聊聊,先抓一张看看"。
 *
 * 卡片内层级(由大到小):
 *   1. 名字(主标,5xl)
 *   2. tagline(主语,xl)
 *   3. 引言(辅证,base,衬线斜体)
 *   4. 核心命题(chips,xs)
 *   5. 操作栏(底部)
 */
export default function SerendipityPicker() {
  const all = getAllPhilosophers();
  // 用今天的日期做种子,保证同一用户同一天看到同一位(避免每次刷新都换)
  const today = useMemo(() => {
    const d = new Date();
    return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  }, []);
  const initialIdx = today % all.length;

  const [picked, setPicked] = useState<Philosopher | undefined>(undefined);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
    setPicked(all[initialIdx]);
  }, [all, initialIdx]);

  function shuffle() {
    let next = Math.floor(Math.random() * all.length);
    while (next === initialIdx && all.length > 1) {
      next = Math.floor(Math.random() * all.length);
    }
    setPicked(all[next]);
  }

  if (!hydrated || !picked) {
    return <div className="mt-10 min-h-[380px]" aria-hidden />;
  }

  return (
    <div className="mt-10">
      <AnimatePresence mode="wait">
        <motion.article
          key={picked.id}
          initial={{ opacity: 0, y: 30, rotate: -1.2 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          exit={{ opacity: 0, y: -20, rotate: 1.2 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="relative grid grid-cols-1 md:grid-cols-[220px_1fr] gap-8 md:gap-12 border border-ink/25 bg-paper-warm p-6 md:p-10 shadow-vintage"
        >
          {/* 朱砂角标 */}
          <span
            aria-hidden
            className="absolute -top-3 left-8 inline-block bg-vermilion px-2 py-0.5 text-[10px] tracking-[0.4em] text-paper"
          >
            今日一撕
          </span>

          {/* 左侧:头像(独占,垂直居中,与右侧主标 baseline 对齐) */}
          <Link
            href={`/philosophers/${picked.id}`}
            className="block self-start"
            aria-label={`${picked.name} 简介`}
          >
            <PhilosopherAvatar p={picked} size="2xl" />
          </Link>

          {/* 右侧:统一纵向排版,内容层级 1→5 */}
          <div className="flex flex-col">
            {/* 元数据:年代 · 学派 */}
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-[10px] tracking-[0.4em] text-ink-mute whitespace-nowrap">
                {picked.era}
              </span>
              <span className="text-[10px] tracking-[0.4em] text-ink-mute">
                ·
              </span>
              <span className="text-[10px] tracking-[0.4em] text-ink-mute">
                {picked.school}
              </span>
            </div>

            {/* 1. 主标:名字 + 英文 */}
            <Link
              href={`/philosophers/${picked.id}`}
              className="group mt-2 inline-block"
            >
              <h3 className="text-4xl sm:text-5xl text-ink leading-[1.05] group-hover:text-vermilion transition-colors">
                {picked.name}
                <span className="ml-3 align-baseline text-base sm:text-lg font-normal text-ink-mute">
                  {picked.nameEn}
                </span>
              </h3>
            </Link>

            {/* 2. 主语:tagline —— 与主标字号同框 */}
            <p className="mt-5 font-serif text-2xl sm:text-3xl italic leading-snug text-ink-soft">
              「{picked.tagline}」
            </p>

            {/* 3. 引言:朱砂竖线 + Quote 图标,衬线斜体 */}
            <blockquote className="mt-6 border-l-2 border-vermilion pl-4 relative">
              <Quote className="absolute -left-[10px] -top-1 h-4 w-4 rounded-full bg-paper-warm p-0.5 text-vermilion" />
              <p className="font-serif text-base sm:text-lg italic leading-relaxed text-ink-soft">
                {picked.quotes[0]}
              </p>
            </blockquote>

            {/* 4. chips:核心命题 */}
            <ul className="mt-6 flex flex-wrap gap-2">
              {picked.coreIdeas.slice(0, 3).map((idea) => (
                <li
                  key={idea}
                  className="rounded-sm border border-ink/20 bg-paper px-2.5 py-1 text-[11px] text-ink-soft"
                >
                  {idea}
                </li>
              ))}
            </ul>

            {/* 5. 操作栏(底部) */}
            <div className="mt-8 flex flex-wrap items-center gap-3 pt-5 border-t border-ink/15">
              <button
                type="button"
                onClick={shuffle}
                className="group inline-flex items-center gap-2 border border-ink bg-paper px-4 py-2 text-sm text-ink hover:bg-ink hover:text-paper transition-colors"
              >
                <Shuffle className="h-4 w-4 transition group-hover:rotate-180 duration-500" />
                换一位
              </button>
              <Link
                href={`/chat/${picked.id}`}
                className="group inline-flex items-center gap-2 bg-vermilion px-4 py-2 text-sm text-paper hover:bg-vermilion/90 transition-colors"
              >
                <Sparkles className="h-4 w-4" />
                先与他聊聊
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </Link>
              <Link
                href={`/philosophers/${picked.id}`}
                className="group inline-flex items-center gap-1 text-xs tracking-[0.3em] text-ink-mute hover:text-ink ml-auto"
              >
                看他全部
                <ArrowRight className="h-3 w-3 transition group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </motion.article>
      </AnimatePresence>

      <p className="mt-6 text-[10px] tracking-[0.4em] text-ink-mute">
        「{all.length} 位哲人,挑一位先聊 · 或换一位到舒服为止」
      </p>
    </div>
  );
}
