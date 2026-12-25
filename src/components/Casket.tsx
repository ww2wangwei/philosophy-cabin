"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import type { Philosopher } from "@/data/philosophers";
import { getAllPhilosophers } from "@/lib/philosophy";
import PhilosopherAvatar from "@/components/PhilosopherAvatar";

/**
 * 多宝格:中央是一座黑漆漆器柜子,五只抽屉,鼠标悬停/点击时抽出。
 */
export default function Casket() {
  const ps = getAllPhilosophers();
  const [openId, setOpenId] = useState<string | null>(null);
  const [intro, setIntro] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setIntro(false), 1800);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="relative">
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-x-12 -bottom-10 h-24 rounded-[40%] bg-lacquer/85 blur-2xl"
      />

      <div className="relative rounded-[28px] border-2 border-gold/40 bg-lacquer-2 px-5 py-7 sm:px-10 sm:py-12 shadow-casket-door">
        <div className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2">
          <div className="rounded-full border border-gold/40 bg-lacquer px-6 py-1.5 text-paper">
            <span className="text-brush text-base tracking-[0.4em]">哲学小屋</span>
          </div>
        </div>

        <div
          className="grid gap-3 sm:gap-5"
          style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}
        >
          {ps.slice(0, 3).map((p, i) => (
            <DrawerCell
              key={p.id}
              p={p}
              index={i}
              isOpen={openId === p.id}
              onOpen={() => setOpenId(p.id)}
              onClose={() => setOpenId(null)}
            />
          ))}
        </div>

        <div className="mt-3 sm:mt-5 grid grid-cols-2 gap-3 sm:gap-5">
          {ps.slice(3, 5).map((p, i) => (
            <DrawerCell
              key={p.id}
              p={p}
              index={i + 3}
              isOpen={openId === p.id}
              onOpen={() => setOpenId(p.id)}
              onClose={() => setOpenId(null)}
            />
          ))}
          <Link
            href="/philosophers"
            className="group relative col-span-2 overflow-hidden rounded-xl border border-gold/40 bg-stone-tablet px-4 py-4 text-paper transition-transform hover:-translate-y-0.5 sm:col-span-1"
          >
            <div className="flex h-full flex-col items-start justify-between">
              <span className="text-[10px] tracking-[0.4em] text-gold-soft">
                启 · 门
              </span>
              <div>
                <p className="text-brush text-2xl">五室陈列</p>
                <p className="mt-1 text-xs text-paper/70">
                  从完整的展厅走入 · 一位一位细看
                </p>
              </div>
              <span
                aria-hidden
                className="absolute right-3 top-1/2 -translate-y-1/2 text-3xl text-gold-soft transition-transform group-hover:translate-x-1"
              >
                →
              </span>
            </div>
          </Link>
        </div>

        <Corner className="absolute left-2 top-2" />
        <Corner className="absolute right-2 top-2 rotate-90" />
        <Corner className="absolute left-2 bottom-2 -rotate-90" />
        <Corner className="absolute right-2 bottom-2 rotate-180" />

        <AnimatePresence>
          {intro && (
            <motion.div
              initial={{ opacity: 0, scale: 1.2 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6 }}
              className="absolute right-6 bottom-6"
            >
              <span className="seal h-14 w-14 text-2xl">启</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <p className="mt-4 text-center text-xs tracking-[0.5em] text-ink-mute">
        · 抽屉 · 五位 · 启其一念 ·
      </p>
    </div>
  );
}

function Corner({ className = "" }: { className?: string }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 22 22"
      className={className}
      aria-hidden
    >
      <path
        d="M2,2 L20,2 L20,8 L8,8 L8,20 L2,20 Z"
        fill="#B8924B"
        opacity="0.85"
      />
      <circle cx="11" cy="11" r="2" fill="#B8924B" />
    </svg>
  );
}

function DrawerCell({
  p,
  index,
  isOpen,
  onOpen,
  onClose,
}: {
  p: Philosopher;
  index: number;
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
}) {
  const tall = index === 0 || index === 3;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: index * 0.08 }}
      className="relative"
    >
      <button
        type="button"
        onClick={isOpen ? onClose : onOpen}
        onMouseEnter={() => !isOpen && onOpen()}
        aria-expanded={isOpen}
        aria-controls={`drawer-${p.id}`}
        className={`group relative w-full overflow-hidden rounded-xl border border-gold/30 bg-stone-tablet text-left text-paper transition-all ${
          tall ? "min-h-[210px] sm:min-h-[260px]" : "min-h-[150px] sm:min-h-[190px]"
        }`}
      >
        <div
          aria-hidden
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              "repeating-linear-gradient(0deg, rgba(184,146,75,.10) 0 1px, transparent 1px 14px)",
          }}
        />
        <span
          aria-hidden
          className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-6 w-10 items-center justify-center rounded-full bg-gold/70 shadow"
        >
          <span className="h-1 w-6 rounded-full bg-lacquer" />
        </span>
        <span
          className="absolute left-3 top-3 text-[10px] tracking-[0.4em] text-gold-soft"
          aria-hidden
        >
          第 {index + 1} 屉
        </span>
        <span className="absolute left-3 bottom-3 right-3 text-brush text-2xl sm:text-3xl">
          {p.name}
        </span>
        <span className="absolute right-3 bottom-3 text-[10px] tracking-[0.3em] text-paper/50">
          {p.era}
        </span>

        <AnimatePresence>
          {isOpen && (
            <motion.div
              id={`drawer-${p.id}`}
              initial={{ y: 80, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 80, opacity: 0 }}
              transition={{ type: "spring", stiffness: 220, damping: 24 }}
              onMouseLeave={onClose}
              className="absolute inset-0 drawer-paper text-ink"
            >
              <div className="absolute inset-1.5 rounded-lg border border-gold/40 p-3">
                <div className="flex items-center gap-3">
                  <PhilosopherAvatar p={p} size="sm" />
                  <div className="flex-1 min-w-0">
                    <h3 className="text-brush text-lg leading-tight text-ink truncate">
                      {p.name}
                    </h3>
                    <div className="text-[10px] tracking-[0.3em] text-ink-mute truncate">
                      {p.era} · {p.school}
                    </div>
                  </div>
                  <Link
                    href={`/philosophers/${p.id}`}
                    className="text-xs text-ink-soft hover:text-vermilion"
                  >
                    详 →
                  </Link>
                </div>
                <p className="mt-2 font-serif text-sm leading-relaxed text-ink-soft line-clamp-2">
                  「{p.tagline}」
                </p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {p.coreIdeas.slice(0, 2).map((c) => (
                    <span
                      key={c}
                      className="rounded-sm bg-ink/5 px-1.5 py-0.5 text-[10px] text-ink-soft"
                    >
                      {c}
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="absolute right-2 bottom-2 rounded-full border border-ink/15 bg-paper px-2 py-0.5 text-[10px] text-ink-mute"
                  aria-label="关闭抽屉"
                >
                  合上 ×
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </button>
    </motion.div>
  );
}
