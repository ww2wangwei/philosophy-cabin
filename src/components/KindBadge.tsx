"use client";

import type { Philosopher } from "@/data/philosophers";
import { CircleDot } from "lucide-react";

/**
 * 身份色点/标签 —— 区分哲学家 vs 文学家
 *
 * kind:
 *   - "philosopher"(默认):墨绿色 + "哲学"
 *   - "writer":琥珀棕 + "文学"
 *
 * 用法:
 *   <KindBadge p={p} />          // 大文字 + 圆点
 *   <KindBadge p={p} compact />  // 仅小圆点
 */

const KIND_CONFIG = {
  philosopher: {
    label: "哲学",
    dot: "bg-jade",       // 墨绿
    text: "text-jade",
    border: "border-jade/40",
    bg: "bg-jade/10",
  },
  writer: {
    label: "文学",
    dot: "bg-amber",       // 琥珀棕
    text: "text-amber",
    border: "border-amber/40",
    bg: "bg-amber/10",
  },
} as const;

export default function KindBadge({
  p,
  compact = false,
  className = "",
}: {
  p: Philosopher;
  /** 仅显示小圆点(适合头像角落、列表行) */
  compact?: boolean;
  className?: string;
}) {
  const kind = p.kind ?? "philosopher";
  const cfg = KIND_CONFIG[kind];

  if (compact) {
    // 一个独立小色点 + 隐含 tooltip
    return (
      <span
        aria-label={cfg.label}
        title={`${p.name} · ${cfg.label}`}
        className={`inline-block h-2 w-2 rounded-full ${cfg.dot} ${className}`}
      />
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 text-[10px] tracking-[0.3em] ${cfg.border} ${cfg.text} ${cfg.bg} ${className}`}
    >
      <CircleDot className="h-3 w-3" strokeWidth={2.5} />
      {cfg.label}
    </span>
  );
}

/** 单纯一个色点(用 inline-block,不带 tooltip 等) */
export function KindDot({
  p,
  className = "",
}: {
  p: Philosopher;
  className?: string;
}) {
  const kind = p.kind ?? "philosopher";
  const cfg = KIND_CONFIG[kind];
  return (
    <span
      aria-hidden
      className={`inline-block h-1.5 w-1.5 rounded-full ${cfg.dot} ${className}`}
    />
  );
}
