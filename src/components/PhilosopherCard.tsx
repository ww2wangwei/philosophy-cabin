"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import type { Philosopher } from "@/data/philosophers";
import PhilosopherAvatar from "@/components/PhilosopherAvatar";
import KindBadge from "@/components/KindBadge";

/**
 * 列表风格:左侧圆形头像,右侧名字 + 元信息 + 简短引言
 */
export default function PhilosopherCard({
  p,
  index = 0,
  variant = "default",
}: {
  p: Philosopher;
  index?: number;
  variant?: "default" | "compact";
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.5, delay: index * 0.06 }}
    >
      <Link
        href={`/philosophers/${p.id}`}
        className="group relative flex items-center gap-4 rounded-2xl border border-ink/10 bg-paper-warm px-4 py-4 hover:bg-paper-2 transition-colors shadow-ink-soft hover:shadow-vintage"
      >
        <PhilosopherAvatar p={p} size={variant === "compact" ? "sm" : "md"} />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <h3 className="text-brush text-xl text-ink">{p.name}</h3>
            <span className="text-[10px] break-words tracking-[0.15em] text-ink-mute">
              {p.nameEn}
            </span>
            {variant !== "compact" && <KindBadge p={p} compact />}
          </div>
          <div className="mt-0.5 text-xs text-ink-mute">
            {p.era} · {p.school}
          </div>
          {variant !== "compact" && (
            <p className="mt-2 font-serif italic text-sm leading-relaxed text-ink-soft line-clamp-2">
              「{p.tagline}」
            </p>
          )}
        </div>

        <ArrowUpRight
          aria-hidden
          className="h-5 w-5 shrink-0 text-ink-mute transition group-hover:text-ink group-hover:-translate-y-0.5"
        />

        {/* 左侧细朱砂边作为点缀 */}
        <span
          aria-hidden
          className="absolute left-0 top-3 bottom-3 w-0.5 rounded-full bg-vermilion/40 group-hover:bg-vermilion transition-colors"
        />
      </Link>
    </motion.div>
  );
}
